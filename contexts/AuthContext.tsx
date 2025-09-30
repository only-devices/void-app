'use client'

import React, { createContext, useContext, ReactNode } from 'react'

interface User {
  id: string
  email: string
  [key: string]: any
}

interface AuthContextType {
  user: User | null
  userRole: 'user' | 'admin'
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
  user: User | null
  userRole: 'user' | 'admin'
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children, user, userRole }) => {
  return (
    <AuthContext.Provider value={{ user, userRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
