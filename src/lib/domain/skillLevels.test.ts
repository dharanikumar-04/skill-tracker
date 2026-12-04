import { describe, expect, it } from 'vitest'
import { canAssignSkillLevel } from './skillLevels'
import { computePhaseProgress, isTaskOverdue } from './progress'

describe('skillLevels', () => {
  it('allows only professor to assign verified level', () => {
    expect(canAssignSkillLevel('student', 'demonstrated')).toBe(true)
    expect(canAssignSkillLevel('student', 'verified')).toBe(false)
    expect(canAssignSkillLevel('professor', 'verified')).toBe(true)
  })
})

describe('progress calculation', () => {
  it('computes canonical task progress without fabricated numbers', () => {
    expect(computePhaseProgress(['completed', 'in_progress', 'not_started', 'completed'])).toEqual({
      totalTasks: 4,
      completedTasks: 2,
      inProgressTasks: 1,
      percentComplete: 50,
    })
  })

  it('flags overdue incomplete tasks only', () => {
    const now = new Date('2026-12-04T12:00:00Z')
    expect(isTaskOverdue('2026-12-03T12:00:00Z', 'in_progress', now)).toBe(true)
    expect(isTaskOverdue('2026-12-03T12:00:00Z', 'completed', now)).toBe(false)
    expect(isTaskOverdue('2026-12-05T12:00:00Z', 'not_started', now)).toBe(false)
  })
})
