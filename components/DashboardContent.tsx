'use client'

import React, { useEffect, useState, useCallback } from 'react'
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  Link,
  ChevronRight
} from 'lucide-react'
import { Layout } from '../components/Layout'
import { GuillocheCard } from '../components/GuillochePatterns'
import PlaidLink from '../components/PlaidLink'
import { createClient } from '../utils/supabase/client'

interface DashboardProps {
  user: any
  userRole: 'user' | 'admin'
  isDarkMode?: boolean
}

export default function Dashboard({ user, userRole }: DashboardProps) {
  const [accounts, setAccounts] = useState<any[]>([])
  const [totalBalance, setTotalBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isDarkMode, setIsDarkMode] = useState(true)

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


  useEffect(() => {
    if (user?.id) {
      fetchAccounts()
    }
  }, [user?.id])

  // Listen for refresh events from other components
  useEffect(() => {
    const handleRefreshDashboard = () => {
      fetchAccounts()
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('refreshDashboard', handleRefreshDashboard)
      return () => {
        window.removeEventListener('refreshDashboard', handleRefreshDashboard)
      }
    }
  }, [user?.id])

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

  const handlePlaidSuccess = useCallback((item_id: string, accounts: number) => {
    console.log('Plaid Link successful:', { item_id, accounts })
    // Refresh accounts after successful link
    fetchAccounts()
  }, [fetchAccounts])

  const handlePlaidExit = useCallback(() => {
    console.log('Plaid Link exited')
  }, [])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  // Mock data for demo purposes
  const recentTransactions = [
    { id: 1, description: 'Starbucks Coffee', amount: -4.85, date: '2025-01-15', category: 'Food & Drink' },
    { id: 2, description: 'Salary Deposit', amount: 3250.00, date: '2025-01-15', category: 'Income' },
    { id: 3, description: 'Electric Bill', amount: -127.45, date: '2025-01-14', category: 'Utilities' },
    { id: 4, description: 'Gas Station', amount: -45.20, date: '2025-01-14', category: 'Transportation' },
    { id: 5, description: 'Online Purchase', amount: -89.99, date: '2025-01-13', category: 'Shopping' },
  ]

  return (
    <Layout user={user} userRole={userRole}>
      <div style={{ padding: '32px', maxWidth: '100%', width: '100%', minHeight: 'calc(100vh - 64px)' }}>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: '600',
            marginBottom: '4px',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            color: isDarkMode ? '#ffffff' : '#111827'
          }}>
            Good morning, {user?.email?.split('@')[0]}
          </h1>
          <p style={{
            color: isDarkMode ? '#d1d5db' : '#6b7280',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            fontSize: '14px'
          }}>
            Here's your financial overview for today
          </p>
        </div>

        {/* Quick Stats */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
          gap: '16px', 
          marginBottom: '24px' 
        }}>
          {/* Total Balance */}
          <div style={{
            background: isDarkMode ? '#2563eb' : 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: isDarkMode
              ? '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -1px rgb(0 0 0 / 0.2)'
              : '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
            border: isDarkMode ? '1px solid #3b82f6' : '1px solid #e5e7eb',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <GuillocheCard variant="primary" className="absolute inset-0" />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', position: 'relative', zIndex: 1 }}>
              <h3 style={{ fontSize: '13px', fontWeight: '600', color: isDarkMode ? '#e2e8f0' : '#6b7280', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Balance</h3>
              <DollarSign size={18} color="#41EFCB" />
            </div>
            <p style={{
              fontSize: '28px',
              fontWeight: '700',
              color: isDarkMode ? '#ffffff' : '#111827',
              margin: '4px 0 12px 0',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              position: 'relative',
              zIndex: 1
            }}>
              {formatCurrency(totalBalance)}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', color: '#B4FAE8' }}>
              <TrendingUp size={14} style={{ marginRight: '6px' }} />
              <span style={{ fontSize: '13px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>+2.5% this month</span>
            </div>
          </div>

          {/* Connected Accounts */}
          <div style={{
            background: isDarkMode ? '#2563eb' : 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: isDarkMode
              ? '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -1px rgb(0 0 0 / 0.2)'
              : '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
            border: isDarkMode ? '1px solid #8b5cf6' : '1px solid #e5e7eb',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <GuillocheCard variant="secondary" className="absolute inset-0" />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '600', color: isDarkMode ? '#e2e8f0' : '#6b7280', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Accounts</h3>
              <CreditCard size={18} color="#F9DC4E" />
            </div>
            <p style={{
              fontSize: '28px',
              fontWeight: '700',
              color: isDarkMode ? '#ffffff' : '#111827',
              margin: '4px 0 12px 0',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              position: 'relative',
              zIndex: 1
            }}>
              {accounts.length}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', color: '#B4FAE8' }}>
              <ArrowUpRight size={14} style={{ marginRight: '6px' }} />
              <span style={{ fontSize: '13px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Connected</span>
            </div>
          </div>

          {/* Savings Goal */}
          <div style={{
            background: isDarkMode ? '#059669' : 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: isDarkMode
              ? '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -1px rgb(0 0 0 / 0.2)'
              : '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
            border: isDarkMode ? '1px solid #10b981' : '1px solid #e5e7eb',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <GuillocheCard variant="accent" className="absolute inset-0" />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '600', color: isDarkMode ? '#e2e8f0' : '#6b7280', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Savings Goal</h3>
              <PiggyBank size={18} color="#7AEF43" />
            </div>
            <p style={{
              fontSize: '28px',
              fontWeight: '700',
              color: isDarkMode ? '#ffffff' : '#111827',
              margin: '4px 0 12px 0',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              position: 'relative',
              zIndex: 1
            }}>
              73%
            </p>
            <div style={{ display: 'flex', alignItems: 'center', color: '#B4FAE8' }}>
              <TrendingUp size={14} style={{ marginRight: '6px' }} />
              <span style={{ fontSize: '13px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>$2,190 of $3,000</span>
            </div>
          </div>
        </div>

        {/* Accounts Section */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: isDarkMode ? '#ffffff' : '#111827' }}>Your Accounts</h2>
            {accounts.length > 0 && (
              <PlaidLink
                userId={user.id}
                onSuccess={handlePlaidSuccess}
                onExit={handlePlaidExit}
              />
            )}
          </div>

          {loading ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '32px',
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{
                display: 'inline-block',
                width: '32px',
                height: '32px',
                border: '3px solid #f3f4f6',
                borderTop: '3px solid #3b82f6',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              <p style={{ 
                marginTop: '16px', 
                color: '#6b7280',
                fontSize: '14px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>Loading accounts...</p>
            </div>
          ) : accounts.length === 0 ? (
            <div style={{
              background: isDarkMode ? '#3F0648' : 'white',
              borderRadius: '12px',
              padding: '36px 24px',
              boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
              border: isDarkMode ? '1px solid #8E28A3' : '1px solid #e5e7eb',
              textAlign: 'center'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                background: '#f8fafc',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px'
              }}>
                <Link size={36} color="#3b82f6" />
              </div>
              <h3 style={{ 
                fontSize: '18px', 
                fontWeight: '600', 
                marginBottom: '8px',
                color: isDarkMode ? '#ffffff' : '#111827',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>No accounts connected</h3>
              <p style={{ 
                color: '#6b7280', 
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
              />
            </div>
          ) : (
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              {accounts.slice(0, 4).map((account: any) => (
                <div key={account.id} style={{
                  background: isDarkMode ? '#374151' : 'white',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: isDarkMode
                    ? '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -1px rgb(0 0 0 / 0.2)'
                    : '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
                  border: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb',
                  position: 'relative',
                  overflow: 'hidden',
                  width: '250px',
                  flexShrink: 0
                }}>
                  <GuillocheCard variant="primary" className="absolute inset-0" />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    {account.institution_logo && (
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
                          background: 'white',
                          padding: '4px'
                        }}
                        onError={(e) => {
                          // Hide broken images and log for debugging
                          console.log('Failed to load logo for:', account.institution_display_name || account.institution_name)
                          ;(e.target as HTMLImageElement).style.display = 'none'
                        }}
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontWeight: '600', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: isDarkMode ? '#ffffff' : '#111827', fontSize: '16px' }}>{account.account_name}</h3>
                    </div>
                    <span style={{
                      fontSize: '11px',
                      padding: '4px 8px',
                      background: isDarkMode ? '#4b5563' : '#f1f5f9',
                      borderRadius: '12px',
                      color: isDarkMode ? '#d1d5db' : '#64748b',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      fontWeight: '500'
                    }}>
                      ****{account.mask}
                    </span>
                  </div>
                  <p style={{
                    fontSize: '22px',
                    fontWeight: '700',
                    margin: '8px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    color: isDarkMode ? '#ffffff' : '#111827'
                  }}>
                    {formatCurrency(account.balance_available || 0)}
                  </p>
                  <p style={{ fontSize: '13px', color: isDarkMode ? '#d1d5db' : '#6b7280', margin: 0, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
                    {account.institution_display_name || account.institution_name}
                  </p>
                </div>
              ))}
              {accounts.length > 4 && (
                <div
                  style={{
                    background: isDarkMode ? '#374151' : 'white',
                    borderRadius: '12px',
                    padding: '20px',
                    boxShadow: isDarkMode
                      ? '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -1px rgb(0 0 0 / 0.2)'
                      : '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
                    border: isDarkMode ? '2px dashed #4b5563' : '2px dashed #e5e7eb',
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
                    e.currentTarget.style.borderColor = isDarkMode ? '#6b7280' : '#d1d5db'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.borderColor = isDarkMode ? '#4b5563' : '#e5e7eb'
                  }}
                >
                  <ChevronRight
                    size={24}
                    color={isDarkMode ? '#9ca3af' : '#6b7280'}
                    style={{ marginBottom: '8px' }}
                  />
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: isDarkMode ? '#d1d5db' : '#6b7280',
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
                      color: isDarkMode ? '#9ca3af' : '#9ca3af',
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

        {/* Recent Transactions */}
        <div style={{ marginTop: '32px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', color: isDarkMode ? '#ffffff' : '#111827' }}>Recent Transactions</h2>
          <div style={{
            background: isDarkMode ? '#374151' : 'white',
            borderRadius: '12px',
            boxShadow: isDarkMode
              ? '0 4px 6px -1px rgb(0 0 0 / 0.3), 0 2px 4px -1px rgb(0 0 0 / 0.2)'
              : '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
            border: isDarkMode ? '1px solid #4b5563' : '1px solid #e5e7eb',
            overflow: 'hidden'
          }}>
            {recentTransactions.map((transaction, index) => (
              <div key={transaction.id} style={{
                padding: '16px 20px',
                borderBottom: index !== recentTransactions.length - 1
                  ? (isDarkMode ? '1px solid #4b5563' : '1px solid #f1f5f9')
                  : 'none',
                background: isDarkMode ? '#374151' : 'white'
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
                      background: transaction.amount > 0 ? '#dcfce7' : '#fee2e2'
                    }}>
                      {transaction.amount > 0 ? (
                        <ArrowDownRight size={20} color="#16a34a" />
                      ) : (
                        <ArrowUpRight size={20} color="#dc2626" />
                      )}
                    </div>
                    <div>
                      <p style={{ 
                        fontWeight: '600', 
                        margin: 0, 
                        fontSize: '15px',
                        color: isDarkMode ? '#ffffff' : '#111827',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}>{transaction.description}</p>
                      <p style={{
                        fontSize: '13px',
                        color: isDarkMode ? '#d1d5db' : '#6b7280',
                        margin: '2px 0 0 0',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}>{transaction.category}</p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{
                      fontWeight: '700',
                      color: transaction.amount > 0 ? '#16a34a' : '#dc2626',
                      margin: 0,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      fontSize: '15px'
                    }}>
                      {transaction.amount > 0 ? '+' : ''}{formatCurrency(transaction.amount)}
                    </p>
                    <p style={{
                      fontSize: '12px',
                      color: isDarkMode ? '#9ca3af' : '#9ca3af',
                      margin: '2px 0 0 0',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>{transaction.date}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}