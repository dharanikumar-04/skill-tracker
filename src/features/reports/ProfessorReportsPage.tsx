import { useAuth } from '@/features/auth/useAuth'
import { useAssignedStudent, useAssignedSubmissions } from '@/features/professor-overview/useProfessorData'
import { usePhases, useTaskProgress, useTasks } from '@/features/student-dashboard/useStudentData'
import { useSkillProgress, useSkillsCatalog } from '@/features/skills/useSkills'
import { useMilestoneReviews, useMilestones } from '@/features/milestones/useMilestones'
import { computePhaseProgress } from '@/lib/domain/progress'
import { SKILL_LEVEL_LABELS } from '@/lib/domain/skillLevels'
import { SUBMISSION_STATUS_META } from '@/lib/domain/submissionLifecycle'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function ProfessorReportsPage() {
  const { profile } = useAuth()
  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id

  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(studentId)
  const submissionsQuery = useAssignedSubmissions(studentId)
  const skillsQuery = useSkillsCatalog()
  const skillProgressQuery = useSkillProgress(studentId)
  const milestonesQuery = useMilestones()
  const milestoneReviewsQuery = useMilestoneReviews(studentId)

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
        description="Assign a student in mentor_assignments to generate progress reports."
      />
    )
  }

  const phases = phasesQuery.data ?? []
  const tasks = tasksQuery.data ?? []
  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.task_id, p.status]))
  const submissions = submissionsQuery.data ?? []
  const skillProgressMap = new Map((skillProgressQuery.data ?? []).map((sp) => [sp.skill_id, sp]))
  const milestoneMap = new Map((milestonesQuery.data ?? []).map((m) => [m.id, m]))

  return (
    <div className="space-y-6">
      <Panel
        title={`Assessment report — ${studentQuery.data.full_name}`}
        description="Evidence-backed summary across phases, submissions, verified skills, and milestones"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#303640] text-xs text-[#76808F]">
                <th className="py-2.5 pr-4 font-medium">Phase</th>
                <th className="py-2.5 pr-4 font-medium">Weeks</th>
                <th className="py-2.5 pr-4 font-medium">Tasks completed</th>
                <th className="py-2.5 font-medium">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303640]">
              {phases.map((phase) => {
                const phaseTasks = tasks.filter((t) => t.phase_id === phase.id)
                const summary = computePhaseProgress(
                  phaseTasks.map((t) => progressMap.get(t.id) ?? 'not_started'),
                )
                return (
                  <tr key={phase.id}>
                    <td className="py-3 pr-4 text-[#EDEFF2]">
                      {phase.position}. {phase.title}
                    </td>
                    <td className="py-3 pr-4 font-mono-data text-[#A7B0BE]">
                      {phase.week_start}–{phase.week_end}
                    </td>
                    <td className="py-3 pr-4 font-mono-data text-[#EDEFF2]">
                      {summary.completedTasks}/{summary.totalTasks}
                    </td>
                    <td className="py-3 font-mono-data text-[#A7B0BE]">
                      {summary.percentComplete}%
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Submission & revision history" description="All submissions and review cycles">
          {submissions.length === 0 ? (
            <EmptyState
              title="No submissions recorded"
              description="Submission and revision metrics will populate once Dharanikumar submits work."
            />
          ) : (
            <ul className="divide-y divide-[#303640]">
              {submissions.map((sub) => {
                const meta = SUBMISSION_STATUS_META[sub.status]
                return (
                  <li key={sub.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-[#EDEFF2]">{sub.title}</div>
                      <div className="font-mono-data text-xs text-[#76808F]">
                        {sub.current_version} version(s) • {sub.reviews.length} review(s)
                      </div>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Skill verification & milestones" description="Verified competencies and checkpoint outcomes">
          <ul className="divide-y divide-[#303640]">
            {(skillsQuery.data ?? []).map((skill) => {
              const sp = skillProgressMap.get(skill.id)
              const verified = sp?.verified_level ?? 'not_started'
              const self = sp?.self_level ?? 'not_started'
              return (
                <li key={skill.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm text-[#EDEFF2]">{skill.name}</div>
                    <div className="text-xs text-[#76808F]">
                      Self: {SKILL_LEVEL_LABELS[self]}
                    </div>
                  </div>
                  <Badge tone={verified === 'verified' ? 'success' : 'neutral'}>
                    {SKILL_LEVEL_LABELS[verified]}
                  </Badge>
                </li>
              )
            })}
            {(milestoneReviewsQuery.data ?? []).map((rev) => (
              <li key={rev.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#EDEFF2]">
                    {milestoneMap.get(rev.milestone_id)?.title ?? 'Milestone'}
                  </span>
                  <Badge tone={rev.status === 'achieved' ? 'success' : 'warning'}>
                    {rev.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-[#A7B0BE]">{rev.feedback}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
