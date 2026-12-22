import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react'
import { apiRequest } from '../api/client'
import { useQueryClient } from '@tanstack/react-query'

type LoginResponse = {
  accessToken: string
  tokenType: string
}

type RegisterInput = {
  name: string
  email: string
  password: string
}

type AuthContextValue = {
  token: string | null
  email: string
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => void
}

const TOKEN_KEY = 'sprintforge.accessToken'
const EMAIL_KEY = 'sprintforge.email'
const SESSION_EXPIRED_KEY = 'sprintforge.sessionExpired'

function readStoredToken(): string | null {
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (!token) return null

  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) throw new Error('Malformed token')
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded)) as { exp?: unknown }
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now() + 15000) {
      throw new Error('Expired token')
    }
    return token
  } catch {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(EMAIL_KEY)
    sessionStorage.setItem(SESSION_EXPIRED_KEY, 'true')
    return null
  }
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: PropsWithChildren) {
  // Keep the login for this browser tab; never store the password.
  const [token, setToken] = useState<string | null>(readStoredToken)
  const [email, setEmail] = useState(
    () => sessionStorage.getItem(EMAIL_KEY) ?? '',
  )

  const queryClient = useQueryClient()

  useEffect(() => {
    function clearRejectedSession() {
      sessionStorage.removeItem(TOKEN_KEY)
      sessionStorage.removeItem(EMAIL_KEY)
      sessionStorage.setItem(SESSION_EXPIRED_KEY, 'true')
      setToken(null)
      setEmail('')
      queryClient.clear()
    }

    window.addEventListener('sprintforge:session-invalid', clearRejectedSession)
    return () => window.removeEventListener('sprintforge:session-invalid', clearRejectedSession)
  }, [queryClient])

  async function login(userEmail: string, password: string) {
    const result = await apiRequest<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: userEmail, password }),
    })

    // Confirm the API accepts the token it just issued before opening the app.
    await apiRequest('/api/auth/me', { token: result.accessToken })

    sessionStorage.setItem(TOKEN_KEY, result.accessToken)
    sessionStorage.setItem(EMAIL_KEY, userEmail)
    sessionStorage.removeItem(SESSION_EXPIRED_KEY)
    setToken(result.accessToken)
    setEmail(userEmail)
  }

  async function register(input: RegisterInput) {
    // The backend creates the account, then we sign in with those credentials.
    await apiRequest<unknown>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })

    await login(input.email, input.password)
  }

  function logout() {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(EMAIL_KEY)
    sessionStorage.removeItem(SESSION_EXPIRED_KEY)
    setToken(null)
    setEmail('')
    queryClient.clear()
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        email,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
