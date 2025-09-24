-- Add new columns to profiles table for link token configuration and contact information

-- Add link_token_create_config column for JSON configuration overrides
ALTER TABLE profiles
ADD COLUMN link_token_create_config JSONB DEFAULT NULL;

-- Add address columns
ALTER TABLE profiles
ADD COLUMN address_street TEXT DEFAULT NULL,
ADD COLUMN address_street2 TEXT DEFAULT NULL,
ADD COLUMN address_city TEXT DEFAULT NULL,
ADD COLUMN address_region TEXT DEFAULT NULL,
ADD COLUMN address_postal_code TEXT DEFAULT NULL,
ADD COLUMN address_country TEXT DEFAULT NULL;

-- Add phone number column
ALTER TABLE profiles
ADD COLUMN phone_number TEXT DEFAULT NULL;

-- Add link customization columns
ALTER TABLE profiles
ADD COLUMN link_customization_name TEXT DEFAULT NULL,
ADD COLUMN layer_template_id TEXT DEFAULT NULL;

-- Add comments for documentation
COMMENT ON COLUMN profiles.link_token_create_config IS 'JSON configuration to override default Plaid link token creation parameters';
COMMENT ON COLUMN profiles.address_street IS 'Street address line 1';
COMMENT ON COLUMN profiles.address_street2 IS 'Street address line 2 (optional)';
COMMENT ON COLUMN profiles.address_city IS 'City';
COMMENT ON COLUMN profiles.address_region IS 'State/Province/Region';
COMMENT ON COLUMN profiles.address_postal_code IS 'ZIP/Postal code';
COMMENT ON COLUMN profiles.address_country IS 'Country code (e.g., US, CA)';
COMMENT ON COLUMN profiles.phone_number IS 'Phone number in international format';
COMMENT ON COLUMN profiles.link_customization_name IS 'Custom name for Plaid Link customization';
COMMENT ON COLUMN profiles.layer_template_id IS 'Layer template ID for UI customization';

-- Create helper function to get user address as JSON object
CREATE OR REPLACE FUNCTION get_user_address(user_profile profiles)
RETURNS JSONB AS $$
BEGIN
    IF user_profile.address_street IS NULL THEN
        RETURN NULL;
    END IF;

    RETURN jsonb_build_object(
        'street', COALESCE(user_profile.address_street, ''),
        'street2', COALESCE(user_profile.address_street2, ''),
        'city', COALESCE(user_profile.address_city, ''),
        'region', COALESCE(user_profile.address_region, ''),
        'postal_code', COALESCE(user_profile.address_postal_code, ''),
        'country', COALESCE(user_profile.address_country, '')
    );
END;
$$ LANGUAGE plpgsql STABLE;