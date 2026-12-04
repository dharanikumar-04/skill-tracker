import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AuthContext, type AuthContextValue } from './useAuth'
import { RequireAuth, RequireRole } from './RouteGuards'
import type { UserProfile } from '@/types/domain'

function renderWithAuth(authValue: Partial<AuthContextValue>, initialPath: string) {
  const value: AuthContextValue = {
    session: null,
    profile: null,
    isLoading: false,
    isConfigured: true,
    authError: null,
    signInWithUsername: async () => {},
    signOut: async () => {},
    refreshProfile: async () => {},
    updatePassword: async () => {},
    ...authValue,
  }

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route element={<RequireAuth />}>
            <Route path="/change-password" element={<div>Change Password Screen</div>} />
            <Route element={<RequireRole allowedRole="student" />}>
              <Route path="/student" element={<div>Student Portal</div>} />
            </Route>
            <Route element={<RequireRole allowedRole="professor" />}>
              <Route path="/professor" element={<div>Professor Portal</div>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const studentProfile: UserProfile = {
  id: 'student-1',
  username: 'dharanikumar',
  fullName: 'Dharanikumar',
  role: 'student',
  avatarUrl: null,
  mustChangePassword: false,
  createdAt: '2026-12-04T00:00:00Z',
  updatedAt: '2026-12-04T00:00:00Z',
}

describe('RouteGuards', () => {
  it('redirects unauthenticated visitors to /login', () => {
    renderWithAuth({}, '/student')
    expect(screen.getByText('Login Screen')).toBeInTheDocument()
  })

  it('forces password rotation when mustChangePassword is true', () => {
    renderWithAuth(
      {
        session: {} as AuthContextValue['session'],
        profile: { ...studentProfile, mustChangePassword: true },
      },
      '/student',
    )
    expect(screen.getByText('Change Password Screen')).toBeInTheDocument()
  })

  it('blocks student from entering professor portal', () => {
    renderWithAuth(
      {
        session: {} as AuthContextValue['session'],
        profile: studentProfile,
      },
      '/professor',
    )
    expect(screen.getByText('Student Portal')).toBeInTheDocument()
  })
})
