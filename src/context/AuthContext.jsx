import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextValue'

async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.')
  return result
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    request('/api/auth/me')
      .then((result) => {
        if (active) setUser(result.user)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const register = useCallback(async (details) => {
    const result = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    })
    setUser(result.user)
    return result.user
  }, [])

  const login = useCallback(async (credentials) => {
    const result = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
    setUser(result.user)
    return result.user
  }, [])

  const updateProfile = useCallback(async (details) => {
    const result = await request('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(details),
    })
    setUser(result.user)
    return result.user
  }, [])

  const logout = useCallback(async () => {
    await request('/api/auth/logout', { method: 'POST' })
    setUser(null)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
  }), [user, loading, login, register, logout, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
