'use client'

import { useCallback, useState, useEffect, useRef } from 'react'
import { usePlaidLink } from 'react-plaid-link'

// Simple token storage with expiration
let tokenStore: {
  token: string
  expiration: string
  userId: string
  isLayer: boolean
} | null = null

// Helper functions for token management
function isTokenValid(store: typeof tokenStore): boolean {
  if (!store) return false
  const now = new Date()
  const expiration = new Date(store.expiration)
  return expiration > now
}

function storeToken(token: string, expiration: string, userId: string, isLayer: boolean) {
  console.log('Storing Link token until:', expiration)
  tokenStore = { token, expiration, userId, isLayer }
}

function getStoredToken(userId: string): typeof tokenStore {
  if (!tokenStore || tokenStore.userId !== userId) {
    return null
  }
  if (!isTokenValid(tokenStore)) {
    console.log('Stored token expired, clearing')
    tokenStore = null
    return null
  }
  console.log('Using stored Link token')
  return tokenStore
}

function clearStoredToken() {
  console.log('Clearing stored Link token after use')
  tokenStore = null
}

interface PlaidLinkProps {
  userId: string
  onSuccess?: (item_id: string, accounts: number) => void
  onExit?: () => void
}

export default function PlaidLink({ userId, onSuccess, onExit }: PlaidLinkProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [isLayer, setIsLayer] = useState(false)
  const [profilePhone, setProfilePhone] = useState<string | null>(null)
  const [layerEligible, setLayerEligible] = useState<boolean | null>(null)
  const [phoneInput, setPhoneInput] = useState('')
  const [showPhoneInput, setShowPhoneInput] = useState(false)
  const hasAttemptedTokenCreation = useRef(false)
  const layerTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Check for stored token on mount
  useEffect(() => {
    const stored = getStoredToken(userId)
    if (stored) {
      setLinkToken(stored.token)
      setIsLayer(stored.isLayer)
      hasAttemptedTokenCreation.current = true
    }
  }, [userId])

  // Create link token or session token
  const createLinkToken = useCallback(async (forceStandardLink = false) => {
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
      console.log('Token creation response:', data)

      // Check if this is a Layer session token
      if (data.is_layer && !forceStandardLink) {
        setIsLayer(true)
        setProfilePhone(data.phone_number)

        // Store Layer session token - eligibility will be checked by Plaid Link
        const token = data.session_token || data.link_token
        setLinkToken(token)
        storeToken(token, data.expiration, userId, true)

        // Store phone number for eligibility check
        if (data.phone_number) {
          setProfilePhone(data.phone_number)
        }
      } else {
        // Standard Link token
        setIsLayer(false)
        setLinkToken(data.link_token)
        storeToken(data.link_token, data.expiration, userId, false)
      }
    } catch (error) {
      console.error('Error creating link token:', error)
      // If Layer fails, try falling back to standard Link
      if (!forceStandardLink && isLayer) {
        console.log('Layer failed, attempting standard Link fallback')
        await createLinkToken(true)
      }
    } finally {
      setLoading(false)
    }
  }, [userId, isLayer])

  // Handle successful link
  const onPlaidSuccess = useCallback(async (public_token: string, metadata: any) => {
    try {
      console.log('Link success - isLayer:', isLayer, 'public_token:', public_token)

      const response = await fetch('/api/plaid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'exchange_public_token',
          public_token,
          metadata,
          userId,
          is_layer: isLayer
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to exchange public token')
      }

      const data = await response.json()
      console.log('Exchange response:', data)

      if (data.success) {
        // Clear stored token after successful use
        clearStoredToken()

        if (onSuccess) {
          if (data.is_layer) {
            // Layer returns multiple items
            onSuccess(data.items.join(','), data.accounts)
          } else {
            // Standard Link returns single item
            onSuccess(data.item_id, data.accounts)
          }
        }
      }
    } catch (error) {
      console.error('Error exchanging public token:', error)
    }
  }, [userId, onSuccess, isLayer])

  const config = {
    token: linkToken,
    onSuccess: onPlaidSuccess,
    onExit: onExit || (() => {}),
    onEvent: (eventName: string, metadata: any) => {
      console.log('Plaid Link event:', eventName, metadata)

      // Handle Layer events
      if (isLayer && eventName === 'LAYER_NOT_AVAILABLE') {
        console.log('Layer not available, silently falling back to standard Link')
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
        setLayerEligible(false)
        // Silently switch to standard Link - create regular Link token
        createLinkToken(true) // Force standard link
      } else if (isLayer && eventName === 'LAYER_READY') {
        console.log('Layer is ready for this user')
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
        setLayerEligible(true)
      }
    },
  }

  const { open, ready, submit } = usePlaidLink(config)

  // Submit phone number using Plaid Link's submit handler
  const submitPhoneNumber = useCallback(async (phoneNumber: string) => {
    try {
      console.log('Submitting phone number to Layer:', phoneNumber)
      await submit({ phone_number: phoneNumber })
      return true
    } catch (error) {
      console.error('Error submitting phone number to Layer:', error)
      return false
    }
  }, [submit])

  // Auto-create link token when component mounts
  useEffect(() => {
    if (!linkToken && !loading && !hasAttemptedTokenCreation.current) {
      console.log('Creating link token - linkToken:', linkToken, 'loading:', loading, 'hasAttempted:', hasAttemptedTokenCreation.current)
      hasAttemptedTokenCreation.current = true
      createLinkToken()
    }
  }, [linkToken, loading]) // Removed createLinkToken from deps

  // Submit phone number after Layer token is ready with proper timing (Step 3)
  useEffect(() => {
    if (isLayer && linkToken && ready && submit && profilePhone && layerEligible === null) {
      console.log('Layer token ready, waiting for Plaid Link to fully initialize before submitting phone...')
      // Wait a bit for Plaid Link to fully initialize
      const timer = setTimeout(() => {
        console.log('Submitting phone number for Layer eligibility check:', profilePhone)
        submitPhoneNumber(profilePhone).catch(error => {
          console.error('Failed to submit phone number, falling back to standard Link:', error)
          // If phone submission fails, fall back to standard Link
          createLinkToken(true)
        })

        // Set a timeout in case Layer events never fire
        layerTimeoutRef.current = setTimeout(() => {
          console.log('Layer eligibility check timed out, falling back to standard Link')
          setLayerEligible(false)
          createLinkToken(true)
        }, 10000) // 10 second timeout
      }, 1000) // Give Plaid Link time to initialize

      return () => {
        clearTimeout(timer)
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
      }
    }
  }, [isLayer, linkToken, ready, submit, profilePhone, layerEligible, submitPhoneNumber, createLinkToken])

  const getButtonText = () => {
    if (loading) return 'Loading...'
    if (isLayer) {
      if (layerEligible === null) return 'Checking Eligibility...'
      if (layerEligible === false) return 'Connect Bank Account'
      return 'Connect Bank Account (Layer)'
    }
    return 'Connect Bank Account'
  }

  const handleButtonClick = () => {
    // Simply open Plaid Link (Layer or standard)
    // Phone number eligibility check has already happened during initialization
    open()
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={handleButtonClick}
        disabled={!ready || loading || (isLayer && layerEligible === null)}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors"
      >
        {getButtonText()}
      </button>

      {!ready && !loading && (
        <button
          onClick={() => createLinkToken()}
          className="text-blue-600 hover:text-blue-700 text-sm underline"
        >
          Retry Token Creation
        </button>
      )}
    </div>
  )
}