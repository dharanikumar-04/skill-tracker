import { describe, expect, it } from 'vitest'
import { getNavigationForRole, professorNavigation, studentNavigation } from './navigation'

describe('portal navigation', () => {
  it('defines all 9 student portal routes', () => {
    expect(studentNavigation.map((i) => i.label)).toEqual([
      'Dashboard',
      'My Roadmap',
      'Missions & Tasks',
      'Labs',
      'My Skills',
      'Calendar',
      'Submissions',
      'Inbox',
      'Learning Portfolio',
    ])
  })

  it('defines all 7 professor portal routes', () => {
    expect(professorNavigation.map((i) => i.label)).toEqual([
      'Overview',
      'Student Progress',
      'Review Center',
      'Roadmap & Milestones',
      'Skill Assessment',
      'Feedback & Communication',
      'Reports',
    ])
  })

  it('returns the right navigation set per role', () => {
    expect(getNavigationForRole('student')).toBe(studentNavigation)
    expect(getNavigationForRole('professor')).toBe(professorNavigation)
  })
})
