'use client'

import { useCallback, useState, useEffect, useRef } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import { X, Check, CreditCard } from 'lucide-react'
import { useColors } from '../hooks/useColors'

// Token storage interface
interface TokenStore {
  token: string
  expiration: string
  userId: string
  isLayer: boolean
  layerEligible?: boolean | null
  phoneNumber?: string | null
}

// Global lock to prevent multiple simultaneous token creation requests
let tokenCreationLock: Promise<any> | null = null

// Session storage key for Plaid tokens
const PLAID_TOKEN_STORAGE_KEY = 'plaid_link_token'

// Debug function to check token state from browser console
if (typeof window !== 'undefined') {
  (window as any).checkPlaidToken = () => {
    return getStoredTokenFromSession()
  }

  // Cleanup function for sign out
  (window as any).clearPlaidLinkState = () => {
    clearStoredToken()
    tokenCreationLock = null
  }
}

// Helper functions for token management
function isTokenValid(store: TokenStore | null): boolean {
  if (!store) return false
  const now = new Date()
  const expiration = new Date(store.expiration)
  const isValid = expiration > now
  if (!isValid) {
    console.log('Token expired, clearing from storage')
    clearStoredToken()
  }
  return isValid
}

function storeToken(token: string, expiration: string, userId: string, isLayer: boolean, layerEligible?: boolean | null, phoneNumber?: string | null) {
  const tokenData: TokenStore = { token, expiration, userId, isLayer, layerEligible, phoneNumber }
  
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(PLAID_TOKEN_STORAGE_KEY, JSON.stringify(tokenData))
      console.log('Token stored in sessionStorage')
    } catch (error) {
      console.error('Failed to store token in sessionStorage:', error)
    }
  }
}

function getStoredTokenFromSession(): TokenStore | null {
  if (typeof window === 'undefined') return null
  
  try {
    const stored = sessionStorage.getItem(PLAID_TOKEN_STORAGE_KEY)
    if (!stored) return null
    
    const tokenData: TokenStore = JSON.parse(stored)
    if (!isTokenValid(tokenData)) {
      return null
    }
    
    return tokenData
  } catch (error) {
    console.error('Failed to retrieve token from sessionStorage:', error)
    clearStoredToken()
    return null
  }
}

function getStoredToken(userId: string): TokenStore | null {
  const tokenData = getStoredTokenFromSession()
  
  if (!tokenData || tokenData.userId !== userId) {
    return null
  }
  
  console.log('Using stored Link token from sessionStorage')
  return tokenData
}

function clearStoredToken() {
  if (typeof window !== 'undefined') {
    try {
      sessionStorage.removeItem(PLAID_TOKEN_STORAGE_KEY)
      console.log('Token cleared from sessionStorage')
    } catch (error) {
      console.error('Failed to clear token from sessionStorage:', error)
    }
  }
}

