'use client'

import { useCallback, useState, useEffect, useRef } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { X, Check, CreditCard } from 'lucide-react'
import { useColors } from '../hooks/useColors'

// Simple token storage with expiration
let tokenStore: {
  token: string
  expiration: string
  userId: string
  isLayer: boolean
  layerEligible?: boolean | null
  phoneNumber?: string | null
} | null = null

// Global lock to prevent multiple simultaneous token creation requests
let tokenCreationLock: Promise<any> | null = null

// Debug function to check token state from browser console
if (typeof window !== 'undefined') {
  (window as any).checkPlaidToken = () => {
    console.log('🔍 Current PlaidLink Token State:', {
      hasTokenStore: !!tokenStore,
      tokenStore: tokenStore ? {
        userId: tokenStore.userId,
        isLayer: tokenStore.isLayer,
        layerEligible: tokenStore.layerEligible,
        hasPhoneNumber: !!tokenStore.phoneNumber,
        tokenLength: tokenStore.token.length,
        fullToken: tokenStore.token, // Show full token
        expiration: tokenStore.expiration,
        valid: isTokenValid(tokenStore)
      } : null,
      tokenCreationInProgress: !!tokenCreationLock
    })
    return tokenStore
  }

  // Cleanup function for sign out
  (window as any).clearPlaidLinkState = () => {
    console.log('🧹 Clearing PlaidLink state for sign out...')
    tokenStore = null
    tokenCreationLock = null
    console.log('✅ PlaidLink state cleared')
  }
}

// Helper functions for token management
function isTokenValid(store: typeof tokenStore): boolean {
  if (!store) return false
  const now = new Date()
  const expiration = new Date(store.expiration)
  const isValid = expiration > now
  if (!isValid) {
    console.log('Token expired:', expiration.toISOString(), 'vs now:', now.toISOString())
  }
  return isValid
}

function storeToken(token: string, expiration: string, userId: string, isLayer: boolean, layerEligible?: boolean | null, phoneNumber?: string | null) {
  console.log('Storing Link token until:', expiration)
  tokenStore = { token, expiration, userId, isLayer, layerEligible, phoneNumber }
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
  autoCreateToken?: boolean // Control whether to automatically create token on mount
  onReady?: (openFunction: () => void) => void // Callback to expose the open function
  renderButton?: boolean // Control whether to render the button (default: true)
  modal?: boolean // Whether to render as modal instead of inline button
  onOpen?: () => void // Function to open the already-initialized PlaidLink (for modal mode)
}

