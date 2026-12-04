import { useState } from 'react'
import { Flag } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssignedStudent } from '@/features/professor-overview/useProfessorData'
import { usePhases } from '@/features/student-dashboard/useStudentData'
import {
  useAssessMilestone,
  useMilestoneReviews,
  useMilestones,
  type MilestoneStatus,
} from './useMilestones'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function ProfessorRoadmapMilestonesPage() {
  const { profile } = useAuth()
  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id

  const phasesQuery = usePhases()
  const milestonesQuery = useMilestones()
  const reviewsQuery = useMilestoneReviews(studentId)
  const assessMilestone = useAssessMilestone(studentId)

  const [statusMap, setStatusMap] = useState<Record<string, MilestoneStatus>>({})
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (studentQuery.isLoading || phasesQuery.isLoading || milestonesQuery.isLoading) {
    return <LoadingSkeleton rows={4} />
  }

  const error = studentQuery.error || phasesQuery.error || milestonesQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void milestonesQuery.refetch()} />
  }

  if (!studentQuery.data) {
    return (
      <EmptyState
        title="No student assigned"
        description="Assign a student in mentor_assignments to assess milestones."
      />
    )
  }

  const phaseMap = new Map((phasesQuery.data ?? []).map((p) => [p.id, p]))
  const latestReviewByMilestone = new Map<string, (typeof reviewsQuery.data extends (infer U)[] | undefined ? U : never)>()
  for (const rev of reviewsQuery.data ?? []) {
    if (!latestReviewByMilestone.has(rev.milestone_id)) {
      latestReviewByMilestone.set(rev.milestone_id, rev)
    }
  }

  const handleAssess = async (milestoneId: string, fallbackStatus: MilestoneStatus) => {
    setFormError(null)
    try {
      await assessMilestone.mutateAsync({
        milestoneId,
        status: statusMap[milestoneId] ?? fallbackStatus,
        feedback: feedbackMap[milestoneId] ?? '',
      })
      setFeedbackMap((prev) => ({ ...prev, [milestoneId]: '' }))
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to record milestone outcome.')
    }
  }

  return (
    <div className="space-y-5">
      {formError && <ErrorState title="Milestone assessment error" message={formError} />}

      {(milestonesQuery.data ?? []).map((ms) => {
        const phase = phaseMap.get(ms.phase_id)
        const latest = latestReviewByMilestone.get(ms.id)
        const currentStatus = latest?.status ?? 'pending'
        const selectedStatus = statusMap[ms.id] ?? currentStatus

        return (
          <Panel
            key={ms.id}
            title={ms.title}
            description={phase ? `Phase ${phase.position}: ${phase.title}` : undefined}
            action={
              <Badge
                tone={
                  currentStatus === 'achieved'
                    ? 'success'
                    : currentStatus === 'needs_work'
                      ? 'error'
                      : currentStatus === 'in_progress'
                        ? 'warning'
                        : 'neutral'
                }
              >
                {currentStatus.replace('_', ' ')}
              </Badge>
            }
          >
            <div className="space-y-4">
              <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-3.5 text-sm text-[#A7B0BE]">
                <span className="text-xs font-medium text-[#76808F] block mb-1">
                  Milestone criteria
                </span>
                {ms.criteria}
              </div>

              {latest && (
                <div className="text-xs text-[#A7B0BE]">
                  <span className="font-medium text-[#EDEFF2]">Latest outcome: </span>
                  {latest.feedback} ({new Date(latest.created_at).toLocaleDateString()})
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-end">
                <div className="lg:col-span-7 space-y-1.5">
                  <label
                    htmlFor={`ms-feedback-${ms.id}`}
                    className="block text-xs font-medium text-[#A7B0BE]"
                  >
                    Milestone assessment feedback
                  </label>
                  <Textarea
                    id={`ms-feedback-${ms.id}`}
                    className="min-h-[72px]"
                    value={feedbackMap[ms.id] ?? ''}
                    onChange={(e) =>
                      setFeedbackMap((prev) => ({ ...prev, [ms.id]: e.target.value }))
                    }
                    placeholder="Record milestone outcome and next expectations..."
                  />
                </div>

                <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Outcome status for ${ms.title}`}
                    value={selectedStatus}
                    onChange={(e) =>
                      setStatusMap((prev) => ({
                        ...prev,
                        [ms.id]: e.target.value as MilestoneStatus,
                      }))
                    }
                    className="min-h-[40px] flex-1 rounded-[10px] border border-[#303640] bg-[#111318] px-3 py-2 text-sm text-[#EDEFF2] focus:border-[#D65A48] focus:outline-none"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In progress</option>
                    <option value="achieved">Achieved</option>
                    <option value="needs_work">Needs work</option>
                  </select>
                  <Button
                    isLoading={assessMilestone.isPending}
                    onClick={() => void handleAssess(ms.id, currentStatus)}
                  >
                    <Flag className="h-4 w-4" strokeWidth={1.5} />
                    <span>Record outcome</span>
                  </Button>
                </div>
              </div>
            </div>
          </Panel>
        )
      })}
    </div>
  )
}
