import { useState } from 'react'
import { Award } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssignedStudent } from '@/features/professor-overview/useProfessorData'
import { useSkillProgress, useSkillsCatalog, useVerifyStudentSkill } from './useSkills'
import { SKILL_LEVEL_LABELS, SKILL_LEVEL_ORDER } from '@/lib/domain/skillLevels'
import type { SkillLevel } from '@/types/domain'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function ProfessorSkillAssessmentPage() {
  const { profile } = useAuth()
  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id

  const skillsQuery = useSkillsCatalog()
  const progressQuery = useSkillProgress(studentId)
  const verifySkill = useVerifyStudentSkill(studentId)

  const [selectedLevels, setSelectedLevels] = useState<Record<string, SkillLevel>>({})
  const [rationales, setRationales] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (studentQuery.isLoading || skillsQuery.isLoading || progressQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = studentQuery.error || skillsQuery.error || progressQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void skillsQuery.refetch()} />
  }

  if (!studentQuery.data) {
    return (
      <EmptyState
        title="No student assigned"
        description="Assign a student in mentor_assignments to assess skills."
      />
    )
  }

  const progressMap = new Map((progressQuery.data ?? []).map((p) => [p.skill_id, p]))

  const handleVerify = async (skillId: string, fallbackLevel: SkillLevel) => {
    setFormError(null)
    const verifiedLevel = selectedLevels[skillId] ?? fallbackLevel
    const rationale = rationales[skillId] ?? progressMap.get(skillId)?.rationale ?? ''
    try {
      await verifySkill.mutateAsync({ skillId, verifiedLevel, rationale })
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save skill assessment.')
    }
  }

  return (
    <div className="space-y-5">
      {formError && <ErrorState title="Assessment error" message={formError} />}

      <div className="space-y-4">
        {(skillsQuery.data ?? []).map((skill) => {
          const record = progressMap.get(skill.id)
          const selfLevel = record?.self_level ?? 'not_started'
          const currentVerified = record?.verified_level ?? 'not_started'
          const chosenLevel = selectedLevels[skill.id] ?? currentVerified
          const rationaleVal = rationales[skill.id] ?? record?.rationale ?? ''

          return (
            <Panel
              key={skill.id}
              title={skill.name}
              description={skill.description}
              action={
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">Self: {SKILL_LEVEL_LABELS[selfLevel]}</Badge>
                  <Badge tone={currentVerified === 'verified' ? 'success' : 'accent'}>
                    Verified: {SKILL_LEVEL_LABELS[currentVerified]}
                  </Badge>
                </div>
              }
            >
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-end">
                <div className="lg:col-span-7 space-y-1.5">
                  <label
                    htmlFor={`rationale-${skill.id}`}
                    className="block text-xs font-medium text-[#A7B0BE]"
                  >
                    Evidence-backed rationale (required, min 10 chars)
                  </label>
                  <Textarea
                    id={`rationale-${skill.id}`}
                    className="min-h-[76px]"
                    value={rationaleVal}
                    onChange={(e) =>
                      setRationales((prev) => ({ ...prev, [skill.id]: e.target.value }))
                    }
                    placeholder="Cite approved submission evidence or lab demonstration..."
                  />
                </div>

                <div className="lg:col-span-5 flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Verified level for ${skill.name}`}
                    value={chosenLevel}
                    onChange={(e) =>
                      setSelectedLevels((prev) => ({
                        ...prev,
                        [skill.id]: e.target.value as SkillLevel,
                      }))
                    }
                    className="min-h-[40px] flex-1 rounded-[10px] border border-[#303640] bg-[#111318] px-3 py-2 text-sm text-[#EDEFF2] focus:border-[#D65A48] focus:outline-none"
                  >
                    {SKILL_LEVEL_ORDER.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {SKILL_LEVEL_LABELS[lvl]}
                      </option>
                    ))}
                  </select>
                  <Button
                    isLoading={verifySkill.isPending}
                    onClick={() => void handleVerify(skill.id, currentVerified)}
                  >
                    <Award className="h-4 w-4" strokeWidth={1.5} />
                    <span>Save assessment</span>
                  </Button>
                </div>
              </div>
            </Panel>
          )
        })}
      </div>
    </div>
  )
}
