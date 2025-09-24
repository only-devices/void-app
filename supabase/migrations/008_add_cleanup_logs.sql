-- Create cleanup logs table for tracking deletion operations

CREATE TABLE cleanup_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    operation_type TEXT NOT NULL CHECK (operation_type IN ('plaid_removal', 'supabase_deletion', 'cleanup_error', 'cleanup_summary')),
    plaid_item_id TEXT, -- NULL for summary operations
    status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'partial_success')),
    details JSONB,
    error_message TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create indexes for efficient querying
CREATE INDEX idx_cleanup_logs_operation_type ON cleanup_logs(operation_type);
CREATE INDEX idx_cleanup_logs_plaid_item_id ON cleanup_logs(plaid_item_id) WHERE plaid_item_id IS NOT NULL;
CREATE INDEX idx_cleanup_logs_status ON cleanup_logs(status);
CREATE INDEX idx_cleanup_logs_timestamp ON cleanup_logs(timestamp DESC);
CREATE INDEX idx_cleanup_logs_created_at ON cleanup_logs(created_at DESC);

-- Create a view for easy monitoring of cleanup operations
CREATE VIEW cleanup_summary AS
SELECT
    DATE(timestamp) as cleanup_date,
    operation_type,
    status,
    COUNT(*) as operation_count,
    COUNT(CASE WHEN status = 'success' THEN 1 END) as success_count,
    COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_count,
    MIN(timestamp) as first_operation,
    MAX(timestamp) as last_operation
FROM cleanup_logs
WHERE operation_type != 'cleanup_summary'
GROUP BY DATE(timestamp), operation_type, status
ORDER BY cleanup_date DESC, operation_type;

-- Create a view for recent cleanup activity
CREATE VIEW recent_cleanup_activity AS
SELECT
    id,
    operation_type,
    plaid_item_id,
    status,
    details,
    error_message,
    timestamp
FROM cleanup_logs
WHERE timestamp >= NOW() - INTERVAL '7 days'
ORDER BY timestamp DESC;

-- Function to clean up old log entries (keep last 90 days)
CREATE OR REPLACE FUNCTION cleanup_old_logs()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM cleanup_logs
    WHERE created_at < NOW() - INTERVAL '90 days'
    AND operation_type != 'cleanup_summary'; -- Keep summary records longer

    GET DIAGNOSTICS deleted_count = ROW_COUNT;

    -- Log the cleanup operation
    INSERT INTO cleanup_logs (
        operation_type,
        plaid_item_id,
        status,
        details,
        timestamp
    ) VALUES (
        'cleanup_summary',
        NULL,
        'success',
        jsonb_build_object(
            'operation', 'log_cleanup',
            'deleted_records', deleted_count,
            'retention_days', 90
        ),
        NOW()
    );

    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on cleanup_logs table
ALTER TABLE cleanup_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for cleanup_logs
-- Allow admins to view all logs
CREATE POLICY "Admins can view all cleanup logs" ON cleanup_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'admin'
        )
    );

-- Allow system/service access (for the cleanup script)
CREATE POLICY "Service role can manage cleanup logs" ON cleanup_logs
    FOR ALL USING (auth.role() = 'service_role');

-- Grant permissions on views
GRANT SELECT ON cleanup_summary TO authenticated;
GRANT SELECT ON recent_cleanup_activity TO authenticated;

-- Grant execute permission on cleanup function to service role
GRANT EXECUTE ON FUNCTION cleanup_old_logs() TO service_role;

-- Comments for documentation
COMMENT ON TABLE cleanup_logs IS 'Log table for tracking Plaid item cleanup operations';
COMMENT ON COLUMN cleanup_logs.operation_type IS 'Type of operation: plaid_removal, supabase_deletion, cleanup_error, or cleanup_summary';
COMMENT ON COLUMN cleanup_logs.plaid_item_id IS 'Plaid item ID being processed (NULL for summary operations)';
COMMENT ON COLUMN cleanup_logs.status IS 'Operation status: success, failed, or partial_success';
COMMENT ON COLUMN cleanup_logs.details IS 'Additional operation details as JSON';
COMMENT ON COLUMN cleanup_logs.error_message IS 'Error message if operation failed';
COMMENT ON COLUMN cleanup_logs.timestamp IS 'When the operation occurred';

COMMENT ON VIEW cleanup_summary IS 'Daily summary of cleanup operations by type and status';
COMMENT ON VIEW recent_cleanup_activity IS 'Cleanup operations from the last 7 days';
COMMENT ON FUNCTION cleanup_old_logs() IS 'Removes cleanup log entries older than 90 days (except summaries)';