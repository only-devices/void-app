'use client'

import React, { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '../utils/supabase/client'
import { Layout } from './Layout'
import AuthSignIn from './AuthSignIn'
import { useColors } from '../hooks/useColors'
import { AuthProvider } from '../contexts/AuthContext'

interface LayoutWrapperProps {
  children: React.ReactNode
}

export default function LayoutWrapper({ children }: LayoutWrapperProps) {
  const [user, setUser] = useState<any>(null)
  const [userRole, setUserRole] = useState<'user' | 'admin'>('user')
  const [loading, setLoading] = useState(true)
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(true)
  
  const colorSystem = useColors(isDarkMode)
  const router = useRouter()
  const pathname = usePathname()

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
            // Set flag for login animation
            sessionStorage.setItem('showLoginAnimation', 'true')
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

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (!error && profile) {
        // Check if user is marked for deletion
        if (profile.deleted === true) {
          console.log('User account has been deleted - secondary safety check triggered')
          await supabase.auth.signOut()
          setUser(null)
          setUserRole('user')
          return
        }

        // User is valid and not deleted
        const mergedUser = { ...authUser, ...profile }
        setUser(mergedUser)
        setUserRole(profile.role || 'user')
        
        // Redirect to dashboard after successful login
        if (pathname === '/') {
          router.push('/dashboard')
        }
      } else {
        console.error('No profile found for user. Profile must be created by admin.')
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

  // Redirect logged-in users from root to dashboard
  useEffect(() => {
    if (user && pathname === '/') {
      router.push('/dashboard')
    }
  }, [user, pathname, router])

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
    // During initial session check, show a simple loading indicator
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
            width: '32px',
            height: '32px',
            border: '3px solid rgba(255,255,255,0.3)',
            borderTop: `3px solid ${colorSystem.colors.white}`,
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '16px'
          }} />
          <p style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>Loading...</p>
        </div>
      </div>
    )
  }

  // Show auth screen if not logged in
  if (!user) {
    return <AuthSignIn />
  }

  // Show layout with authenticated content
  return (
    <AuthProvider user={user} userRole={userRole}>
      <Layout user={user} userRole={userRole}>
        {children}
      </Layout>
    </AuthProvider>
  )
}
