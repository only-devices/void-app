'use client'

import React, { useEffect, useState, useCallback } from 'react'
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  PiggyBank,
  ArrowUpRight,
  Link,
  ChevronRight
} from 'lucide-react'
import PlaidLink from '../../components/PlaidLink'
import { createClient } from '../../utils/supabase/client'
import { useColors } from '../../hooks/useColors'
import { colors } from '../../styles/colors'
import { useRealtimeTransactions } from '../../hooks/useRealtimeTransactions'
import { useTransactions } from '../../hooks/useTransactions'
import { useAuth } from '../../contexts/AuthContext'

export default function Dashboard() {
  const { user, userRole } = useAuth()
  
  // All useState hooks must be called before any conditional returns
  const [accounts, setAccounts] = useState<any[]>([])
  const [totalBalance, setTotalBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [accountsLoading, setAccountsLoading] = useState(false) // Separate loading state for accounts
  const [initialLoading, setInitialLoading] = useState(false)
  const [loadingExit, setLoadingExit] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(true)
  
  // Use empty string as fallback to maintain hook consistency
  const { transactions, loading: transactionsLoading, refetch: refetchTransactions } = useTransactions(user?.id || '', {
    limit: 10,
    includeAccountInfo: true
  })
  const colorSystem = useColors(isDarkMode)

  // Detect dark mode from document class - MUST be before conditional return
  useEffect(() => {
    const updateTheme = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'))
    }

    updateTheme()

    const observer = new MutationObserver(updateTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    })

    return () => observer.disconnect()
  }, [])

  // All useCallback and useEffect hooks MUST be before conditional return
  const fetchAccounts = useCallback(async (isInitialLoad = false) => {
    if (!user?.id) return
    
    // Set appropriate loading state
    if (isInitialLoad) {
      setLoading(true)
    } else {
      setAccountsLoading(true)
    }
    
    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('accounts_with_institutions')
        .select('*')
        .eq('user_id', user.id)
        .eq('hidden', false)

      if (!error && data) {
        setAccounts(data)
        const total = data.reduce((sum, account) => sum + (account.balance_available || 0), 0)
        setTotalBalance(total)
      }
    } catch (error) {
      console.error('Error fetching accounts:', error)
    } finally {
      if (isInitialLoad) {
        setLoading(false)
      } else {
        setAccountsLoading(false)
      }
    }
  }, [user?.id])

  // Force clear loading state if it gets stuck
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading && accounts.length > 0) {
        setLoading(false)
      }
    }, 5000) // 5 second timeout

    return () => clearTimeout(timeout)
  }, [loading, accounts])

  useEffect(() => {
    if (user?.id) {
      fetchAccounts(true) // Initial load
    }
  }, [user?.id, fetchAccounts])

  // Check if should show login animation (only on initial login)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const shouldShowLoginAnimation = sessionStorage.getItem('showLoginAnimation') === 'true'
      if (shouldShowLoginAnimation && user?.id) {
        setInitialLoading(true)
        sessionStorage.removeItem('showLoginAnimation') // Clear flag after using
        
        // Start exit animation after 3.5 seconds
        const exitTimer = setTimeout(() => {
          setLoadingExit(true)
        }, 3500)

        // Remove loading screen after exit animation completes
        const removeTimer = setTimeout(() => {
          setInitialLoading(false)
        }, 4500)

        return () => {
          clearTimeout(exitTimer)
          clearTimeout(removeTimer)
        }
      }
    }
  }, [user?.id])

  // Listen for refresh events
  useEffect(() => {
    const handleRefreshDashboard = () => {
      setLoading(true)
      fetchAccounts(false) // Not initial load
      refetchTransactions()
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('refreshDashboard', handleRefreshDashboard)
      return () => {
        window.removeEventListener('refreshDashboard', handleRefreshDashboard)
      }
    }
  }, [fetchAccounts, refetchTransactions])

  // Stable callback for transaction delete events
  const handleTransactionDelete = useCallback(() => {
    fetchAccounts(false) // Not initial load
    refetchTransactions()
    
    // Fallback: ensure loading state is cleared after a delay
    setTimeout(() => {
      setLoading(false)
      setAccountsLoading(false)
    }, 2000)
  }, [fetchAccounts, refetchTransactions])

  // Setup Realtime transactions listener
  useRealtimeTransactions({
    userId: user?.id || null,
    onTransactionChange: refetchTransactions,
    onTransactionDelete: handleTransactionDelete,
    enabled: true,
    initialLoading
  })

  const handlePlaidSuccess = useCallback(() => {
    setLoading(true)
  }, [])

  const handlePlaidExit = useCallback(() => {
  }, [])

  // No early return needed - LayoutWrapper handles authentication

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  return (
    <>
      {/* CSS Animations for loading screen */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.8; }
        }

        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes bounce {
          0%, 80%, 100% {
            transform: scale(0.8);
            opacity: 0.5;
          }
          40% {
            transform: scale(1.2);
            opacity: 1;
          }
        }

        @keyframes fadeOutUp {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(-30px);
          }
        }

        @keyframes fadeOutDown {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(100px);
          }
        }
      `}</style>

      {initialLoading ? (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#000000FF',
            zIndex: 9999,
            opacity: loadingExit ? 0 : 1,
            transition: loadingExit ? 'opacity 0.8s ease-out 0.5s' : 'none'
          }}
        >
          <div
            style={{
              width: '100px',
              height: '100px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '24px',
              transform: loadingExit ? 'translateY(-300px)' : 'translateY(0)',
              opacity: loadingExit ? 0 : 1,
              transition: loadingExit ? 'transform 0.9s ease-in, opacity 4.5s ease-in' : 'none'
            }}
          >
            <img src="/logos/app/void_vortex_black_full.png" />
          </div>

          <h2
            style={{
              fontSize: '24px',
              fontWeight: '600',
              color: colorSystem.textPrimary,
              marginBottom: '8px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              animation: loadingExit
                ? 'fadeOutUp 0.4s ease-in 0.1s both'
                : 'fadeInUp 0.6s ease-out 0.6s both',
            }}
          >
            Just a moment, please.
          </h2>

          <p
            style={{
              fontSize: '16px',
              color: colorSystem.textSecondary,
              marginBottom: '32px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              animation: loadingExit
                ? 'fadeOutUp 0.4s ease-in 0.2s both'
                : 'fadeInUp 0.6s ease-out 1s both',
            }}
          >
            We're crunching some numbers...
          </p>

          <div
            style={{
              display: 'flex',
              gap: '8px',
              animation: loadingExit
                ? 'fadeOutDown 0.5s ease-in 0.3s both'
                : 'fadeInUp 0.6s ease-out 1.3s both',
            }}
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: colorSystem.accentGold,
                  animation: loadingExit
                    ? 'none'
                    : `bounce 1.4s ease-in-out ${i * 0.2}s infinite`
                }}
              />
            ))}
          </div>
        </div>
      ) : (
        <div style={{ padding: '32px', maxWidth: '100%', width: '100%', minHeight: 'calc(100vh - 64px)' }}>
          {/* Header */}
          <div style={{ marginBottom: '24px' }}>
            <h1 style={{
              fontSize: '24px',
              fontWeight: '600',
              marginBottom: '4px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              color: colorSystem.textPrimary
            }}>
              👋 Good day, {user?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}
            </h1>
            <p style={{
              color: colorSystem.textSecondary,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontSize: '14px'
            }}>
              Here's your financial overview for today
            </p>
          </div>

          {/* Main Grid Container */}
          <div style={{
            display: 'flex',
            gap: '24px',
            marginBottom: '24px'
          }}>
            {/* Quick Overview */}
            <div style={{ flex: '1' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '48px', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary }}>👁️ Peek into the Void</h2>
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '16px'
              }}>
                {/* Total Balance */}
                <div style={{
                  background: colorSystem.surface,
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: isDarkMode
                    ? '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  border: isDarkMode ? '1px solid colors.neutral[600]' : '1px solid colors.neutral[200]',
                  position: 'relative',
                  overflow: 'hidden',
                  minHeight: '140px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', position: 'relative', zIndex: 1 }}>
                    <h3 style={{ fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary, fontSize: '16px' }}>Total Balance</h3>
                    <DollarSign size={24} color={colors.accent.mint}/>
                  </div>
                  <p style={{
                    fontSize: '28px',
                    fontWeight: '700',
                    color: colorSystem.textPrimary,
                    margin: '4px 0 12px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    position: 'relative',
                    zIndex: 1
                  }}>
                    {formatCurrency(totalBalance)}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', color: `${colorSystem.colors.accent.mintLight}` }}>
                    <TrendingUp size={14} style={{ marginRight: '6px' }} />
                    <span style={{ fontSize: '13px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>+2.5% this month</span>
                  </div>
                </div>

                {/* Connected Accounts */}
                <div style={{
                  background: colorSystem.surface,
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: isDarkMode
                    ? '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                    : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  border: isDarkMode ? '1px solid colors.neutral[600]' : '1px solid colors.neutral[200]',
                  position: 'relative',
                  overflow: 'hidden',
                  minHeight: '140px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', position: 'relative', zIndex: 1 }}>
                    <h3 style={{ fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary, fontSize: '16px' }}>Accounts Connected</h3>
                    <CreditCard size={24} color={colors.accent.mint}/>
                  </div>
                  <p style={{
                    fontSize: '28px',
                    fontWeight: '700',
                    color: colorSystem.textPrimary,
                    margin: '4px 0 12px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    position: 'relative',
                    zIndex: 1
                  }}>
                    {accounts.length}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', color: `${colorSystem.colors.accent.mintLight}` }}>
                    <TrendingUp size={14} style={{ marginRight: '6px' }} />
                    <span style={{ fontSize: '13px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>+2.5% this month</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Accounts Section */}
            <div style={{ flex: '1' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '48px', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary }}>🏦 Your Linked Accounts</h2>
                {user?.id && (
                  <PlaidLink
                    userId={user.id}
                    onSuccess={handlePlaidSuccess}
                    onExit={handlePlaidExit}
                    modal={true}
                    autoCreateToken={true}
                  />
                )}
              </div>

              {loading || accountsLoading ? (
                <div style={{
                  textAlign: 'center',
                  padding: '32px',
                  background: colorSystem.surface,
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  border: `1px solid ${colorSystem.border}`
                }}>
                  <div style={{
                    display: 'inline-block',
                    width: '32px',
                    height: '32px',
                    border: '3px solid #e5e7eb',
                    borderTop: '3px solid #3b82f6',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <p style={{
                    marginTop: '16px',
                    color: colorSystem.textSecondary,
                    fontSize: '14px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Loading accounts...</p>
                </div>
              ) : accounts.length === 0 ? (
                <div style={{
                  background: isDarkMode ? '#3F0648' : `${colorSystem.colors.white}`,
                  borderRadius: '12px',
                  padding: '36px 24px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  border: isDarkMode ? '1px solid y' : '1px solid colors.neutral[200]',
                  textAlign: 'center'
                }}>
                  <h3 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: '8px',
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>No accounts connected 🥺</h3>
                  <p style={{
                    color: `${colors.white}`,
                    fontSize: '14px',
                    lineHeight: '1.5',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Connect your bank accounts to start tracking your finances and get insights into your spending.
                  </p>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '16px'
                }}>
                  {accounts.slice(0, 4).map((account: any) => (
                    <div key={account.id} style={{
                      background: colorSystem.surface,
                      borderRadius: '12px',
                      padding: '20px',
                      boxShadow: isDarkMode
                        ? '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                        : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      border: isDarkMode ? '1px solid colors.neutral[600]' : '1px solid colors.neutral[200]',
                      position: 'relative',
                      overflow: 'hidden',
                      minHeight: '140px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                        {account.institution_logo ? (
                          <img
                            src={
                              account.institution_logo.startsWith('data:')
                                ? account.institution_logo
                                : `data:image/png;base64,${account.institution_logo}`
                            }
                            alt={`${account.institution_display_name || account.institution_name} logo`}
                            style={{
                              width: '48px',
                              height: '48px',
                              borderRadius: '6px',
                              objectFit: 'contain',
                              background: colorSystem.colors.white,
                              padding: '4px'
                            }}
                            onError={(e) => {
                              ;(e.target as HTMLImageElement).style.display = 'none'
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '48px',
                              height: '48px',
                              borderRadius: '6px',
                              background: isDarkMode ? '#374151' : colorSystem.colors.white,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '4px'
                            }}
                          >
                            <PiggyBank size={32} color={colorSystem.textSecondary} />
                          </div>
                        )}
                        <div style={{ flex: 1 }}>
                          <h3 style={{ fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary, fontSize: '16px' }}>{account.account_name}</h3>
                        </div>
                        <span style={{
                          fontSize: '14px',
                          padding: '4px 10px',
                          background: colorSystem.accentGoldLight,
                          borderRadius: '12px',
                          color: colorSystem.colors.darkGray,
                          fontWeight: '500',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}>
                          ••••{account.mask}
                        </span>
                      </div>
                      <p style={{
                        fontSize: '22px',
                        fontWeight: '700',
                        margin: '8px 0',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        color: colorSystem.textPrimary
                      }}>
                        {formatCurrency(account.balance_available || 0)}
                      </p>
                      <p style={{ fontSize: '13px', color: colorSystem.textSecondary, margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segue UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
                        {account.institution_display_name || account.institution_name}
                      </p>
                    </div>
                  ))}
                  {accounts.length > 4 && (
                    <div
                      style={{
                        background: isDarkMode ? '#374151' : `${colorSystem.colors.white}`,
                        borderRadius: '12px',
                        padding: '20px',
                        boxShadow: isDarkMode
                          ? '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                          : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        border: isDarkMode ? '2px dashed colors.neutral[600]' : '2px dashed colors.neutral[200]',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        minHeight: '120px',
                        width: '250px',
                        flexShrink: 0
                      }}
                      onClick={() => {
                        window.location.href = '/accounts'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)'
                        e.currentTarget.style.borderColor = isDarkMode ? `${colors.white}` : `${colors.white}`
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.borderColor = colorSystem.border
                      }}
                    >
                      <ChevronRight
                        size={24}
                        color={colorSystem.textSecondary}
                        style={{ marginBottom: '8px' }}
                      />
                      <p
                        style={{
                          fontSize: '14px',
                          fontWeight: '600',
                          color: colorSystem.textSecondary,
                          margin: 0,
                          textAlign: 'center',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      >
                        See All Accounts
                      </p>
                      <p
                        style={{
                          fontSize: '12px',
                          color: isDarkMode ? `${colors.white}` : `${colors.white}`,
                          margin: '4px 0 0 0',
                          textAlign: 'center',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      >
                        +{accounts.length - 4} more
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Recent Transactions */}
          <div style={{ marginTop: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary }}>🧾 Recent Transactions</h2>
            </div>
            <div style={{
              background: colorSystem.surface,
              borderRadius: '12px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              border: `1px solid ${colorSystem.border}`,
              overflow: 'hidden'
            }}>
              {transactionsLoading ? (
                <div style={{
                  textAlign: 'center',
                  padding: '32px',
                  background: colorSystem.surface
                }}>
                  <div style={{
                    display: 'inline-block',
                    width: '32px',
                    height: '32px',
                    border: '3px solid colors.neutral[100]',
                    borderTop: '3px solid colors.primary[500]',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  <p style={{
                    marginTop: '16px',
                    color: colorSystem.textSecondary,
                    fontSize: '14px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Loading transactions...</p>
                </div>
              ) : transactions.length === 0 ? (
                <div style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  background: colorSystem.surface
                }}>
                  <p style={{
                    color: colorSystem.textSecondary,
                    fontSize: '16px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>No transactions found</p>
                  <p style={{
                    color: colorSystem.textSecondary,
                    fontSize: '14px',
                    marginTop: '8px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Transactions will appear here once you connect your accounts and they sync.</p>
                </div>
              ) : (
                transactions.map((transaction, index) => (
                  <div key={transaction.id} style={{
                    padding: '16px 20px',
                    borderBottom: index !== transactions.length - 1
                      ? `1px solid ${colorSystem.border}`
                      : 'none',
                    background: isDarkMode ? '#374151' : '#f9fafb',
                    transition: 'background-color 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = isDarkMode ? '#4b5563' : '#f3f4f6'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = isDarkMode ? '#374151' : '#f9fafb'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden'
                        }}>
                          {transaction.merchant_logo ? (
                            <img
                              src={transaction.merchant_logo}
                              alt={transaction.merchant_name || 'Merchant'}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                borderRadius: '50%'
                              }}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                const fallbackIcon = e.currentTarget.nextElementSibling as HTMLElement;
                                if (fallbackIcon) fallbackIcon.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div style={{
                            display: transaction.merchant_logo ? 'none' : 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            height: '100%'
                          }}>
                            {transaction.amount > 0 ? (
                              <DollarSign size={20} color={colorSystem.warning.text} />
                            ) : (
                              <ArrowUpRight size={20} color={colorSystem.success.text} />
                            )}
                          </div>
                        </div>
                        <div>
                          <p style={{
                            fontWeight: '600',
                            margin: 0,
                            fontSize: '15px',
                            color: colorSystem.textPrimary,
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                          }}>
                            {transaction.merchant_name || transaction.description}
                          </p>
                          {transaction.merchant_name && transaction.description !== transaction.merchant_name && (
                            <p style={{
                              fontSize: '13px',
                              color: colorSystem.textSecondary,
                              margin: '2px 0 0 0',
                              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                            }}>{transaction.description}</p>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
                        {/* Account information */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '120px' }}>
                          <div style={{ width: '16px', display: 'flex', justifyContent: 'center' }}>
                            {transaction.plaid_accounts?.plaid_institutions?.logo ? (
                              <img
                                src={
                                  transaction.plaid_accounts.plaid_institutions.logo.startsWith('data:')
                                    ? transaction.plaid_accounts.plaid_institutions.logo
                                    : `data:image/png;base64,${transaction.plaid_accounts.plaid_institutions.logo}`
                                }
                                alt="Institution logo"
                                style={{
                                  width: '16px',
                                  height: '16px',
                                  borderRadius: '3px',
                                  objectFit: 'contain'
                                }}
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none'
                                }}
                              />
                            ) : null}
                          </div>
                          <p style={{
                            fontSize: '12px',
                            color: colorSystem.textSecondary,
                            margin: 0,
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                          }}>
                            {transaction.plaid_accounts?.account_name}
                          </p>
                        </div>
                        {/* Amount and date */}
                        <div style={{ textAlign: 'right' }}>
                          <p style={{
                            fontWeight: transaction.amount > 0 ? '600' : '800',
                            color: transaction.amount < 0 ? colorSystem.success.text : colorSystem.error.text,
                            margin: 0,
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                            fontSize: '15px'
                          }}>
                            {transaction.amount < 0 ? '+' : ''}{formatCurrency(Math.abs(transaction.amount))}
                          </p>
                          <p style={{
                            fontSize: '12px',
                            color: colorSystem.textSecondary,
                            margin: '2px 0 0 0',
                            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                          }}>{formatDate(transaction.date)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
