-- Create plaid_institutions table to store institution metadata
CREATE TABLE plaid_institutions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    institution_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    url TEXT,
    logo TEXT,
    primary_color TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_plaid_institutions_institution_id ON plaid_institutions(institution_id);

-- Add updated_at trigger
CREATE TRIGGER update_plaid_institutions_updated_at
    BEFORE UPDATE ON plaid_institutions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to upsert institution data
CREATE OR REPLACE FUNCTION upsert_plaid_institution(
    p_institution_id TEXT,
    p_name TEXT,
    p_url TEXT DEFAULT NULL,
    p_logo TEXT DEFAULT NULL,
    p_primary_color TEXT DEFAULT NULL,
    p_metadata JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    institution_uuid UUID;
BEGIN
    INSERT INTO public.plaid_institutions (
        institution_id,
        name,
        url,
        logo,
        primary_color,
        metadata
    ) VALUES (
        p_institution_id,
        p_name,
        p_url,
        p_logo,
        p_primary_color,
        p_metadata
    )
    ON CONFLICT (institution_id) DO UPDATE SET
        name = EXCLUDED.name,
        url = EXCLUDED.url,
        logo = EXCLUDED.logo,
        primary_color = EXCLUDED.primary_color,
        metadata = EXCLUDED.metadata,
        updated_at = TIMEZONE('utc'::text, NOW())
    RETURNING id INTO institution_uuid;

    RETURN institution_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Add foreign key constraints to link existing tables to institutions
-- Note: We'll make these nullable initially since existing records won't have institution references
ALTER TABLE plaid_accounts ADD COLUMN institution_uuid UUID REFERENCES plaid_institutions(id);
ALTER TABLE plaid_items ADD COLUMN institution_uuid UUID REFERENCES plaid_institutions(id);

-- Create indexes for the new foreign keys
CREATE INDEX idx_plaid_accounts_institution_uuid ON plaid_accounts(institution_uuid);
CREATE INDEX idx_plaid_items_institution_uuid ON plaid_items(institution_uuid);

-- Enable RLS on the institutions table
ALTER TABLE plaid_institutions ENABLE ROW LEVEL SECURITY;

-- RLS policies for plaid_institutions
-- All authenticated users can read institution data (it's public information)
CREATE POLICY "Authenticated users can view institutions" ON plaid_institutions
    FOR SELECT USING (auth.role() = 'authenticated');

-- Only the system can insert/update institution data (via the upsert function)
-- No direct INSERT/UPDATE/DELETE policies - these should go through the upsert function

-- Create a view to easily get accounts with their institution data
CREATE VIEW accounts_with_institutions
WITH (security_invoker=on) AS
SELECT
    a.*,
    i.name as institution_display_name,
    i.url as institution_url,
    i.logo as institution_logo,
    i.primary_color as institution_primary_color
FROM plaid_accounts a
LEFT JOIN plaid_institutions i ON a.institution_uuid = i.id;

-- Create a view to easily get items with their institution data
CREATE VIEW items_with_institutions
WITH (security_invoker=on) AS
SELECT
    it.*,
    i.name as institution_display_name,
    i.url as institution_url,
    i.logo as institution_logo,
    i.primary_color as institution_primary_color
FROM plaid_items it
LEFT JOIN plaid_institutions i ON it.institution_uuid = i.id;

-- Grant permissions on the new views and function
GRANT SELECT ON plaid_institutions TO authenticated;
GRANT SELECT ON accounts_with_institutions TO authenticated;
GRANT SELECT ON items_with_institutions TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_plaid_institution TO authenticated;

-- Comments for documentation
COMMENT ON TABLE plaid_institutions IS 'Store Plaid institution metadata including logos and branding';
COMMENT ON COLUMN plaid_institutions.institution_id IS 'Plaid institution ID';
COMMENT ON COLUMN plaid_institutions.url IS 'Institution website URL';
COMMENT ON COLUMN plaid_institutions.logo IS 'Institution logo URL or base64 data';
COMMENT ON COLUMN plaid_institutions.primary_color IS 'Institution primary brand color';
COMMENT ON COLUMN plaid_institutions.metadata IS 'Additional institution metadata from Plaid API';
COMMENT ON FUNCTION upsert_plaid_institution IS 'Insert or update institution data from Plaid API responses';