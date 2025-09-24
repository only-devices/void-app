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
  const [isLayer, setIsLayer] = useState(false)
  const [profilePhone, setProfilePhone] = useState<string | null>(null)
  const [layerEligible, setLayerEligible] = useState<boolean | null>(null)

  // Check Layer eligibility
  const checkLayerEligibility = useCallback(async (phoneNumber: string) => {
    try {
      const response = await fetch('/api/plaid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'check_layer_eligibility',
          phone_number: phoneNumber
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to check Layer eligibility')
      }

      const data = await response.json()
      console.log('Layer eligibility result:', data)

      setLayerEligible(data.eligible)
      return data.eligible
    } catch (error) {
      console.error('Error checking Layer eligibility:', error)
      setLayerEligible(false)
      return false
    }
  }, [])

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

        // If we have a phone number, check eligibility
        if (data.phone_number) {
          const eligible = await checkLayerEligibility(data.phone_number)
          if (eligible) {
            setLinkToken(data.session_token)
            return
          } else {
            // Layer not available, fallback to standard Link
            console.log('Layer not eligible, falling back to standard Link')
            await createLinkToken(true) // Force standard link
            return
          }
        } else {
          // No phone number, cannot use Layer
          console.log('No phone number available for Layer, falling back to standard Link')
          await createLinkToken(true) // Force standard link
          return
        }
      } else {
        // Standard Link token
        setIsLayer(false)
        setLinkToken(data.link_token)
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
  }, [userId, isLayer, checkLayerEligibility])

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

      if (data.success && onSuccess) {
        if (data.is_layer) {
          // Layer returns multiple items
          onSuccess(data.items.join(','), data.accounts)
        } else {
          // Standard Link returns single item
          onSuccess(data.item_id, data.accounts)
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
    },
  }

  const { open, ready } = usePlaidLink(config)

  // Auto-create link token when component mounts
  useEffect(() => {
    if (!linkToken && !loading) {
      createLinkToken()
    }
  }, [linkToken, loading, createLinkToken])

  const getButtonText = () => {
    if (loading) return 'Loading...'
    if (isLayer) {
      if (layerEligible === null) return 'Checking eligibility...'
      if (layerEligible === false) return 'Connect Bank Account (Standard)'
      return 'Connect Bank Account (Layer)'
    }
    return 'Connect Bank Account'
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        onClick={() => open()}
        disabled={!ready || loading}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors"
      >
        {getButtonText()}
      </button>

      {isLayer && profilePhone && layerEligible === false && (
        <p className="text-sm text-gray-600">
          Layer not available for this phone number. Using standard Link flow.
        </p>
      )}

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