'use client'

import { useCallback, useState, useEffect } from 'react'
import { usePlaidLink } from 'react-plaid-link'

interface PlaidLinkProps {
  userId: string
  onSuccess?: (item_id: string, accounts: number) => void
  onExit?: () => void
}

export default function PlaidLink({ userId, onSuccess, onExit }: PlaidLinkProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Create link token
  const createLinkToken = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/plaid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'create_link_token',
          userId
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to create link token')
      }

      const data = await response.json()
      setLinkToken(data.link_token)
    } catch (error) {
      console.error('Error creating link token:', error)
    } finally {
      setLoading(false)
    }
  }, [userId])

  // Handle successful link
  const onPlaidSuccess = useCallback(async (public_token: string, metadata: any) => {
    try {
      const response = await fetch('/api/plaid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'exchange_public_token',
          public_token,
          metadata,
          userId
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to exchange public token')
      }

      const data = await response.json()

      if (data.success && onSuccess) {
        onSuccess(data.item_id, data.accounts)
      }
    } catch (error) {
      console.error('Error exchanging public token:', error)
    }
  }, [userId, onSuccess])

  const config = {
    token: linkToken,
    onSuccess: onPlaidSuccess,
    onExit: onExit || (() => {}),
    onEvent: (eventName: string, metadata: any) => {
      console.log('Plaid Link event:', eventName, metadata)
    },
  }

  const { open, ready } = usePlaidLink(config)

  // Auto-create link token when component mounts
  useEffect(() => {
    if (!linkToken && !loading) {
      createLinkToken()
    }
  }, [linkToken, loading, createLinkToken])

  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={() => open()}
        disabled={!ready || loading}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors"
      >
        {loading ? 'Loading...' : 'Connect Bank Account'}
      </button>

      {!ready && !loading && (
        <button
          onClick={createLinkToken}
          className="text-blue-600 hover:text-blue-700 text-sm underline"
        >
          Retry Link Token Creation
        </button>
      )}
    </div>
  )
}