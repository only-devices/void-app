-- Fix RLS policy for plaid_institutions to allow API access
-- Drop the existing policy and create a more permissive one

DROP POLICY IF EXISTS "Authenticated users can view institutions" ON plaid_institutions;

-- Create a policy that allows both authenticated users and system access
-- Institution data is essentially public information from Plaid
CREATE POLICY "Allow institution access" ON plaid_institutions
    FOR SELECT USING (
        -- Allow authenticated users
        auth.role() = 'authenticated'
        OR
        -- Allow system/service access (when no user context)
        auth.uid() IS NULL
        OR
        -- Allow anon access for public institution data
        auth.role() = 'anon'
    );

-- Also add a policy for the upsert function to work
CREATE POLICY "Allow institution upserts" ON plaid_institutions
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow institution updates" ON plaid_institutions
    FOR UPDATE USING (true);

-- Comment for documentation
COMMENT ON POLICY "Allow institution access" ON plaid_institutions IS
'Allows access to institution data for authenticated users, system processes, and anonymous access since institution metadata is public information from Plaid';