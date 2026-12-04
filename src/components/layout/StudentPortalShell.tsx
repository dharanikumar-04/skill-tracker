import { useAuth } from '@/features/auth/useAuth'
import { useNotifications } from '@/features/inbox/useInbox'
import { PortalShell } from './PortalShell'

export function StudentPortalShell() {
  const { profile } = useAuth()
  const notificationsQuery = useNotifications(profile?.id)
  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.read_at).length

  return <PortalShell unreadCount={unreadCount} />
}
