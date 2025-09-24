'use client'

import React, { useState, useEffect } from 'react'
import PlaidLinkModal from './PlaidLinkModal'
import { useColors } from '../hooks/useColors'

interface PlaidLinkWithModalProps {
  userId: string
  onSuccess?: (item_id: string, accounts: number) => void
  onExit?: () => void
  onOpen?: () => void // Callback to open the already-initialized PlaidLink
}

export default function PlaidLinkWithModal({ userId, onSuccess, onExit, onOpen }: PlaidLinkWithModalProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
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

  const handleSuccess = (item_id: string, accounts: number) => {
    setIsModalOpen(false)
    if (onSuccess) {
      onSuccess(item_id, accounts)
    }
  }

  const handleExit = () => {
    setIsModalOpen(false)
    if (onExit) {
      onExit()
    }
  }

  const handleButtonClick = () => {
    setIsModalOpen(true) // Open modal first
  }

  return (
    <>
      <button
        onClick={handleButtonClick}
        className="font-medium py-3 px-6 rounded-lg transition-colors"
        style={{
          background: colorSystem.buttonPrimary.background,
          color: colorSystem.buttonPrimary.text,
          fontWeight: '500',
          padding: '12px 24px',
          borderRadius: '8px',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          fontSize: '14px',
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

      <PlaidLinkModal
        userId={userId}
        onSuccess={handleSuccess}
        onExit={handleExit}
        onOpen={onOpen}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  )
}