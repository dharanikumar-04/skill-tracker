import { useAuth } from '@/features/auth/useAuth'
import { useSkillProgress, useSkillsCatalog, useUpdateSelfSkillLevel } from './useSkills'
import { SKILL_LEVEL_LABELS, STUDENT_SELF_LEVELS } from '@/lib/domain/skillLevels'
import type { SkillLevel } from '@/types/domain'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function StudentSkillsPage() {
  const { profile } = useAuth()
  const skillsQuery = useSkillsCatalog()
  const progressQuery = useSkillProgress(profile?.id)
  const updateSelf = useUpdateSelfSkillLevel(profile?.id)

  if (skillsQuery.isLoading || progressQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = skillsQuery.error || progressQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void skillsQuery.refetch()} />
  }

  const skills = skillsQuery.data ?? []
  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.skill_id, p]))

  if (skills.length === 0) {
    return (
      <EmptyState
        title="No skills seeded"
        description="Apply the Supabase seed script to populate the competency matrix."
      />
    )
  }

  return (
    <div className="space-y-5">
      {updateSelf.error && (
        <ErrorState title="Could not update self-assessment" message={updateSelf.error.message} />
      )}

      <Panel
        title="Competency matrix"
        description="Self-assessment is tracked separately from Professor Roy's explicit verification."
      >
        <div className="divide-y divide-[#303640]">
          {skills.map((skill) => {
            const record = progressMap.get(skill.id)
            const selfLevel = record?.self_level ?? 'not_started'
            const verifiedLevel = record?.verified_level ?? 'not_started'

            return (
              <div
                key={skill.id}
                className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 gap-4 lg:grid-cols-12 items-start"
              >
                <div className="lg:col-span-5 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#EDEFF2]">{skill.name}</span>
                    <Badge tone="neutral">{skill.category}</Badge>
                  </div>
                  <p className="text-xs text-[#A7B0BE]">{skill.description}</p>
                </div>

                <div className="lg:col-span-3 space-y-1">
                  <label
                    htmlFor={`self-skill-${skill.id}`}
                    className="block text-xs text-[#76808F]"
                  >
                    Self-assessment
                  </label>
                  <select
                    id={`self-skill-${skill.id}`}
                    value={selfLevel}
                    onChange={(e) =>
                      void updateSelf.mutateAsync({
                        skillId: skill.id,
                        selfLevel: e.target.value as Exclude<SkillLevel, 'verified'>,
                      })
                    }
                    className="w-full min-h-[38px] rounded-[10px] border border-[#303640] bg-[#111318] px-3 py-1.5 text-sm text-[#EDEFF2] focus:border-[#D65A48] focus:outline-none"
                  >
                    {STUDENT_SELF_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {SKILL_LEVEL_LABELS[lvl]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-4 space-y-1">
                  <div className="text-xs text-[#76808F]">Professor verification</div>
                  <div className="flex items-center gap-2">
                    <Badge tone={verifiedLevel === 'verified' ? 'success' : 'neutral'}>
                      {SKILL_LEVEL_LABELS[verifiedLevel]}
                    </Badge>
                    {record?.verified_at && (
                      <span className="font-mono-data text-xs text-[#76808F]">
                        {new Date(record.verified_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  {record?.rationale && (
                    <p className="text-xs text-[#A7B0BE] pt-0.5">{record.rationale}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}
