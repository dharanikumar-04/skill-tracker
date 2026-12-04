import { Link } from 'react-router-dom'
import { ArrowRight, ClipboardCheck } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssignedStudent, useAssignedSubmissions } from './useProfessorData'
import { usePhases, useTaskProgress, useTasks } from '@/features/student-dashboard/useStudentData'
import { computePhaseProgress } from '@/lib/domain/progress'
import { SUBMISSION_STATUS_META } from '@/lib/domain/submissionLifecycle'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function ProfessorOverviewPage() {
  const { profile } = useAuth()
  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id

  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(studentId)
  const submissionsQuery = useAssignedSubmissions(studentId)

  if (studentQuery.isLoading || phasesQuery.isLoading || tasksQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = studentQuery.error || phasesQuery.error || tasksQuery.error || submissionsQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void studentQuery.refetch()} />
  }

  const student = studentQuery.data
  if (!student) {
    return (
      <EmptyState
        title="No student assigned"
        description="Assign a student in mentor_assignments to view mentoring progress and review queues."
      />
    )
  }

  const tasks = tasksQuery.data ?? []
  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.task_id, p.status]))
  const overall = computePhaseProgress(
    tasks.map((t) => progressMap.get(t.id) ?? 'not_started'),
  )

  const submissions = submissionsQuery.data ?? []
  const pendingQueue = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'resubmitted' || s.status === 'under_review',
  )

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Panel
          className="lg:col-span-8"
          title="Pending review queue"
          description={`Submissions awaiting inspection for ${student.full_name}`}
          action={
            <Link
              to="/professor/reviews"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#D65A48] px-3 py-1.5 text-xs font-medium text-[#111318] hover:bg-[#DF6B5A] transition-colors"
            >
              <ClipboardCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Open Review Center</span>
            </Link>
          }
        >
          {pendingQueue.length === 0 ? (
            <EmptyState
              title="Review queue is clear"
              description="No submitted or resubmitted items are waiting for review right now."
            />
          ) : (
            <ul className="divide-y divide-[#303640]">
              {pendingQueue.map((sub) => {
                const meta = SUBMISSION_STATUS_META[sub.status]
                return (
                  <li
                    key={sub.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#EDEFF2]">{sub.title}</div>
                      <div className="font-mono-data text-xs text-[#76808F]">
                        v{sub.current_version} •{' '}
                        {sub.submitted_at
                          ? `Submitted ${new Date(sub.submitted_at).toLocaleString()}`
                          : 'Awaiting review'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <Link
                        to={`/professor/reviews?id=${sub.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#D65A48] hover:underline"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel
          className="lg:col-span-4"
          title={student.full_name}
          description={`@${student.username} • Assigned student`}
          action={
            <Link to="/professor/progress" className="text-xs font-medium text-[#D65A48] hover:underline">
              Full progress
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
                  className="h-full bg-[#39A879]"
                  style={{ width: `${overall.percentComplete}%` }}
                />
              </div>
              <div className="mt-1.5 text-xs text-[#76808F] font-mono-data">
                {overall.percentComplete}% overall task completion
              </div>
            </div>

            <div className="border-t border-[#303640] pt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#A7B0BE]">Pending reviews</span>
                <span className="font-mono-data text-[#EDEFF2]">{pendingQueue.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7B0BE]">Approved submissions</span>
                <span className="font-mono-data text-[#EDEFF2]">
                  {submissions.filter((s) => s.status === 'approved').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A7B0BE]">Revision requested</span>
                <span className="font-mono-data text-[#EDEFF2]">
                  {submissions.filter((s) => s.status === 'revision_requested').length}
                </span>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}
