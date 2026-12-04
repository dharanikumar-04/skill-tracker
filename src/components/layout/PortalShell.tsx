import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { useAuth } from '@/features/auth/useAuth'
import { getNavigationForRole } from './navigation'
import { Button } from '@/components/ui/Button'

interface PortalShellProps {
  unreadCount?: number
  headerAction?: ReactNode
}

export function PortalShell({ unreadCount = 0, headerAction }: PortalShellProps) {
  const { profile, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  if (!profile) return null

  const navItems = getNavigationForRole(profile.role)
  const currentItem =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    ) ?? navItems[0]

  const roleLabel = profile.role === 'professor' ? 'Professor Portal' : 'Student Portal'

  return (
    <div className="min-h-screen bg-[#111318] text-[#EDEFF2] flex">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label={`${roleLabel} navigation`}
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[248px] shrink-0 border-r border-[#303640] bg-[#151820] flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#303640] px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#303640] bg-[#1B2028] text-[#D65A48]">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-medium text-[#EDEFF2]">Skill Tracker</div>
              <div className="text-xs text-[#76808F]">{roleLabel}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-[8px] p-1.5 text-[#A7B0BE] hover:bg-[#1B2028] hover:text-[#EDEFF2] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const showBadge = item.to === '/student/inbox' && unreadCount > 0

              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[36px] items-center justify-between rounded-[8px] px-3 py-2 text-sm transition-colors duration-150',
                        isActive
                          ? 'bg-[#1B2028] text-[#EDEFF2] font-medium border border-[#303640]'
                          : 'text-[#A7B0BE] hover:bg-[#1B2028]/60 hover:text-[#EDEFF2] border border-transparent',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              isActive ? 'text-[#D65A48]' : 'text-[#76808F]',
                            )}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {showBadge && (
                          <span className="font-mono-data rounded-[6px] border border-[#D65A48]/40 bg-[#D65A48]/15 px-1.5 py-0.5 text-xs text-[#F09A8E]">
                            {unreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-[#303640] p-3">
          <div className="mb-2 rounded-[10px] border border-[#303640] bg-[#1B2028] px-3 py-2.5">
            <div className="text-sm font-medium text-[#EDEFF2] truncate">{profile.fullName}</div>
            <div className="font-mono-data text-xs text-[#76808F] truncate">@{profile.username}</div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-[#A7B0BE]"
            onClick={() => void signOut()}
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#303640] bg-[#111318]/95 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-[8px] border border-[#303640] bg-[#1B2028] p-2 text-[#A7B0BE] hover:text-[#EDEFF2] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <h1 className="text-lg font-medium text-[#EDEFF2] truncate">
              {currentItem?.label ?? roleLabel}
            </h1>
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
