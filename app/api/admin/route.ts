import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '../../../utils/supabase/server'
import { createAdminClient } from '../../../utils/supabase/admin'

// Helper function to verify admin access
async function verifyAdminAccess(userId: string) {
  const supabase = await createClient()
  
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single()

  if (error || !profile || profile.role !== 'admin') {
    return false
  }

  return true
}

// Create new user (Admin only)
export async function POST(request: NextRequest) {
  try {
    const { action, adminUserId, email, fullName, role, password } = await request.json()

    // Verify admin access
    const isAdmin = await verifyAdminAccess(adminUserId)
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    if (action === 'create_user') {
      const supabaseAdmin = createAdminClient()
      const supabase = await createClient()

      // Generate a temporary password if none provided
      const userPassword = password || `TempPass${Math.random().toString(36).slice(-8)}!`

      // Create auth user using admin client
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: userPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: role,
        }
      })

      if (authError) {
        return NextResponse.json({ error: authError.message }, { status: 400 })
      }

      // Create profile
      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: authData.user.id,
            email,
            full_name: fullName,
            role: role || 'user',
          })

        if (profileError) {
          // Clean up auth user if profile creation fails
          await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
          return NextResponse.json({ error: 'Failed to create user profile' }, { status: 500 })
        }

        return NextResponse.json({ 
          success: true, 
          user: {
            id: authData.user.id,
            email,
            full_name: fullName,
            role: role || 'user',
          },
          temporary_password: userPassword
        }, { status: 201 })
      }
    }

    if (action === 'update_user_role') {
      const { targetUserId, newRole } = await request.json()
      
      const supabase = await createClient()

      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', targetUserId)

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ success: true }, { status: 200 })
    }

    if (action === 'delete_user') {
      const { targetUserId } = await request.json()
      
      const supabaseAdmin = createAdminClient()

      // Delete from auth (this will cascade to profile due to foreign key)
      const { error } = await supabaseAdmin.auth.admin.deleteUser(targetUserId)

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ success: true }, { status: 200 })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Admin API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Get all users (Admin only)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const adminUserId = searchParams.get('admin_user_id')

    if (!adminUserId) {
      return NextResponse.json({ error: 'Admin user ID required' }, { status: 400 })
    }

    // Verify admin access
    const isAdmin = await verifyAdminAccess(adminUserId)
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const supabase = await createClient()
    
    const { data: users, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ users }, { status: 200 })
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}