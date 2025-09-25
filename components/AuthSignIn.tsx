'use client'

import React, { useState, useEffect } from 'react'
import { Eye, EyeOff, Mail, Lock, AlertCircle } from 'lucide-react'
import { createClient } from '../utils/supabase/client'
import { useRouter } from 'next/navigation'
import { useColors } from '../hooks/useColors'

export default function AuthSignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(true)
  const [isHydrated, setIsHydrated] = useState(false)
  const colorSystem = useColors(isDarkMode)
  const router = useRouter()

  // Theme persistence - handle hydration mismatch
  useEffect(() => {
    setIsHydrated(true)
    const savedTheme = localStorage.getItem('theme')

    if (savedTheme === 'light') {
      setIsDarkMode(false)
      document.documentElement.classList.remove('dark')
    } else {
      // Default to dark mode (dark theme or no saved preference)
      setIsDarkMode(true)
      document.documentElement.classList.add('dark')
    }
  }, [])

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('') // Clear any previous errors including deleted user error

    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setError(error.message)
        return
      }

      if (data.user) {
        // Check if user is deleted BEFORE allowing navigation
        console.log('Checking user profile for deletion status...')
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('deleted')
          .eq('id', data.user.id)
          .single()

        if (profileError) {
          // Check if the error is "no profile found" which is expected for users without profiles
          if (profileError.code === 'PGRST116') {
            console.log('No profile found for user. Profile must be created by admin.')
            setError('No profile found. Please contact admin for account setup.')
            await supabase.auth.signOut()
            return
          }

          console.error('Error checking user profile:', profileError)
          setError('Unable to verify account status. Please try again.')
          // Sign out the user since we can't verify their status
          await supabase.auth.signOut()
          return
        }

        // Check if user is marked for deletion
        if (profile?.deleted === true) {
          console.log('User account is deleted, preventing dashboard access')
          setError('Your account has been deleted. Please contact Deficit Support for assistance.')
          // Sign out immediately to prevent any dashboard access
          await supabase.auth.signOut()
          return
        }

        // User is valid and not deleted - auth state change will handle showing dashboard
        console.log('User is valid, auth state change will handle dashboard display')
      }
    } catch (err) {
      console.error('Sign-in error:', err)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  // Prevent hydration mismatch by showing consistent state until hydrated
  if (!isHydrated) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1c1c69 0%, #2b2b82 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}>
        <div style={{ color: '#64748b', fontSize: '14px' }}>Loading...</div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: isDarkMode
        ? '#000000ff'
        : 'linear-gradient(135deg, #f5f5ff 0%, #e5fcff 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      
      <div style={{
        width: '100%',
        maxWidth: '512px',
        position: 'relative',
        zIndex: 10
      }}>
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '32px'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '512px',
            background: '#000000ff',
            borderRadius: '16px',
            marginBottom: '24px',
            position: 'relative',
            overflow: 'hidden'
          }}>
          <img src="/logos/app/void_text_black_full.png" />
          </div>
          <p style={{
            color: isDarkMode ? colorSystem.mediumGray : colorSystem.textSecondary,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Your finances don't have to be a black hole.
          </p>
          </div>

        {/* Sign In Form */}
        <div style={{
          background: colorSystem.surface,
          backdropFilter: 'blur(8px)',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
          border: `2px solid ${colorSystem.border}`,
          position: 'relative',
          overflow: 'hidden'
        }}>

          <form onSubmit={handleSignIn} style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            position: 'relative',
            zIndex: 10
          }}>
            {/* Error Message */}
            {error && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: colorSystem.error.text,
                background: colorSystem.error.background,
                padding: '12px',
                borderRadius: '8px',
                border: `1px solid ${colorSystem.error.border}`
              }}>
                <AlertCircle size={16} />
                <span style={{
                  fontSize: '14px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="email" style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: colorSystem.textPrimary,
                marginBottom: '8px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Email Address
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  paddingLeft: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  pointerEvents: 'none'
                }}>
                  <Mail size={20} color={colorSystem.textSecondary} />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    display: 'block',
                    width: '100%',
                    paddingLeft: '40px',
                    paddingRight: '12px',
                    paddingTop: '12px',
                    paddingBottom: '12px',
                    border: `2px solid ${colorSystem.border}`,
                    borderRadius: '8px',
                    background: colorSystem.surface,
                    color: colorSystem.textPrimary,
                    fontSize: '16px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    transition: 'all 0.2s ease',
                    outline: 'none'
                  }}
                  placeholder="Enter your email"
                  onFocus={(e) => {
                    e.target.style.borderColor = colorSystem.accentGold
                    e.target.style.boxShadow = `0 0 0 3px ${colorSystem.accentGold}33`
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = colorSystem.border
                    e.target.style.boxShadow = 'none'
                  }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: colorSystem.textPrimary,
                marginBottom: '8px',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: 0,
                  paddingLeft: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  pointerEvents: 'none'
                }}>
                  <Lock size={20} color={colorSystem.textSecondary} />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    display: 'block',
                    width: '100%',
                    paddingLeft: '40px',
                    paddingRight: '48px',
                    paddingTop: '12px',
                    paddingBottom: '12px',
                    border: `2px solid ${colorSystem.border}`,
                    borderRadius: '8px',
                    background: colorSystem.surface,
                    color: colorSystem.textPrimary,
                    fontSize: '16px',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    transition: 'all 0.2s ease',
                    outline: 'none'
                  }}
                  placeholder="Enter your password"
                  onFocus={(e) => {
                    e.target.style.borderColor = colorSystem.accentGold
                    e.target.style.boxShadow = `0 0 0 3px ${colorSystem.accentGold}33`
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = colorSystem.border
                    e.target.style.boxShadow = 'none'
                  }}
                />
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    right: 0,
                    paddingRight: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: colorSystem.textSecondary
                  }}
                  onClick={() => setShowPassword(!showPassword)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = colorSystem.textPrimary
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = colorSystem.textSecondary
                  }}
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                position: 'relative',
                overflow: 'hidden',
                background: colorSystem.gradients.accent,
                color: colorSystem.colors.white,
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: '600',
                paddingTop: '12px',
                paddingBottom: '12px',
                paddingLeft: '16px',
                paddingRight: '16px',
                borderRadius: '8px',
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s ease',
                opacity: loading ? 0.5 : 1
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(-1px)'
                  e.currentTarget.style.boxShadow = `0 10px 25px -5px ${colorSystem.accentGold}33`
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.transform = 'translateY(0px)'
                  e.currentTarget.style.boxShadow = 'none'
                }
              }}
            >
              <span style={{ position: 'relative', zIndex: 10 }}>
                {loading ? 'Signing In...' : 'Sign In'}
              </span>
            </button>
          </form>

          {/* Footer */}
          <div style={{
            marginTop: '24px',
            textAlign: 'center',
            position: 'relative',
            zIndex: 10
          }}>
            <p style={{
              fontSize: '14px',
              color: colorSystem.textSecondary,
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}>
              Don't have an account?{' '}
              <button
                onClick={() => router.push('/auth/signup')}
                style={{
                  color: colorSystem.accentGold,
                  fontWeight: '500',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = colorSystem.accentGoldLight
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = colorSystem.accentGold
                }}
              >
                Hit us up
              </button>
            </p>
          </div>
        </div>

        {/* Security Note */}
        <div style={{
          marginTop: '24px',
          textAlign: 'center'
        }}>
          <p style={{
            fontSize: '12px',
            color: isDarkMode ? '#a5b4fc' : colorSystem.textSecondary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            <Lock size={12} />
            <span>Secured with pretty good encryption, I think</span>
          </p>
        </div>
      </div>
    </div>
  )
}