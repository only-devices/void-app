import { useState, useCallback, useEffect } from 'react'
import { createClient } from '../utils/supabase/client'
import { logger } from '../utils/logger'

interface TransactionData {
  id: string
  merchant_name: string
  description: string
  date: string
  amount: number
  merchant_logo?: string
  account_id: string
  plaid_transaction_id: string
  transaction_type?: string
  pending?: boolean
  payment_channel?: string
  plaid_accounts?: {
    account_name: string
    plaid_institutions?: {
      logo: string
    }
  }
}

interface UseTransactionsOptions {
  limit?: number
  includeAccountInfo?: boolean
}

export function useTransactions(userId: string, options: UseTransactionsOptions = {}) {
  const { limit, includeAccountInfo = false } = options
  const [transactions, setTransactions] = useState<TransactionData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTransactions = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true)
      }
      setError(null)

      const supabase = createClient()

      let selectQuery = `
        id,
        merchant_name,
        description,
        date,
        amount,
        merchant_logo,
        account_id,
        plaid_transaction_id,
        transaction_type,
        pending,
        payment_channel
      `

      if (includeAccountInfo) {
        selectQuery += `,
        plaid_accounts(
          account_name,
          plaid_institutions(
            logo
          )
        )`
      }

      let query = supabase
        .from('plaid_transactions')
        .select(selectQuery)
        .eq('user_id', userId)
        .eq('hidden', false)
        .eq('deleted', false)
        .order('date', { ascending: false })

      if (limit) {
        query = query.limit(limit)
      }

      const { data, error } = await query

      if (error) {
        logger.error('Error fetching transactions from Supabase', error, {
          userId,
          limit,
          includeAccountInfo
        })
        setError(error.message)
        setTransactions([])
      } else if (data) {
        logger.info('Successfully fetched transactions', {
          userId,
          transactionCount: data.length,
          limit,
          includeAccountInfo
        })
        setTransactions(data as unknown as TransactionData[])
      }
    } catch (err) {
      logger.error('Unexpected error fetching transactions', err as Error, {
        userId,
        limit,
        includeAccountInfo
      })
      setError('Failed to fetch transactions')
      setTransactions([])
    } finally {
      setLoading(false)
    }
  }, [userId, limit, includeAccountInfo])

  useEffect(() => {
    if (userId && userId !== '') {
      fetchTransactions()
    } else {
      // Clear transactions and stop loading when no valid userId
      setTransactions([])
      setLoading(false)
    }
  }, [fetchTransactions, userId])

  return {
    transactions,
    loading,
    error,
    refetch: fetchTransactions
  }
}