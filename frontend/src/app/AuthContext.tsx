import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { ACCESS_TOKEN_KEY, api } from '../services/api'
import { isDemoMode, setDemoMode } from '../services/dataProvider'
import { MOCK_USER } from '../data/mockData'
import type { UserProfile } from '../types'

interface AuthContextValue {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  isDemo: boolean
  login: (email: string, password: string) => Promise<void>
  register: (fullName: string, email: string, password: string) => Promise<void>
  enterDemoMode: () => void
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    if (isDemoMode()) {
      setUser(MOCK_USER)
      setIsDemo(true)
      setIsLoading(false)
      return
    }
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (!token) {
      setUser(null)
      setIsDemo(false)
      setIsLoading(false)
      return
    }
    try {
      const res = await api.get<UserProfile>('/users/me')
      setUser(res.data)
      setIsDemo(false)
    } catch {
      localStorage.removeItem(ACCESS_TOKEN_KEY)
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = useCallback(async (email: string, password: string) => {
    setDemoMode(false)
    setIsDemo(false)
    const res = await api.post('/auth/login', { email, password })
    localStorage.setItem(ACCESS_TOKEN_KEY, res.data.access_token)
    setUser(res.data.user)
  }, [])

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    setDemoMode(false)
    setIsDemo(false)
    const res = await api.post('/auth/register', {
      full_name: fullName,
      email,
      password,
    })
    localStorage.setItem(ACCESS_TOKEN_KEY, res.data.access_token)
    setUser(res.data.user)
  }, [])

  const enterDemoMode = useCallback(() => {
    setDemoMode(true)
    setIsDemo(true)
    setUser(MOCK_USER)
    setIsLoading(false)
  }, [])

  const logout = useCallback(async () => {
    if (!isDemo) {
      try {
        await api.post('/auth/logout')
      } catch {
        // ignore logout error
      }
    }
    setDemoMode(false)
    setIsDemo(false)
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    setUser(null)
  }, [isDemo])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        isDemo,
        login,
        register,
        enterDemoMode,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
