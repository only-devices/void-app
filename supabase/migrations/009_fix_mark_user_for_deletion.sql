-- Fix ambiguous column reference in mark_user_for_deletion function
-- The issue is WHERE user_id = user_id is ambiguous (parameter vs column)

CREATE OR REPLACE FUNCTION mark_user_for_deletion(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Mark profile as deleted
    UPDATE public.profiles SET deleted = TRUE WHERE id = p_user_id;

    -- Mark all user's accounts as deleted
    UPDATE public.plaid_accounts SET deleted = TRUE WHERE user_id = p_user_id;

    -- Mark all user's transactions as deleted
    UPDATE public.plaid_transactions SET deleted = TRUE WHERE user_id = p_user_id;

    -- Mark all user's items as deleted
    UPDATE public.plaid_items SET deleted = TRUE WHERE user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

COMMENT ON FUNCTION mark_user_for_deletion(UUID) IS 'Mark user and all their data for deletion by cleanup job (fixed ambiguous column reference)';