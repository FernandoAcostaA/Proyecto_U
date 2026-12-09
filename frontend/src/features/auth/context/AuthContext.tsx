import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { tokenStorage } from '@/shared/api/client'
import type { Usuario } from '@/shared/types'
import { authApi } from '@/features/auth/api'
import type { LoginPayload, RegisterPayload } from '@/features/auth/types'

type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

interface AuthContextValue {
  user: Usuario | null
  status: AuthStatus
  login: (payload: LoginPayload) => Promise<Usuario>
  register: (payload: RegisterPayload) => Promise<Usuario>
  resendVerification: () => Promise<string>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function esConfirmacionPublica() {
  if (typeof window === 'undefined') return false

  return new URLSearchParams(window.location.search).get('publico') === '1'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [flujoPublico] = useState(esConfirmacionPublica)
  const [user, setUser] = useState<Usuario | null>(null)
  const [status, setStatus] = useState<AuthStatus>(
    flujoPublico || !tokenStorage.get() ? 'anonymous' : 'loading',
  )

  useEffect(() => {
    if (flujoPublico) {
      tokenStorage.clear()

      const url = new URL(window.location.href)
      url.searchParams.delete('publico')
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)

      return
    }

    const token = tokenStorage.get()

    if (!token) {
      setStatus('anonymous')
      return
    }

    let active = true

    authApi
      .me()
      .then(({ usuario }) => {
        if (!active) return
        setUser(usuario)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!active) return
        tokenStorage.clear()
        setUser(null)
        setStatus('anonymous')
      })

    return () => {
      active = false
    }
  }, [flujoPublico])

  useEffect(() => {
    const onSessionExpired = () => {
      setUser(null)
      setStatus('anonymous')
    }

    window.addEventListener('blackhound:session-expired', onSessionExpired)
    return () => window.removeEventListener('blackhound:session-expired', onSessionExpired)
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await authApi.login(payload)
    tokenStorage.set(response.token)
    setUser(response.usuario)
    setStatus('authenticated')
    return response.usuario
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await authApi.register(payload)
    const usuario = { ...response.usuario, cliente: response.cliente }
    tokenStorage.set(response.token)
    setUser(usuario)
    setStatus('authenticated')
    return usuario
  }, [])

  const resendVerification = useCallback(async () => {
    const response = await authApi.resendVerification()
    return response.message
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      tokenStorage.clear()
    } finally {
      tokenStorage.clear()
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  const value = useMemo(
    () => ({ user, status, login, register, resendVerification, logout }),
    [user, status, login, register, resendVerification, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }

  return context
}