export default function PlaidLink({ userId, onSuccess, onExit, autoCreateToken = true, onReady, renderButton = true, modal = false, onOpen }: PlaidLinkProps) {
  const [linkToken, setLinkToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [isLayer, setIsLayer] = useState(false)
  const [profilePhone, setProfilePhone] = useState<string | null>(null)
  const [layerEligible, setLayerEligible] = useState<boolean | null>(null)
  const [isDarkMode] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const hasAttemptedTokenCreation = useRef(false)
  const layerTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const isManualInitialization = useRef(false) // Track if Layer init was triggered manually
  const colorSystem = useColors(isDarkMode)

  // Log component lifecycle for tab switch debugging
  useEffect(() => {
    console.log('🔄 PlaidLink component mounted/updated:', {
      userId,
      autoCreateToken,
      renderButton,
      hasToken: !!linkToken,
      isLayer,
      layerEligible,
      tokenStore: tokenStore ? {
        userId: tokenStore.userId,
        isLayer: tokenStore.isLayer,
        layerEligible: tokenStore.layerEligible,
        valid: isTokenValid(tokenStore)
      } : null
    })

    return () => {
      console.log('🚨 PlaidLink component UNMOUNTING - this should NOT happen with global instance!')
      console.log('Token store at unmount:', {
        hasTokenStore: !!tokenStore,
        tokenValid: tokenStore ? isTokenValid(tokenStore) : false,
        isLayer: tokenStore?.isLayer,
        layerEligible: tokenStore?.layerEligible
      })
      if (layerTimeoutRef.current) {
        clearTimeout(layerTimeoutRef.current)
      }
    }
  }, [])


  // Check for stored token on mount - this should ALWAYS run regardless of autoCreateToken
  useEffect(() => {
    const stored = getStoredToken(userId)
    if (stored) {
      console.log('🔄 Restoring cached token for user:', userId, 'isLayer:', stored.isLayer, 'layerEligible:', stored.layerEligible, 'phoneNumber:', stored.phoneNumber)
      setLinkToken(stored.token)
      setIsLayer(stored.isLayer)
      if (stored.layerEligible !== undefined && stored.layerEligible !== null) {
        setLayerEligible(stored.layerEligible)
        console.log('✅ Restored Layer eligibility:', stored.layerEligible)
      } else {
        console.log('❌ Layer eligibility is null/undefined, will need to check eligibility:', stored.layerEligible)
      }
      if (stored.phoneNumber) {
        setProfilePhone(stored.phoneNumber)
        console.log('Restored phone number:', stored.phoneNumber)
      }
      hasAttemptedTokenCreation.current = true

      // With global persistent PlaidLink, no need to regenerate tokens on remount
      // The usePlaidLink instance stays alive across navigation, so tokens remain valid
    } else {
      console.log('No cached token found for user:', userId)
    }
  }, [userId, autoCreateToken]) // Removed createLinkToken from deps to avoid initialization error

  // Create link token or session token with global lock to prevent duplicates
  const createLinkToken = useCallback(async (forceStandardLink = false) => {
    // If there's already a token creation in progress, wait for it
    if (tokenCreationLock) {
      console.log('Token creation already in progress, waiting...')
      try {
        await tokenCreationLock
        // After waiting, check if we now have a valid token
        const stored = getStoredToken(userId)
        if (stored && isTokenValid(stored)) {
          console.log('Using token created by parallel request')
          setLinkToken(stored.token)
          setIsLayer(stored.isLayer)
          if (stored.layerEligible !== undefined) {
            setLayerEligible(stored.layerEligible)
          }
          return
        }
      } catch (error) {
        console.log('Parallel token creation failed, proceeding with new request')
      }
    }

    // Create new token creation promise
    tokenCreationLock = (async () => {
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

        // Check if this is a Layer response
        if (data.is_layer && !forceStandardLink) {
          console.log('Setting up Layer flow with session token, phone_number:', data.phone_number)
          setIsLayer(true)
          setProfilePhone(data.phone_number)

          // For Layer, use the session_token specifically
          if (!data.session_token) {
            throw new Error('Layer response missing session_token')
          }

          console.log('🆕 Created new Layer token:', {
            tokenLength: data.session_token.length,
            fullToken: data.session_token,
            expiration: data.expiration,
            phoneNumber: data.phone_number
          })
          setLinkToken(data.session_token)
          storeToken(data.session_token, data.expiration, userId, true, null, data.phone_number)

          // Store phone number for eligibility check
          if (data.phone_number) {
            setProfilePhone(data.phone_number)
          }
        } else {
          // Standard Link token flow
          console.log('Setting up standard Link flow with link token')
          setIsLayer(false)

          if (!data.link_token) {
            throw new Error('Standard Link response missing link_token')
          }

          setLinkToken(data.link_token)
          storeToken(data.link_token, data.expiration, userId, false, null, null)
        }
      } catch (error) {
        console.error('Error creating link token:', error)
        // If Layer fails, try falling back to standard Link
        if (!forceStandardLink && isLayer) {
          console.log('Layer failed, attempting standard Link fallback')
          await createLinkToken(true)
        }
        throw error // Re-throw to mark this attempt as failed
      } finally {
        setLoading(false)
      }
    })()

    try {
      await tokenCreationLock
    } finally {
      tokenCreationLock = null // Clear the lock when done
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

        // For Layer-eligible users, create a new Layer token after successful connection
        if (isLayer && layerEligible === true) {
          console.log('Layer account successfully connected, creating new Layer token for additional connections')
          setTimeout(() => {
            createLinkToken() // This will create a new Layer token and go through eligibility check
          }, 1000) // Small delay to ensure clean state transition
        }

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
        console.log('Layer not available, destroying Layer token and falling back to standard Link')
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
        setLayerEligible(false)
        // Update stored token with eligibility status before clearing
        if (tokenStore && tokenStore.userId === userId) {
          tokenStore.layerEligible = false
          console.log('Updated tokenStore with Layer eligibility: false')
        }
        // Layer session token should be abandoned since Layer is not available
        console.log('Abandoning Layer session token')
        // Clear the Layer token since we're falling back to standard Link
        clearStoredToken()
        // Silently switch to standard Link - create regular Link token
        createLinkToken(true) // Force standard link
      } else if (isLayer && eventName === 'LAYER_READY') {
        console.log('✅ Layer is ready for this user')
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
        setLayerEligible(true)
        // Update stored token with eligibility status
        if (tokenStore && tokenStore.userId === userId) {
          tokenStore.layerEligible = true
          console.log('Updated tokenStore with Layer eligibility: true')
        }

        // If this LAYER_READY was triggered by a manual open() call (not background initialization),
        // automatically open Layer now that it's ready
        if (isManualInitialization.current) {
          console.log('🚀 Layer ready after manual initialization - opening Layer interface')
          isManualInitialization.current = false // Reset flag
          setTimeout(() => open(), 100) // Small delay to ensure state is updated
        }
      } else if (isLayer && eventName === 'EXIT') {
        console.log('Layer session exited - preserving token but resetting eligibility for next initialization')
        console.log('🔍 Full token details before EXIT:', {
          hasTokenStore: !!tokenStore,
          tokenStoreUserId: tokenStore?.userId,
          currentUserId: userId,
          tokenValid: tokenStore ? isTokenValid(tokenStore) : false,
          layerEligible: tokenStore?.layerEligible,
          isLayer: tokenStore?.isLayer,
          fullToken: tokenStore?.token, // Show full token
          expiration: tokenStore?.expiration,
          phoneNumber: tokenStore?.phoneNumber
        })

        // Reset component eligibility state but preserve the stored eligibility
        // This allows the next open() to restore from storage instead of re-checking
        setLayerEligible(null)
        console.log('Reset component Layer eligibility to null, but preserving storage eligibility for restoration')

        console.log('🔍 Token preserved, eligibility reset for re-initialization:', {
          hasTokenStore: !!tokenStore,
          tokenValid: tokenStore ? isTokenValid(tokenStore) : false,
          fullToken: tokenStore?.token,
          storageLayerEligible: tokenStore?.layerEligible, // Should still be true in storage
          componentLayerEligible: layerEligible // Component state should be null
        })

        // Debug: Check token state in a moment to see if anything changes it
        setTimeout(() => {
          console.log('🕒 Token state 1 second after EXIT:', {
            tokenStore: tokenStore ? {
              layerEligible: tokenStore.layerEligible, // Should still be true
              token: tokenStore.token
            } : null,
            componentState: {
              layerEligible, // Should be null
              isLayer,
              linkToken
            }
          })
        }, 1000)
      }
    },
  }

  const { open, ready, submit } = usePlaidLink(config)

  // Log the config and state for debugging
  console.log('PlaidLink config and state:', {
    hasToken: !!config.token,
    token: config.token?.substring(0, 20) + '...', // Show first 20 chars only
    isLayer,
    layerEligible,
    profilePhone,
    ready
  })

  // Expose the open function when ready
  useEffect(() => {
    if (ready && onReady) {
      console.log('PlaidLink ready, exposing open function to parent')
      // Wrap the open function to add debugging and handle Layer initialization
      const wrappedOpen = async () => {
        console.log('🚀 State when opening Layer attempt:', {
          isLayer,
          layerEligible,
          profilePhone,
          ready,
          hasToken: !!linkToken,
          tokenType: isLayer ? 'Layer session token' : 'Standard link token',
          fullToken: linkToken, // Show the actual token being used
          tokenStoreToken: tokenStore?.token, // Compare with stored token
          tokensMatch: linkToken === tokenStore?.token
        })

        // For Layer tokens, check if we need to restore eligibility or run fresh initialization
        if (isLayer && layerEligible === null && profilePhone && submit) {
          // Check if we have a stored token that was previously eligible
          const stored = getStoredToken(userId)
          if (stored && stored.layerEligible === true && stored.token === linkToken) {
            console.log('🔄 Restoring Layer eligibility from storage for reused token')
            setLayerEligible(true)
            // Open immediately since we know this token is eligible
            setTimeout(() => open(), 100)
            return
          }

          console.log('🔄 Layer token exists but not initialized - running eligibility check before open()')
          isManualInitialization.current = true // Mark this as manual initialization
          try {
            await submitPhoneNumber(profilePhone)
            // Wait for LAYER_READY or LAYER_NOT_AVAILABLE event
            // The actual open() will be called after the event is processed
            console.log('📱 Phone number submitted, waiting for Layer eligibility response...')
            return // Don't call open() yet - wait for LAYER_READY
          } catch (error) {
            console.error('❌ Layer eligibility check failed, falling back to standard Link:', error)
            isManualInitialization.current = false
            createLinkToken(true) // Force standard link
            return
          }
        }

        // For standard Link or already-initialized Layer, open immediately
        open()
      }
      onReady(wrappedOpen)
    }
  }, [ready, open, onReady])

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

  // Auto-create link token when component mounts (only if no valid cached token exists and autoCreateToken is true)
  useEffect(() => {
    const stored = getStoredToken(userId)
    const hasValidToken = linkToken || (stored && isTokenValid(stored))

    if (autoCreateToken && !hasValidToken && !loading && !hasAttemptedTokenCreation.current) {
      console.log('Creating link token - linkToken:', linkToken, 'loading:', loading, 'hasAttempted:', hasAttemptedTokenCreation.current, 'stored:', !!stored)
      hasAttemptedTokenCreation.current = true
      createLinkToken()
    }
  }, [linkToken, loading, userId, autoCreateToken]) // Added autoCreateToken to deps

  // Submit phone number after Layer token is ready with proper timing (Step 3)
  // Only do this if autoCreateToken is true (background instance) and we just created a new token
  useEffect(() => {
    // Debug: log all conditions for phone submission
    if (isLayer && autoCreateToken) {
      console.log('Phone submission conditions check:', {
        isLayer,
        linkToken: !!linkToken,
        ready,
        submit: !!submit,
        profilePhone,
        layerEligible,
        autoCreateToken,
        hasStoredToken: !!tokenStore,
        isTokenReused: tokenStore && linkToken === tokenStore.token,
        shouldSubmit: isLayer && linkToken && ready && submit && profilePhone && layerEligible === null && autoCreateToken && !isManualInitialization.current
      })
    }

    // Only auto-submit for newly created tokens in background, not reused ones
    if (isLayer && linkToken && ready && submit && profilePhone && layerEligible === null && autoCreateToken && !isManualInitialization.current) {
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
          console.log('Layer eligibility check timed out, destroying Layer token and falling back to standard Link')
          setLayerEligible(false)
          // Layer session token should be abandoned since Layer timed out
          console.log('Abandoning Layer session token due to timeout')
          // Clear the Layer token since we're falling back to standard Link
          clearStoredToken()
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
  }, [isLayer, linkToken, ready, submit, profilePhone, layerEligible, submitPhoneNumber, createLinkToken, autoCreateToken])

  const getButtonText = () => {
    if (loading) return 'Loading...'
    if (isLayer) {
      if (layerEligible === null) {
        console.log('Button showing "Checking Eligibility..." - isLayer:', isLayer, 'layerEligible:', layerEligible, 'autoCreateToken:', autoCreateToken)
        return 'Checking Eligibility...'
      }
      return '+ Connect'
    }
    return '+ Connect'
  }

  const handleButtonClick = () => {
    if (modal) {
      setIsModalOpen(true) // Open modal first
    } else {
      // Simply open Plaid Link (Layer or standard)
      // Phone number eligibility check has already happened during initialization
      open()
    }
  }

  const handleModalOpen = () => {
    setIsModalOpen(false) // Close modal first
    if (modal && onOpen) {
      onOpen() // Use the provided onOpen function for modal mode
    } else {
      open() // Use direct open for inline mode
    }
  }

  const handleModalClose = () => {
    setIsModalOpen(false)
  }

  // If renderButton is false, return null (no UI)
  if (!renderButton) {
    return null
  }

  const renderModal = () => {
    if (!isModalOpen) return null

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
          onClick={handleModalClose}
          style={{
            position: 'absolute',
            inset: 0,
            background: colorSystem.colors.overlay.backdrop,
            backdropFilter: 'blur(8px)'
          }}
        />

        {/* Modal */}
        <div style={{
          position: 'relative',
          width: '360px',
          height: '608px',
          borderRadius: '16px',
          background: '#ffffff',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          {/* Header with close button */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '16px 20px 0 20px'
          }}>
            <button
              onClick={handleModalClose}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                background: 'transparent',
                color: '#6b7280',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f3f4f6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent'
              }}
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            padding: '24px 32px 32px 32px',
            textAlign: 'center'
          }}>
            {/* Icon */}
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px auto'
            }}>
              <CreditCard size={32} color="white" />
            </div>

            {/* Main heading */}
            <h1 style={{
              fontSize: '26px',
              fontWeight: '700',
              color: '#111827',
              margin: '0 0 12px 0',
              lineHeight: '1.2',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              Connect your account
            </h1>

            {/* Subheading */}
            <p style={{
              fontSize: '15px',
              color: '#6b7280',
              margin: '0 0 32px 0',
              lineHeight: '1.5',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              Deficit uses Plaid to securely connect your bank accounts and provide you with insights into your spending.
            </p>

            {/* Benefits list */}
            <div style={{
              textAlign: 'left',
              marginBottom: 'auto'
            }}>
              {[
                'Read-only access to your accounts',
                'Bank-level security and encryption',
                'Automatic transaction categorization',
                'Real-time balance and spending insights'
              ].map((benefit, index) => (
                <div key={index} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginBottom: '14px'
                }}>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: '#10b981',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Check size={12} color="white" />
                  </div>
                  <span style={{
                    fontSize: '14px',
                    color: '#374151',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {benefit}
                  </span>
                </div>
              ))}
            </div>

            {/* Connect Account Button */}
            <div style={{
              width: '100%',
              marginTop: '32px'
            }}>
              <button
                onClick={handleModalOpen}
                style={{
                  background: '#2563eb',
                  color: 'white',
                  fontWeight: '500',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  fontSize: '16px',
                  width: '100%',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#1d4ed8'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#2563eb'
                }}
              >
                Connect Account
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {modal && renderModal()}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <button
          onClick={handleButtonClick}
          disabled={!ready || loading || (isLayer && layerEligible === null)}
          style={{
            background: (!ready || loading || (isLayer && layerEligible === null)) ? '#9ca3af' : colorSystem.buttonPrimary.background,
            color: 'white',
            fontWeight: '500',
            padding: '12px 24px',
            borderRadius: '8px',
            border: 'none',
            cursor: (!ready || loading || (isLayer && layerEligible === null)) ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            fontSize: modal ? '14px' : '16px',
            width: '100%',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}
          onMouseEnter={(e) => {
            if (!(!ready || loading || (isLayer && layerEligible === null))) {
              e.currentTarget.style.background = colorSystem.buttonPrimary.backgroundHover
            }
          }}
          onMouseLeave={(e) => {
            if (!(!ready || loading || (isLayer && layerEligible === null))) {
              e.currentTarget.style.background = colorSystem.buttonPrimary.background
            }
          }}
        >
          {getButtonText()}
        </button>

        {!modal && !ready && !loading && (
          <button
            onClick={() => createLinkToken()}
            style={{
              color: '#2563eb',
              background: 'transparent',
              border: 'none',
              fontSize: '14px',
              textDecoration: 'underline',
              cursor: 'pointer',
              padding: '8px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#1d4ed8'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#2563eb'
            }}
          >
            Retry Token Creation
          </button>
        )}
      </div>
    </>
  )
}