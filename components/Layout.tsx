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
  X,
  Eye,
  EyeOff,
  Calendar,
  RefreshCw,
  MoreHorizontal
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

  // Accounts management state
  const [accounts, setAccounts] = useState<any[]>([])
  const [institutions, setInstitutions] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<any>(null)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)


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

  // Listen for navigation events from dashboard
  useEffect(() => {
    const handleNavigateToAccounts = () => {
      handleNavClick('accounts')
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('navigateToAccounts', handleNavigateToAccounts)
      return () => {
        window.removeEventListener('navigateToAccounts', handleNavigateToAccounts)
      }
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
    if (navId === 'accounts') {
      fetchAccountsData()
    }
  }

  // Fetch accounts data and optionally refresh institution metadata
  const fetchAccountsData = async (refreshInstitutions = false) => {
    if (!user?.id) return

    try {
      setLoading(true)
      const { createClient } = await import('../utils/supabase/client')
      const supabase = createClient()

      // If refresh is requested, first update institution metadata from Plaid
      if (refreshInstitutions) {
        try {
          const response = await fetch('/api/plaid/refresh-institutions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            }
          })

          if (response.ok) {
            const result = await response.json()
            console.log('Institution refresh result:', result)
          }
        } catch (error) {
          console.error('Error refreshing institutions:', error)
        }
      }

      const { data: accountsData, error } = await supabase
        .from('accounts_with_institutions')
        .select('*')
        .eq('user_id', user.id)

      if (!error && accountsData) {
        setAccounts(accountsData)

        // Group accounts by institution
        const institutionsMap = new Map()
        accountsData.forEach(account => {
          const institutionKey = account.institution_id || 'unknown'
          if (!institutionsMap.has(institutionKey)) {
            institutionsMap.set(institutionKey, {
              id: institutionKey,
              name: account.institution_display_name || account.institution_name || 'Unknown Institution',
              logo: account.institution_logo,
              url: account.institution_url,
              primary_color: account.institution_primary_color,
              accounts: []
            })
          }
          institutionsMap.get(institutionKey).accounts.push(account)
        })

        setInstitutions(Array.from(institutionsMap.values()))
      }
    } catch (error) {
      console.error('Error fetching accounts:', error)
    } finally {
      setLoading(false)
    }
  }

  // Hide/show account
  const toggleAccountVisibility = async (accountId: string, currentHiddenState: boolean) => {
    try {
      const { createClient } = await import('../utils/supabase/client')
      const supabase = createClient()

      const { error } = await supabase
        .from('plaid_accounts')
        .update({ hidden: !currentHiddenState })
        .eq('id', accountId)

      if (!error) {
        // Refresh data
        fetchAccountsData()
        setIsAccountModalOpen(false)

        // Trigger refresh of dashboard data as well
        if (typeof window !== 'undefined') {
          const event = new CustomEvent('refreshDashboard')
          window.dispatchEvent(event)
        }
      }
    } catch (error) {
      console.error('Error toggling account visibility:', error)
    }
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null || amount === undefined) return '$--'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
              <h1 style={{
                fontSize: '28px',
                fontWeight: 'bold',
                margin: 0,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                color: isDarkMode ? '#ffffff' : '#111827'
              }}>
                Your Accounts
              </h1>
              <button
                onClick={() => fetchAccountsData(true)}
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: isDarkMode ? '#4b5563' : '#f3f4f6',
                  color: isDarkMode ? '#e5e7eb' : '#374151',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
              >
                <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                Refresh
              </button>
            </div>

            {loading ? (
              <div style={{
                textAlign: 'center',
                padding: '48px',
                background: isDarkMode ? '#374151' : 'white',
                borderRadius: '12px',
                boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
                border: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb'
              }}>
                <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '16px', color: isDarkMode ? '#9ca3af' : '#6b7280' }} />
                <p style={{
                  color: isDarkMode ? '#d1d5db' : '#6b7280',
                  fontSize: '16px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>Loading your accounts...</p>
              </div>
            ) : institutions.length === 0 ? (
              <div style={{
                background: isDarkMode ? '#374151' : 'white',
                borderRadius: '12px',
                padding: '48px 24px',
                boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
                border: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb',
                textAlign: 'center'
              }}>
                <CreditCard size={48} color={isDarkMode ? '#9ca3af' : '#6b7280'} style={{ margin: '0 auto 16px' }} />
                <h3 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: isDarkMode ? '#ffffff' : '#111827',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>No accounts connected</h3>
                <p style={{
                  color: isDarkMode ? '#d1d5db' : '#6b7280',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  Connect your bank accounts from the Dashboard to view them here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {institutions.map((institution) => (
                  <div key={institution.id} style={{
                    background: isDarkMode ? '#374151' : 'white',
                    borderRadius: '12px',
                    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
                    border: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb',
                    overflow: 'hidden'
                  }}>
                    {/* Institution Header */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '20px',
                      borderBottom: isDarkMode ? '1px solid #4b5563' : '1px solid #f3f4f6'
                    }}>
                      {institution.logo && (
                        <img
                          src={
                            institution.logo.startsWith('data:')
                              ? institution.logo
                              : `data:image/png;base64,${institution.logo}`
                          }
                          alt={`${institution.name} logo`}
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '8px',
                            objectFit: 'contain',
                            background: 'white',
                            padding: '6px'
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none'
                          }}
                        />
                      )}
                      <div style={{ flex: 1 }}>
                        <h3 style={{
                          fontSize: '18px',
                          fontWeight: '600',
                          margin: 0,
                          color: isDarkMode ? '#ffffff' : '#111827',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}>
                          {institution.name}
                        </h3>
                        <p style={{
                          fontSize: '14px',
                          color: isDarkMode ? '#9ca3af' : '#6b7280',
                          margin: '4px 0 0 0',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}>
                          {institution.accounts.length} account{institution.accounts.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>

                    {/* Accounts List */}
                    <div>
                      {institution.accounts.map((account, index) => (
                        <div
                          key={account.id}
                          onClick={() => {
                            setSelectedAccount(account)
                            setIsAccountModalOpen(true)
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '16px',
                            padding: '16px 20px',
                            borderBottom: index !== institution.accounts.length - 1
                              ? (isDarkMode ? '1px solid #4b5563' : '1px solid #f3f4f6')
                              : 'none',
                            cursor: 'pointer',
                            transition: 'background 0.2s',
                            background: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = isDarkMode ? '#4b5563' : '#f9fafb'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent'
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                              <h4 style={{
                                fontSize: '16px',
                                fontWeight: '600',
                                margin: 0,
                                color: isDarkMode ? '#ffffff' : '#111827',
                                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                              }}>
                                {account.account_name}
                              </h4>
                              <span style={{
                                fontSize: '12px',
                                padding: '2px 8px',
                                background: isDarkMode ? '#4b5563' : '#f1f5f9',
                                borderRadius: '12px',
                                color: isDarkMode ? '#d1d5db' : '#64748b',
                                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                              }}>
                                ****{account.mask}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                              <div>
                                <p style={{
                                  fontSize: '12px',
                                  color: isDarkMode ? '#9ca3af' : '#6b7280',
                                  margin: 0,
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>Available</p>
                                <p style={{
                                  fontSize: '16px',
                                  fontWeight: '600',
                                  margin: 0,
                                  color: isDarkMode ? '#10b981' : '#059669',
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>
                                  {formatCurrency(account.balance_available)}
                                </p>
                              </div>
                              <div>
                                <p style={{
                                  fontSize: '12px',
                                  color: isDarkMode ? '#9ca3af' : '#6b7280',
                                  margin: 0,
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>Current</p>
                                <p style={{
                                  fontSize: '16px',
                                  fontWeight: '600',
                                  margin: 0,
                                  color: isDarkMode ? '#3b82f6' : '#2563eb',
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>
                                  {formatCurrency(account.balance_current)}
                                </p>
                              </div>
                            </div>
                          </div>
                          <MoreHorizontal size={20} color={isDarkMode ? '#9ca3af' : '#6b7280'} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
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

      {/* Account Details Modal */}
      {isAccountModalOpen && selectedAccount && (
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
            onClick={() => setIsAccountModalOpen(false)}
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
            maxWidth: '500px',
            margin: '0 16px',
            borderRadius: '16px',
            padding: '24px',
            background: isDarkMode ? '#2b2b82' : '#ffffff',
            border: `1px solid ${isDarkMode ? '#4444a7' : '#f5f5ff'}`,
            boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px'
            }}>
              <h3 style={{
                fontSize: '20px',
                fontWeight: '600',
                color: isDarkMode ? '#ffffff' : '#1f2937',
                margin: 0,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>Account Details</h3>
              <button
                onClick={() => setIsAccountModalOpen(false)}
                style={{
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: isDarkMode ? '#e6e6ff' : '#6b7280',
                  cursor: 'pointer'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Account Info */}
            <div style={{ marginBottom: '32px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                {selectedAccount.institution_logo && (
                  <img
                    src={
                      selectedAccount.institution_logo.startsWith('data:')
                        ? selectedAccount.institution_logo
                        : `data:image/png;base64,${selectedAccount.institution_logo}`
                    }
                    alt={`${selectedAccount.institution_display_name || selectedAccount.institution_name} logo`}
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '8px',
                      objectFit: 'contain',
                      background: 'white',
                      padding: '6px'
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                )}
                <div>
                  <h4 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: 0,
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.account_name}
                  </h4>
                  <p style={{
                    fontSize: '14px',
                    color: isDarkMode ? '#e6e6ff' : '#6b7280',
                    margin: '4px 0 0 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.institution_display_name || selectedAccount.institution_name}
                  </p>
                </div>
              </div>

              {/* Account Details Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                marginBottom: '24px'
              }}>
                <div style={{
                  padding: '16px',
                  background: isDarkMode ? '#374151' : '#f8fafc',
                  borderRadius: '8px'
                }}>
                  <p style={{
                    fontSize: '12px',
                    color: isDarkMode ? '#9ca3af' : '#6b7280',
                    margin: '0 0 4px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Available Balance</p>
                  <p style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: 0,
                    color: isDarkMode ? '#10b981' : '#059669',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {formatCurrency(selectedAccount.balance_available)}
                  </p>
                </div>
                <div style={{
                  padding: '16px',
                  background: isDarkMode ? '#374151' : '#f8fafc',
                  borderRadius: '8px'
                }}>
                  <p style={{
                    fontSize: '12px',
                    color: isDarkMode ? '#9ca3af' : '#6b7280',
                    margin: '0 0 4px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Current Balance</p>
                  <p style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: 0,
                    color: isDarkMode ? '#3b82f6' : '#2563eb',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {formatCurrency(selectedAccount.balance_current)}
                  </p>
                </div>
              </div>

              {/* Additional Details */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb'
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: isDarkMode ? '#d1d5db' : '#6b7280',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Account Type</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.account_type} {selectedAccount.account_subtype && `• ${selectedAccount.account_subtype}`}
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb'
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: isDarkMode ? '#d1d5db' : '#6b7280',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Account Number</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    ****{selectedAccount.mask}
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb'
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: isDarkMode ? '#d1d5db' : '#6b7280',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Connected</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {new Date(selectedAccount.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0'
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: isDarkMode ? '#d1d5db' : '#6b7280',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Last Updated</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {new Date(selectedAccount.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => toggleAccountVisibility(selectedAccount.id, selectedAccount.hidden)}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '8px',
                  border: isDarkMode ? 'none' : '1px solid #e5e7eb',
                  background: isDarkMode ? '#4b5563' : '#f9fafb',
                  color: isDarkMode ? '#ffffff' : '#1f2937',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  fontSize: '14px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = isDarkMode ? '#374151' : '#f3f4f6'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = isDarkMode ? '#4b5563' : '#f9fafb'
                }}
              >
                {selectedAccount.hidden ? <Eye size={16} /> : <EyeOff size={16} />}
                {selectedAccount.hidden ? 'Show Account' : 'Hide Account'}
              </button>
            </div>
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