import { useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import {
  usePhases,
  useTaskProgress,
  useTasks,
  useUpsertTaskProgress,
} from '@/features/student-dashboard/useStudentData'
import type { TaskStatus } from '@/types/domain'
import { isTaskOverdue } from '@/lib/domain/progress'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'blocked', label: 'Blocked' },
]

export function TasksPage() {
  const { profile } = useAuth()
  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(profile?.id)
  const upsertProgress = useUpsertTaskProgress(profile?.id)

  const [selectedPhase, setSelectedPhase] = useState<string>('all')
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({})
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null)

  if (phasesQuery.isLoading || tasksQuery.isLoading || progressQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = phasesQuery.error || tasksQuery.error || progressQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void tasksQuery.refetch()} />
  }

  const phases = phasesQuery.data ?? []
  const phaseMap = new Map(phases.map((p) => [p.id, p]))
  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.task_id, p]))

  const tasks = (tasksQuery.data ?? []).filter(
    (t) => selectedPhase === 'all' || t.phase_id === selectedPhase,
  )

  const handleUpdate = async (taskId: string, status: TaskStatus) => {
    setSaveFeedback(null)
    const notes = draftNotes[taskId] ?? progressMap.get(taskId)?.notes ?? ''
    await upsertProgress.mutateAsync({ taskId, status, notes })
    setSaveFeedback('Task progress saved.')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedPhase('all')}
            className={`min-h-[36px] rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedPhase === 'all'
                ? 'border-[#D65A48] bg-[#D65A48]/15 text-[#F09A8E]'
                : 'border-[#303640] bg-[#1B2028] text-[#A7B0BE] hover:text-[#EDEFF2]'
            }`}
          >
            All phases
          </button>
          {phases.map((phase) => (
            <button
              key={phase.id}
              type="button"
              onClick={() => setSelectedPhase(phase.id)}
              className={`min-h-[36px] rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedPhase === phase.id
                  ? 'border-[#D65A48] bg-[#D65A48]/15 text-[#F09A8E]'
                  : 'border-[#303640] bg-[#1B2028] text-[#A7B0BE] hover:text-[#EDEFF2]'
              }`}
            >
              {phase.position}. {phase.title}
            </button>
          ))}
        </div>

        {saveFeedback && (
          <span className="text-xs text-[#72D4A9]" role="status">
            {saveFeedback}
          </span>
        )}
      </div>

      {upsertProgress.error && (
        <ErrorState title="Update failed" message={upsertProgress.error.message} />
      )}

      {tasks.length === 0 ? (
        <EmptyState
          title="No tasks in this filter"
          description="Select another phase or check your roadmap seed data."
        />
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => {
            const current = progressMap.get(task.id)
            const status = current?.status ?? 'not_started'
            const overdue = isTaskOverdue(task.due_at, status)
            const phase = phaseMap.get(task.phase_id)
            const notesValue = draftNotes[task.id] ?? current?.notes ?? ''

            return (
              <Panel
                key={task.id}
                title={task.title}
                description={
                  phase ? `Phase ${phase.position}: ${phase.title}` : undefined
                }
                action={
                  <div className="flex items-center gap-2">
                    {overdue && <Badge tone="error">Overdue</Badge>}
                    <Badge tone="neutral">{task.priority}</Badge>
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
                  </div>
                }
              >
                <div className="space-y-4">
                  <p className="text-sm text-[#A7B0BE] max-w-[70ch]">{task.description}</p>
                  {task.acceptance_criteria && (
                    <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-3 text-sm text-[#EDEFF2]/90">
                      <span className="text-xs font-medium text-[#76808F] block mb-1">
                        Acceptance criteria
                      </span>
                      {task.acceptance_criteria}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-end">
                    <div className="lg:col-span-8 space-y-1.5">
                      <label
                        htmlFor={`notes-${task.id}`}
                        className="block text-xs font-medium text-[#A7B0BE]"
                      >
                        Working notes
                      </label>
                      <Textarea
                        id={`notes-${task.id}`}
                        className="min-h-[72px]"
                        value={notesValue}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({ ...prev, [task.id]: e.target.value }))
                        }
                        placeholder="Record commands, findings, or blockers..."
                      />
                    </div>

                    <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
                      <label htmlFor={`status-${task.id}`} className="sr-only">
                        Task status
                      </label>
                      <select
                        id={`status-${task.id}`}
                        value={status}
                        onChange={(e) =>
                          void handleUpdate(task.id, e.target.value as TaskStatus)
                        }
                        className="min-h-[40px] flex-1 rounded-[10px] border border-[#303640] bg-[#111318] px-3 py-2 text-sm text-[#EDEFF2] focus:border-[#D65A48] focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <Button
                        variant="secondary"
                        isLoading={upsertProgress.isPending}
                        onClick={() => void handleUpdate(task.id, status)}
                      >
                        Save notes
                      </Button>
                    </div>
                  </div>
                </div>
              </Panel>
            )
          })}
        </div>
      )}
    </div>
  )
}
