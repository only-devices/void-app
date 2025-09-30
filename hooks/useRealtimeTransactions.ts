'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { createClient } from '../utils/supabase/client'
import { RealtimeChannel } from '@supabase/supabase-js'
import toast from 'react-hot-toast'

interface UseRealtimeTransactionsProps {
  userId: string | null
  onTransactionChange?: () => void
  onTransactionDelete?: () => void
  enabled?: boolean
  initialLoading?: boolean
}

interface ActivityState {
  isActive: boolean
  lastActivity: number
}

export function useRealtimeTransactions({
  userId,
  onTransactionChange,
  onTransactionDelete,
  enabled = true,
  initialLoading = false
}: UseRealtimeTransactionsProps) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const activityTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [activityState, setActivityState] = useState<ActivityState>({
    isActive: true,
    lastActivity: Date.now()
  })
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error'>('disconnected')
  const [isInitialized, setIsInitialized] = useState(false)

  const INACTIVITY_TIMEOUT = 30 * 60 * 1000 // 30 minutes
  const ERROR_TOAST_DELAY = 3000 // 3 seconds delay before showing error toasts

  // Update activity timestamp
  const updateActivity = useCallback(() => {
    const now = Date.now()
    setActivityState(prev => ({
      ...prev,
      lastActivity: now,
      isActive: true
    }))

    // Clear existing timeout
    if (activityTimeoutRef.current) {
      clearTimeout(activityTimeoutRef.current)
    }

    // Set new timeout for inactivity
    activityTimeoutRef.current = setTimeout(() => {
      setActivityState(prev => ({
        ...prev,
        isActive: false
      }))
    }, INACTIVITY_TIMEOUT)
  }, [])

  // Setup activity listeners
  useEffect(() => {
    if (typeof window === 'undefined') return

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click']

    const handleActivity = () => updateActivity()

    events.forEach(event => {
      window.addEventListener(event, handleActivity, true)
    })

    // Initialize activity
    updateActivity()

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity, true)
      })
      if (activityTimeoutRef.current) {
        clearTimeout(activityTimeoutRef.current)
      }
    }
  }, [updateActivity])

  // Clean up channel
  const cleanupChannel = useCallback(() => {
    if (channelRef.current) {
      channelRef.current.unsubscribe()
      channelRef.current = null
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    setConnectionStatus('disconnected')
    // Dismiss any error toasts when cleaning up
    toast.dismiss('realtime-error')
  }, [])

  // Create and setup channel
  const setupChannel = useCallback(async () => {
    if (!userId || !enabled || !activityState.isActive) {
      return
    }

    // Prevent multiple simultaneous connection attempts
    if (connectionStatus === 'connecting' || connectionStatus === 'connected') {
      return
    }

    // Clean up existing channel first
    cleanupChannel()

    try {
      setConnectionStatus('connecting')

      const supabase = createClient()
      const channelName = `transactions-${userId}`

      // Verify authentication
      const { data: authData, error: authError } = await supabase.auth.getUser()
      const { data: sessionData } = await supabase.auth.getSession()

      if (authError || !authData.user || !sessionData.session) {
        setConnectionStatus('error')
        return
      }

      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'plaid_transactions',
            filter: `user_id=eq.${userId}`
          },
          () => onTransactionChange?.()
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'plaid_transactions',
            filter: `user_id=eq.${userId}`
          },
          () => onTransactionChange?.()
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'plaid_transactions',
            filter: `user_id=eq.${userId}`
          },
          () => {
            onTransactionChange?.()
            onTransactionDelete?.()
          }
        )
        .subscribe((status, err) => {
          if (status === 'SUBSCRIBED') {
            setConnectionStatus('connected')
            setIsInitialized(true)
          } else if (status === 'CHANNEL_ERROR') {
            setConnectionStatus('error')
            // Only show toast if not in initial loading and after initialization delay
            if (!initialLoading && isInitialized) {
              setTimeout(() => {
                toast.error(
                  'Connection lost. Click to refresh transactions manually.',
                  {
                    duration: 8000,
                    id: 'realtime-error'
                  }
                )
              }, ERROR_TOAST_DELAY)
            }
          } else if (status === 'TIMED_OUT') {
            setConnectionStatus('error')
          } else if (status === 'CLOSED') {
            setConnectionStatus('disconnected')
          }
        })

      channelRef.current = channel

    } catch (error) {
      setConnectionStatus('error')
      // Only show toast if not in initial loading and after initialization delay
      if (!initialLoading && isInitialized) {
        setTimeout(() => {
          toast.error(
            'Failed to connect to live updates. Click to refresh transactions manually.',
            {
              duration: 8000,
              id: 'realtime-error'
            }
          )
        }, ERROR_TOAST_DELAY)
      }
    }
  }, [userId, enabled, activityState.isActive, onTransactionChange, onTransactionDelete, cleanupChannel, initialLoading, isInitialized, connectionStatus])

  // Setup channel when conditions are met
  useEffect(() => {
    if (userId && enabled && activityState.isActive) {
      // Add a small delay to ensure authentication is fully initialized
      const timer = setTimeout(() => {
        setupChannel()
      }, 1000)

      return () => {
        clearTimeout(timer)
        cleanupChannel()
      }
    } else {
      // Clean up immediately when user becomes null or conditions not met
      cleanupChannel()
    }

    return cleanupChannel
  }, [userId, enabled, activityState.isActive, setupChannel, cleanupChannel])

  // Handle user becoming active again after inactivity
  useEffect(() => {
    if (activityState.isActive && userId && enabled && !channelRef.current && connectionStatus === 'disconnected') {
      // Add delay to prevent rapid reconnections
      reconnectTimeoutRef.current = setTimeout(() => {
        setupChannel()
      }, 2000)
    }
  }, [activityState.isActive, userId, enabled, setupChannel, connectionStatus])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupChannel()
      if (activityTimeoutRef.current) {
        clearTimeout(activityTimeoutRef.current)
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current)
      }
    }
  }, [cleanupChannel])

  // Manual refresh function for error scenarios
  const refreshTransactions = useCallback(() => {
    toast.dismiss('realtime-error')
    onTransactionChange?.()

    // Try to reconnect with delay
    if (userId && enabled && activityState.isActive && connectionStatus !== 'connecting') {
      reconnectTimeoutRef.current = setTimeout(setupChannel, 2000)
    }
  }, [userId, enabled, activityState.isActive, onTransactionChange, setupChannel, connectionStatus])

  return {
    connectionStatus,
    isActive: activityState.isActive,
    lastActivity: activityState.lastActivity,
    refreshTransactions
  }
}