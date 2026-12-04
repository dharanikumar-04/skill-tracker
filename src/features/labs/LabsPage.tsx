import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert, Terminal } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useLabs, useLabSessions, useUpsertLabSession } from './useLabs'
import type { TaskStatus } from '@/types/domain'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function LabsPage() {
  const { profile } = useAuth()
  const labsQuery = useLabs()
  const sessionsQuery = useLabSessions(profile?.id)
  const upsertSession = useUpsertLabSession(profile?.id)

  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({})
  const [savedLabId, setSavedLabId] = useState<string | null>(null)

  if (labsQuery.isLoading || sessionsQuery.isLoading) {
    return <LoadingSkeleton rows={4} />
  }

  const error = labsQuery.error || sessionsQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void labsQuery.refetch()} />
  }

  const labs = labsQuery.data ?? []
  const sessionMap = new Map((sessionsQuery.data ?? []).map((s) => [s.lab_id, s]))

  if (labs.length === 0) {
    return (
      <EmptyState
        title="No authorized labs configured"
        description="Seed the curriculum to load practical security labs."
      />
    )
  }

  const handleSave = async (labId: string, status: TaskStatus) => {
    const notes = draftNotes[labId] ?? sessionMap.get(labId)?.notes ?? ''
    await upsertSession.mutateAsync({ labId, status, notes })
    setSavedLabId(labId)
  }

  return (
    <div className="space-y-5">
      {upsertSession.error && (
        <ErrorState title="Unable to save lab notes" message={upsertSession.error.message} />
      )}

      {labs.map((lab) => {
        const session = sessionMap.get(lab.id)
        const status = session?.status ?? 'not_started'
        const notesValue = draftNotes[lab.id] ?? session?.notes ?? ''

        return (
          <Panel
            key={lab.id}
            title={lab.title}
            description={lab.objective}
            action={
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
            }
          >
            <div className="space-y-4">
              <div className="rounded-[10px] border border-[#D69B42]/35 bg-[#D69B42]/10 p-3.5 text-sm text-[#E7BE7A] flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <div className="font-medium text-xs mb-0.5">Authorization & safety boundary</div>
                  <p className="text-[#EDEFF2]/90">{lab.safety_scope}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6 space-y-3">
                  <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-3.5 text-sm space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-[#76808F]">
                      <Terminal className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Environment</span>
                    </div>
                    <p className="font-mono-data text-xs text-[#EDEFF2]">{lab.environment_details}</p>
                  </div>

                  <div className="rounded-[10px] border border-[#303640] bg-[#151820] p-3.5 text-sm space-y-1.5">
                    <div className="text-xs font-medium text-[#76808F]">Instructions</div>
                    <pre className="whitespace-pre-wrap font-sans text-sm text-[#A7B0BE]">
                      {lab.instructions}
                    </pre>
                  </div>

                  <div className="text-xs text-[#A7B0BE]">
                    <span className="font-medium text-[#EDEFF2]">Completion criteria: </span>
                    {lab.completion_criteria}
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-3">
                  <label
                    htmlFor={`lab-notes-${lab.id}`}
                    className="block text-xs font-medium text-[#A7B0BE]"
                  >
                    Lab execution notes & observations
                  </label>
                  <Textarea
                    id={`lab-notes-${lab.id}`}
                    className="min-h-[140px]"
                    value={notesValue}
                    onChange={(e) =>
                      setDraftNotes((prev) => ({ ...prev, [lab.id]: e.target.value }))
                    }
                    placeholder="Log commands executed, observed outputs, and findings..."
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Status for ${lab.title}`}
                        value={status}
                        onChange={(e) => void handleSave(lab.id, e.target.value as TaskStatus)}
                        className="min-h-[40px] rounded-[10px] border border-[#303640] bg-[#111318] px-3 py-2 text-sm text-[#EDEFF2] focus:border-[#D65A48] focus:outline-none"
                      >
                        <option value="not_started">Not started</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <Button
                        variant="secondary"
                        isLoading={upsertSession.isPending}
                        onClick={() => void handleSave(lab.id, status)}
                      >
                        Save notes
                      </Button>
                      {savedLabId === lab.id && (
                        <span className="text-xs text-[#72D4A9]" role="status">
                          Saved
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/student/submissions?labId=${lab.id}`}
                      className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[#D65A48] px-4 py-2 text-sm font-medium text-[#111318] hover:bg-[#DF6B5A] transition-colors"
                    >
                      Submit evidence
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Panel>
        )
      })}
    </div>
  )
}