function shouldCreateNewToken(userId: string, minTimeUntilExpiry = 5 * 60 * 1000): boolean {
  const currentToken = getStoredToken(userId)
  if (!currentToken) return true
  
  const expiration = new Date(currentToken.expiration)
  const now = new Date()
  const timeUntilExpiry = expiration.getTime() - now.getTime()
  
  return timeUntilExpiry < minTimeUntilExpiry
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
  const [tokenVersion, setTokenVersion] = useState(0) // Force re-check of tokens when this changes

  const hasAttemptedTokenCreation = useRef(false)
  const layerTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const hasLoggedEligibilityCheck = useRef(false) // Track if we've already logged the eligibility check message
  const isRegeneratingAfterSuccess = useRef(false) // Track if we're regenerating token after successful Layer linking
  const isCreatingAfterHandoff = useRef(false) // Track if we're creating token after HANDOFF event
  const isCreatingAfterExit = useRef(false) // Track if we're creating token after EXIT event
  const colorSystem = useColors(isDarkMode)

  // Log component lifecycle for tab switch debugging
  useEffect(() => {

    return () => {
      if (layerTimeoutRef.current) {
        clearTimeout(layerTimeoutRef.current)
      }
    }
  }, [])


  // Check for stored token on mount - this should ALWAYS run regardless of autoCreateToken
  useEffect(() => {
    // Reset the log flag on mount/remount
    hasLoggedEligibilityCheck.current = false
    
    const stored = getStoredToken(userId)
    if (stored) {
      console.log(`📦 Loading ${stored.isLayer ? 'Layer' : 'Standard Link'} token from sessionStorage`)
      setLinkToken(stored.token)
      setIsLayer(stored.isLayer)
      // For Layer tokens from sessionStorage, always require fresh eligibility check
      // This ensures submit() is called before open() can occur, regardless of stored eligibility
      if (stored.isLayer) {
        console.log('🔄 Layer token from sessionStorage - requiring fresh eligibility check')
        console.log('🔍 Current layerEligible state:', layerEligible)
        setLayerEligible(null) // Force fresh eligibility check
        console.log('✅ Set layerEligible to null - eligibility check will be required')
      } else if (stored.layerEligible !== undefined && stored.layerEligible !== null) {
        // For standard Link tokens, restore eligibility state normally
        if (!isRegeneratingAfterSuccess.current && !isCreatingAfterHandoff.current && !isCreatingAfterExit.current) {
          setLayerEligible(stored.layerEligible)
        }
      }
      if (stored.phoneNumber) {
        setProfilePhone(stored.phoneNumber)
      }
      hasAttemptedTokenCreation.current = true

      // With global persistent PlaidLink, no need to regenerate tokens on remount
      // The usePlaidLink instance stays alive across navigation, so tokens remain valid
    } else {
      // If autoCreateToken is false but we need a token, we should still create one
      // This can happen when the global instance creates a token but this component
      // doesn't have access to it yet
    }
  }, [userId, autoCreateToken, tokenVersion]) // Include tokenVersion to re-check when tokens change

  // Create link token or session token with global lock to prevent duplicates
  const createLinkToken = useCallback(async (forceStandardLink = false, preserveLayerEligibility = false, forceNewToken = false) => {
    // Check if we already have a valid token that doesn't need renewal
    // Skip this check if we're forcing a new token (e.g., after EXIT)
    if (!forceNewToken && !shouldCreateNewToken(userId)) {
      const stored = getStoredToken(userId)
      if (stored) {
        setLinkToken(stored.token)
        setIsLayer(stored.isLayer)
        if (stored.layerEligible !== undefined && stored.layerEligible !== null) {
          setLayerEligible(stored.layerEligible)
        }
        if (stored.phoneNumber) {
          setProfilePhone(stored.phoneNumber)
        }
        return
      }
    }

    // Flag is set earlier in onPlaidSuccess callback
    // If there's already a token creation in progress, wait for it
    if (tokenCreationLock) {
      try {
        await tokenCreationLock
        // After waiting, check if we now have a valid token
        const stored = getStoredToken(userId)
        if (stored && isTokenValid(stored)) {
          setLinkToken(stored.token)
          setIsLayer(stored.isLayer)
          if (stored.layerEligible !== undefined) {
            setLayerEligible(stored.layerEligible)
          }
          return
        }
      } catch (error) {
        // Parallel token creation failed, proceeding with new request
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

        // Check if this is a Layer response
        if (data.is_layer && !forceStandardLink) {
          setIsLayer(true)
          setProfilePhone(data.phone_number)

          // For Layer, use the session_token specifically
          if (!data.session_token) {
            throw new Error('Layer response missing session_token')
          }

          setLinkToken(data.session_token)
          storeToken(data.session_token, data.expiration, userId, true, preserveLayerEligibility ? true : null, data.phone_number)

          // Store phone number for eligibility check
          if (data.phone_number) {
            setProfilePhone(data.phone_number)
          }
          
          // Increment token version to trigger re-check of stored tokens
          setTokenVersion(prev => prev + 1)
        } else {
          // Standard Link token flow
          setIsLayer(false)

          if (!data.link_token) {
            throw new Error('Standard Link response missing link_token')
          }

          setLinkToken(data.link_token)
          storeToken(data.link_token, data.expiration, userId, false, null, null)
          
          // Increment token version to trigger re-check of stored tokens
          setTokenVersion(prev => prev + 1)
        }
      } catch (error) {
        console.error('Error creating link token:', error)
        // If Layer fails, try falling back to standard Link
        if (!forceStandardLink && isLayer) {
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
      // Reset all creation flags
      isCreatingAfterExit.current = false
      isCreatingAfterHandoff.current = false
    }
  }, [userId, isLayer])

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
          userId,
          is_layer: isLayer
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to exchange public token')
      }

      const data = await response.json()

      if (data.success) {
        // Preserve Layer eligibility state based on the actual connection type
        const wasLayerConnection = data.is_layer
        
        // Fallback: If HANDOFF doesn't fire, handle token regeneration here
        if (wasLayerConnection) {
          setTimeout(() => {
            // Simulate HANDOFF event for Layer connections
            // Don't clear the token immediately - let it expire naturally
            setLayerEligible(null)
            
            // Set flag to indicate we're creating a new token after HANDOFF
            isCreatingAfterHandoff.current = true
            
            // Only create a new token if the current one is close to expiring
            const currentToken = getStoredTokenFromSession()
            if (currentToken) {
              const expiration = new Date(currentToken.expiration)
              const now = new Date()
              const timeUntilExpiry = expiration.getTime() - now.getTime()
              
              // If token expires in less than 5 minutes, create a new one
              if (timeUntilExpiry < 5 * 60 * 1000) {
                createLinkToken(false, true) // Preserve Layer eligibility
              }
            }
          }, 2000) // Longer delay to ensure HANDOFF has a chance to fire first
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

        // Dispatch dashboard refresh event for standard Link connections
        // Layer connections will dispatch their own refresh after phone submission
        if (!data.is_layer && typeof window !== 'undefined') {
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('refreshDashboard'))
          }, 1500) // 1.5 second delay to ensure backend sync completion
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
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
        setLayerEligible(false)
        // Update stored token with eligibility status before clearing
        const currentToken = getStoredTokenFromSession()
        if (currentToken && currentToken.userId === userId) {
          const updatedToken = { ...currentToken, layerEligible: false }
          storeToken(updatedToken.token, updatedToken.expiration, updatedToken.userId, updatedToken.isLayer, updatedToken.layerEligible, updatedToken.phoneNumber)
        }
        // Layer session token should be abandoned since Layer is not available
        // Clear the Layer token since we're falling back to standard Link
        clearStoredToken()
        // Reset regeneration flag since Layer is not available
        isRegeneratingAfterSuccess.current = false
        // Silently switch to standard Link - create regular Link token
        createLinkToken(true) // Force standard link
      } else if (isLayer && eventName === 'LAYER_READY') {
        if (layerTimeoutRef.current) {
          clearTimeout(layerTimeoutRef.current)
          layerTimeoutRef.current = null
        }
        // Only set layerEligible to true if we're not regenerating after successful linking
        // When regenerating, we need to submit phone number first, then set eligibility
        if (!isRegeneratingAfterSuccess.current) {
          setLayerEligible(true)
          // Update stored token with eligibility status
          const currentToken = getStoredTokenFromSession()
          if (currentToken && currentToken.userId === userId) {
            const updatedToken = { ...currentToken, layerEligible: true }
            storeToken(updatedToken.token, updatedToken.expiration, updatedToken.userId, updatedToken.isLayer, updatedToken.layerEligible, updatedToken.phoneNumber)
          }
        }
        
        // If we're regenerating after successful linking, always submit phone number to new token
        if (isRegeneratingAfterSuccess.current && profilePhone) {
          setTimeout(() => {
            submitPhoneNumber(profilePhone).catch(error => {
              console.error('Failed to submit phone number after regeneration:', error)
              // Reset flag even on error since we're not falling back
              isRegeneratingAfterSuccess.current = false
            })
          }, 100) // Small delay to ensure state is updated
        }

      } else if (isLayer && eventName === 'EXIT') {
        console.log('🚪 Layer EXIT event detected, preparing new token...')

        // Only reset eligibility if the user hasn't already successfully completed Layer linking
        // If they have completed Layer linking, preserve the eligibility state
        const currentToken = getStoredTokenFromSession()
        if (currentToken?.layerEligible !== true) {
          setLayerEligible(null)
        }

        // Generate a new Layer token after EXIT to prepare for next linking attempt
        // This ensures the user can immediately try linking again without waiting
        setTimeout(async () => {
          console.log('🔄 Creating new Layer token after EXIT...')
          isCreatingAfterExit.current = true
          try {
            await createLinkToken(false, true, true) // Preserve Layer eligibility, force new token
            console.log('✅ New Layer token created after EXIT')
          } catch (error) {
            console.error('❌ Failed to create new Layer token after EXIT:', error)
          }
        }, 500) // Small delay to ensure clean state transition
      }

      // Handle successful account linking
      if (eventName === 'HANDOFF') {
        // If this was a Layer session, reset variables and restart Layer initialization
        if (isLayer) {
          // Don't clear the token immediately - let it expire naturally
          // This allows the user to make additional connections without regenerating
          
          // Set flag to indicate we're creating a new token after HANDOFF
          isCreatingAfterHandoff.current = true
          
          // Only create a new token if the current one is close to expiring
          const currentToken = getStoredTokenFromSession()
          if (currentToken) {
            const expiration = new Date(currentToken.expiration)
            const now = new Date()
            const timeUntilExpiry = expiration.getTime() - now.getTime()
            
            // If token expires in less than 5 minutes, create a new one
            if (timeUntilExpiry < 5 * 60 * 1000) {
              setTimeout(() => {
                createLinkToken(false, true) // Preserve Layer eligibility
              }, 1000) // Small delay to ensure clean state transition
            }
          }
        }
      }
    },
  }

  const { open, ready, submit } = usePlaidLink(config)

  // Submit phone number using Plaid Link's submit handler
  const submitPhoneNumber = useCallback(async (phoneNumber: string) => {
    try {
      await submit({ phone_number: phoneNumber })
      
      // Set layerEligible to true after successful phone submission
      setLayerEligible(true)
      // Update stored token with eligibility status
      const currentToken = getStoredToken(userId)
      if (currentToken && currentToken.userId === userId) {
        const updatedToken = { ...currentToken, layerEligible: true }
        storeToken(updatedToken.token, updatedToken.expiration, updatedToken.userId, updatedToken.isLayer, updatedToken.layerEligible, updatedToken.phoneNumber)
      }
      
      // Reset flags after successful phone submission
      if (isRegeneratingAfterSuccess.current) {
        isRegeneratingAfterSuccess.current = false
      }
      if (isCreatingAfterHandoff.current) {
        isCreatingAfterHandoff.current = false
        
        // Dispatch dashboard refresh event after Layer flow is complete
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('refreshDashboard'))
        }
      }
      
      return true
    } catch (error) {
      console.error('Error submitting phone number to Layer:', error)
      return false
    }
  }, [submit, userId])

  // Simplified logic variables
  const hasLayerToken = !!(isLayer && linkToken && ready && submit && profilePhone)
  const needsEligibilityCheck = layerEligible === null
  const isLayerTokenReady = !!(isLayer && linkToken && ready && submit) // Layer token ready for eligibility check

  // Expose the open function when ready
  useEffect(() => {
    if (ready && onReady) {
      // Wrap the open function to add debugging and handle Layer initialization
      const wrappedOpen = async () => {

        // For Layer tokens, clear the stored token to ensure fresh initialization
        if (isLayer && linkToken) {
          console.log('🧹 Clearing Layer token to ensure fresh initialization flow')
          clearStoredToken()
          // Reset Layer state to force fresh initialization
          setLayerEligible(null)
          // Create a new Layer token for fresh initialization
          try {
            await createLinkToken(false, false, true) // Don't preserve eligibility, force new token
            return // Let the component re-render with the new token
          } catch (error) {
            console.error('❌ Failed to create fresh Layer token:', error)
            return
          }
        }

        // If there's no token at all, create one first
        if (!linkToken) {
          console.log('🚀 No token available, creating one on demand')
          try {
            await createLinkToken()
            // After creating the token, the component will re-render with the new token
            // and this function will be called again
            return
          } catch (error) {
            console.error('❌ Failed to create token on demand:', error)
            return
          }
        }

        // For Layer tokens, ALWAYS require eligibility check - no exceptions
        console.log('🔍 Open function debug:', {
          isLayerTokenReady,
          needsEligibilityCheck,
          isLayer,
          linkToken: !!linkToken,
          ready,
          submit: !!submit,
          layerEligible,
          profilePhone: !!profilePhone
        })
        
        // For Layer tokens, ALWAYS require eligibility check - no exceptions
        if (isLayerTokenReady) {
          // Check if we need eligibility check OR if layerEligible is not explicitly true
          if (needsEligibilityCheck || layerEligible !== true) {
            console.log('📱 Layer token requires eligibility check - submitting phone number...')

            try {
              if (profilePhone) {
                await submitPhoneNumber(profilePhone)
              } else {
                console.error('❌ No phone number available for Layer eligibility check')
                createLinkToken(true) // Force standard link
                return
              }
              // Wait for LAYER_READY or LAYER_NOT_AVAILABLE event
              // The actual open() will be called after the event is processed
              console.log('📱 Phone number submitted, waiting for Layer eligibility response...')
              return // Don't call open() yet - wait for LAYER_READY
            } catch (error) {
              console.error('❌ Layer eligibility check failed, falling back to standard Link:', error)
              createLinkToken(true) // Force standard link
              return
            }
          } else {
            console.log('✅ Layer token already eligible - opening directly')
          }
        }

        // For standard Link or already-initialized Layer, open immediately
        open()
      }
      onReady(wrappedOpen)
    }
  }, [ready, open, onReady, isLayer, linkToken, createLinkToken, hasLayerToken, needsEligibilityCheck, isLayerTokenReady, profilePhone, submitPhoneNumber, userId])

  // Auto-create link token when component mounts (only if no valid cached token exists and autoCreateToken is true)
  useEffect(() => {
    const stored = getStoredToken(userId)
    const hasValidToken = linkToken || (stored && isTokenValid(stored))

    if (autoCreateToken && !hasValidToken && !loading && !hasAttemptedTokenCreation.current) {
      hasAttemptedTokenCreation.current = true
      createLinkToken()
    }
  }, [linkToken, loading, userId, autoCreateToken]) // Added autoCreateToken to deps

  // Submit phone number after Layer token is ready with proper timing (Step 3)
  // Only do this if autoCreateToken is true (background instance) and we just created a new token
  useEffect(() => {

    // Auto-submit phone number if we have a Layer token and need eligibility check
    // Always submit for new Layer tokens (regardless of autoCreateToken setting)
    const shouldAutoSubmit = hasLayerToken && needsEligibilityCheck
    
    
    if (shouldAutoSubmit) {
      // Wait a bit for Plaid Link to fully initialize
      const timer = setTimeout(() => {
        if (profilePhone) {
          submitPhoneNumber(profilePhone).catch(error => {
          console.error('Failed to submit phone number:', error)
          // Only fall back to standard Link if this is the first time checking Layer eligibility
          // If we're regenerating after successful linking or creating after HANDOFF, don't fall back
          if (isRegeneratingAfterSuccess.current || isCreatingAfterHandoff.current) {
            // Reset flags since we're not falling back
            isRegeneratingAfterSuccess.current = false
            isCreatingAfterHandoff.current = false
          } else {
            createLinkToken(true)
          }
        })
        }

        // Set a timeout in case Layer events never fire
        layerTimeoutRef.current = setTimeout(() => {
          // Only fall back to standard Link if this is the first time checking Layer eligibility
          // If we're regenerating after successful linking or creating after HANDOFF, don't fall back
          if (isRegeneratingAfterSuccess.current || isCreatingAfterHandoff.current) {
            // Reset flags since we're not falling back
            isRegeneratingAfterSuccess.current = false
            isCreatingAfterHandoff.current = false
          } else {
            setLayerEligible(false)
            // Layer session token should be abandoned since Layer timed out
            // Reset regeneration flag since Layer timed out
            isRegeneratingAfterSuccess.current = false
            // Clear the Layer token since we're falling back to standard Link
            clearStoredToken()
            createLinkToken(true)
          }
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
        return 'Checking Eligibility...'
      } else {
        // Reset the log flag when eligibility is determined
        hasLoggedEligibilityCheck.current = false
        return '+ Connect'
      }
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
          height: isLayer ? '447px' : '608px',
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
            padding: '0px 32px 32px 32px',
            textAlign: 'center'
          }}>
            {/* Icon - only show for standard Plaid Link */}
            {!isLayer && (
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
            )}

            {/* Main heading */}
            <h1 style={{
              fontSize: '26px',
              fontWeight: '700',
              color: '#111827',
              margin: '0 0 12px 0',
              lineHeight: '1.2',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              Let's do this!
            </h1>

            {/* Subheading */}
            <p style={{
              fontSize: '15px',
              color: '#6b7280',
              margin: '0 0 32px 0',
              lineHeight: '1.5',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              Void uses Plaid to securely connect your bank accounts and provide you with insights into your spending.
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
          disabled={!ready || loading || (hasLayerToken && needsEligibilityCheck)}
          style={{
            background: (!ready || loading || (hasLayerToken && needsEligibilityCheck)) ? '#9ca3af' : colorSystem.buttonPrimary.background,
            color: 'white',
            fontWeight: '700',
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            cursor: (!ready || loading || (hasLayerToken && needsEligibilityCheck)) ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            fontSize: modal ? '14px' : '16px',
            width: '100%',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}
          onMouseEnter={(e) => {
            if (!(!ready || loading || (hasLayerToken && needsEligibilityCheck))) {
              e.currentTarget.style.background = colorSystem.buttonPrimary.backgroundHover
            }
          }}
          onMouseLeave={(e) => {
            if (!(!ready || loading || (hasLayerToken && needsEligibilityCheck))) {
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