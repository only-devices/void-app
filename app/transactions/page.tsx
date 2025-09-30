'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Search,
  ArrowUpRight,
  DollarSign,
  X
} from 'lucide-react'
import TransactionsTable from '../../components/TransactionsTable'
import { useColors } from '../../hooks/useColors'
import { useAuth } from '../../contexts/AuthContext'
import { useTransactions } from '../../hooks/useTransactions'
import { createClient } from '../../utils/supabase/client'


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

export default function TransactionsPage() {
  const { user, userRole } = useAuth()
  const [isDarkMode, setIsDarkMode] = useState(true)
  const colorSystem = useColors(isDarkMode)
  const { transactions, loading } = useTransactions(user?.id || '', {
    includeAccountInfo: true
  })
  
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null)
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false)
  const [accounts, setAccounts] = useState<any[]>([])

  // Filter states
  const [selectedAccount, setSelectedAccount] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [dateRange, setDateRange] = useState<string>('all')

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

  // Fetch accounts for filter dropdown
  useEffect(() => {
    const fetchAccounts = async () => {
      if (!user?.id) return

      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('accounts_with_institutions')
          .select('*')
          .eq('user_id', user.id)
          .eq('hidden', false)

        if (!error && data) {
          setAccounts(data)
        }
      } catch (error) {
        console.error('Error fetching accounts:', error)
      }
    }

    fetchAccounts()
  }, [user?.id])

  // No early return needed - LayoutWrapper handles authentication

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

  const openTransactionDetails = (transaction: any) => {
    setIsDetailsModalOpen(false)
    setSelectedTransaction(null)

    setTimeout(() => {
      setSelectedTransaction(transaction)
      setIsDetailsModalOpen(true)
    }, 10)
  }

  return (
    <>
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

        {/* Modern Transactions Table */}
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
            <div style={{ padding: '0' }}>
              <TransactionsTable
                transactions={filteredTransactions}
                colorSystem={colorSystem}
                isDarkMode={isDarkMode}
                onRowClick={openTransactionDetails}
              />
            </div>
          )}
        </div>

        {/* Transaction Details Modal */}
        {isDetailsModalOpen && selectedTransaction && (
          <TransactionDetailsModal
            transaction={selectedTransaction}
            colorSystem={colorSystem}
            isDarkMode={isDarkMode}
            onClose={() => {
              setIsDetailsModalOpen(false)
              setSelectedTransaction(null)
            }}
          />
        )}
      </div>
    </>
  )
}
