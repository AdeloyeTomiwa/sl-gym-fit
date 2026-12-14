import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  type ReactNode,
} from 'react'
import { ApiError, fetchJson } from '../../lib/http-client'

export type Role =
  | 'member'
  | 'trainer'
  | 'branch_manager'
  | 'finance_admin'
  | 'super_admin'
export type Account = {
  id: number
  email: string
  full_name: string
  role: Role
  managed_branch_id: number | null
  photo_url?: string | null
}
type Session = { user: Account; expires_at: number }
type Auth = {
  user: Account | null
  loading: boolean
  error: string
  reload: () => Promise<void>
  login: (
    email: string,
    password: string,
    portal?: 'member' | 'admin',
  ) => Promise<Account>
  logout: () => Promise<void>
}
const AuthContext = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const generation = useRef(0)
  const reload = useCallback(async () => {
    const requestId = ++generation.current
    try {
      const next = await fetchJson<Session>('/auth/me')
      if (requestId === generation.current) {
        setSession(next)
        setError('')
      }
    } catch (error) {
      if (requestId !== generation.current) return
      if (error instanceof ApiError && error.status === 401) setSession(null)
      else {
        setSession(null)
        setError('Unable to verify your session. Please retry.')
      }
    } finally {
      if (requestId === generation.current) setLoading(false)
    }
  }, [])
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Restore the external server session on mount.
    void reload()
  }, [reload])
  useEffect(() => {
    const expired = () => {
      generation.current += 1
      setSession(null)
      setLoading(false)
    }
    const focus = () => {
      void reload()
    }
    window.addEventListener('session-expired', expired)
    window.addEventListener('focus', focus)
    const timeout = session
      ? window.setTimeout(
          expired,
          Math.max(0, session.expires_at * 1000 - Date.now()),
        )
      : undefined
    return () => {
      window.removeEventListener('session-expired', expired)
      window.removeEventListener('focus', focus)
      window.clearTimeout(timeout)
    }
  }, [session, reload])
  async function login(
    email: string,
    password: string,
    portal: 'member' | 'admin' = 'member',
  ) {
    const endpoint = portal === 'admin' ? '/auth/admin/login' : '/auth/login'
    const result = await fetchJson<{ user: Account }>(endpoint, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    await reload()
    return result.user
  }
  async function logout() {
    try {
      await fetchJson('/auth/logout', { method: 'POST' })
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error
    }
    generation.current += 1
    setSession(null)
  }
  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        loading,
        error,
        reload,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components -- Small shared auth provider and hook.
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('AuthProvider is required')
  return context
}
