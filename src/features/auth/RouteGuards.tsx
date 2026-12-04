import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { UserRole } from '@/types/domain'
import { useAuth } from './useAuth'
import { getPortalHome } from './portalRouting'
import { LoadingSkeleton } from '@/components/ui/States'

export function RequireAuth() {
  const { session, profile, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#111318] p-6 flex items-center justify-center">
        <div className="w-full max-w-md">
          <LoadingSkeleton rows={3} />
        </div>
      </div>
    )
  }

  if (!session || !profile) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (profile.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  return <Outlet />
}

export function RequireRole({ allowedRole }: { allowedRole: UserRole }) {
  const { profile } = useAuth()

  if (!profile) {
    return <Navigate to="/login" replace />
  }

  if (profile.role !== allowedRole) {
    return <Navigate to={getPortalHome(profile.role)} replace />
  }

  return <Outlet />
}

export function RedirectAuthenticated() {
  const { session, profile, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#111318] p-6 flex items-center justify-center">
        <div className="w-full max-w-md">
          <LoadingSkeleton rows={2} />
        </div>
      </div>
    )
  }

  if (session && profile) {
    if (profile.mustChangePassword) {
      return <Navigate to="/change-password" replace />
    }
    return <Navigate to={getPortalHome(profile.role)} replace />
  }

  return <Outlet />
}
