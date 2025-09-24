'use client'

import React, { useState } from 'react'
import { Eye, EyeOff, Mail, Lock, AlertCircle } from 'lucide-react'
import { GuillocheBackground, GuillocheCard } from './GuillochePatterns'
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
  const router = useRouter()
  const colorSystem = useColors(isDarkMode)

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

        // User is valid and not deleted - proceed to dashboard
        console.log('User is valid, proceeding to dashboard')
        router.push('/dashboard')
      }
    } catch (err) {
      console.error('Sign-in error:', err)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-royal-purple-900 to-royal-purple-800 flex items-center justify-center p-4">
      {/* Guilloche Background */}
      <GuillocheBackground variant="primary" opacity={0.08} />
      
      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-royal-purple-600 rounded-2xl mb-6 relative overflow-hidden">
            <GuillocheCard variant="primary" className="absolute inset-0" />
            <span className="font-bowery text-2xl font-bold text-royal-purple-100 relative z-10">$</span>
          </div>
          <h1 className="font-plaid-sans text-3xl font-bold text-colorSystem.colors.neutral.white mb-2">
            Welcome to Deficit
          </h1>
          <p className="font-cern text-royal-purple-200">
            Sign in to your financial dashboard
          </p>
        </div>

        {/* Sign In Form */}
        <div className="bg-colorSystem.colors.neutral.white/95 backdrop-blur-sm rounded-2xl p-8 shadow-2xl border border-colorSystem.colors.neutral.white/20 relative overflow-hidden">
          <GuillocheCard variant="secondary" className="absolute inset-0" />
          
          <form onSubmit={handleSignIn} className="space-y-6 relative z-10">
            {/* Error Message */}
            {error && (
              <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
                <AlertCircle size={16} />
                <span className="font-cern text-sm">{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block font-cern text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-royal-purple-500 focus:border-royal-purple-500 font-cern transition-colors"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block font-cern text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-royal-purple-500 focus:border-royal-purple-500 font-cern transition-colors"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full relative overflow-hidden bg-gradient-to-r from-royal-purple-600 to-royal-purple-500 hover:from-royal-purple-700 hover:to-royal-purple-600 text-colorSystem.colors.neutral.white font-plaid-sans font-semibold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <GuillocheCard variant="primary" className="absolute inset-0 opacity-10" />
              <span className="relative z-10">
                {loading ? 'Signing In...' : 'Sign In'}
              </span>
            </button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center relative z-10">
            <p className="font-cern text-sm text-gray-600">
              Don't have an account?{' '}
              <button 
                onClick={() => router.push('/auth/signup')}
                className="text-royal-purple-600 hover:text-royal-purple-700 font-medium"
              >
                Contact admin
              </button>
            </p>
          </div>
        </div>

        {/* Security Note */}
        <div className="mt-6 text-center">
          <p className="font-cern text-xs text-royal-purple-200 flex items-center justify-center space-x-2">
            <Lock size={12} />
            <span>Secured with bank-level encryption</span>
          </p>
        </div>
      </div>
    </div>
  )
}