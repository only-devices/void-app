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

// Helper function to fetch and upsert institution data
async function fetchAndUpsertInstitution(institutionId: string) {
  if (!institutionId) {
    return null
  }

  try {
    // Fetch institution details from Plaid
    const institutionResponse = await client.institutionsGetById({
      institution_id: institutionId,
      country_codes: [CountryCode.Us],
      options: {
        include_optional_metadata: true
      }
    })

    const institution = institutionResponse.data.institution
    const supabase = await createClient()

    // Upsert institution data
    const { data: institutionData, error } = await supabase
      .rpc('upsert_plaid_institution', {
        p_institution_id: institution.institution_id,
        p_name: institution.name,
        p_url: institution.url || null,
        p_logo: institution.logo || null,
        p_primary_color: institution.primary_color || null,
        p_metadata: institution as any // Store full institution object as metadata
      })

    if (error) {
      console.error('Error upserting institution:', error)
      return null
    }

    return institutionData

  } catch (error) {
    console.error('Error fetching institution from Plaid:', error)
    return null
  }
}

// Create Link Token
export async function POST(request: NextRequest) {
  try {
    // Read the request body only once
    const body = await request.json()
    const { action, userId, public_token, metadata, phone_number, is_layer } = body

    if (action === 'create_link_token') {
      const supabase = await createClient()

      // Fetch user profile to determine Layer vs Link and get custom configuration
      let profile = null
      if (userId) {
        try {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('link_token_create_config, link_customization_name, layer_template_id, phone_number')
            .eq('id', userId)
            .single()

          if (!profileError && profileData) {
            profile = profileData
          }
        } catch (error) {
          console.error('Error fetching profile configuration:', error)
        }
      }

      // Check if we should use Layer instead of Link
      if (profile?.layer_template_id) {
        console.log('Layer template ID found, creating session token for Layer:', profile.layer_template_id)

        // Default session token request body for Layer
        let session_request_body = {
          client_user_id: userId || 'test_user_001',
          template_id: profile.layer_template_id,
          client_name: 'Deficit App',
          products: [Products.Transactions],
          country_codes: [CountryCode.Us],
          language: 'en'
        }

        // Merge custom configuration if present
        if (profile.link_token_create_config) {
          session_request_body = {
            ...session_request_body,
            ...profile.link_token_create_config
          }
          console.log('Merged custom configuration for Layer session token')
        }

        console.log('Final Layer session token request body:', JSON.stringify(session_request_body, null, 2))

        try {
          const response = await client.sessionTokenCreate(session_request_body)
          return NextResponse.json({
            ...response.data,
            is_layer: true,
            phone_number: profile.phone_number || null
          }, { status: 200 })
        } catch (error) {
          console.error('Error creating Layer session token:', error)
          console.error('Request body that failed:', JSON.stringify(session_request_body, null, 2))
          return NextResponse.json({ error: 'Failed to create Layer session token' }, { status: 500 })
        }
      }

      // Standard Link token creation
      console.log('Creating standard Link token')

      // Default request body
      let request_body = {
        user: {
          client_user_id: userId || 'test_user_001'
        },
        client_name: 'Deficit App',
        products: [Products.Transactions],
        transactions: {
          days_requested: 30
        },
        country_codes: [CountryCode.Us],
        language: 'en'
      }

      if (profile) {
        console.log('Found profile configuration:', {
          hasCustomConfig: !!profile.link_token_create_config,
          hasCustomizationName: !!profile.link_customization_name,
          customizationName: profile.link_customization_name
        })

        // Merge custom configuration if present
        if (profile.link_token_create_config) {
          request_body = {
            ...request_body,
            ...profile.link_token_create_config
          }
          console.log('Merged custom configuration')
        }

        // Add link customization name if present (always override)
        if (profile.link_customization_name) {
          request_body = {
            ...request_body,
            link_customization_name: profile.link_customization_name
          }
          console.log('Added link_customization_name:', profile.link_customization_name)
        }
      }

      console.log('Final link token request body:', JSON.stringify(request_body, null, 2))

      try {
        const response = await client.linkTokenCreate(request_body)
        return NextResponse.json({
          ...response.data,
          is_layer: false
        }, { status: 200 })
      } catch (error) {
        console.error('Error creating link token:', error)
        console.error('Request body that failed:', JSON.stringify(request_body, null, 2))
        return NextResponse.json({ error: 'Failed to create link token' }, { status: 500 })
      }
    }

    if (action === 'check_layer_eligibility') {
      if (!phone_number) {
        return NextResponse.json({ error: 'Phone number required for Layer eligibility check' }, { status: 400 })
      }

      try {
        console.log('Checking Layer eligibility for phone:', phone_number)

        // Make eligibility check to Plaid
        const response = await fetch('https://production.plaid.com/layer/eligibility/check', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
            'PLAID-SECRET': process.env.PLAID_ENV === 'production'
              ? process.env.PLAID_SECRET_PRODUCTION!
              : process.env.PLAID_SECRET_SANDBOX!,
          },
          body: JSON.stringify({
            phone_number: phone_number
          })
        })

        const data = await response.json()
        console.log('Layer eligibility response:', data)

        return NextResponse.json({
          eligible: data.status === 'LAYER_READY',
          status: data.status,
          ...data
        }, { status: 200 })

      } catch (error) {
        console.error('Error checking Layer eligibility:', error)
        return NextResponse.json({
          error: 'Failed to check Layer eligibility',
          eligible: false,
          status: 'LAYER_NOT_AVAILABLE'
        }, { status: 500 })
      }
    }

    if (action === 'exchange_public_token') {
      const supabase = await createClient()

      // Handle Layer session exchange differently
      if (is_layer) {
        try {
          console.log('Exchanging Layer session token:', public_token)

          // Use Layer session get endpoint
          const sessionResponse = await fetch('https://production.plaid.com/user_account/session/get', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
              'PLAID-SECRET': process.env.PLAID_ENV === 'production'
                ? process.env.PLAID_SECRET_PRODUCTION!
                : process.env.PLAID_SECRET_SANDBOX!,
            },
            body: JSON.stringify({
              public_token: public_token
            })
          })

          if (!sessionResponse.ok) {
            throw new Error('Failed to get Layer session')
          }

          const sessionData = await sessionResponse.json()
          console.log('Layer session response:', sessionData)

          // Process each item from the Layer response
          let totalAccountsProcessed = 0
          const processedItemIds = []

          for (const item of sessionData.items) {
            const { item_id, access_token } = item

            // Get account information for this item
            const accountsResponse = await client.accountsGet({
              access_token: access_token
            })

            const accounts = accountsResponse.data.accounts

            // Fetch and upsert institution data
            const institutionId = metadata?.institution?.institution_id || ''
            const institutionUuid = await fetchAndUpsertInstitution(institutionId)

            // Store the item information
            const { error: itemError } = await supabase
              .from('plaid_items')
              .insert({
                user_id: userId,
                plaid_item_id: item_id,
                plaid_access_token: access_token,
                institution_name: metadata?.institution?.name || 'Unknown Institution',
                institution_id: institutionId,
                institution_uuid: institutionUuid,
                status: 'active',
              })

            if (itemError) {
              console.error('Error storing Layer item:', itemError)
              continue // Continue with other items
            }

            // Store account information for this item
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
              institution_id: institutionId,
              institution_uuid: institutionUuid,
              mask: account.mask || null,
            }))

            const { error: accountsError } = await supabase
              .from('plaid_accounts')
              .insert(accountsToInsert)

            if (accountsError) {
              console.error('Error storing Layer accounts:', accountsError)
              continue // Continue with other items
            }

            totalAccountsProcessed += accounts.length
            processedItemIds.push(item_id)
          }

          return NextResponse.json({
            success: true,
            is_layer: true,
            items: processedItemIds,
            accounts: totalAccountsProcessed
          }, { status: 200 })

        } catch (error) {
          console.error('Error exchanging Layer session token:', error)
          return NextResponse.json({ error: 'Failed to exchange Layer session token' }, { status: 500 })
        }
      }

      // Standard Link token exchange
      try {
        console.log('Exchanging standard Link token:', public_token)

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

        // Fetch and upsert institution data
        const institutionId = metadata?.institution?.institution_id || ''
        const institutionUuid = await fetchAndUpsertInstitution(institutionId)

        // Store the item information first
        const { error: itemError } = await supabase
          .from('plaid_items')
          .insert({
            user_id: userId,
            plaid_item_id: item_id,
            plaid_access_token: access_token,
            institution_name: metadata?.institution?.name || 'Unknown Institution',
            institution_id: institutionId,
            institution_uuid: institutionUuid,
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
          institution_id: institutionId,
          institution_uuid: institutionUuid,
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
          is_layer: false,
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
      .from('accounts_with_institutions')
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