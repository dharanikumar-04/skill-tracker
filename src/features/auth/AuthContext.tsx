import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client'
import type { UserProfile, UserRole } from '@/types/domain'
import { normalizeUsername } from './validation'
import { AuthContext } from './useAuth'

interface ProfileRow {
  id: string
  username: string
  full_name: string
  role: UserRole
  avatar_url: string | null
  must_change_password: boolean
  created_at: string
  updated_at: string
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    avatarUrl: row.avatar_url,
    mustChangePassword: row.must_change_password,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured)
  const [authError, setAuthError] = useState<string | null>(null)

  const loadProfile = useCallback(async (userId: string) => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, role, avatar_url, must_change_password, created_at, updated_at')
      .eq('id', userId)
      .single<ProfileRow>()

    if (error) {
      setProfile(null)
      setAuthError('Unable to load your account profile. Please sign in again.')
      return
    }

    setProfile(mapProfileRow(data))
    setAuthError(null)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false)
      return
    }

    const supabase = getSupabaseClient()
    let active = true

    supabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!active) return
        if (error) {
          setAuthError('Session check failed.')
          setIsLoading(false)
          return
        }
        setSession(data.session)
        if (data.session?.user) {
          await loadProfile(data.session.user.id)
        }
        if (active) {
          setIsLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setAuthError('Unable to reach authentication service.')
          setIsLoading(false)
        }
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (nextSession?.user) {
        void loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const signInWithUsername = useCallback(
    async (username: string, password: string) => {
      const supabase = getSupabaseClient()
      const normalized = normalizeUsername(username)

      const { data, error } = await supabase.functions.invoke<{
        session?: { access_token: string; refresh_token: string }
        error?: string
      }>('username-login', {
        body: { username: normalized, password },
      })

      if (error || !data?.session) {
        if (error && (error.name === 'FunctionsFetchError' || error.name === 'FunctionsRelayError')) {
          throw new Error(
            'Authentication service unreachable. Ensure the "username-login" Edge Function is deployed.',
          )
        }
        throw new Error(data?.error || 'Invalid username or password.')
      }

      const { data: sessionData, error: setSessionError } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      })

      if (setSessionError || !sessionData.user) {
        throw new Error('Unable to establish an authenticated session.')
      }

      setSession(sessionData.session)
      await loadProfile(sessionData.user.id)
    },
    [loadProfile],
  )

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return
    await loadProfile(session.user.id)
  }, [loadProfile, session])

  const updatePassword = useCallback(
    async (newPassword: string) => {
      const supabase = getSupabaseClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        throw new Error(error.message || 'Unable to update password.')
      }
      if (session?.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ must_change_password: false })
          .eq('id', session.user.id)

        if (profileError) {
          throw new Error('Password updated, but profile status could not be refreshed.')
        }
        await loadProfile(session.user.id)
      }
    },
    [loadProfile, session],
  )

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        isLoading,
        isConfigured: isSupabaseConfigured,
        authError,
        signInWithUsername,
        signOut,
        refreshProfile,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
