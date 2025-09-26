'use client'

import { Toaster } from 'react-hot-toast'
import { useColors } from '../hooks/useColors'
import { useEffect, useState } from 'react'

export default function ToastProvider() {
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

  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: {
          background: colorSystem.surface,
          color: colorSystem.textPrimary,
          border: `1px solid ${colorSystem.border}`,
          borderRadius: '12px',
          fontSize: '14px',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          boxShadow: isDarkMode
            ? '0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.1)'
            : '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          maxWidth: '400px'
        },
        success: {
          iconTheme: {
            primary: colorSystem.colors.accent.mintLight,
            secondary: colorSystem.surface
          }
        },
        error: {
          iconTheme: {
            primary: colorSystem.colors.status.error.text,
            secondary: colorSystem.surface
          },
          style: {
            cursor: 'pointer'
          }
        }
      }}
    />
  )
}