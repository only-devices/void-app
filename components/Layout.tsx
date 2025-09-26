'use client'

import React, { useState, useEffect, useCallback } from 'react'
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
  AlertTriangle,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { useColors } from '../hooks/useColors'
import { useTransactions } from '../hooks/useTransactions'
import PlaidLink from './PlaidLink'
import { useGlobalPlaidLink } from './GlobalPlaidLink'
import { createClient } from '../utils/supabase/client'

interface TransactionsPageProps {
  user: any
  colorSystem: any
  isDarkMode: boolean
  accounts: any[]
}

interface TransactionDetailsProps {
  transaction: any
  colorSystem: any
  isDarkMode: boolean
  onClose: () => void
}

// Transaction Details Modal Component
const TransactionDetailsModal: React.FC<TransactionDetailsProps> = ({ transaction, colorSystem, isDarkMode, onClose }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  return (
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
        onClick={onClose}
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
          }}>Transaction Details</h3>
          <button
            onClick={onClose}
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

        {/* Transaction Info */}
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
            <div style={{
              width: '48px',
              height: '48px',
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
                {transaction.amount < 0 ? (
                  <DollarSign size={24} color={colorSystem.warning.text} />
                ) : (
                  <ArrowUpRight size={24} color={colorSystem.success.text} />
                )}
              </div>
            </div>
            <div>
              <h4 style={{
                fontSize: '18px',
                fontWeight: '600',
                margin: 0,
                color: colorSystem.textPrimary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {transaction.merchant_name || transaction.description}
              </h4>
              <p style={{
                fontSize: '14px',
                color: colorSystem.textSecondary,
                margin: '4px 0 0 0',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {formatDate(transaction.date)}
              </p>
            </div>
          </div>

          {/* Amount Display */}
          <div style={{
            padding: '20px',
            background: colorSystem.surface,
            borderRadius: '12px',
            border: `1px solid ${colorSystem.border}`,
            textAlign: 'center',
            marginBottom: '24px'
          }}>
            <p style={{
              fontSize: '12px',
              color: colorSystem.textSecondary,
              margin: '0 0 8px 0',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>Amount</p>
            <p style={{
              fontSize: '28px',
              fontWeight: '700',
              margin: 0,
              color: transaction.amount < 0 ? colorSystem.warning.text : colorSystem.success.text,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              {formatCurrency(Math.abs(transaction.amount))}
            </p>
          </div>

          {/* Transaction Details Grid */}
          <div style={{ marginBottom: '24px' }}>
            {[
              { label: 'Transaction ID', value: transaction.plaid_transaction_id },
              { label: 'Account ID', value: transaction.account_id },
              { label: 'Type', value: transaction.transaction_type },
              { label: 'Payment Channel', value: transaction.payment_channel },
              { label: 'Status', value: transaction.pending ? 'Pending' : 'Completed' }
            ].map((detail, index) => (
              <div key={index} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 0',
                borderBottom: index < 4 ? `1px solid ${colorSystem.border}` : 'none'
              }}>
                <span style={{
                  fontSize: '14px',
                  color: colorSystem.textSecondary,
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{detail.label}</span>
                <span style={{
                  fontSize: '14px',
                  fontWeight: '500',
                  color: colorSystem.textPrimary,
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  textAlign: 'right',
                  maxWidth: '60%',
                  wordBreak: 'break-word'
                }}>{detail.value || 'N/A'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Main Transactions Page Component
const TransactionsPage: React.FC<TransactionsPageProps> = ({ user, colorSystem, isDarkMode, accounts }) => {
  const { transactions, loading } = useTransactions(user.id, {
    includeAccountInfo: true
  })
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)

  // Filter states
  const [selectedAccount, setSelectedAccount] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [dateRange, setDateRange] = useState<string>('all')

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1)
  const transactionsPerPage = 20

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }



  // Filter transactions based on current filters
  const filteredTransactions = transactions.filter(transaction => {
    const matchesAccount = selectedAccount === 'all' || transaction.account_id === selectedAccount
    const matchesSearch = searchTerm === '' ||
      transaction.merchant_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.description?.toLowerCase().includes(searchTerm.toLowerCase())

    let matchesDate = true
    if (dateRange !== 'all') {
      const transactionDate = new Date(transaction.date)
      const now = new Date()

      switch (dateRange) {
        case 'week':
          matchesDate = transactionDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          matchesDate = transactionDate >= new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          break
        case 'quarter':
          matchesDate = transactionDate >= new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
          break
      }
    }

    return matchesAccount && matchesSearch && matchesDate
  })

  // Calculate pagination
  const totalPages = Math.ceil(filteredTransactions.length / transactionsPerPage)
  const startIndex = (currentPage - 1) * transactionsPerPage
  const endIndex = startIndex + transactionsPerPage
  const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex)

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [selectedAccount, searchTerm, dateRange])

  const openTransactionDetails = (transaction: any) => {
    setSelectedTransaction(transaction)
    setIsDetailsModalOpen(true)
  }

  return (
    <div style={{ padding: '32px' }}>
      {/* Header with integrated filters */}
      <div style={{
        background: colorSystem.surface,
        borderRadius: '12px',
        padding: '20px 24px',
        marginBottom: '16px',
        border: `1px solid ${colorSystem.border}`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            margin: 0,
            color: colorSystem.textPrimary,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Transactions {filteredTransactions.length > 0 && (
              <span style={{ fontSize: '16px', fontWeight: '800', color: colorSystem.textSecondary }}>
                ({filteredTransactions.length} {filteredTransactions.length === 1 ? 'transaction' : 'transactions'})
              </span>
            )}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Account Filter */}
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: `1px solid ${colorSystem.border}`,
              background: colorSystem.surface,
              color: colorSystem.textPrimary,
              fontSize: '14px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              minWidth: '140px'
            }}
          >
            <option value="all">All Accounts</option>
            {accounts.map(account => (
              <option key={account.id} value={account.id}>
                {account.account_name}
              </option>
            ))}
          </select>

          {/* Date Range Filter */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: `1px solid ${colorSystem.border}`,
              background: colorSystem.surface,
              color: colorSystem.textPrimary,
              fontSize: '14px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              minWidth: '120px'
            }}
          >
            <option value="all">All Time</option>
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last 3 Months</option>
          </select>

          {/* Search Filter */}
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <Search
              size={16}
              color={colorSystem.textSecondary}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)'
              }}
            />
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 12px 6px 36px',
                borderRadius: '8px',
                border: `1px solid ${colorSystem.border}`,
                background: colorSystem.surface,
                color: colorSystem.textPrimary,
                fontSize: '14px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                outline: 'none'
              }}
            />
          </div>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div style={{
        background: colorSystem.surface,
        borderRadius: '12px',
        border: `1px solid ${colorSystem.border}`,
        overflow: 'hidden'
      }}>
        {loading ? (
          <div style={{
            padding: '60px',
            textAlign: 'center',
            color: colorSystem.textSecondary
          }}>
            Loading transactions...
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div style={{
            padding: '60px',
            textAlign: 'center',
            color: colorSystem.textSecondary
          }}>
            No transactions found matching your filters
          </div>
        ) : (
          paginatedTransactions.map((transaction, index) => (
            <div
              key={transaction.plaid_transaction_id}
              onClick={() => openTransactionDetails(transaction)}
              style={{
                padding: '8px 16px',
                borderBottom: index < paginatedTransactions.length - 1 ? `1px solid ${colorSystem.border}` : 'none',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
                background: 'transparent',
                minHeight: '48px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = isDarkMode ? colorSystem.darkPurple : '#f9fafb'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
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
                        <DollarSign size={16} color={colorSystem.warning.text} />
                      ) : (
                        <ArrowUpRight size={16} color={colorSystem.success.text} />
                      )}
                    </div>
                  </div>
                  <div>
                    <p style={{
                      fontWeight: '600',
                      margin: 0,
                      fontSize: '14px',
                      color: colorSystem.textPrimary,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      {transaction.merchant_name || transaction.description}
                    </p>
                    <p style={{
                      fontSize: '12px',
                      color: colorSystem.textSecondary,
                      margin: '2px 0 0 0',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      {formatDate(transaction.date)}
                      {transaction.pending && (
                        <span style={{
                          marginLeft: '8px',
                          padding: '1px 4px',
                          fontSize: '9px',
                          backgroundColor: colorSystem.accentGoldLight,
                          color: colorSystem.darkGray,
                          borderRadius: '3px'
                        }}>
                          PENDING
                        </span>
                      )}
                    </p>
                    {/* Account information */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                      {transaction.plaid_accounts?.plaid_institutions?.logo ? (
                        <img
                          src={
                            transaction.plaid_accounts.plaid_institutions.logo.startsWith('data:')
                              ? transaction.plaid_accounts.plaid_institutions.logo
                              : `data:image/png;base64,${transaction.plaid_accounts.plaid_institutions.logo}`
                          }
                          alt="Institution logo"
                          style={{
                            width: '14px',
                            height: '14px',
                            borderRadius: '3px',
                            objectFit: 'contain'
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none'
                          }}
                        />
                      ) : null}
                      <p style={{
                        fontSize: '11px',
                        color: colorSystem.textSecondary,
                        margin: 0,
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}>
                        {transaction.plaid_accounts?.account_name}
                      </p>
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{
                    fontWeight: transaction.amount > 0 ? '400' : '800',
                    margin: 0,
                    fontSize: '14px',
                    color: transaction.amount > 0 ? colorSystem.warning.text : colorSystem.success.text,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {transaction.amount > 0 ? '' : '+'}{formatCurrency(Math.abs(transaction.amount))}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '16px',
          padding: '12px 16px',
          background: colorSystem.surface,
          borderRadius: '8px',
          border: `1px solid ${colorSystem.border}`
        }}>
          <span style={{
            fontSize: '14px',
            color: colorSystem.textSecondary,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Showing {startIndex + 1}-{Math.min(endIndex, filteredTransactions.length)} of {filteredTransactions.length}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              style={{
                padding: '6px 8px',
                borderRadius: '6px',
                border: `1px solid ${colorSystem.border}`,
                background: currentPage === 1 ? colorSystem.backgroundSecondary : colorSystem.surface,
                color: currentPage === 1 ? colorSystem.textSecondary : colorSystem.textPrimary,
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                fontSize: '14px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span style={{
              fontSize: '14px',
              color: colorSystem.textPrimary,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              margin: '0 8px'
            }}>
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              style={{
                padding: '6px 8px',
                borderRadius: '6px',
                border: `1px solid ${colorSystem.border}`,
                background: currentPage === totalPages ? colorSystem.backgroundSecondary : colorSystem.surface,
                color: currentPage === totalPages ? colorSystem.textSecondary : colorSystem.textPrimary,
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                fontSize: '14px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      {isDetailsModalOpen && selectedTransaction && (
        <TransactionDetailsModal
          transaction={selectedTransaction}
          colorSystem={colorSystem}
          isDarkMode={isDarkMode}
          onClose={() => setIsDetailsModalOpen(false)}
        />
      )}
    </div>
  )
}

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
  const [isAccountDeleteModalOpen, setIsAccountDeleteModalOpen] = useState(false)
  const [isDeletingAccount, setIsDeletingAccount] = useState(false)
  const [accountDeleteError, setAccountDeleteError] = useState<string | null>(null)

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

    // Wait a moment before starting the actual sign out process
    setTimeout(async () => {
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
      } catch (error) {
        console.error('Sign out process failed:', error)
        setTimeout(() => {
          window.location.href = '/'
        }, 1500)
      }
    }, 500)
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
    // Refresh accounts after successful link
    fetchAccountsData()
  }

  const handlePlaidExit = () => {
  }

  // Handle account deletion
  const handleDeleteAccount = async () => {
    if (!user?.id) return

    setIsDeleting(true)
    setDeleteError(null) // Clear any previous error

    try {
      const { createClient } = await import('../utils/supabase/client')
      const supabase = createClient()


      // First try the RPC function
      const { data, error } = await supabase.rpc('mark_user_for_deletion', {
        p_user_id: user.id
      })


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

      } else {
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
      setDeleteError('There was an error when trying to delete your account. Please contact Void Support or try again later.')
    } finally {
      setIsDeleting(false)
    }
  }

  // Fetch accounts data and optionally refresh institution metadata
  const fetchAccountsData = async (refreshInstitutions = false) => {
    if (!user?.id) return

    try {
      const { createClient } = await import('../utils/supabase/client')
      const supabase = createClient()

      // If refresh is requested, first update institution metadata from Plaid
      if (refreshInstitutions) {
        try {
          // Create AbortController for timeout
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout

          const response = await fetch('/api/plaid/refresh-institutions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            signal: controller.signal
          })

          clearTimeout(timeoutId)

          if (response.ok) {
            const result = await response.json()
          } else {
            console.error('Institution refresh failed with status:', response.status)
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

  // Delete individual account and its transactions
  const deleteAccount = async (accountId: string) => {
    try {
      const { createClient } = await import('../utils/supabase/client')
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
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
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
        )
      case 'transactions':
        return <TransactionsPage user={user} colorSystem={colorSystem} isDarkMode={isDarkMode} accounts={accounts} />
      case 'settings':
        return (
          <div style={{ padding: '32px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: 'bold', marginBottom: '24px', color: colorSystem.textPrimary, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Settings</h1>

            {/* Settings Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

              {/* Danger Zone */}
              <div style={{
                background: colorSystem.colors.gradients.navigation,
                borderRadius: '12px',
                padding: '28px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: colorSystem.warning.text,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <AlertTriangle size={24} color={colorSystem.colors.white} />
                  </div>
                  <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: colorSystem.white, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>Danger Zone</h2>
                </div>
                <div style={{
                  marginBottom: '20px'
                }}>
                  <p style={{ color: colorSystem.white, margin: 0, fontSize: '16px', lineHeight: '1.5', fontWeight: '500', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}>
                    Once you delete your Void user profile, there is no going back. Your data will be marked for deletion and permanently removed by our cleanup process.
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
                    background: colorSystem.warning.text,
                    color: colorSystem.white,
                    cursor: 'pointer',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontSize: '16px',
                    fontWeight: '600',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Trash2 size={18} />
                  Delete Profile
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
          <div style={{ color: '#bebebeff', fontSize: '14px' }}>Loading...</div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', position: 'relative' }}>

      {/* Left Navigation - Using inline styles to ensure it works */}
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
              onClick={() => handleNavClick(item.id)}
              style={{
                width: '100%',
                padding: '12px',
                marginBottom: '8px',
                borderRadius: '8px',
                background: activeNav === item.id
                  ? colorSystem.accentMint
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
                  handleNavClick('settings')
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
                  padding: '12px 0',
                  borderBottom: `1px solid ${colorSystem.border}`
                }}>
                  <span style={{
                    fontSize: '14px',
                    color: colorSystem.textSecondary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>Institution ID</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.institution_id || 'N/A'}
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
                  }}>Plaid Item ID</span>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: colorSystem.textPrimary,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {selectedAccount.plaid_item_id || 'N/A'}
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
                Delete Linked Account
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
            background: '#ffffff',
            border: '3px solid #dc2626',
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
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '24px' }}>🚨</span>
                </div>
                <h2 style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  margin: 0,
                  color: '#dc2626',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>Delete User Profile</h2>
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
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
                Are you absolutely sure you want to delete your Void profile? This action cannot be undone!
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
                <li>📋 Your profile and account settings</li>
                <li>🏦 All connected bank accounts</li>
                <li>📊 All transaction history</li>
                <li>💰 All financial data</li>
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
                  border: '2px solid #d1d5db',
                  background: '#ffffff',
                  color: '#374151',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '600',
                  opacity: isDeleting ? 0.5 : 1,
                  transition: 'all 0.2s ease'
                }}
              >
                ✅ Cancel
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
                  background: '#dc2626',
                  color: '#ffffff',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '700',
                  opacity: isDeleting ? 0.7 : 1,
                  transition: 'all 0.2s ease',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)'
                }}
              >
                {isDeleting ? (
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
                    <span style={{ fontSize: '16px' }}>🗑️</span>
                    💀 Yes, Delete Profile
                  </>
                )}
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
        {renderPageContent()}
      </div>
    </div>
  )
}