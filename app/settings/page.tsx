'use client'

import React, { useState, useEffect } from 'react'
import {
  AlertTriangle,
  Trash2,
  X,
  RotateCcw
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useColors } from '../../hooks/useColors'
import { useAuth } from '../../contexts/AuthContext'
import { createClient } from '../../utils/supabase/client'

export default function SettingsPage() {
  const { user, userRole } = useAuth()
  const [isDarkMode, setIsDarkMode] = useState(true)
  const colorSystem = useColors(isDarkMode)
  const router = useRouter()
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  
  // Reset Void Profile state
  const [isResetting, setIsResetting] = useState(false)
  const [resetError, setResetError] = useState<string | null>(null)
  const [resetSuccess, setResetSuccess] = useState(false)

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

  // Handle Void Profile reset
  const handleResetVoidProfile = async () => {
    if (!user?.id) return

    setIsResetting(true)
    setResetError(null)
    setResetSuccess(false)

    try {
      const response = await fetch('/api/void-reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: user.id
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      console.log('Void profile reset successful:', result)
      setResetSuccess(true)
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setResetSuccess(false)
      }, 3000)

    } catch (error) {
      console.error('Error resetting Void profile:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      setResetError(`Failed to reset Void profile: ${errorMessage}`)
    } finally {
      setIsResetting(false)
    }
  }

  // Handle account deletion
  const handleDeleteAccount = async () => {
    if (!user?.id) return

    setIsDeleting(true)
    setDeleteError(null)

    try {
      const supabase = createClient()

      // First try the RPC function
      const { data, error } = await supabase.rpc('mark_user_for_deletion', {
        p_user_id: user.id
      })

      if (error) {
        console.error('RPC function failed, trying direct table update:', error)

        // Fallback: directly update the profile table to mark as deleted
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ deleted: true })
          .eq('id', user.id)

        if (profileError) {
          console.error('Direct profile update failed:', profileError)
          throw new Error(`Failed to mark account for deletion: ${profileError.message}`)
        }
      }

      // Close modal and sign out user
      setIsDeleteModalOpen(false)

      // Sign out user after marking for deletion
      setTimeout(async () => {
        try {
          // Clear PlaidLink state before signing out
          if (typeof window !== 'undefined') {
            try {
              if ((window as any).clearPlaidLinkState) {
                (window as any).clearPlaidLinkState()
              }
              if ((window as any).clearGlobalPlaidState) {
                (window as any).clearGlobalPlaidState()
              }
            } catch (error) {
              console.warn('Error clearing PlaidLink state:', error)
            }
          }

          const { error } = await supabase.auth.signOut()
          if (error) {
            console.error('Sign out error:', error)
          }

          // Redirect to home page
          router.push('/')
        } catch (error) {
          console.error('Sign out process failed:', error)
          router.push('/')
        }
      }, 1000)

    } catch (error) {
      console.error('Error deleting account:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      setDeleteError('There was an error when trying to delete your account. Please contact Void Support or try again later.')
    } finally {
      setIsDeleting(false)
    }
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
          Settings
        </h1>

        {/* Settings Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Reset Void Profile */}
          <div style={{
            background: colorSystem.colors.gradients.navigation,
            borderRadius: '12px',
            padding: '28px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: colorSystem.colors.accent.mint,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <RotateCcw size={24} color={colorSystem.colors.white} />
              </div>
              <h2 style={{ 
                fontSize: '20px', 
                fontWeight: '700', 
                margin: 0, 
                color: colorSystem.white, 
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
              }}>
                Reset Void Profile
              </h2>
            </div>
            <div style={{
              marginBottom: '20px'
            }}>
              <p style={{ 
                color: colorSystem.white, 
                margin: 0, 
                fontSize: '16px', 
                lineHeight: '1.5', 
                fontWeight: '500', 
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
              }}>
                Reset your Void profile data while preserving your user account. This will clear your Void-specific data but keep your account active.
              </p>
            </div>

            {/* Success Message */}
            {resetSuccess && (
              <div style={{
                marginBottom: '16px',
                padding: '12px 16px',
                borderRadius: '8px',
                background: colorSystem.colors.status.success.text,
                color: colorSystem.colors.white,
                fontSize: '14px',
                fontWeight: '500'
              }}>
                ✅ Void profile reset successfully!
              </div>
            )}

            {/* Error Message */}
            {resetError && (
              <div style={{
                marginBottom: '16px',
                padding: '12px 16px',
                borderRadius: '8px',
                background: colorSystem.colors.status.error.text,
                color: colorSystem.colors.white,
                fontSize: '14px',
                fontWeight: '500'
              }}>
                ❌ {resetError}
              </div>
            )}

            <button
              onClick={handleResetVoidProfile}
              disabled={isResetting}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '14px 24px',
                borderRadius: '8px',
                background: isResetting ? colorSystem.colors.mediumGray : colorSystem.colors.accent.mint,
                color: colorSystem.white,
                cursor: isResetting ? 'not-allowed' : 'pointer',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontSize: '16px',
                fontWeight: '600',
                transition: 'all 0.2s ease',
                opacity: isResetting ? 0.7 : 1
              }}
            >
              <RotateCcw size={18} />
              {isResetting ? 'Resetting...' : 'Reset Void Profile'}
            </button>
          </div>

          {/* Danger Zone */}
          <div style={{
            background: colorSystem.colors.gradients.navigation,
            borderRadius: '12px',
            padding: '28px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: colorSystem.warning.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <AlertTriangle size={24} color={colorSystem.colors.white} />
              </div>
              <h2 style={{ 
                fontSize: '20px', 
                fontWeight: '700', 
                margin: 0, 
                color: colorSystem.white, 
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
              }}>
                Danger Zone
              </h2>
            </div>
            <div style={{
              marginBottom: '20px'
            }}>
              <p style={{ 
                color: colorSystem.white, 
                margin: 0, 
                fontSize: '16px', 
                lineHeight: '1.5', 
                fontWeight: '500', 
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' 
              }}>
                Once you delete your Void user profile, there is no going back. Your data will be marked for deletion and permanently removed by our cleanup process.
              </p>
            </div>

            <button
              onClick={() => setIsDeleteModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '14px 24px',
                borderRadius: '8px',
                background: colorSystem.warning.text,
                color: colorSystem.white,
                cursor: 'pointer',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontSize: '16px',
                fontWeight: '600',
                transition: 'all 0.2s ease'
              }}
            >
              <Trash2 size={18} />
              Delete Profile
            </button>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {isDeleteModalOpen && (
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
            onClick={() => setIsDeleteModalOpen(false)}
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.3)',
              backdropFilter: 'blur(4px)'
            }}
          />

          {/* Modal */}
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '500px',
            margin: '0 16px',
            borderRadius: '16px',
            padding: '32px',
            background: '#ffffff',
            border: '3px solid #dc2626',
            boxShadow: 'colorSystem.colors.shadows.xl'
          }}>
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span style={{ fontSize: '24px' }}>🚨</span>
                </div>
                <h2 style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  margin: 0,
                  color: '#dc2626',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>Delete User Profile</h2>
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#6b7280',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Warning Content */}
            <div style={{
              background: '#fef2f2',
              border: '2px solid #fecaca',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '32px'
            }}>
              <p style={{
                color: '#dc2626',
                marginBottom: '16px',
                lineHeight: '1.5',
                fontSize: '16px',
                fontWeight: '600',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Are you absolutely sure you want to delete your Void profile? This action cannot be undone!
              </p>
              <p style={{
                color: '#991b1b',
                marginBottom: '16px',
                lineHeight: '1.5',
                fontWeight: '500',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                This will permanently delete:
              </p>
              <ul style={{
                color: '#991b1b',
                marginLeft: '20px',
                lineHeight: '1.6',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                <li>📋 Your profile and account settings</li>
                <li>🏦 All connected bank accounts</li>
                <li>📊 All transaction history</li>
                <li>💰 All financial data</li>
              </ul>
            </div>

            {/* Error Message */}
            {deleteError && (
              <div style={{
                padding: '16px',
                borderRadius: '8px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                marginBottom: '24px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} color="colorSystem.error.text" />
                  <p style={{
                    margin: 0,
                    color: '#b91c1c',
                    fontSize: '14px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {deleteError}
                  </p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
                style={{
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: '2px solid #d1d5db',
                  background: '#ffffff',
                  color: '#374151',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '600',
                  opacity: isDeleting ? 0.5 : 1,
                  transition: 'all 0.2s ease'
                }}
              >
                ✅ Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontSize: '14px',
                  fontWeight: '700',
                  opacity: isDeleting ? 0.7 : 1,
                  transition: 'all 0.2s ease',
                  boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)'
                }}
              >
                {isDeleting ? (
                  <>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid #ffffff',
                      borderTop: '2px solid transparent',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }} />
                    Deleting...
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: '16px' }}>🗑️</span>
                    💀 Yes, Delete Profile
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
