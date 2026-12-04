import { useAuth } from '@/features/auth/useAuth'
import {
  useLearningJournal,
  usePhases,
  useTaskProgress,
  useTasks,
} from '@/features/student-dashboard/useStudentData'
import { useStudentSubmissions } from '@/features/submissions/useSubmissions'
import { useSkillProgress, useSkillsCatalog } from '@/features/skills/useSkills'
import { useMilestoneReviews, useMilestones } from '@/features/milestones/useMilestones'
import { SKILL_LEVEL_LABELS } from '@/lib/domain/skillLevels'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function LearningPortfolioPage() {
  const { profile } = useAuth()
  const phasesQuery = usePhases()
  const tasksQuery = useTasks()
  const progressQuery = useTaskProgress(profile?.id)
  const submissionsQuery = useStudentSubmissions(profile?.id)
  const skillsQuery = useSkillsCatalog()
  const skillProgressQuery = useSkillProgress(profile?.id)
  const milestonesQuery = useMilestones()
  const milestoneReviewsQuery = useMilestoneReviews(profile?.id)
  const journalQuery = useLearningJournal(profile?.id)

  if (
    phasesQuery.isLoading ||
    tasksQuery.isLoading ||
    submissionsQuery.isLoading ||
    skillsQuery.isLoading
  ) {
    return <LoadingSkeleton rows={5} />
  }

  const error =
    phasesQuery.error ||
    tasksQuery.error ||
    submissionsQuery.error ||
    skillsQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void submissionsQuery.refetch()} />
  }

  const approvedSubmissions = (submissionsQuery.data ?? []).filter(
    (s) => s.status === 'approved',
  )
  const completedTaskCount = (progressQuery.data ?? []).filter(
    (p) => p.status === 'completed',
  ).length

  const skillProgressMap = new Map(
    (skillProgressQuery.data ?? []).map((sp) => [sp.skill_id, sp]),
  )
  const verifiedSkills = (skillsQuery.data ?? []).filter(
    (sk) => skillProgressMap.get(sk.id)?.verified_level === 'verified',
  )

  const milestoneMap = new Map((milestonesQuery.data ?? []).map((m) => [m.id, m]))
  const achievedMilestones = (milestoneReviewsQuery.data ?? []).filter(
    (r) => r.status === 'achieved',
  )

  return (
    <div className="space-y-6">
      <Panel
        title="Demonstrated learning record"
        description={`Verified outcomes for ${profile?.fullName ?? 'Dharanikumar'}`}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-4">
            <div className="text-xs text-[#76808F]">Approved submissions</div>
            <div className="mt-1 font-mono-data text-2xl font-medium text-[#EDEFF2]">
              {approvedSubmissions.length}
            </div>
          </div>
          <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-4">
            <div className="text-xs text-[#76808F]">Verified skills</div>
            <div className="mt-1 font-mono-data text-2xl font-medium text-[#EDEFF2]">
              {verifiedSkills.length}/{(skillsQuery.data ?? []).length}
            </div>
          </div>
          <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-4">
            <div className="text-xs text-[#76808F]">Completed missions</div>
            <div className="mt-1 font-mono-data text-2xl font-medium text-[#EDEFF2]">
              {completedTaskCount}/{(tasksQuery.data ?? []).length}
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel
          title="Approved submissions"
          description="Evidence-backed work accepted by Professor Roy"
        >
          {approvedSubmissions.length === 0 ? (
            <EmptyState
              title="No approved submissions yet"
              description="Once Professor Roy approves a submission, it is recorded permanently here."
            />
          ) : (
            <ul className="divide-y divide-[#303640]">
              {approvedSubmissions.map((sub) => (
                <li key={sub.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#EDEFF2]">{sub.title}</span>
                    <Badge tone="success">Approved (v{sub.current_version})</Badge>
                  </div>
                  {sub.reviews[0]?.feedback && (
                    <p className="text-xs text-[#A7B0BE]">{sub.reviews[0].feedback}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Verified skills & milestones"
          description="Explicit professor assessments with rationale"
        >
          {verifiedSkills.length === 0 && achievedMilestones.length === 0 ? (
            <EmptyState
              title="No verified skills or milestones yet"
              description="Professor Roy records skill verification and milestone outcomes after reviewing your evidence."
            />
          ) : (
            <ul className="divide-y divide-[#303640]">
              {verifiedSkills.map((skill) => {
                const sp = skillProgressMap.get(skill.id)!
                return (
                  <li key={skill.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#EDEFF2]">{skill.name}</span>
                      <Badge tone="success">{SKILL_LEVEL_LABELS[sp.verified_level]}</Badge>
                    </div>
                    <p className="text-xs text-[#A7B0BE]">{sp.rationale}</p>
                  </li>
                )
              })}
              {achievedMilestones.map((rev) => {
                const ms = milestoneMap.get(rev.milestone_id)
                return (
                  <li key={rev.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#EDEFF2]">
                        {ms?.title ?? 'Milestone'}
                      </span>
                      <Badge tone="success">Achieved</Badge>
                    </div>
                    <p className="text-xs text-[#A7B0BE]">{rev.feedback}</p>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      {(journalQuery.data?.length ?? 0) > 0 && (
        <Panel title="Learning reflections" description="Documented practice journal">
          <ul className="divide-y divide-[#303640]">
            {journalQuery.data!.map((entry) => (
              <li key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#EDEFF2]">{entry.title}</span>
                  <span className="font-mono-data text-xs text-[#76808F]">
                    {new Date(entry.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-[#A7B0BE] whitespace-pre-line">{entry.content}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
