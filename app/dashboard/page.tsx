'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../utils/supabase/client'
import Dashboard from '../../components/DashboardContent'
import { useColors } from '../../hooks/useColors'

export default function DashboardPage() {
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState<'user' | 'admin'>('user')
  const [loading, setLoading] = useState(true)
  const [isDarkMode, setIsDarkMode] = useState(true)
  const router = useRouter()
  const colorSystem = useColors(isDarkMode)

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const supabase = createClient()

        // Get initial session
        const { data: { session } } = await supabase.auth.getSession()

        if (session?.user) {
          await fetchUserProfile(session.user)
        } else {
          // No session - redirect to home page
          router.replace('/')
          return
        }

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' && session?.user) {
            await fetchUserProfile(session.user)
          } else if (event === 'SIGNED_OUT') {
            // User signed out - redirect to home
            router.replace('/')
          }
        })

        return () => subscription.unsubscribe()
      } catch (error) {
        console.error('Auth initialization error:', error)
        setLoading(false)
      }
    }

    initializeAuth()
  }, [])

  const fetchUserProfile = async (authUser: any) => {
    try {
      const supabase = createClient()

      // Fetch profile and check for deletion status
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (error) {
        // Check if the error is "no profile found"
        if (error.code === 'PGRST116') {
          console.log('No profile found for user. Profile must be created by admin.')
        } else {
          console.error('Error fetching user profile:', error)
        }
        // Sign out user and redirect to home for any profile errors
        await supabase.auth.signOut()
        router.replace('/')
        return
      }

      // Check if user is marked for deletion
      if (profile?.deleted === true) {
        console.log('User account has been deleted - redirecting to home')
        // Sign out the user immediately
        await supabase.auth.signOut()
        router.replace('/')
        return
      }

      // User is valid and not deleted
      const mergedUser = { ...authUser, ...profile }
      setUser(mergedUser)
      setUserRole(profile.role || 'user')
    } catch (error) {
      console.error('Error in fetchUserProfile:', error)
      // Sign out and redirect on any unexpected errors
      const supabase = createClient()
      await supabase.auth.signOut()
      router.replace('/')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1c1c69 0%, #2b2b82 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'colorSystem.colors.white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            display: 'inline-block',
            width: '48px',
            height: '48px',
            border: '3px solid rgba(255,255,255,0.3)',
            borderTop: '3px solid colorSystem.colors.white',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '16px'
          }} />
          <p style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    // This should not happen as we redirect unauthenticated users
    // But just in case, show loading while redirect happens
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1c1c69 0%, #2b2b82 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'colorSystem.colors.white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>Redirecting...</p>
        </div>
      </div>
    )
  }

  return <Dashboard user={user} userRole={userRole} />
}