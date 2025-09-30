'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Home,
  CreditCard,
  TrendingUp,
  Settings,
  Shield,
  User,
  Moon,
  Sun,
  LogOut,
  X
} from 'lucide-react'
import { useColors } from '../hooks/useColors'
import { useRouter, usePathname } from 'next/navigation'

interface LayoutProps {
  children: React.ReactNode
  user?: any
  userRole?: 'user' | 'admin'
}

export const Layout: React.FC<LayoutProps> = ({ children, user, userRole }) => {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isHydrated, setIsHydrated] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  
  const colorSystem = useColors(isDarkMode)
  const router = useRouter()
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)

  // Theme persistence - handle hydration mismatch
  useEffect(() => {
    setIsHydrated(true)
    const savedTheme = localStorage.getItem('theme')

    if (savedTheme === 'light') {
      setIsDarkMode(false)
      document.documentElement.classList.remove('dark')
    } else {
      setIsDarkMode(true)
      document.documentElement.classList.add('dark')
    }
  }, [])

  // Handle route changes - no loading state for snappier navigation
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname
    }
  }, [pathname])

  const toggleTheme = () => {
    const newTheme = !isDarkMode
    setIsDarkMode(newTheme)
    localStorage.setItem('theme', newTheme ? 'dark' : 'light')
    
    if (newTheme) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  const handleSignOut = async () => {
    try {
      // Clear PlaidLink state before signing out
      if (typeof window !== 'undefined') {
        try {
          if ((window as any).clearPlaidLinkState) {
            (window as any).clearPlaidLinkState()
          }
          if ((window as any).clearGlobalPlaidState) {
            (window as any).clearGlobalPlaidState()
          }
        } catch (error) {
          console.warn('Error clearing PlaidLink state:', error)
        }
      }

      const { createClient } = await import('../utils/supabase/client')
      const supabase = createClient()

      const { error } = await supabase.auth.signOut()
      if (error) {
        console.error('Sign out error:', error)
      }

      // Redirect to home page after sign out
      router.push('/')
    } catch (error) {
      console.error('Sign out process failed:', error)
      router.push('/')
    }
  }

  const handleNavClick = (path: string) => {
    router.push(path)
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/dashboard' },
    { id: 'accounts', label: 'Accounts', icon: CreditCard, path: '/accounts' },
    { id: 'transactions', label: 'Transactions', icon: TrendingUp, path: '/transactions' },
    ...(userRole === 'admin' ? [{ id: 'admin', label: 'Admin Panel', icon: Shield, path: '/settings/admin' }] : [])
  ]

  const getActiveNav = () => {
    if (pathname === '/dashboard') return 'dashboard'
    if (pathname === '/accounts') return 'accounts'
    if (pathname === '/transactions') return 'transactions'
    if (pathname === '/settings') return 'settings'
    if (pathname === '/settings/admin') return 'admin'
    return 'dashboard'
  }

  // Prevent hydration mismatch by showing consistent state until hydrated
  if (!isHydrated) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', position: 'relative' }}>
        <div
          className="sidebar dark"
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            height: '100vh',
            width: '80px',
            background: 'rgba(43, 43, 130, 0.95)',
            borderRight: '1px solid #4444a7',
            backdropFilter: 'blur(12px)',
            zIndex: 30,
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div style={{
            padding: '16px',
            borderBottom: '1px solid #4444a7'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#ffffff',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>D</span>
            </div>
          </div>
        </div>
        <div style={{
          marginLeft: '80px',
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0f172a'
        }}>
          <div style={{ color: '#bebebeff', fontSize: '14px' }}>Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', position: 'relative' }}>

      {/* Left Navigation */}
      <div
        className={`sidebar ${isDarkMode ? 'dark' : ''}`}
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          height: '100vh',
          width: '80px',
          background: 'black',
          backdropFilter: 'blur(12px)',
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Logo */}
        <div style={{
          padding: '0px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <img src="/logos/app/void_vortex_black_full.png" />
          </div>
        </div>

        {/* Navigation Items */}
        <div style={{ flex: 1, padding: '16px 8px' }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.path)}
              style={{
                width: '100%',
                padding: '12px',
                marginBottom: '8px',
                borderRadius: '8px',
                background: getActiveNav() === item.id
                  ? colorSystem.accentMint
                  : 'transparent',
                color: getActiveNav() === item.id
                  ? colorSystem.colors.white
                  : colorSystem.navigation.text,
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                border: 'none'
              }}
              onMouseEnter={(e) => {
                if (getActiveNav() !== item.id) {
                  e.currentTarget.style.background = colorSystem.accentMintLight
                }
              }}
              onMouseLeave={(e) => {
                if (getActiveNav() !== item.id) {
                  e.currentTarget.style.background = 'transparent'
                }
              }}
            >
              <item.icon size={20} />
            </button>
          ))}
        </div>

        {/* Profile Button */}
        <div style={{
          padding: '8px'
        }}>
          <button
            onClick={() => setIsProfileModalOpen(true)}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              border: 'none',
              background: 'transparent',
              color: colorSystem.navigation.text,
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = colorSystem.accentMintLight
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
            }}
          >
            <User size={20} />
          </button>
        </div>
      </div>

      {/* Profile Modal */}
      {isProfileModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {/* Backdrop */}
          <div 
            onClick={() => setIsProfileModalOpen(false)}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.3)',
              backdropFilter: 'blur(4px)'
            }}
          />
          
          {/* Modal */}
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '420px',
            margin: '0 16px',
            borderRadius: '20px',
            padding: '32px',
            background: colorSystem.surface,
            border: `3px solid ${colorSystem.border}`,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '32px',
              paddingBottom: '16px',
              borderBottom: `2px solid ${colorSystem.border}`
            }}>
              <h3 style={{
                fontSize: '24px',
                fontWeight: '700',
                color: colorSystem.textPrimary,
                margin: 0,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>Profile</h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: `2px solid ${colorSystem.border}`,
                  background: colorSystem.surface,
                  color: colorSystem.textSecondary,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isDarkMode ? '#4b5563' : '#f3f4f6'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = colorSystem.surface
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* User Info */}
            <div style={{
              marginBottom: '28px',
              padding: '20px',
              backgroundColor: isDarkMode ? '#374151' : '#f8fafc',
              borderRadius: '12px',
              border: `2px solid ${colorSystem.border}`
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: colorSystem.accentMint,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <User size={28} color={colorSystem.colors.white} />
                </div>
                <div>
                  <p style={{
                    fontWeight: '600',
                    fontSize: '18px',
                    color: colorSystem.textPrimary,
                    margin: '0 0 4px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>{user?.email}</p>
                  <div style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    backgroundColor: userRole === 'admin' ? colorSystem.accentGold : colorSystem.accentMintLight,
                    color: colorSystem.colors.white,
                    fontSize: '12px',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {userRole === 'admin' ? 'Administrator' : 'User'}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons Section */}
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px',
                marginBottom: '16px',
                borderRadius: '10px',
                border: `2px solid ${colorSystem.border}`,
                background: colorSystem.surface,
                color: colorSystem.textPrimary,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontSize: '16px',
                fontWeight: '500'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = isDarkMode ? '#4b5563' : '#f3f4f6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = colorSystem.surface
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: isDarkMode ? colorSystem.accentMint : colorSystem.accentGold,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {isDarkMode ?  <Moon size={20} color={colorSystem.colors.white}/> : <Sun size={20} color={colorSystem.colors.white}/>}
                </div>
                <span style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Theme</span>
              </div>
              <span style={{
                fontSize: '14px',
                color: colorSystem.textSecondary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                padding: '6px 12px',
                backgroundColor: isDarkMode ? '#4b5563' : '#e5e7eb',
                borderRadius: '20px',
                fontWeight: '500'
              }}>
                {isDarkMode ? 'Dark' : 'Light'}
              </span>
            </button>

            {/* Settings Link */}
            <button
              onClick={() => {
                handleNavClick('/settings')
                setIsProfileModalOpen(false)
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                padding: '16px',
                marginBottom: '16px',
                borderRadius: '10px',
                border: `2px solid ${colorSystem.border}`,
                background: colorSystem.surface,
                color: colorSystem.textPrimary,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontSize: '16px',
                fontWeight: '500'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = isDarkMode ? '#4b5563' : '#f3f4f6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = colorSystem.surface
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: colorSystem.accentMint,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Settings size={20} color={colorSystem.colors.white} />
                </div>
                <span style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Settings</span>
              </div>
            </button>

            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                padding: '18px',
                borderRadius: '12px',
                border: `3px solid ${colorSystem.error.text}`,
                background: colorSystem.error.text,
                color: colorSystem.error.background,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontSize: '16px',
                fontWeight: '600'
              }}
            >
              <LogOut size={20} />
              <span style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`main-content ${isDarkMode ? 'dark' : ''}`}
        style={{
          marginLeft: '80px',
          minHeight: '100vh',
          background: isDarkMode
            ? '#00003eff'
            : 'linear-gradient(135deg, #f5f5ff 0%, #e5fcff 100%)',
          color: isDarkMode ? `${colorSystem.colors.white}` : '#1f2937',
          width: 'calc(100% - 80px)'
        }}
      >
        <div className="content-wrapper">
          {children}
        </div>
      </div>
    </div>
  )
}
