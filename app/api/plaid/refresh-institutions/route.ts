import { NextResponse } from 'next/server'
import { createClient } from '../../../../utils/supabase/server'
import { PlaidApi, PlaidEnvironments, Configuration, CountryCode } from 'plaid'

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

// Utility endpoint to refresh institution metadata for existing records
export async function POST() {
  try {
    const supabase = await createClient()

    // Get all institutions that need metadata updates (missing any of the three fields)
    const { data: institutions, error: fetchError } = await supabase
      .from('plaid_institutions')
      .select('*')
      .limit(10) // Process in batches to avoid rate limits

    if (fetchError) {
      console.error('Error fetching institutions:', fetchError)
      return NextResponse.json({
        error: 'Failed to fetch institutions',
        details: fetchError.message,
        code: fetchError.code
      }, { status: 500 })
    }

    console.log('Fetched institutions:', institutions?.length || 0)

    if (!institutions || institutions.length === 0) {
      return NextResponse.json({
        message: 'No institutions found',
        updated: 0,
        debug: 'Query returned no results - check RLS policies'
      }, { status: 200 })
    }

    // Filter institutions that need metadata updates
    const institutionsNeedingUpdates = institutions.filter(inst =>
      !inst.url || !inst.logo || !inst.primary_color
    )

    if (institutionsNeedingUpdates.length === 0) {
      return NextResponse.json({ message: 'No institutions need updates', updated: 0 }, { status: 200 })
    }

    let updated = 0
    const errors: { institution_id: string; error: string }[] = []

    // Process each institution that needs updates
    for (const institution of institutionsNeedingUpdates) {
      try {
        // Fetch updated data from Plaid
        const institutionResponse = await client.institutionsGetById({
          institution_id: institution.institution_id,
          country_codes: [CountryCode.Us],
          options: {
            include_optional_metadata: true
          }
        })

        const plaidInstitution = institutionResponse.data.institution

        // Log the institution data for debugging
        console.log(`Updating institution ${plaidInstitution.institution_id}:`, {
          name: plaidInstitution.name,
          hasUrl: !!plaidInstitution.url,
          hasLogo: !!plaidInstitution.logo,
          logoLength: plaidInstitution.logo?.length || 0,
          hasPrimaryColor: !!plaidInstitution.primary_color
        })

        // Update the institution record
        const { error: updateError } = await supabase
          .rpc('upsert_plaid_institution', {
            p_institution_id: plaidInstitution.institution_id,
            p_name: plaidInstitution.name,
            p_url: plaidInstitution.url || null,
            p_logo: plaidInstitution.logo || null,
            p_primary_color: plaidInstitution.primary_color || null,
            p_metadata: plaidInstitution as any
          })

        if (updateError) {
          console.error(`Error updating institution ${institution.institution_id}:`, updateError)
          errors.push({ institution_id: institution.institution_id, error: updateError.message })
        } else {
          updated++
        }

        // Add a small delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 100))

      } catch (error) {
        console.error(`Error processing institution ${institution.institution_id}:`, error)
        errors.push({ institution_id: institution.institution_id, error: error.message || 'Unknown error' })
      }
    }

    return NextResponse.json({
      message: `Updated ${updated} institutions`,
      updated,
      errors: errors.length > 0 ? errors : undefined,
      total_processed: institutionsNeedingUpdates.length,
      total_institutions: institutions.length
    }, { status: 200 })

  } catch (error) {
    console.error('Error refreshing institutions:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// GET endpoint to check status of institutions
export async function GET() {
  try {
    const supabase = await createClient()

    // Get statistics about institution data completeness
    const { data: allInstitutions, error } = await supabase
      .from('plaid_institutions')
      .select('url, logo, primary_color')

    if (error) {
      console.error('Error fetching institution stats:', error)
      return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
    }

    const stats = {
      total_institutions: allInstitutions?.length || 0,
      with_url: allInstitutions?.filter(i => i.url !== null).length || 0,
      with_logo: allInstitutions?.filter(i => i.logo !== null).length || 0,
      with_color: allInstitutions?.filter(i => i.primary_color !== null).length || 0
    }

    return NextResponse.json({
      statistics: stats
    }, { status: 200 })

  } catch (error) {
    console.error('Error fetching institution statistics:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}