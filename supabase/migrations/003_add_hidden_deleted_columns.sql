-- Add hidden and deleted columns for soft delete and UI hiding functionality

-- Add hidden and deleted columns to plaid_accounts
ALTER TABLE plaid_accounts
ADD COLUMN hidden BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN deleted BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE NULL;

-- Add hidden and deleted columns to plaid_transactions
ALTER TABLE plaid_transactions
ADD COLUMN hidden BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN deleted BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE NULL;

-- Add deleted column to plaid_items (items don't need hidden since they're not displayed individually)
ALTER TABLE plaid_items
ADD COLUMN deleted BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE NULL;

-- Add deleted column to profiles for full account deletion
ALTER TABLE profiles
ADD COLUMN deleted BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE NULL;

-- Create indexes for performance when filtering out hidden/deleted records
CREATE INDEX idx_plaid_accounts_hidden ON plaid_accounts(hidden) WHERE hidden = FALSE;
CREATE INDEX idx_plaid_accounts_deleted ON plaid_accounts(deleted) WHERE deleted = FALSE;
CREATE INDEX idx_plaid_accounts_deleted_at ON plaid_accounts(deleted_at) WHERE deleted_at IS NOT NULL;

CREATE INDEX idx_plaid_transactions_hidden ON plaid_transactions(hidden) WHERE hidden = FALSE;
CREATE INDEX idx_plaid_transactions_deleted ON plaid_transactions(deleted) WHERE deleted = FALSE;
CREATE INDEX idx_plaid_transactions_deleted_at ON plaid_transactions(deleted_at) WHERE deleted_at IS NOT NULL;

CREATE INDEX idx_plaid_items_deleted ON plaid_items(deleted) WHERE deleted = FALSE;
CREATE INDEX idx_plaid_items_deleted_at ON plaid_items(deleted_at) WHERE deleted_at IS NOT NULL;

CREATE INDEX idx_profiles_deleted ON profiles(deleted) WHERE deleted = FALSE;
CREATE INDEX idx_profiles_deleted_at ON profiles(deleted_at) WHERE deleted_at IS NOT NULL;

-- Create a function to automatically set deleted_at when deleted = TRUE
CREATE OR REPLACE FUNCTION set_deleted_at()
RETURNS TRIGGER AS $$
BEGIN
    -- If deleted is being set to TRUE and deleted_at is not already set
    IF NEW.deleted = TRUE AND OLD.deleted = FALSE THEN
        NEW.deleted_at = TIMEZONE('utc'::text, NOW());
    -- If deleted is being set to FALSE, clear deleted_at
    ELSIF NEW.deleted = FALSE AND OLD.deleted = TRUE THEN
        NEW.deleted_at = NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to automatically manage deleted_at timestamps
CREATE TRIGGER set_plaid_accounts_deleted_at
    BEFORE UPDATE ON plaid_accounts
    FOR EACH ROW EXECUTE FUNCTION set_deleted_at();

CREATE TRIGGER set_plaid_transactions_deleted_at
    BEFORE UPDATE ON plaid_transactions
    FOR EACH ROW EXECUTE FUNCTION set_deleted_at();

CREATE TRIGGER set_plaid_items_deleted_at
    BEFORE UPDATE ON plaid_items
    FOR EACH ROW EXECUTE FUNCTION set_deleted_at();

CREATE TRIGGER set_profiles_deleted_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION set_deleted_at();

-- Create helper functions for common operations

-- Function to hide an account (and optionally its transactions)
CREATE OR REPLACE FUNCTION hide_account(account_id UUID, hide_transactions BOOLEAN DEFAULT TRUE)
RETURNS VOID AS $$
BEGIN
    UPDATE public.plaid_accounts SET hidden = TRUE WHERE id = account_id;

    IF hide_transactions THEN
        UPDATE public.plaid_transactions SET hidden = TRUE WHERE account_id = account_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Function to unhide an account (and optionally its transactions)
CREATE OR REPLACE FUNCTION unhide_account(account_id UUID, unhide_transactions BOOLEAN DEFAULT TRUE)
RETURNS VOID AS $$
BEGIN
    UPDATE public.plaid_accounts SET hidden = FALSE WHERE id = account_id;

    IF unhide_transactions THEN
        UPDATE public.plaid_transactions SET hidden = FALSE WHERE account_id = account_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Function to mark user for deletion (marks all their data as deleted)
CREATE OR REPLACE FUNCTION mark_user_for_deletion(user_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Mark profile as deleted
    UPDATE public.profiles SET deleted = TRUE WHERE id = user_id;

    -- Mark all user's accounts as deleted
    UPDATE public.plaid_accounts SET deleted = TRUE WHERE user_id = user_id;

    -- Mark all user's transactions as deleted
    UPDATE public.plaid_transactions SET deleted = TRUE WHERE user_id = user_id;

    -- Mark all user's items as deleted
    UPDATE public.plaid_items SET deleted = TRUE WHERE user_id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Create a view for active (non-deleted, non-hidden) accounts
CREATE VIEW active_accounts
WITH (security_invoker=on) AS
SELECT * FROM plaid_accounts
WHERE deleted = FALSE AND hidden = FALSE;

-- Create a view for active (non-deleted, non-hidden) transactions
CREATE VIEW active_transactions
WITH (security_invoker=on) AS
SELECT * FROM plaid_transactions
WHERE deleted = FALSE AND hidden = FALSE;

-- Create a view for active (non-deleted) items
CREATE VIEW active_items
WITH (security_invoker=on) AS
SELECT * FROM plaid_items
WHERE deleted = FALSE;

-- Grant permissions on the new views
GRANT SELECT ON active_accounts TO authenticated;
GRANT SELECT ON active_transactions TO authenticated;
GRANT SELECT ON active_items TO authenticated;

-- Note: Views inherit RLS policies from their underlying tables automatically

-- Comments for documentation
COMMENT ON COLUMN plaid_accounts.hidden IS 'Hide account from UI without deleting data';
COMMENT ON COLUMN plaid_accounts.deleted IS 'Mark account for deletion by cleanup job';
COMMENT ON COLUMN plaid_accounts.deleted_at IS 'Timestamp when account was marked for deletion';

COMMENT ON COLUMN plaid_transactions.hidden IS 'Hide transaction from UI without deleting data';
COMMENT ON COLUMN plaid_transactions.deleted IS 'Mark transaction for deletion by cleanup job';
COMMENT ON COLUMN plaid_transactions.deleted_at IS 'Timestamp when transaction was marked for deletion';

COMMENT ON COLUMN plaid_items.deleted IS 'Mark item for deletion by cleanup job';
COMMENT ON COLUMN plaid_items.deleted_at IS 'Timestamp when item was marked for deletion';

COMMENT ON COLUMN profiles.deleted IS 'Mark profile for deletion by cleanup job';
COMMENT ON COLUMN profiles.deleted_at IS 'Timestamp when profile was marked for deletion';

COMMENT ON FUNCTION hide_account(UUID, BOOLEAN) IS 'Hide account and optionally its transactions from UI';
COMMENT ON FUNCTION unhide_account(UUID, BOOLEAN) IS 'Unhide account and optionally its transactions in UI';
COMMENT ON FUNCTION mark_user_for_deletion(UUID) IS 'Mark user and all their data for deletion by cleanup job';