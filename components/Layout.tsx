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
  MoreHorizontal,
  Trash2,
  AlertTriangle
} from 'lucide-react'
import { GuillocheBackground } from './GuillochePatterns'
import { useColors } from '../hooks/useColors'
import PlaidLink from './PlaidLink'
import { useGlobalPlaidLink } from './GlobalPlaidLink'

interface LayoutProps {
  children: React.ReactNode
  user?: any
  userRole?: 'user' | 'admin'
}

export const Layout: React.FC<LayoutProps> = ({ children, user, userRole }) => {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isHydrated, setIsHydrated] = useState(false)
  const colorSystem = useColors(isDarkMode)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [activeNav, setActiveNav] = useState('dashboard')
  const [currentPage, setCurrentPage] = useState('dashboard')

  // Use global PlaidLink context
  const { openPlaidLink } = useGlobalPlaidLink()

  // Accounts management state
  const [accounts, setAccounts] = useState<any[]>([])
  const [institutions, setInstitutions] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<any>(null)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Theme persistence - handle hydration mismatch
  useEffect(() => {
    setIsHydrated(true)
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
    console.log('🚪 Starting sign out process...')

    // Clear PlaidLink state before signing out
    if (typeof window !== 'undefined') {
      if ((window as any).clearPlaidLinkState) {
        (window as any).clearPlaidLinkState()
      }
      if ((window as any).clearGlobalPlaidState) {
        (window as any).clearGlobalPlaidState()
      }
    }

    const { createClient } = await import('../utils/supabase/client')
    const supabase = createClient()
    await supabase.auth.signOut()
    console.log('✅ Sign out completed, redirecting...')
    window.location.href = '/'
  }

  const handleNavClick = (navId: string) => {
    setActiveNav(navId)
    setCurrentPage(navId)
    if (navId === 'accounts') {
      fetchAccountsData()
    }
  }

  // Plaid Link handlers
  const handlePlaidSuccess = (item_id: string, accounts: number) => {
    console.log('Plaid Link successful:', { item_id, accounts })
    // Refresh accounts after successful link
    fetchAccountsData()
  }

  const handlePlaidExit = () => {
    console.log('Plaid Link exited')
  }

  // Handle account deletion
  const handleDeleteAccount = async () => {
    if (!user?.id) return

    setIsDeleting(true)
    setDeleteError(null) // Clear any previous error

    try {
      const { createClient } = await import('../utils/supabase/client')
      const supabase = createClient()

      console.log('Attempting to delete account for user:', user.id)

      // First try the RPC function
      const { data, error } = await supabase.rpc('mark_user_for_deletion', {
        p_user_id: user.id
      })

      console.log('RPC result:', { data, error })

      if (error) {
        console.error('RPC function failed, trying direct table update:', error)

        // Fallback: directly update the profile table to mark as deleted
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ deleted: true })
          .eq('id', user.id)

        if (profileError) {
          console.error('Direct profile update failed:', profileError)
          throw new Error(`Failed to mark account for deletion: ${profileError.message}`)
        }

        console.log('Profile marked for deletion via direct update')
      } else {
        console.log('User marked for deletion successfully via RPC function')
      }

      // Close modal and show success (optionally redirect to logout)
      setIsDeleteModalOpen(false)

      // Optionally sign out user immediately after marking for deletion
      setTimeout(() => {
        handleSignOut()
      }, 1000)

    } catch (error) {
      console.error('Error deleting account:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      console.error('Detailed error:', errorMessage)
      setDeleteError('There was an error when trying to delete your account. Please contact Deficit Support or try again later.')
    } finally {
      setIsDeleting(false)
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
                color: colorSystem.textPrimary
              }}>
                Your Accounts
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {user?.id && (
                  <PlaidLink
                    userId={user.id}
                    onSuccess={handlePlaidSuccess}
                    onExit={handlePlaidExit}
                    onOpen={openPlaidLink || undefined}
                    modal={true}
                    autoCreateToken={false}
                  />
                )}
                <button
                onClick={() => fetchAccountsData(true)}
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  border: `2px solid ${colorSystem.border}`,
                  background: colorSystem.surface,
                  color: colorSystem.textPrimary,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
              >
                <RefreshCw size={16} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                Refresh
              </button>
              </div>
            </div>

            {loading ? (
              <div style={{
                textAlign: 'center',
                padding: '48px',
                background: colorSystem.surface,
                borderRadius: '12px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: `2px solid ${colorSystem.border}`
              }}>
                <RefreshCw size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '16px', color: colorSystem.textSecondary }} />
                <p style={{
                  color: colorSystem.textSecondary,
                  fontSize: '16px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>Loading your accounts...</p>
              </div>
            ) : institutions.length === 0 ? (
              <div style={{
                background: colorSystem.surface,
                borderRadius: '12px',
                padding: '48px 24px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: `2px solid ${colorSystem.border}`,
                textAlign: 'center'
              }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  background: colorSystem.gradients.accent,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 24px'
                }}>
                  <CreditCard size={40} color={colorSystem.colors.white} />
                </div>
                <h3 style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  marginBottom: '12px',
                  color: colorSystem.textPrimary,
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>No accounts connected</h3>
                <p style={{
                  color: colorSystem.textSecondary,
                  fontSize: '16px',
                  lineHeight: '1.5',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  Connect your bank accounts from the Dashboard to view them here.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {institutions.map((institution) => (
                  <div key={institution.id} style={{
                    background: colorSystem.surface,
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    border: `2px solid ${colorSystem.border}`,
                    overflow: 'hidden'
                  }}>
                    {/* Institution Header */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      padding: '20px',
                      borderBottom: `2px solid ${colorSystem.border}`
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
                            background: colorSystem.colors.white,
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
                          color: colorSystem.textPrimary,
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}>
                          {institution.name}
                        </h3>
                        <p style={{
                          fontSize: '14px',
                          color: colorSystem.textSecondary,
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
                              ? `1px solid ${colorSystem.border}`
                              : 'none',
                            cursor: 'pointer',
                            transition: 'background 0.2s',
                            background: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = isDarkMode ? '#374151' : '#f3f4f6'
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
                                color: colorSystem.textPrimary,
                                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                              }}>
                                {account.account_name}
                              </h4>
                              <span style={{
                                fontSize: '12px',
                                padding: '4px 10px',
                                background: colorSystem.accentGoldLight,
                                borderRadius: '12px',
                                color: colorSystem.colors.darkGray,
                                fontWeight: '500',
                                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                              }}>
                                ****{account.mask}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                              <div>
                                <p style={{
                                  fontSize: '12px',
                                  color: colorSystem.textSecondary,
                                  margin: 0,
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>Available</p>
                                <p style={{
                                  fontSize: '16px',
                                  fontWeight: '600',
                                  margin: 0,
                                  color: colorSystem.accentMint,
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>
                                  {formatCurrency(account.balance_available)}
                                </p>
                              </div>
                              <div>
                                <p style={{
                                  fontSize: '12px',
                                  color: colorSystem.textSecondary,
                                  margin: 0,
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>Current</p>
                                <p style={{
                                  fontSize: '16px',
                                  fontWeight: '600',
                                  margin: 0,
                                  color: colorSystem.accentGoldLight,
                                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                                }}>
                                  {formatCurrency(account.balance_current)}
                                </p>
                              </div>
                            </div>
                          </div>
                          <MoreHorizontal size={20} color={colorSystem.textSecondary} />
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
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px', color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Transactions</h1>
            <div style={{
              background: colorSystem.surface,
              borderRadius: '12px',
              padding: '40px 32px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              border: `2px solid ${colorSystem.border}`,
              textAlign: 'center'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: colorSystem.gradients.accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px'
              }}>
                <TrendingUp size={40} color={colorSystem.colors.white} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px', color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Transactions Page</h3>
              <p style={{ color: colorSystem.textSecondary, fontSize: '16px', lineHeight: '1.5', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>View and categorize your transactions here.</p>
            </div>
          </div>
        )
      case 'settings':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px', color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Settings</h1>

            {/* Settings Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

              {/* General Settings */}
              <div style={{
                background: colorSystem.surface,
                borderRadius: '12px',
                padding: '28px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: `2px solid ${colorSystem.border}`
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: colorSystem.accentMint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Settings size={24} color={colorSystem.colors.white} />
                  </div>
                  <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Account Settings</h2>
                </div>
                <p style={{ color: colorSystem.textSecondary, margin: '0 0 24px 0', fontSize: '16px', lineHeight: '1.5', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Manage your account preferences and profile settings.</p>

                {/* Theme toggle */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  borderTop: `2px solid ${colorSystem.border}`,
                  backgroundColor: isDarkMode ? '#374151' : '#f8fafc',
                  borderRadius: '8px',
                  marginTop: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {isDarkMode ? <Moon size={20} color={colorSystem.textPrimary} /> : <Sun size={20} color={colorSystem.textPrimary} />}
                    <span style={{ color: colorSystem.textPrimary, fontWeight: '500', fontSize: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Dark Mode</span>
                  </div>
                  <button
                    onClick={() => {
                      const newDarkMode = !isDarkMode
                      setIsDarkMode(newDarkMode)
                      localStorage.setItem('theme', newDarkMode ? 'dark' : 'light')
                      if (newDarkMode) {
                        document.documentElement.classList.add('dark')
                      } else {
                        document.documentElement.classList.remove('dark')
                      }
                    }}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: `2px solid ${colorSystem.border}`,
                      background: isDarkMode ? colorSystem.colors.darkGray : colorSystem.colors.white,
                      color: colorSystem.textPrimary,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      fontWeight: '500'
                    }}
                  >
                    {isDarkMode ? 'Light' : 'Dark'}
                  </button>
                </div>
              </div>

              {/* Danger Zone */}
              <div style={{
                background: colorSystem.error.background,
                borderRadius: '12px',
                padding: '28px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                border: `3px solid ${colorSystem.error.text}`
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: colorSystem.error.text,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <AlertTriangle size={24} color={colorSystem.colors.white} />
                  </div>
                  <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: colorSystem.error.text, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Danger Zone</h2>
                </div>
                <div style={{
                  background: isDarkMode ? '#1f2937' : colorSystem.colors.white,
                  padding: '20px',
                  borderRadius: '8px',
                  border: `2px solid ${colorSystem.error.border}`,
                  marginBottom: '20px'
                }}>
                  <p style={{ color: colorSystem.textPrimary, margin: 0, fontSize: '16px', lineHeight: '1.5', fontWeight: '500', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
                    Once you delete your account, there is no going back. Your data will be marked for deletion and permanently removed by our cleanup process.
                  </p>
                </div>

                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 24px',
                    borderRadius: '8px',
                    border: `2px solid ${colorSystem.error.text}`,
                    background: 'transparent',
                    color: colorSystem.error.text,
                    cursor: 'pointer',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontSize: '16px',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = colorSystem.error.text
                    e.currentTarget.style.color = colorSystem.colors.white
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = colorSystem.error.text
                  }}
                >
                  <Trash2 size={18} />
                  Delete Account
                </button>
              </div>
            </div>
          </div>
        )
      case 'admin':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px', color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Admin Panel</h1>
            <div style={{
              background: colorSystem.surface,
              borderRadius: '12px',
              padding: '40px 32px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              border: `2px solid ${colorSystem.border}`,
              textAlign: 'center'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: colorSystem.gradients.accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px'
              }}>
                <Shield size={40} color={colorSystem.colors.white} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '12px', color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Admin Panel</h3>
              <p style={{ color: colorSystem.textSecondary, fontSize: '16px', lineHeight: '1.5', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Manage users and system settings here.</p>
            </div>
          </div>
        )
      default:
        return children
    }
  }

  // Prevent hydration mismatch by showing consistent state until hydrated
  if (!isHydrated) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', position: 'relative' }}>
        <GuillocheBackground variant="primary" opacity={0.03} />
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
                color: 'colorSystem.colors.white',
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
          <div style={{ color: '#64748b', fontSize: '14px' }}>Loading...</div>
        </div>
      </div>
    )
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
          background: colorSystem.navigation.background,
          borderRight: `1px solid ${colorSystem.border}`,
          backdropFilter: 'blur(12px)',
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Logo */}
        <div style={{
          padding: '16px',
          borderBottom: `1px solid ${colorSystem.border}`
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            background: colorSystem.accentGold,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            fontWeight: 'bold',
            color: colorSystem.colors.white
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
                  ? colorSystem.accentGold
                  : 'transparent',
                color: activeNav === item.id
                  ? colorSystem.colors.white
                  : colorSystem.navigation.text,
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => {
                if (activeNav !== item.id) {
                  e.currentTarget.style.background = colorSystem.accentMintLight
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
          borderTop: `1px solid ${colorSystem.border}`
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
            <div style={{
              marginBottom: '28px',
              padding: '16px',
              backgroundColor: isDarkMode ? '#374151' : '#f8fafc',
              borderRadius: '12px',
              border: `2px solid ${colorSystem.border}`,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px',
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
                    background: isDarkMode ? colorSystem.accentGold : colorSystem.accentMint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {isDarkMode ? <Sun size={20} color={colorSystem.colors.white} /> : <Moon size={20} color={colorSystem.colors.white} />}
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
                  handleNavClick('settings')
                  setIsProfileModalOpen(false)
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '16px',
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
            </div>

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
                background: colorSystem.error.background,
                color: colorSystem.error.text,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontSize: '16px',
                fontWeight: '600'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = colorSystem.error.text
                e.currentTarget.style.color = colorSystem.colors.white
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = colorSystem.error.background
                e.currentTarget.style.color = colorSystem.error.text
              }}
            >
              <LogOut size={20} />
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
            background: isDarkMode ? '#2b2b82' : 'colorSystem.colors.white',
            border: `1px solid ${isDarkMode ? '#4444a7' : '#f5f5ff'}`,
            boxShadow: 'colorSystem.colors.shadows.xl',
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
                color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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
                      background: 'colorSystem.colors.white',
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
                    color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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
                    color: isDarkMode ? 'colorSystem.accentMint' : '#059669',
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
                    color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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
                    color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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
                    color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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
                    color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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
                  color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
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

      {/* Delete Account Confirmation Modal */}
      {isDeleteModalOpen && (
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
            onClick={() => setIsDeleteModalOpen(false)}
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
            padding: '32px',
            background: isDarkMode ? '#1f2937' : 'colorSystem.colors.white',
            border: `1px solid ${isDarkMode ? 'colorSystem.error.text' : '#fecaca'}`,
            boxShadow: 'colorSystem.colors.shadows.xl'
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <AlertTriangle size={24} color="colorSystem.error.text" />
                <h2 style={{
                  fontSize: '20px',
                  fontWeight: '600',
                  margin: 0,
                  color: 'colorSystem.error.text',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>Delete Account</h2>
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: isDarkMode ? '#9ca3af' : '#6b7280',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Warning Content */}
            <div style={{ marginBottom: '32px' }}>
              <p style={{
                color: isDarkMode ? '#d1d5db' : '#374151',
                marginBottom: '16px',
                lineHeight: '1.5',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Are you absolutely sure you want to delete your account? This action cannot be undone.
              </p>
              <p style={{
                color: isDarkMode ? '#d1d5db' : '#374151',
                marginBottom: '16px',
                lineHeight: '1.5',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                This will permanently delete:
              </p>
              <ul style={{
                color: isDarkMode ? '#d1d5db' : '#374151',
                marginLeft: '20px',
                lineHeight: '1.5',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                <li>Your profile and account settings</li>
                <li>All connected bank accounts</li>
                <li>All transaction history</li>
                <li>All financial data</li>
              </ul>
            </div>

            {/* Error Message */}
            {deleteError && (
              <div style={{
                padding: '16px',
                borderRadius: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                marginBottom: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} color="colorSystem.error.text" />
                  <p style={{
                    margin: 0,
                    color: '#b91c1c',
                    fontSize: '14px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {deleteError}
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
                style={{
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: isDarkMode ? '1px solid #4b5563' : '1px solid #d1d5db',
                  background: 'transparent',
                  color: isDarkMode ? '#d1d5db' : '#374151',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '500',
                  opacity: isDeleting ? 0.5 : 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'colorSystem.error.text',
                  color: 'colorSystem.colors.white',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '500',
                  opacity: isDeleting ? 0.7 : 1,
                  transition: 'all 0.2s ease'
                }}
              >
                {isDeleting ? (
                  <>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid colorSystem.colors.white',
                      borderTop: '2px solid transparent',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }} />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Yes, Delete Account
                  </>
                )}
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
          color: isDarkMode ? 'colorSystem.colors.white' : '#1f2937',
          width: 'calc(100% - 80px)'
        }}
      >
        {renderPageContent()}
      </div>
    </div>
  )
}