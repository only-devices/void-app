-- Fix infinite recursion in RLS policies by dropping all problematic admin policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;

-- The basic policy "Users can view their own profile" should already exist and work fine:
-- CREATE POLICY "Users can view their own profile" ON profiles
--     FOR SELECT USING (auth.uid() = id);

-- For admin operations, we'll use the service role directly in API routes
-- This avoids the circular dependency where admin policies try to check
-- admin status by querying the same table they're protecting