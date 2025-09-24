#!/usr/bin/env node

/**
 * Cleanup Script for Deleted Plaid Items
 *
 * This script:
 * 1. Queries Supabase for items marked for deletion
 * 2. Calls Plaid API to remove each item
 * 3. Deletes records from Supabase after Plaid confirms removal
 * 4. Logs all operations for audit trail
 */

// Load environment variables from .env.local
require('dotenv').config({ path: '.env.local' })

const { createClient } = require('@supabase/supabase-js')
const { PlaidApi, PlaidEnvironments, Configuration } = require('plaid')

// Initialize clients
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
)

const plaidConfig = new Configuration({
  basePath: process.env.PLAID_ENV === 'production'
    ? PlaidEnvironments.production
    : PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_ENV === 'production'
        ? process.env.PLAID_SECRET_PRODUCTION
        : process.env.PLAID_SECRET_SANDBOX,
    },
  },
})

const plaidClient = new PlaidApi(plaidConfig)

// Logging functions
function logInfo(message, data = null) {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] INFO: ${message}`)
  if (data) {
    console.log(JSON.stringify(data, null, 2))
  }
}

function logError(message, error = null) {
  const timestamp = new Date().toISOString()
  console.error(`[${timestamp}] ERROR: ${message}`)
  if (error) {
    console.error(error)
  }
}

function logWarning(message, data = null) {
  const timestamp = new Date().toISOString()
  console.warn(`[${timestamp}] WARNING: ${message}`)
  if (data) {
    console.warn(JSON.stringify(data, null, 2))
  }
}

// Log operation to database
async function logOperation(operation_type, plaid_item_id, status, details = null, error_message = null) {
  try {
    await supabase
      .from('cleanup_logs')
      .insert({
        operation_type,
        plaid_item_id,
        status,
        details,
        error_message,
        timestamp: new Date().toISOString()
      })
  } catch (error) {
    logError('Failed to log operation to database', error)
  }
}

// Get items marked for deletion
async function getItemsForDeletion() {
  logInfo('Querying for items marked for deletion...')

  try {
    // Get all items marked as deleted
    const { data: itemsToDelete, error } = await supabase
      .from('plaid_items')
      .select(`
        id,
        plaid_item_id,
        plaid_access_token,
        user_id,
        institution_name,
        deleted_at
      `)
      .eq('deleted', true)
      .not('deleted_at', 'is', null)

    if (error) {
      throw error
    }

    logInfo(`Found ${itemsToDelete?.length || 0} items marked for deletion`)
    return itemsToDelete || []

  } catch (error) {
    logError('Error querying items for deletion', error)
    throw error
  }
}

// Remove item from Plaid
async function removeFromPlaid(item) {
  logInfo(`Removing item from Plaid: ${item.plaid_item_id}`)

  try {
    const response = await plaidClient.itemRemove({
      access_token: item.plaid_access_token
    })

    logInfo(`Successfully removed item from Plaid: ${item.plaid_item_id}`)

    await logOperation(
      'plaid_removal',
      item.plaid_item_id,
      'success',
      {
        institution: item.institution_name,
        removed_date: new Date().toISOString()
      }
    )

    return { success: true, data: response.data }

  } catch (error) {
    logError(`Failed to remove item from Plaid: ${item.plaid_item_id}`, error)

    await logOperation(
      'plaid_removal',
      item.plaid_item_id,
      'failed',
      {
        institution: item.institution_name,
        error_code: error.error_code,
        error_type: error.error_type
      },
      error.message
    )

    return { success: false, error }
  }
}

// Delete from Supabase after Plaid confirmation
async function deleteFromSupabase(item) {
  logInfo(`Deleting from Supabase: ${item.plaid_item_id}`)

  try {
    // Delete related accounts first (cascade should handle this, but being explicit)
    const { error: accountsError } = await supabase
      .from('plaid_accounts')
      .delete()
      .eq('plaid_item_id', item.plaid_item_id)

    if (accountsError) {
      logWarning(`Error deleting accounts for item ${item.plaid_item_id}`, accountsError)
    }

    // Delete related transactions (via account relationship)
    const { error: transactionsError } = await supabase
      .from('plaid_transactions')
      .delete()
      .in('account_id',
        supabase
          .from('plaid_accounts')
          .select('id')
          .eq('plaid_item_id', item.plaid_item_id)
      )

    if (transactionsError) {
      logWarning(`Error deleting transactions for item ${item.plaid_item_id}`, transactionsError)
    }

    // Finally delete the item
    const { error: itemError } = await supabase
      .from('plaid_items')
      .delete()
      .eq('id', item.id)

    if (itemError) {
      throw itemError
    }

    logInfo(`Successfully deleted from Supabase: ${item.plaid_item_id}`)

    await logOperation(
      'supabase_deletion',
      item.plaid_item_id,
      'success',
      {
        institution: item.institution_name,
        deleted_date: new Date().toISOString()
      }
    )

    return { success: true }

  } catch (error) {
    logError(`Failed to delete from Supabase: ${item.plaid_item_id}`, error)

    await logOperation(
      'supabase_deletion',
      item.plaid_item_id,
      'failed',
      {
        institution: item.institution_name
      },
      error.message
    )

    return { success: false, error }
  }
}

// Main cleanup function
async function cleanupDeletedItems() {
  const startTime = new Date()
  logInfo('Starting cleanup process...')

  let stats = {
    total_found: 0,
    plaid_removed: 0,
    supabase_deleted: 0,
    errors: 0
  }

  try {
    // Get items to delete
    const itemsToDelete = await getItemsForDeletion()
    stats.total_found = itemsToDelete.length

    if (itemsToDelete.length === 0) {
      logInfo('No items found for deletion')
      return stats
    }

    // Process each item
    for (const item of itemsToDelete) {
      logInfo(`Processing item: ${item.plaid_item_id} (${item.institution_name})`)

      try {
        // Step 1: Remove from Plaid
        const plaidResult = await removeFromPlaid(item)

        if (plaidResult.success) {
          stats.plaid_removed++

          // Step 2: Delete from Supabase (only if Plaid removal succeeded)
          const supabaseResult = await deleteFromSupabase(item)

          if (supabaseResult.success) {
            stats.supabase_deleted++
            logInfo(`✅ Successfully cleaned up item: ${item.plaid_item_id}`)
          } else {
            stats.errors++
            logError(`❌ Failed to delete from Supabase after Plaid removal: ${item.plaid_item_id}`)
          }
        } else {
          stats.errors++
          logError(`❌ Failed to remove from Plaid: ${item.plaid_item_id}`)

          // Check if error is due to item not existing (already removed)
          if (plaidResult.error?.error_code === 'INVALID_ACCESS_TOKEN' ||
              plaidResult.error?.error_code === 'ITEM_NOT_FOUND') {
            logWarning(`Item may already be removed from Plaid, proceeding with Supabase deletion: ${item.plaid_item_id}`)

            const supabaseResult = await deleteFromSupabase(item)
            if (supabaseResult.success) {
              stats.supabase_deleted++
              stats.errors-- // Don't count this as an error
              logInfo(`✅ Successfully cleaned up orphaned item: ${item.plaid_item_id}`)
            }
          }
        }

      } catch (error) {
        stats.errors++
        logError(`❌ Unexpected error processing item: ${item.plaid_item_id}`, error)

        await logOperation(
          'cleanup_error',
          item.plaid_item_id,
          'failed',
          { institution: item.institution_name },
          error.message
        )
      }

      // Small delay between items to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

  } catch (error) {
    logError('Fatal error during cleanup process', error)
    stats.errors++
  }

  const endTime = new Date()
  const duration = Math.round((endTime - startTime) / 1000)

  logInfo('Cleanup process completed', {
    duration_seconds: duration,
    statistics: stats
  })

  // Log summary to database
  await logOperation(
    'cleanup_summary',
    null,
    stats.errors === 0 ? 'success' : 'partial_success',
    {
      ...stats,
      duration_seconds: duration,
      completed_at: endTime.toISOString()
    }
  )

  return stats
}

// Run the cleanup if this script is executed directly
if (require.main === module) {
  cleanupDeletedItems()
    .then((stats) => {
      logInfo('Cleanup completed successfully', stats)

      if (stats.errors > 0) {
        logWarning(`Cleanup completed with ${stats.errors} errors`)
        process.exit(1) // Exit with error code for GitHub Actions
      }

      process.exit(0)
    })
    .catch((error) => {
      logError('Cleanup failed', error)
      process.exit(1)
    })
}

module.exports = { cleanupDeletedItems }