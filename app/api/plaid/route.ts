import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '../../../utils/supabase/server'

// Plaid configuration
const PLAID_CONFIG = {
  client_id: process.env.PLAID_CLIENT_ID!,
  secret: process.env.PLAID_ENV === 'production' 
    ? process.env.PLAID_SECRET_PRODUCTION!
    : process.env.PLAID_SECRET_SANDBOX!,
  environment: process.env.PLAID_ENV || 'sandbox',
  client_name: 'Plaid Finance Dashboard',
  country_codes: ['US'],
  language: 'en',
}

// Create Link Token
export async function POST(request: NextRequest) {
  try {
    const { action, userId } = await request.json()

    if (action === 'create_link_token') {
      // In a real implementation, you would use the Plaid client library here
      // For now, we'll return a mock response for development
      
      const mockLinkToken = {
        link_token: 'link-sandbox-mock-token-' + Date.now(),
        expiration: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
        request_id: 'mock-request-id-' + Date.now(),
      }

      return NextResponse.json(mockLinkToken, { status: 200 })
    }

    if (action === 'exchange_public_token') {
      const { public_token, metadata } = await request.json()
      
      // In production, you would exchange the public token for an access token
      // and store it securely in your database
      
      const mockExchangeResponse = {
        access_token: 'access-sandbox-mock-token-' + Date.now(),
        item_id: 'mock-item-id-' + Date.now(),
        request_id: 'mock-request-id-' + Date.now(),
      }

      // Mock account data based on the institution
      const mockAccounts = [
        {
          account_id: 'mock-account-1',
          balances: {
            available: 1000.50,
            current: 1200.75,
            limit: null,
          },
          mask: '0000',
          name: 'Plaid Checking',
          official_name: 'Plaid Gold Standard 0% Interest Checking',
          subtype: 'checking',
          type: 'depository',
        },
        {
          account_id: 'mock-account-2',
          balances: {
            available: null,
            current: 5000.00,
            limit: 10000.00,
          },
          mask: '1111',
          name: 'Plaid Saving',
          official_name: 'Plaid Silver Standard 0.1% Interest Saving',
          subtype: 'savings',
          type: 'depository',
        },
      ]

      // Store accounts in database (mock implementation)
      const supabase = await createClient()
      
      try {
        const accountsToInsert = mockAccounts.map(account => ({
          user_id: userId,
          plaid_account_id: account.account_id,
          plaid_item_id: mockExchangeResponse.item_id,
          account_name: account.name,
          account_type: account.type,
          account_subtype: account.subtype,
          balance_available: account.balances.available,
          balance_current: account.balances.current,
          balance_limit: account.balances.limit,
          institution_name: metadata?.institution?.name || 'Mock Bank',
          institution_id: metadata?.institution?.institution_id || 'mock_ins_1',
          mask: account.mask,
        }))

        const { error } = await supabase
          .from('plaid_accounts')
          .insert(accountsToInsert)

        if (error) {
          console.error('Error storing accounts:', error)
          return NextResponse.json({ error: 'Failed to store accounts' }, { status: 500 })
        }

        // Also store the item information
        await supabase
          .from('plaid_items')
          .insert({
            user_id: userId,
            plaid_item_id: mockExchangeResponse.item_id,
            plaid_access_token: mockExchangeResponse.access_token,
            institution_name: metadata?.institution?.name || 'Mock Bank',
            institution_id: metadata?.institution?.institution_id || 'mock_ins_1',
            status: 'active',
          })

      } catch (dbError) {
        console.error('Database error:', dbError)
        return NextResponse.json({ error: 'Database error' }, { status: 500 })
      }

      return NextResponse.json({ 
        success: true, 
        accounts: mockAccounts.length 
      }, { status: 200 })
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