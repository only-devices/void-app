'use client'

import { useEffect, useState } from 'react'
import { createClient } from '../utils/supabase/client'
import Dashboard from './DashboardContent'
import AuthSignIn from './AuthSignIn'
import { useColors } from '../hooks/useColors'

export default function App() {
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState<'user' | 'admin'>('user')
  const [loading, setLoading] = useState(true)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(true)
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
          setLoading(false)
        }

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' && session?.user) {
            setIsLoggingIn(true)
            await fetchUserProfile(session.user)
          } else if (event === 'SIGNED_OUT') {
            setUser(null)
            setUserRole('user')
            setLoading(false)
            setIsLoggingIn(false)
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

      // Simple GET request to fetch existing profile by ID
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (!error && profile) {
        // Check if user is marked for deletion (secondary safety check)
        if (profile.deleted === true) {
          console.log('User account has been deleted - secondary safety check triggered')

          // Sign out the user immediately (but quietly, without setting error state
          // since the primary check should have handled this in the sign-in flow)
          await supabase.auth.signOut()

          setUser(null)
          setUserRole('user')
          return
        }

        // User is valid and not deleted
        const mergedUser = { ...authUser, ...profile }
        setUser(mergedUser)
        setUserRole(profile.role || 'user')
      } else {
        console.error('No profile found for user. Profile must be created by admin.')
        // Don't set user if no profile exists - they shouldn't be able to access the app
        setUser(null)
        setUserRole('user')
      }
    } catch (error) {
      console.error('Error in fetchUserProfile:', error)
    } finally {
      setLoading(false)
      setIsLoggingIn(false)
    }
  }

  if (loading) {
    // Only show the animated loading screen during actual login
    if (isLoggingIn) {
      return (
        <div style={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #1c1c69 0%, #2b2b82 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: `${colorSystem.colors.white}`
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              display: 'inline-block',
              width: '48px',
              height: '48px',
              border: '3px solid rgba(255,255,255,0.3)',
              borderTop: `3px solid ${colorSystem.colors.white}`,
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              marginBottom: '16px'
            }} />
            <p style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>Logging you in...</p>
          </div>
        </div>
      )
    }
    // During initial session check, return null to prevent flash
    return null
  }

  if (!user) {
    return <AuthSignIn />
  }

  return <Dashboard user={user} userRole={userRole} />
}