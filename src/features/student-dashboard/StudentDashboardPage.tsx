import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookMarked, CalendarClock, CheckCircle2, Compass } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  useCalendarEvents,
  useCreateJournalEntry,
  useLearningJournal,
  usePhases,
  useTaskProgress,
  useTasks,
} from './useStudentData'
import { computePhaseProgress, isTaskOverdue } from '@/lib/domain/progress'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function StudentDashboardPage() {
  const { profile } = useAuth()
  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(profile?.id)
  const eventsQuery = useCalendarEvents(profile?.id)
  const journalQuery = useLearningJournal(profile?.id)
  const createJournal = useCreateJournalEntry(profile?.id)

  const [journalTitle, setJournalTitle] = useState('')
  const [journalContent, setJournalContent] = useState('')
  const [journalError, setJournalError] = useState<string | null>(null)

  const isLoading =
    phasesQuery.isLoading || tasksQuery.isLoading || progressQuery.isLoading

  if (isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const firstError = phasesQuery.error || tasksQuery.error || progressQuery.error
  if (firstError) {
    return (
      <ErrorState
        message={firstError.message}
        onRetry={() => {
          void phasesQuery.refetch()
          void tasksQuery.refetch()
          void progressQuery.refetch()
        }}
      />
    )
  }

  const phases = phasesQuery.data ?? []
  const tasks = tasksQuery.data ?? []
  const progressMap = new Map(
    (progressQuery.data ?? []).map((item) => [item.task_id, item]),
  )

  const allStatuses = tasks.map((t) => progressMap.get(t.id)?.status ?? 'not_started')
  const overall = computePhaseProgress(allStatuses)

  const nextMission =
    tasks.find((t) => (progressMap.get(t.id)?.status ?? 'not_started') === 'in_progress') ??
    tasks.find((t) => (progressMap.get(t.id)?.status ?? 'not_started') !== 'completed')

  const currentPhase =
    phases.find((p) => p.id === nextMission?.phase_id) ?? phases[0]

  const upcomingDeadlines = tasks
    .filter((t) => t.due_at && (progressMap.get(t.id)?.status ?? 'not_started') !== 'completed')
    .sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime())
    .slice(0, 4)

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault()
    setJournalError(null)
    if (journalTitle.trim().length < 3 || journalContent.trim().length < 10) {
      setJournalError('Enter a title (min 3 chars) and reflection (min 10 chars).')
      return
    }
    try {
      await createJournal.mutateAsync({
        title: journalTitle,
        content: journalContent,
        phaseId: currentPhase?.id ?? null,
      })
      setJournalTitle('')
      setJournalContent('')
    } catch (err) {
      setJournalError(err instanceof Error ? err.message : 'Unable to save journal entry.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Primary focus: Today's mission + overall roadmap progress */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Today's mission"
          description={
            currentPhase
              ? `Phase ${currentPhase.position}: ${currentPhase.title} (Weeks ${currentPhase.week_start}–${currentPhase.week_end})`
              : '12-week curriculum'
          }
          action={
            <Link
              to="/student/tasks"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#303640] bg-[#151820] px-3 py-1.5 text-xs font-medium text-[#EDEFF2] hover:border-[#404856] transition-colors"
            >
              <span>All missions</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
          }
        >
          {nextMission ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-medium text-[#EDEFF2]">{nextMission.title}</h3>
                <Badge
                  tone={
                    (progressMap.get(nextMission.id)?.status ?? 'not_started') === 'in_progress'
                      ? 'warning'
                      : 'accent'
                  }
                >
                  {(progressMap.get(nextMission.id)?.status ?? 'not_started').replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-sm text-[#A7B0BE] max-w-[68ch]">{nextMission.description}</p>
              {nextMission.acceptance_criteria && (
                <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-3.5 text-sm">
                  <div className="text-xs font-medium text-[#76808F] mb-1">Acceptance criteria</div>
                  <p className="text-[#EDEFF2]/90">{nextMission.acceptance_criteria}</p>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/student/tasks"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[#D65A48] px-4 py-2 text-sm font-medium text-[#111318] hover:bg-[#DF6B5A] transition-colors"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>Update mission progress</span>
                </Link>
                <Link
                  to="/student/submissions"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#303640] bg-[#151820] px-4 py-2 text-sm font-medium text-[#EDEFF2] hover:border-[#404856] transition-colors"
                >
                  <span>Prepare submission</span>
                </Link>
              </div>
            </div>
          ) : (
            <EmptyState
              title="All seeded missions completed"
              description="Review your Learning Portfolio or check Inbox for professor feedback."
            />
          )}
        </Panel>

        <Panel
          className="lg:col-span-4"
          title="Curriculum status"
          description="Derived from canonical task records"
          action={
            <Link
              to="/student/roadmap"
              className="text-xs font-medium text-[#D65A48] hover:underline"
            >
              View roadmap
            </Link>
          }
        >
          <div className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[#A7B0BE]">Tasks completed</span>
                <span className="font-mono-data text-2xl font-medium text-[#EDEFF2]">
                  {overall.completedTasks}/{overall.totalTasks}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#151820] border border-[#303640]">
                <div
                  className="h-full bg-[#39A879] transition-[width] duration-200"
                  style={{ width: `${overall.percentComplete}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-[#76808F] font-mono-data">
                <span>{overall.percentComplete}% complete</span>
                <span>{overall.inProgressTasks} in progress</span>
              </div>
            </div>

            <div className="border-t border-[#303640] pt-3 space-y-2">
              {phases.map((phase) => {
                const phaseTasks = tasks.filter((t) => t.phase_id === phase.id)
                const phaseSummary = computePhaseProgress(
                  phaseTasks.map((t) => progressMap.get(t.id)?.status ?? 'not_started'),
                )
                return (
                  <div key={phase.id} className="flex items-center justify-between text-xs">
                    <span className="text-[#A7B0BE] truncate pr-2">
                      {phase.position}. {phase.title}
                    </span>
                    <span className="font-mono-data text-[#EDEFF2] shrink-0">
                      {phaseSummary.completedTasks}/{phaseSummary.totalTasks}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </Panel>
      </div>

      {/* Upcoming deadlines + Learning journal */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Panel
          className="lg:col-span-5"
          title="Upcoming deadlines"
          description="Tasks and scheduled learning events"
          action={
            <Link to="/student/calendar" className="text-xs font-medium text-[#D65A48] hover:underline">
              Open calendar
            </Link>
          }
        >
          {upcomingDeadlines.length === 0 && (eventsQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="No upcoming deadlines"
              description="Add study blocks in Calendar or check phase tasks for due dates."
            />
          ) : (
            <ul className="divide-y divide-[#303640]">
              {upcomingDeadlines.map((task) => {
                const status = progressMap.get(task.id)?.status ?? 'not_started'
                const overdue = isTaskOverdue(task.due_at, status)
                return (
                  <li key={task.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#EDEFF2] truncate">{task.title}</div>
                      <div className="font-mono-data text-xs text-[#76808F]">
                        {new Date(task.due_at!).toLocaleDateString()}
                      </div>
                    </div>
                    <Badge tone={overdue ? 'error' : 'neutral'}>
                      {overdue ? 'Overdue' : task.priority}
                    </Badge>
                  </li>
                )
              })}
              {(eventsQuery.data ?? []).slice(0, 3).map((ev) => (
                <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-[#76808F] shrink-0" strokeWidth={1.5} />
                    <div className="min-w-0">
                      <div className="text-sm text-[#EDEFF2] truncate">{ev.title}</div>
                      <div className="font-mono-data text-xs text-[#76808F]">
                        {new Date(ev.start_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <Badge tone="neutral">{ev.source_type}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          className="lg:col-span-7"
          title="Learning journal"
          description="Record what you practiced, observed, and still need to clarify"
        >
          <form onSubmit={(e) => void handleSaveJournal(e)} className="space-y-3">
            {journalError && <ErrorState title="Could not save entry" message={journalError} />}
            <div className="space-y-1.5">
              <Label htmlFor="journal-title">Entry title</Label>
              <Input
                id="journal-title"
                value={journalTitle}
                onChange={(e) => setJournalTitle(e.target.value)}
                placeholder="TCP handshake packet capture notes"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="journal-content">Reflection</Label>
              <Textarea
                id="journal-content"
                value={journalContent}
                onChange={(e) => setJournalContent(e.target.value)}
                placeholder="Commands run, observations, and questions for Professor Roy..."
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" isLoading={createJournal.isPending}>
                <BookMarked className="h-4 w-4" strokeWidth={1.5} />
                <span>Save journal entry</span>
              </Button>
            </div>
          </form>

          {(journalQuery.data?.length ?? 0) > 0 && (
            <div className="mt-5 border-t border-[#303640] pt-4 space-y-3">
              <div className="text-xs font-medium text-[#76808F]">Recent entries</div>
              {journalQuery.data!.slice(0, 3).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-[10px] border border-[#303640] bg-[#151820] p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#EDEFF2]">{entry.title}</span>
                    <span className="font-mono-data text-xs text-[#76808F]">
                      {new Date(entry.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-[#A7B0BE] whitespace-pre-line">{entry.content}</p>
                </div>
              ))}
            </div>
          )}

          {phases.length === 0 && (
            <div className="mt-4 flex items-center gap-2 text-xs text-[#76808F]">
              <Compass className="h-4 w-4" strokeWidth={1.5} />
              <span>Run the roadmap seed script to load the 6-phase curriculum.</span>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
