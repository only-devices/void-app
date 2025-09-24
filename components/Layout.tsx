'use client'

import React, { useState, useEffect } from 'react'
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
import { GuillocheBackground } from './GuillochePatterns'

interface LayoutProps {
  children: React.ReactNode
  user?: any
  userRole?: 'user' | 'admin'
}

export const Layout: React.FC<LayoutProps> = ({ children, user, userRole }) => {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [activeNav, setActiveNav] = useState('dashboard')
  const [currentPage, setCurrentPage] = useState('dashboard')


  // Theme persistence
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme')

    if (savedTheme === 'light') {
      setIsDarkMode(false)
      document.documentElement.classList.remove('dark')
    } else {
      // Default to dark mode (dark theme or no saved preference)
      setIsDarkMode(true)
      document.documentElement.classList.add('dark')
    }
  }, [])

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
    const { createClient } = await import('../utils/supabase/client')
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  const handleNavClick = (navId: string) => {
    setActiveNav(navId)
    setCurrentPage(navId)
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'accounts', label: 'Accounts', icon: CreditCard },
    { id: 'transactions', label: 'Transactions', icon: TrendingUp },
    ...(userRole === 'admin' ? [{ id: 'admin', label: 'Admin Panel', icon: Shield }] : [])
  ]


  // Render different content based on current page
  const renderPageContent = () => {
    switch (currentPage) {
      case 'accounts':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Your Accounts</h1>
            <div style={{
              background: isDarkMode ? '#3F0648' : 'white',
              borderRadius: '12px',
              padding: '36px 24px',
              boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
              border: isDarkMode ? '1px solid #8E28A3' : '1px solid #e5e7eb',
              textAlign: 'center'
            }}>
              <CreditCard size={48} color="#A3A3FF" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Accounts Page</h3>
              <p style={{ color: isDarkMode ? '#d1d5db' : '#64748b', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Connect and manage your bank accounts here.</p>
            </div>
          </div>
        )
      case 'transactions':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Transactions</h1>
            <div style={{
              background: isDarkMode ? '#3F0648' : 'white',
              borderRadius: '12px',
              padding: '36px 24px',
              boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
              border: isDarkMode ? '1px solid #8E28A3' : '1px solid #e5e7eb',
              textAlign: 'center'
            }}>
              <TrendingUp size={48} color="#51D2FB" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Transactions Page</h3>
              <p style={{ color: isDarkMode ? '#d1d5db' : '#64748b', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>View and categorize your transactions here.</p>
            </div>
          </div>
        )
      case 'settings':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Settings</h1>
            <div style={{
              background: isDarkMode ? '#3F0648' : 'white',
              borderRadius: '12px',
              padding: '36px 24px',
              boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
              border: isDarkMode ? '1px solid #8E28A3' : '1px solid #e5e7eb',
              textAlign: 'center'
            }}>
              <Settings size={48} color="#42F0CD" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Transactions Page</h3>
              <p style={{ color: isDarkMode ? '#d1d5db' : '#64748b', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Manage your account preferences here.</p>
            </div>
          </div>
        )
      case 'admin':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Admin Panel</h1>
            <div style={{
              background: isDarkMode ? '#3F0648' : 'white',
              borderRadius: '12px',
              padding: '36px 24px',
              boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
              border: isDarkMode ? '1px solid #8E28A3' : '1px solid #e5e7eb',
              textAlign: 'center'
            }}>
              <Shield size={48} color="#EE99FF" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Admin Panel</h3>
              <p style={{ color: isDarkMode ? '#d1d5db' : '#64748b', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Manage users and system settings here.</p>
            </div>
          </div>
        )
      default:
        return children
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', position: 'relative' }}>
      {/* Guilloche Background */}
      <GuillocheBackground variant="primary" opacity={0.03} />

      {/* Left Navigation - Using inline styles to ensure it works */}
      <div 
        className={`sidebar ${isDarkMode ? 'dark' : ''}`}
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          height: '100vh',
          width: '80px',
          background: isDarkMode ? 'rgba(43, 43, 130, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderRight: `1px solid ${isDarkMode ? '#4444a7' : '#e5e7eb'}`,
          backdropFilter: 'blur(12px)',
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Logo */}
        <div style={{ 
          padding: '16px', 
          borderBottom: `1px solid ${isDarkMode ? '#4444a7' : '#e5e7eb'}` 
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            background: isDarkMode ? '#5e5ed9' : '#f5f5ff',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            fontWeight: 'bold',
            color: isDarkMode ? '#f5f5ff' : '#4444a7'
          }}>
            $
          </div>
        </div>

        {/* Navigation Items */}
        <div style={{ flex: 1, padding: '16px 8px' }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              style={{
                width: '100%',
                padding: '12px',
                marginBottom: '8px',
                borderRadius: '8px',
                border: 'none',
                background: activeNav === item.id 
                  ? (isDarkMode ? '#5e5ed9' : '#f5f5ff')
                  : 'transparent',
                color: activeNav === item.id
                  ? (isDarkMode ? '#f5f5ff' : '#4444a7')
                  : (isDarkMode ? '#e6e6ff' : '#6b7280'),
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => {
                if (activeNav !== item.id) {
                  e.currentTarget.style.background = isDarkMode ? '#4444a7' : '#f9fafb'
                }
              }}
              onMouseLeave={(e) => {
                if (activeNav !== item.id) {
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
          padding: '8px', 
          borderTop: `1px solid ${isDarkMode ? '#4444a7' : '#e5e7eb'}` 
        }}>
          <button
            onClick={() => setIsProfileModalOpen(true)}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '8px',
              border: 'none',
              background: 'transparent',
              color: isDarkMode ? '#e6e6ff' : '#6b7280',
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = isDarkMode ? '#4444a7' : '#f9fafb'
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
            maxWidth: '384px',
            margin: '0 16px',
            borderRadius: '16px',
            padding: '24px',
            background: isDarkMode ? '#2b2b82' : '#ffffff',
            border: `1px solid ${isDarkMode ? '#4444a7' : '#f5f5ff'}`,
            boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)'
          }}>
            {/* Header */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              marginBottom: '24px' 
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: isDarkMode ? '#ffffff' : '#1f2937',
                margin: 0,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>Profile</h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                style={{
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: isDarkMode ? '#e6e6ff' : '#6b7280',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* User Info */}
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: isDarkMode ? '#5e5ed9' : '#f5f5ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <User size={20} color={isDarkMode ? '#f5f5ff' : '#4444a7'} />
                </div>
                <div>
                  <p style={{
                    fontWeight: '500',
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                    margin: 0,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>{user?.email}</p>
                  <p style={{
                    fontSize: '14px',
                    color: isDarkMode ? '#e6e6ff' : '#6b7280',
                    margin: 0,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {userRole === 'admin' ? 'Administrator' : 'User'}
                  </p>
                </div>
              </div>
            </div>

            {/* Theme Toggle */}
            <div style={{ marginBottom: '24px' }}>
              <button
                onClick={toggleTheme}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: isDarkMode ? '#ffffff' : '#1f2937',
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isDarkMode ? '#4444a7' : '#f9fafb'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                  <span style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Theme</span>
                </div>
                <span style={{
                  fontSize: '14px',
                  color: isDarkMode ? '#e6e6ff' : '#6b7280',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {isDarkMode ? 'Dark' : 'Light'}
                </span>
              </button>
            </div>

            {/* Settings Link */}
            <div style={{ marginBottom: '24px' }}>
              <button
                onClick={() => {
                  handleNavClick('settings')
                  setIsProfileModalOpen(false)
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: isDarkMode ? '#ffffff' : '#1f2937',
                  cursor: 'pointer',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isDarkMode ? '#4444a7' : '#f9fafb'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Settings size={20} />
                  <span style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Settings</span>
                </div>
              </button>
            </div>

            {/* Sign Out */}
            <button
              onClick={handleSignOut}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px',
                borderRadius: '8px',
                border: isDarkMode ? 'none' : '1px solid #fecaca',
                background: isDarkMode ? '#dc2626' : '#fef2f2',
                color: isDarkMode ? '#ffffff' : '#b91c1c',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = isDarkMode ? '#b91c1c' : '#fee2e2'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = isDarkMode ? '#dc2626' : '#fef2f2'
              }}
            >
              <LogOut size={16} />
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
            ? '#1c1c69' 
            : 'linear-gradient(135deg, #f5f5ff 0%, #e5fcff 100%)',
          color: isDarkMode ? '#ffffff' : '#1f2937',
          width: 'calc(100% - 80px)'
        }}
      >
        {renderPageContent()}
      </div>
    </div>
  )
}