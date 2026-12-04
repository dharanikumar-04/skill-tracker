import { useAuth } from '@/features/auth/useAuth'
import { useAssignedStudent, useAssignedSubmissions } from './useProfessorData'
import {
  useLearningJournal,
  usePhases,
  useTaskProgress,
  useTasks,
} from '@/features/student-dashboard/useStudentData'
import { useLabs, useLabSessions } from '@/features/labs/useLabs'
import { computePhaseProgress, isTaskOverdue } from '@/lib/domain/progress'
import { SUBMISSION_STATUS_META } from '@/lib/domain/submissionLifecycle'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function StudentProgressPage() {
  const { profile } = useAuth()
  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id

  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(studentId)
  const labsQuery = useLabs()
  const labSessionsQuery = useLabSessions(studentId)
  const submissionsQuery = useAssignedSubmissions(studentId)
  const journalQuery = useLearningJournal(studentId)

  if (studentQuery.isLoading || phasesQuery.isLoading || tasksQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = studentQuery.error || phasesQuery.error || tasksQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void studentQuery.refetch()} />
  }

  if (!studentQuery.data) {
    return (
      <EmptyState
        title="No student assigned"
        description="Assign a student in mentor_assignments to inspect progress."
      />
    )
  }

  const phases = phasesQuery.data ?? []
  const tasks = tasksQuery.data ?? []
  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.task_id, p]))
  const labSessionMap = new Map((labSessionsQuery.data ?? []).map((s) => [s.lab_id, s]))

  return (
    <div className="space-y-6">
      <Panel
        title="Phase-by-phase task progress"
        description={`Canonical task status for ${studentQuery.data.full_name}`}
      >
        <div className="space-y-4">
          {phases.map((phase) => {
            const phaseTasks = tasks.filter((t) => t.phase_id === phase.id)
            const summary = computePhaseProgress(
              phaseTasks.map((t) => progressMap.get(t.id)?.status ?? 'not_started'),
            )
            return (
              <div
                key={phase.id}
                className="rounded-[10px] border border-[#303640] bg-[#151820] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-[#EDEFF2]">
                    Phase {phase.position}: {phase.title} (Weeks {phase.week_start}–{phase.week_end})
                  </div>
                  <span className="font-mono-data text-xs text-[#A7B0BE]">
                    {summary.completedTasks}/{summary.totalTasks} completed ({summary.percentComplete}%)
                  </span>
                </div>
                <ul className="divide-y divide-[#303640]/70">
                  {phaseTasks.map((task) => {
                    const status = progressMap.get(task.id)?.status ?? 'not_started'
                    const overdue = isTaskOverdue(task.due_at, status)
                    return (
                      <li key={task.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                        <span className="text-[#A7B0BE] truncate">{task.title}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          {overdue && <Badge tone="error">Overdue</Badge>}
                          <Badge
                            tone={
                              status === 'completed'
                                ? 'success'
                                : status === 'in_progress'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Lab history" description="Authorized training lab sessions and notes">
          <ul className="divide-y divide-[#303640]">
            {(labsQuery.data ?? []).map((lab) => {
              const session = labSessionMap.get(lab.id)
              return (
                <li key={lab.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#EDEFF2]">{lab.title}</span>
                    <Badge tone={session?.status === 'completed' ? 'success' : 'neutral'}>
                      {(session?.status ?? 'not_started').replace('_', ' ')}
                    </Badge>
                  </div>
                  {session?.notes && (
                    <p className="text-xs text-[#A7B0BE] whitespace-pre-line">{session.notes}</p>
                  )}
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Submission & journal log" description="Recent submissions and reflections">
          {(submissionsQuery.data?.length ?? 0) === 0 && (journalQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="No submissions or journal entries yet"
              description="Student activity will appear here as Dharanikumar logs work."
            />
          ) : (
            <ul className="divide-y divide-[#303640]">
              {(submissionsQuery.data ?? []).map((sub) => {
                const meta = SUBMISSION_STATUS_META[sub.status]
                return (
                  <li key={sub.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-[#EDEFF2]">{sub.title}</div>
                      <div className="font-mono-data text-xs text-[#76808F]">
                        v{sub.current_version}
                      </div>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </li>
                )
              })}
              {(journalQuery.data ?? []).slice(0, 3).map((entry) => (
                <li key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="text-sm font-medium text-[#EDEFF2]">{entry.title}</div>
                  <p className="text-xs text-[#A7B0BE] line-clamp-2">{entry.content}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
