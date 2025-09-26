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
import { Layout } from './Layout'
import PlaidLink from './PlaidLink'
import { useGlobalPlaidLink } from './GlobalPlaidLink'
import { createClient } from '../utils/supabase/client'
import { useColors } from '../hooks/useColors'
import { colors } from '../styles/colors'
import { useRealtimeTransactions } from '../hooks/useRealtimeTransactions'
import { useTransactions } from '../hooks/useTransactions'

interface DashboardProps {
  user: any
  userRole: 'user' | 'admin'
  isDarkMode?: boolean
}

export default function Dashboard({ user, userRole }: DashboardProps) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [totalBalance, setTotalBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [initialLoading, setInitialLoading] = useState(true) // For dashboard initialization
  const [loadingExit, setLoadingExit] = useState(false) // For exit animation
  const [isDarkMode, setIsDarkMode] = useState(true)
  const { transactions, loading: transactionsLoading, refetch: refetchTransactions } = useTransactions(user.id, {
    limit: 10,
    includeAccountInfo: true
  })
  const colorSystem = useColors(isDarkMode)

  // Use global PlaidLink context
  const { openPlaidLink } = useGlobalPlaidLink()

  // Detect dark mode from document class
  useEffect(() => {
    const updateTheme = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'))
    }

    updateTheme()

    // Listen for theme changes
    const observer = new MutationObserver(updateTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    })

    return () => observer.disconnect()
  }, [])


  const fetchAccounts = useCallback(async () => {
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
      setLoading(false)
    }
  }, [user.id])


  useEffect(() => {
    if (user?.id) {
      fetchAccounts()
    }
  }, [user?.id, fetchAccounts])

  // Handle initial loading state - show for a brief moment to cover initialization
  useEffect(() => {
    if (user?.id) {
      // Start exit animation after 3.5 seconds
      const exitTimer = setTimeout(() => {
        setLoadingExit(true)
      }, 3500)

      // Remove loading screen after exit animation completes
      const removeTimer = setTimeout(() => {
        setInitialLoading(false)
      }, 4500) // Extra 1 second for exit animation

      return () => {
        clearTimeout(exitTimer)
        clearTimeout(removeTimer)
      }
    }
  }, [user?.id])

  // Listen for refresh events from other components
  useEffect(() => {
    const handleRefreshDashboard = () => {
      // Reset loading states when refreshing from external events
      setLoading(true)
      fetchAccounts()
      refetchTransactions()
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('refreshDashboard', handleRefreshDashboard)
      return () => {
        window.removeEventListener('refreshDashboard', handleRefreshDashboard)
      }
    }
  }, [fetchAccounts, refetchTransactions])

  // Setup Realtime transactions listener
  useRealtimeTransactions({
    userId: user?.id,
    onTransactionChange: refetchTransactions,
    enabled: true,
    initialLoading
  })

  const handlePlaidSuccess = useCallback((_item_id: string, _accounts: number) => {
    // Reset loading states and refresh data with proper coordination
    setLoading(true)

    // Use a small delay to ensure proper coordination with GlobalPlaidLink handler
    // and to allow Plaid's backend processing to complete
    setTimeout(() => {
      fetchAccounts()
      refetchTransactions()
    }, 1000) // Increased delay to ensure backend sync completion
  }, [fetchAccounts, refetchTransactions])

  const handlePlaidExit = useCallback(() => {
  }, [])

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
    <Layout user={user} userRole={userRole}>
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

        /* Merged fadeOut keyframes to avoid nested styled-jsx */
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
        // Gentle loading animation for dashboard initialization
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#000000FF',
            zIndex: 10,
            opacity: loadingExit ? 0 : 1,
            transition: loadingExit ? 'opacity 0.8s ease-out 0.5s' : 'none'
          }}
        >
          {/* Animated Logo/Icon */}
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

            {/* Welcome Text */}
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

            {/* Subtitle */}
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

            {/* Animated Progress Dots */}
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

            {/* Savings Goal */}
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
                <h3 style={{ fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary, fontSize: '16px' }}>Savings Goal</h3>
                <PiggyBank size={24} color={colors.accent.mint}/>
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
              <div style={{ display: 'flex', alignItems: 'center', color: `${colorSystem.colors.accent.goldLight}` }}>
                <TrendingUp size={14} style={{ marginRight: '6px' }} />
                <span style={{ fontSize: '13px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textSecondary }}>+2.5% this month</span>
              </div>
            </div>
            </div>
          </div>

          {/* Accounts Section */}
          <div style={{ flex: '1' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '48px', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: colorSystem.textPrimary }}>🏦 Your Linked Accounts</h2>
            <PlaidLink
              userId={user.id}
              onSuccess={handlePlaidSuccess}
              onExit={handlePlaidExit}
              onOpen={openPlaidLink || undefined}
              modal={true}
              autoCreateToken={false}
            />
          </div>

          {loading ? (
            <div style={{
              textAlign: 'center',
              padding: '32px',
              background: `${colorSystem.colors.white}`,
              borderRadius: '12px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              border: '1px solid colors.neutral[200]'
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
                color: `${colors.white}`,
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
              <div style={{
                width: '80px',
                height: '80px',
                background: 'y',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px'
              }}>
                <Link size={36} color="colors.primary[500]" />
              </div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                marginBottom: '8px',
                color: colorSystem.textPrimary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>No accounts connected</h3>
              <p style={{
                color: `${colors.white}`,
                marginBottom: '20px',
                fontSize: '14px',
                lineHeight: '1.5',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Connect your bank accounts to start tracking your finances and get insights into your spending.
              </p>
              <PlaidLink
                userId={user.id}
                onSuccess={handlePlaidSuccess}
                onExit={handlePlaidExit}
                onOpen={openPlaidLink || undefined}
                modal={true}
                autoCreateToken={false}
              />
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
                          // Hide broken images and log for debugging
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
                  <p style={{ fontSize: '13px', color: colorSystem.textSecondary, margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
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
                    // Navigate to accounts page
                    if (typeof window !== 'undefined') {
                      const event = new CustomEvent('navigateToAccounts')
                      window.dispatchEvent(event)
                    }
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
                              // Fallback to arrow icon if image fails to load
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
    </Layout>
  )
}