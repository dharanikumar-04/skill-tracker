import { describe, expect, it } from 'vitest'
import { resolveNotificationLink } from './useInbox'

describe('resolveNotificationLink', () => {
  it('deep-links submission notifications to the specific submission', () => {
    expect(resolveNotificationLink('submission', 'sub-123')).toBe('/student/submissions?id=sub-123')
  })

  it('deep-links skill, milestone, and task notifications to their portal sections', () => {
    expect(resolveNotificationLink('skill', 'sk-1')).toBe('/student/skills')
    expect(resolveNotificationLink('milestone', 'ms-1')).toBe('/student/roadmap')
    expect(resolveNotificationLink('task', 'tk-1')).toBe('/student/tasks')
  })
})
