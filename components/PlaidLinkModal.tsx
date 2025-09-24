'use client'

import React, { useState, useEffect } from 'react'
import { X, Shield, Check, CreditCard } from 'lucide-react'
import { useColors } from '../hooks/useColors'

interface PlaidLinkModalProps {
  userId: string
  onSuccess?: (item_id: string, accounts: number) => void
  onExit?: () => void
  onOpen?: () => void // Function to open the already-initialized PlaidLink
  isOpen: boolean
  onClose: () => void
}

export default function PlaidLinkModal({ userId, onSuccess, onExit, onOpen, isOpen, onClose }: PlaidLinkModalProps) {
  const [isDarkMode, setIsDarkMode] = useState(true)
  const colorSystem = useColors(isDarkMode)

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


  if (!isOpen) return null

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
          background: colorSystem.colors.overlay.backdrop,
          backdropFilter: 'blur(8px)'
        }}
      />

      {/* Modal - Styled to match Plaid Link dimensions (630x308) */}
      <div style={{
        position: 'relative',
        width: '360px',
        height: '608px',
        borderRadius: '16px',
        background: colorSystem.colors.white, // Always white like Plaid Link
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
            onClick={onClose}
            style={{
              padding: '8px',
              borderRadius: '8px',
              border: 'none',
              background: 'transparent',
              color: colorSystem.textSecondary,
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = colorSystem.lightGray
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
            background: colorSystem.gradients.accent,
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
            color: colorSystem.textPrimary,
            margin: '0 0 12px 0',
            lineHeight: '1.2',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Connect your account
          </h1>

          {/* Subheading */}
          <p style={{
            fontSize: '15px',
            color: colorSystem.textSecondary,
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
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '14px'
            }}>
              <div style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: colorSystem.colors.status.success.border,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Check size={12} color="white" />
              </div>
              <span style={{
                fontSize: '14px',
                color: colorSystem.textSecondary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Read-only access to your accounts
              </span>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '14px'
            }}>
              <div style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: colorSystem.colors.status.success.border,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Check size={12} color="white" />
              </div>
              <span style={{
                fontSize: '14px',
                color: colorSystem.textSecondary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Bank-level security and encryption
              </span>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '14px'
            }}>
              <div style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: colorSystem.colors.status.success.border,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Check size={12} color="white" />
              </div>
              <span style={{
                fontSize: '14px',
                color: colorSystem.textSecondary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Automatic transaction categorization
              </span>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '32px'
            }}>
              <div style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: colorSystem.colors.status.success.border,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Check size={12} color="white" />
              </div>
              <span style={{
                fontSize: '14px',
                color: colorSystem.textSecondary,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Real-time balance and spending insights
              </span>
            </div>
          </div>

          {/* Connect Account Button */}
          <div style={{
            width: '100%'
          }}>
            <button
              onClick={() => {
                onClose() // Close modal first
                if (onOpen) {
                  onOpen() // Then call the already-initialized PlaidLink's open function
                }
              }}
              style={{
                background: colorSystem.buttonPrimary.background,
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
                e.currentTarget.style.background = colorSystem.buttonPrimary.backgroundHover
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = colorSystem.buttonPrimary.background
              }}
            >
              Connect Bank Account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}