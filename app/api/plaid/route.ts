import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '../../../utils/supabase/server'
import { PlaidApi, PlaidEnvironments, Configuration, CountryCode, Products } from 'plaid'

// Plaid configuration
const configuration = new Configuration({
  basePath: process.env.PLAID_ENV === 'production' ? PlaidEnvironments.production : PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
      'PLAID-SECRET': process.env.PLAID_ENV === 'production'
        ? process.env.PLAID_SECRET_PRODUCTION!
        : process.env.PLAID_SECRET_SANDBOX!,
    },
  },
})

const client = new PlaidApi(configuration)

// Create Link Token
export async function POST(request: NextRequest) {
  try {
    // Read the request body only once
    const body = await request.json()
    const { action, userId, public_token, metadata } = body

    if (action === 'create_link_token') {
      const request_body = {
        user: {
          client_user_id: 'test_user_001'
        },
        client_name: 'Deficit App',
        products: [Products.Transactions],
        transactions: {
          days_requested: 30
        },
        country_codes: [CountryCode.Us],
        language: 'en'
      }

      try {
        const response = await client.linkTokenCreate(request_body)
        return NextResponse.json(response.data, { status: 200 })
      } catch (error) {
        console.error('Error creating link token:', error)
        return NextResponse.json({ error: 'Failed to create link token' }, { status: 500 })
      }
    }

    if (action === 'exchange_public_token') {

      try {
        // Exchange public token for access token
        const exchangeResponse = await client.itemPublicTokenExchange({
          public_token: public_token
        })

        const { access_token, item_id } = exchangeResponse.data

        // Get account information
        const accountsResponse = await client.accountsGet({
          access_token: access_token
        })

        const accounts = accountsResponse.data.accounts
        const supabase = await createClient()

        // Store the item information first
        const { error: itemError } = await supabase
          .from('plaid_items')
          .insert({
            user_id: userId,
            plaid_item_id: item_id,
            plaid_access_token: access_token,
            institution_name: metadata?.institution?.name || 'Unknown Institution',
            institution_id: metadata?.institution?.institution_id || '',
            status: 'active',
          })

        if (itemError) {
          console.error('Error storing item:', itemError)
          return NextResponse.json({ error: 'Failed to store item' }, { status: 500 })
        }

        // Store account information
        const accountsToInsert = accounts.map(account => ({
          user_id: userId,
          plaid_account_id: account.account_id,
          plaid_item_id: item_id,
          account_name: account.name,
          account_type: account.type,
          account_subtype: account.subtype || null,
          balance_available: account.balances.available,
          balance_current: account.balances.current,
          balance_limit: account.balances.limit,
          institution_name: metadata?.institution?.name || 'Unknown Institution',
          institution_id: metadata?.institution?.institution_id || '',
          mask: account.mask || null,
        }))

        const { error: accountsError } = await supabase
          .from('plaid_accounts')
          .insert(accountsToInsert)

        if (accountsError) {
          console.error('Error storing accounts:', accountsError)
          return NextResponse.json({ error: 'Failed to store accounts' }, { status: 500 })
        }

        return NextResponse.json({
          success: true,
          item_id: item_id,
          accounts: accounts.length
        }, { status: 200 })

      } catch (error) {
        console.error('Error exchanging public token:', error)
        return NextResponse.json({ error: 'Failed to exchange token' }, { status: 500 })
      }
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Plaid API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Get accounts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    const supabase = await createClient()
    
    const { data: accounts, error } = await supabase
      .from('plaid_accounts')
      .select('*')
      .eq('user_id', userId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ accounts }, { status: 200 })
  } catch (error) {
    console.error('Error fetching accounts:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}