'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../utils/supabase/client'

interface User {
  id: string
  email: string
  [key: string]: any
}

interface UseAuthReturn {
  user: User | null
  userRole: 'user' | 'admin'
  loading: boolean
}

export const useAuth = (): UseAuthReturn => {
  const [user, setUser] = useState<User | null>(null)
  const [userRole, setUserRole] = useState<'user' | 'admin'>('user')
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const initAuth = async () => {
      try {
        const supabase = createClient()
        const { data: { session } } = await supabase.auth.getSession()

        if (session?.user) {
          const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()

          if (!error && profile && !profile.deleted) {
            const mergedUser = { ...session.user, ...profile }
            setUser(mergedUser)
            setUserRole(profile.role || 'user')
          } else {
            // Redirect to login if no valid profile
            router.push('/')
            return
          }
        } else {
          // Redirect to login if not authenticated
          router.push('/')
          return
        }
      } catch (error) {
        console.error('Auth error:', error)
        router.push('/')
        return
      } finally {
        setLoading(false)
      }
    }

    initAuth()
  }, [router])

  return { user, userRole, loading }
}
