-- Enable Realtime for plaid_transactions table
-- This allows Supabase Realtime to listen for changes on the plaid_transactions table

-- Enable Realtime on the plaid_transactions table
ALTER TABLE public.plaid_transactions REPLICA IDENTITY DEFAULT;

-- Grant realtime access to the plaid_transactions table for authenticated users
-- This allows the Realtime API to broadcast changes to subscribed clients
GRANT SELECT ON public.plaid_transactions TO anon, authenticated;

-- Optional: Create a publication for realtime (if not already exists)
-- This is typically handled automatically by Supabase, but can be explicit
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END
$$;

-- Add the plaid_transactions table to the realtime publication
-- This ensures changes to the table are broadcast via Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.plaid_transactions;

-- Comments for documentation
COMMENT ON TABLE public.plaid_transactions IS 'Table enabled for Supabase Realtime - changes will be broadcast to subscribed clients';