# Cleanup Scripts

This directory contains automated cleanup scripts for maintaining data integrity between Plaid and Supabase.

## Cleanup Deleted Items

The `cleanup-deleted-items.js` script handles the safe removal of Plaid items that have been marked for deletion in Supabase.

### How It Works

1. **Query Phase**: Finds all `plaid_items` where `deleted = true` and `deleted_at` is not null
2. **Plaid Removal**: Calls Plaid's `/item/remove` endpoint for each item
3. **Supabase Cleanup**: Only after Plaid confirms removal, deletes records from:
   - `plaid_transactions` (related transactions)
   - `plaid_accounts` (related accounts)
   - `plaid_items` (the item itself)
4. **Logging**: Records all operations in the `cleanup_logs` table

### Scheduling

- **Automatic**: Runs daily at 2:00 AM UTC via GitHub Actions
- **Manual**: Can be triggered manually through GitHub Actions interface
- **Local Testing**: Run `npm run cleanup:deleted-items`

### Error Handling

- **Graceful Failures**: If one item fails, continues processing others
- **Orphaned Items**: If Plaid says an item doesn't exist, still cleans up Supabase records
- **Rate Limiting**: Includes 1-second delays between items
- **Comprehensive Logging**: All operations logged to console and database

### Environment Variables

Required environment variables for the script:

```bash
# Supabase (using consistent naming with main app)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SECRET_KEY=your_secret_key  # Note: Secret key required for admin operations

# Plaid (same as main app)
PLAID_CLIENT_ID=your_client_id
PLAID_SECRET_SANDBOX=your_sandbox_secret
PLAID_SECRET_PRODUCTION=your_production_secret
PLAID_ENV=sandbox|production
```

**Important:** The cleanup script requires the **Secret API Key** (not publishable key) because it needs elevated permissions to:
- Bypass Row Level Security (RLS) policies
- Access and modify data across all user accounts
- Perform administrative operations like bulk deletions

### Monitoring

#### Database Views

- **`cleanup_summary`**: Daily statistics by operation type and status
- **`recent_cleanup_activity`**: Last 7 days of cleanup operations

#### GitHub Actions

- Check the Actions tab for workflow run status
- View detailed logs for each cleanup operation
- Workflow fails if errors occur (exit code 1)

### Database Schema

The `cleanup_logs` table tracks all operations:

```sql
CREATE TABLE cleanup_logs (
    id UUID PRIMARY KEY,
    operation_type TEXT, -- 'plaid_removal', 'supabase_deletion', 'cleanup_error', 'cleanup_summary'
    plaid_item_id TEXT,  -- NULL for summary operations
    status TEXT,         -- 'success', 'failed', 'partial_success'
    details JSONB,       -- Additional operation details
    error_message TEXT,  -- Error details if failed
    timestamp TIMESTAMPTZ,
    created_at TIMESTAMPTZ
);
```

### Log Retention

- **Regular Logs**: Automatically deleted after 90 days
- **Summary Logs**: Kept longer for historical analysis
- **Manual Cleanup**: Run `SELECT cleanup_old_logs();` in Supabase

### Usage Examples

#### Mark Items for Deletion

Use the existing helper functions:

```sql
-- Mark user for deletion (marks all their items)
SELECT mark_user_for_deletion('user-uuid-here');

-- Or mark individual items (if you had such a function)
UPDATE plaid_items SET deleted = TRUE WHERE id = 'item-uuid';
```

#### Monitor Cleanup Status

```sql
-- View recent activity
SELECT * FROM recent_cleanup_activity;

-- View daily summaries
SELECT * FROM cleanup_summary WHERE cleanup_date >= CURRENT_DATE - INTERVAL '7 days';

-- Count items pending deletion
SELECT COUNT(*) FROM plaid_items WHERE deleted = TRUE AND deleted_at IS NOT NULL;
```

#### Manual Script Execution

```bash
# Test locally (make sure environment variables are set)
npm run cleanup:deleted-items

# Or run directly
node scripts/cleanup-deleted-items.js
```

### Troubleshooting

#### Common Issues

1. **Authentication Errors**: Check Supabase service role key
2. **Plaid API Errors**: Verify Plaid credentials and environment
3. **Network Issues**: Script includes retry logic and graceful error handling
4. **Database Lock**: Concurrent operations are handled safely

#### Debugging

1. Check GitHub Actions logs for detailed output
2. Query `cleanup_logs` table for error details
3. Look for items stuck in `deleted = true` state
4. Verify Plaid environment matches your setup

### Security Notes

- Uses Supabase service role key (bypasses RLS)
- Plaid secrets stored as GitHub repository secrets
- All operations logged for audit trail
- RLS policies protect cleanup logs from unauthorized access