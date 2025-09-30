'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  CreditCard,
  RefreshCw,
  MoreHorizontal,
  X,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle
} from 'lucide-react'
import { useColors } from '../../hooks/useColors'
import { useAuth } from '../../contexts/AuthContext'
import { createClient } from '../../utils/supabase/client'

export default function AccountsPage() {
  const { user, userRole } = useAuth()
  const [isDarkMode, setIsDarkMode] = useState(true)
  const colorSystem = useColors(isDarkMode)
  
  // Accounts management state
  const [accounts, setAccounts] = useState<any[]>([])
  const [institutions, setInstitutions] = useState<any[]>([])
  const [selectedAccount, setSelectedAccount] = useState<any>(null)
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [isAccountDeleteModalOpen, setIsAccountDeleteModalOpen] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [accountDeleteError, setAccountDeleteError] = useState<string | null>(null)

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

  // Fetch accounts data - MUST be before conditional return
  const fetchAccountsData = useCallback(async (refreshInstitutions = false) => {
    if (!user?.id) return

    setLoading(true)
    try {
      const supabase = createClient()

      // If refresh is requested, first update institution metadata from Plaid
      if (refreshInstitutions) {
        try {
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 30000)

          const response = await fetch('/api/plaid/refresh-institutions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            signal: controller.signal
          })

          clearTimeout(timeoutId)

          if (response.ok) {
            await response.json()
          }
        } catch (error) {
          if (error.name === 'AbortError') {
            console.error('Institution refresh timed out after 30 seconds')
          } else {
            console.error('Error refreshing institutions:', error)
          }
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
  }, [user?.id])

  useEffect(() => {
    if (user?.id) {
      fetchAccountsData()
    }
  }, [user?.id, fetchAccountsData])

  // No early return needed - LayoutWrapper handles authentication

  // Hide/show account
  const toggleAccountVisibility = async (accountId: string, currentHiddenState: boolean) => {
    try {
      const supabase = createClient()

      const { error } = await supabase
        .from('plaid_accounts')
        .update({ hidden: !currentHiddenState })
        .eq('id', accountId)

      if (!error) {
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

  // Delete individual account and its transactions
  const deleteAccount = async (accountId: string) => {
    try {
      const supabase = createClient()

      // First delete all transactions associated with this account
      const { error: transactionError } = await supabase
        .from('plaid_transactions')
        .delete()
        .eq('account_id', accountId)

      if (transactionError) {
        console.error('Error deleting transactions:', transactionError)
        throw new Error(`Failed to delete transactions: ${transactionError.message}`)
      }

      // Then delete the account itself
      const { error: accountError } = await supabase
        .from('plaid_accounts')
        .delete()
        .eq('id', accountId)

      if (accountError) {
        console.error('Error deleting account:', accountError)
        throw new Error(`Failed to delete account: ${accountError.message}`)
      }

      // Refresh data and close modal
      fetchAccountsData()
      setIsAccountModalOpen(false)

      // Trigger refresh of dashboard data as well
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('refreshDashboard')
        window.dispatchEvent(event)
      }

    } catch (error) {
      console.error('Error deleting account:', error)
      throw error
    }
  }

  // Handle account deletion with confirmation
  const handleDeleteAccountConfirm = async () => {
    if (!selectedAccount?.id) return

    setIsDeletingAccount(true)
    setAccountDeleteError(null)

    try {
      await deleteAccount(selectedAccount.id)
      setIsAccountDeleteModalOpen(false)
    } catch (error) {
      console.error('Error deleting account:', error)
      setAccountDeleteError('There was an error when trying to delete this account. Please try again later.')
    } finally {
      setIsDeletingAccount(false)
    }
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null || amount === undefined) return '$--'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  return (
    <>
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
            <button
              onClick={() => fetchAccountsData(true)}
              disabled={loading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 18px',
                borderRadius: '8px',
                background: colorSystem.surface,
                color: colorSystem.textPrimary,
                cursor: loading ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.2s ease',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = `${colorSystem.colors.mediumGray}`
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = `${colorSystem.surface}`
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
                  justifyContent: 'space-between',
                  padding: '20px',
                  borderBottom: `2px solid ${colorSystem.border}`
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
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
                    <h3 style={{
                      fontSize: '18px',
                      fontWeight: '600',
                      margin: 0,
                      color: colorSystem.textPrimary,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      {institution.name}
                    </h3>
                  </div>
                  <p style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
                    margin: 0,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {institution.accounts.length} account{institution.accounts.length !== 1 ? 's' : ''}
                  </p>
                </div>

                {/* Accounts List */}
                <div>
                  {institution.accounts.map((account: any, index: number) => (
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
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
                            ••••{account.mask}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'right' }}>
                            <span style={{
                              fontSize: '12px',
                              color: colorSystem.textSecondary,
                              margin: 0,
                              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                            }}>Available Balance</span>
                            <span style={{
                              fontSize: '16px',
                              fontWeight: '600',
                              margin: 0,
                              color: colorSystem.accentMint,
                              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                            }}>
                              {formatCurrency(account.balance_available)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', textAlign: 'right' }}>
                            <span style={{
                              fontSize: '12px',
                              color: colorSystem.textSecondary,
                              margin: 0,
                              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                            }}>Current Balance</span>
                            <span style={{
                              fontSize: '16px',
                              fontWeight: '600',
                              margin: 0,
                              color: colorSystem.accentGoldLight,
                              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                            }}>
                              {formatCurrency(account.balance_current)}
                            </span>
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
            background: colorSystem.surface,
            border: `2px solid ${colorSystem.border}`,
            boxShadow: isDarkMode
              ? '0 20px 25px -5px rgba(0, 0, 0, 0.4)'
              : '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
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
                color: colorSystem.textPrimary,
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
                  color: colorSystem.textSecondary,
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
                      background: colorSystem.colors.white,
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
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.account_name}
                  </h4>
                  <p style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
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
                  background: colorSystem.surface,
                  borderRadius: '8px',
                  border: `1px solid ${colorSystem.border}`
                }}>
                  <p style={{
                    fontSize: '12px',
                    color: colorSystem.textSecondary,
                    margin: '0 0 4px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Available Balance</p>
                  <p style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: 0,
                    color: colorSystem.accentMint,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {formatCurrency(selectedAccount.balance_available)}
                  </p>
                </div>
                <div style={{
                  padding: '16px',
                  background: colorSystem.surface,
                  borderRadius: '8px',
                  border: `1px solid ${colorSystem.border}`
                }}>
                  <p style={{
                    fontSize: '12px',
                    color: colorSystem.textSecondary,
                    margin: '0 0 4px 0',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Current Balance</p>
                  <p style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    margin: 0,
                    color: colorSystem.accentGoldLight,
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
                  borderBottom: `1px solid ${colorSystem.border}`
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Account Type</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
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
                  borderBottom: `1px solid ${colorSystem.border}`
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Account Number</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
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
                  borderBottom: `1px solid ${colorSystem.border}`
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Connected</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {new Date(selectedAccount.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: `1px solid ${colorSystem.border}`
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Last Updated</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {new Date(selectedAccount.updated_at).toLocaleDateString()}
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
                    color: colorSystem.textSecondary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Plaid Account ID</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segue UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.plaid_account_id || 'N/A'}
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
                  color: isDarkMode ? colorSystem.colors.white : '#1f2937',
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
              <button
                onClick={() => setIsAccountDeleteModalOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '2px solid #dc2626',
                  background: '#dc2626',
                  color: '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  fontSize: '14px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#b91c1c'
                  e.currentTarget.style.borderColor = '#b91c1c'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#dc2626'
                  e.currentTarget.style.borderColor = '#dc2626'
                }}
              >
                <Trash2 size={16} />
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account Delete Confirmation Modal */}
      {isAccountDeleteModalOpen && selectedAccount && (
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
            onClick={() => setIsAccountDeleteModalOpen(false)}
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
            background: '#ffffff',
            border: '3px solid #dc2626',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)'
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Trash2 size={24} color="#dc2626" />
                </div>
                <h2 style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  margin: 0,
                  color: '#dc2626',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>Delete Account</h2>
              </div>
              <button
                onClick={() => setIsAccountDeleteModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Warning Content */}
            <div style={{
              background: '#fef2f2',
              border: '2px solid #fecaca',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '32px'
            }}>
              <p style={{
                color: '#dc2626',
                marginBottom: '16px',
                lineHeight: '1.5',
                fontSize: '16px',
                fontWeight: '600',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Are you sure you want to delete "{selectedAccount.account_name}"?
              </p>
              <p style={{
                color: '#991b1b',
                marginBottom: '16px',
                lineHeight: '1.5',
                fontWeight: '500',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                This will permanently delete:
              </p>
              <ul style={{
                color: '#991b1b',
                marginLeft: '20px',
                lineHeight: '1.6',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                <li>🏦 The account "{selectedAccount.account_name}" (****{selectedAccount.mask})</li>
                <li>📊 All transaction history for this account</li>
                <li>💰 All financial data associated with this account</li>
              </ul>
            </div>

            {/* Error Message */}
            {accountDeleteError && (
              <div style={{
                padding: '16px',
                borderRadius: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                marginBottom: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} color="#dc2626" />
                  <p style={{
                    margin: 0,
                    color: '#b91c1c',
                    fontSize: '14px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {accountDeleteError}
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setIsAccountDeleteModalOpen(false)}
                disabled={isDeletingAccount}
                style={{
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: '2px solid #d1d5db',
                  background: '#ffffff',
                  color: '#374151',
                  cursor: isDeletingAccount ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '600',
                  opacity: isDeletingAccount ? 0.5 : 1,
                  transition: 'all 0.2s ease'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccountConfirm}
                disabled={isDeletingAccount}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  cursor: isDeletingAccount ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '700',
                  opacity: isDeletingAccount ? 0.7 : 1,
                  transition: 'all 0.2s ease',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)'
                }}
              >
                {isDeletingAccount ? (
                  <>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid #ffffff',
                      borderTop: '2px solid transparent',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }} />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Delete Account
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
