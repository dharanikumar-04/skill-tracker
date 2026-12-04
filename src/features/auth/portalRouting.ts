import type { UserRole } from '@/types/domain'

export function getPortalHome(role: UserRole): string {
  return role === 'professor' ? '/professor' : '/student'
}
