-- Migration to backfill existing accounts and items with institution data
-- This script will fetch institution data for existing records and link them properly

-- First, let's create a temporary function to backfill institution data
CREATE OR REPLACE FUNCTION backfill_institution_links()
RETURNS void AS $$
DECLARE
    item_record RECORD;
    account_record RECORD;
    institution_uuid_val UUID;
BEGIN
    -- Process all items that have institution_id but no institution_uuid
    FOR item_record IN
        SELECT DISTINCT institution_id, institution_name
        FROM plaid_items
        WHERE institution_id IS NOT NULL
        AND institution_id != ''
        AND institution_uuid IS NULL
    LOOP
        -- Try to find existing institution record
        SELECT id INTO institution_uuid_val
        FROM plaid_institutions
        WHERE institution_id = item_record.institution_id;

        -- If not found, create a basic institution record
        IF institution_uuid_val IS NULL THEN
            INSERT INTO plaid_institutions (
                institution_id,
                name,
                url,
                logo,
                primary_color,
                metadata
            ) VALUES (
                item_record.institution_id,
                item_record.institution_name,
                NULL,  -- Will be populated when we call Plaid API
                NULL,  -- Will be populated when we call Plaid API
                NULL,  -- Will be populated when we call Plaid API
                NULL   -- Will be populated when we call Plaid API
            )
            RETURNING id INTO institution_uuid_val;
        END IF;

        -- Update all items with this institution_id
        UPDATE plaid_items
        SET institution_uuid = institution_uuid_val
        WHERE institution_id = item_record.institution_id
        AND institution_uuid IS NULL;

        -- Update all accounts with this institution_id
        UPDATE plaid_accounts
        SET institution_uuid = institution_uuid_val
        WHERE institution_id = item_record.institution_id
        AND institution_uuid IS NULL;
    END LOOP;

    -- Log completion
    RAISE NOTICE 'Institution backfill completed successfully';
END;
$$ LANGUAGE plpgsql;

-- Execute the backfill function
SELECT backfill_institution_links();

-- Drop the temporary function
DROP FUNCTION backfill_institution_links();

-- Add a note about updating institution details
COMMENT ON TABLE plaid_institutions IS 'Store Plaid institution metadata. Basic records created during backfill should be updated with full metadata via API calls.';