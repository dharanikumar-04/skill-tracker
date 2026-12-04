import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { usePhases, useTaskProgress, useTasks } from '@/features/student-dashboard/useStudentData'
import { computePhaseProgress } from '@/lib/domain/progress'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function RoadmapPage() {
  const { profile } = useAuth()
  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(profile?.id)

  if (phasesQuery.isLoading || tasksQuery.isLoading || progressQuery.isLoading) {
    return <LoadingSkeleton rows={6} />
  }

  const error = phasesQuery.error || tasksQuery.error || progressQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void phasesQuery.refetch()} />
  }

  const phases = phasesQuery.data ?? []
  const tasks = tasksQuery.data ?? []
  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.task_id, p.status]))

  if (phases.length === 0) {
    return (
      <EmptyState
        title="No roadmap phases found"
        description="Apply the Supabase seed data to populate the 12-week, 6-phase ethical hacking curriculum."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-medium text-[#EDEFF2]">12-Week Curriculum</h2>
          <p className="text-sm text-[#A7B0BE]">
            Learn → Practice → Document → Submit → Review → Improve → Complete
          </p>
        </div>
        <Link
          to="/student/tasks"
          className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[#D65A48] px-4 py-2 text-sm font-medium text-[#111318] hover:bg-[#DF6B5A] transition-colors"
        >
          Open Missions & Tasks
        </Link>
      </div>

      <div className="space-y-4">
        {phases.map((phase) => {
          const phaseTasks = tasks.filter((t) => t.phase_id === phase.id)
          const summary = computePhaseProgress(
            phaseTasks.map((t) => progressMap.get(t.id) ?? 'not_started'),
          )

          return (
            <Panel
              key={phase.id}
              title={`Phase ${phase.position}: ${phase.title}`}
              description={phase.description}
              action={
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">
                    Weeks {phase.week_start}–{phase.week_end}
                  </Badge>
                  <Badge tone={summary.percentComplete === 100 && summary.totalTasks > 0 ? 'success' : 'accent'}>
                    {summary.completedTasks}/{summary.totalTasks} tasks
                  </Badge>
                </div>
              }
            >
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-2">
                  <div className="text-xs font-medium text-[#76808F]">Phase objectives</div>
                  <ul className="space-y-1.5 text-sm text-[#A7B0BE] list-disc pl-4">
                    {phase.objectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-7 space-y-2">
                  <div className="text-xs font-medium text-[#76808F]">Phase missions</div>
                  {phaseTasks.length === 0 ? (
                    <p className="text-sm text-[#76808F]">No tasks assigned to this phase yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#303640] rounded-[10px] border border-[#303640] bg-[#151820]">
                      {phaseTasks.map((task) => {
                        const status = progressMap.get(task.id) ?? 'not_started'
                        return (
                          <li
                            key={task.id}
                            className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                          >
                            <span className="text-[#EDEFF2] truncate">{task.title}</span>
                            <Badge
                              tone={
                                status === 'completed'
                                  ? 'success'
                                  : status === 'in_progress'
                                    ? 'warning'
                                    : status === 'blocked'
                                      ? 'error'
                                      : 'neutral'
                              }
                            >
                              {status.replace('_', ' ')}
                            </Badge>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
