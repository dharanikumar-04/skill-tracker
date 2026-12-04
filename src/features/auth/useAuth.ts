import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { UserProfile } from '@/types/domain'

export interface AuthContextValue {
  session: Session | null
  profile: UserProfile | null
  isLoading: boolean
  isConfigured: boolean
  authError: string | null
  signInWithUsername: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
