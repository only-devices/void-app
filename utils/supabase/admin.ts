import { createClient } from '@supabase/supabase-js'

// Admin client using the Secret API Key for elevated privileges
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY!

  if (!supabaseSecretKey) {
    throw new Error('SUPABASE_SECRET_KEY is required for admin operations')
  }

  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}