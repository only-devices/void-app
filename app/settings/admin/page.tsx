'use client'

import React, { useState, useEffect } from 'react'
import { Shield } from 'lucide-react'
import { useColors } from '../../../hooks/useColors'
import { useAuth } from '../../../contexts/AuthContext'

export default function AdminPage() {
  const { user, userRole } = useAuth()
  const [isDarkMode, setIsDarkMode] = useState(true)
  const colorSystem = useColors(isDarkMode)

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

  // No early return needed - LayoutWrapper handles authentication

  // Redirect non-admin users
  if (userRole !== 'admin') {
    return (
      <>
        <div style={{ padding: '32px' }}>
          <div style={{
            background: colorSystem.surface,
            borderRadius: '12px',
            padding: '40px 32px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            border: `2px solid ${colorSystem.border}`,
            textAlign: 'center'
          }}>
            <h1 style={{ 
              fontSize: '24px', 
              fontWeight: 'bold', 
              marginBottom: '16px', 
              color: colorSystem.textPrimary, 
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
            }}>
              Access Denied
            </h1>
            <p style={{ 
              color: colorSystem.textSecondary, 
              fontSize: '16px', 
              lineHeight: '1.5', 
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
            }}>
              You don't have permission to access this page. Admin privileges are required.
            </p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <div style={{ padding: '32px' }}>
        <h1 style={{ 
          fontSize: '28px', 
          fontWeight: 'bold', 
          marginBottom: '24px', 
          color: colorSystem.textPrimary, 
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
        }}>
          Admin Panel
        </h1>
        
        <div style={{
          background: colorSystem.surface,
          borderRadius: '12px',
          padding: '40px 32px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          border: `2px solid ${colorSystem.border}`,
          textAlign: 'center'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background: colorSystem.gradients.accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 24px'
          }}>
            <Shield size={40} color={colorSystem.colors.white} />
          </div>
          <h3 style={{ 
            fontSize: '20px', 
            fontWeight: '700', 
            marginBottom: '12px', 
            color: colorSystem.textPrimary, 
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
          }}>
            Admin Panel
          </h3>
          <p style={{ 
            color: colorSystem.textSecondary, 
            fontSize: '16px', 
            lineHeight: '1.5', 
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
          }}>
            Manage users and system settings here.
          </p>
        </div>
      </div>
    </>
  )
}
