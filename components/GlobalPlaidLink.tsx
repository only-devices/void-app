'use client'

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import PlaidLink from './PlaidLink'
import { createClient } from '../utils/supabase/client'

interface GlobalPlaidLinkContextType {
  openPlaidLink: (() => void) | null
}

const GlobalPlaidLinkContext = createContext<GlobalPlaidLinkContextType>({
  openPlaidLink: null
})

export const useGlobalPlaidLink = () => useContext(GlobalPlaidLinkContext)

interface GlobalPlaidLinkProviderProps {
  children: React.ReactNode
}

export function GlobalPlaidLinkProvider({ children }: GlobalPlaidLinkProviderProps) {
  const [openPlaidLink, setOpenPlaidLink] = useState<(() => void) | null>(null)
  const [user, setUser] = useState<any>(null)

  console.log('🌍 GlobalPlaidLinkProvider render:', {
    hasUser: !!user,
    userId: user?.id,
    hasOpenFunction: !!openPlaidLink
  })

  // Listen for authentication state changes
  useEffect(() => {
    const supabase = createClient()

    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          console.log('🌍 GlobalPlaidLink: Initial session detected, initializing for user:', session.user.id)
          setUser(session.user)
        } else {
          console.log('🌍 GlobalPlaidLink: No initial session found')
          setUser(null)
          setOpenPlaidLink(null)
        }
      } catch (error) {
        console.error('Error getting initial session:', error)
      }
    }

    // Listen for auth state changes (sign in/out)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('🌍 GlobalPlaidLink: Auth state changed:', event, session?.user?.id)

      if (event === 'SIGNED_IN' && session?.user) {
        console.log('🌍 GlobalPlaidLink: User signed in, initializing PlaidLink for:', session.user.id)
        setUser(session.user)
      } else if (event === 'SIGNED_OUT') {
        console.log('🌍 GlobalPlaidLink: User signed out, clearing PlaidLink state')
        setUser(null)
        setOpenPlaidLink(null)

        // Clear token storage as well
        if (typeof window !== 'undefined' && (window as any).clearPlaidLinkState) {
          (window as any).clearPlaidLinkState()
        }
      }
    })

    getInitialSession()

    return () => {
      console.log('🌍 GlobalPlaidLink: Cleaning up auth listener')
      subscription.unsubscribe()
    }
  }, [])

  const handlePlaidLinkReady = useCallback((openFunc: () => void) => {
    console.log('🚀 Global PlaidLink ready, open function available')
    setOpenPlaidLink(() => openFunc)
  }, [])

  const handlePlaidSuccess = useCallback((item_id: string, accounts: number) => {
    console.log('Global PlaidLink success:', { item_id, accounts })
    // Trigger a dashboard refresh event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('refreshDashboard'))
    }
    // Note: Layer token regeneration after SUCCESS is handled within PlaidLink component itself
  }, [])

  const handlePlaidExit = useCallback(() => {
    console.log('Global PlaidLink exit')
  }, [])

  // Cleanup function for sign out
  const clearGlobalPlaidState = useCallback(() => {
    console.log('🧹 Clearing global PlaidLink state for sign out...')
    setOpenPlaidLink(null)
    setUser(null)
    console.log('✅ Global PlaidLink state cleared')
  }, [])

  // Expose cleanup function globally for sign out
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).clearGlobalPlaidState = clearGlobalPlaidState
    }
  }, [clearGlobalPlaidState])

  return (
    <GlobalPlaidLinkContext.Provider value={{ openPlaidLink }}>
      {/* Persistent PlaidLink that stays mounted across all navigation */}
      {user && (
        <div style={{ position: 'fixed', left: '-9999px', top: '-9999px', visibility: 'hidden', zIndex: -1 }}>
          <PlaidLink
            key={`global-plaid-${user.id}`} // Force re-mount for each user
            userId={user.id}
            onSuccess={handlePlaidSuccess}
            onExit={handlePlaidExit}
            autoCreateToken={true}
            onReady={handlePlaidLinkReady}
            renderButton={false}
          />
        </div>
      )}

      {children}
    </GlobalPlaidLinkContext.Provider>
  )
}

// Component to render the persistent PlaidLink in Layout
export function PersistentPlaidLink() {
  return null // The actual PlaidLink is rendered by the Provider
}