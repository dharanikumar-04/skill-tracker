import type { TaskStatus } from '@/types/domain'

export interface PhaseProgressSummary {
  totalTasks: number
  completedTasks: number
  inProgressTasks: number
  percentComplete: number
}

export function computePhaseProgress(statuses: TaskStatus[]): PhaseProgressSummary {
  const totalTasks = statuses.length
  if (totalTasks === 0) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      percentComplete: 0,
    }
  }

  let completedTasks = 0
  let inProgressTasks = 0

  for (const status of statuses) {
    if (status === 'completed') completedTasks += 1
    else if (status === 'in_progress') inProgressTasks += 1
  }

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    percentComplete: Math.round((completedTasks / totalTasks) * 100),
  }
}

export function isTaskOverdue(
  dueAt: string | null,
  status: TaskStatus,
  now: Date = new Date(),
): boolean {
  if (!dueAt || status === 'completed') return false
  return new Date(dueAt).getTime() < now.getTime()
}
