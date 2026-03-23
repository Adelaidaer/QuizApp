import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { authApi, usersApi, tokenStorage } from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = tokenStorage.get()
    if (!token) { setLoading(false); return }
    authApi.me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false))
  }, [])

  async function register({ login, nickname, password, role }) {
    const data = await authApi.register({ login, nickname, password, role })
    tokenStorage.set(data.token)
    setUser(data.user)
    return data
  }

  async function login({ login, password }) {
    const data = await authApi.login({ login, password })
    tokenStorage.set(data.token)
    setUser(data.user)
    return data
  }

  function logout() {
    tokenStorage.clear()
    setUser(null)
  }

  async function updateProfile({ nickname }) {
    const updated = await usersApi.updateProfile({ nickname })
    setUser(prev => ({ ...prev, nickname: updated.nickname }))
  }

  async function updatePassword(newPassword) {
    await usersApi.updatePassword({ newPassword })
  }

  const refreshUser = useCallback(async () => {
    if (!tokenStorage.get()) return
    const updated = await usersApi.getMe()
    setUser(updated)
  }, [])

  return (
    <AuthContext.Provider value={{
      user,
      profile: user,
      loading,
      register,
      login,
      logout,
      updateProfile,
      updatePassword,
      refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
