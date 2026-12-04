import type { SkillLevel, UserRole } from '@/types/domain'

export const SKILL_LEVEL_ORDER: SkillLevel[] = [
  'not_started',
  'learning',
  'practicing',
  'demonstrated',
  'verified',
]

export const STUDENT_SELF_LEVELS: Exclude<SkillLevel, 'verified'>[] = [
  'not_started',
  'learning',
  'practicing',
  'demonstrated',
]

export function canAssignSkillLevel(
  actorRole: UserRole,
  targetLevel: SkillLevel,
): boolean {
  if (targetLevel === 'verified') {
    return actorRole === 'professor'
  }
  return true
}

export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  not_started: 'Not started',
  learning: 'Learning',
  practicing: 'Practicing',
  demonstrated: 'Demonstrated',
  verified: 'Verified',
}
