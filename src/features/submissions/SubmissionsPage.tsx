import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, FileUp, Send } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useTasks } from '@/features/student-dashboard/useStudentData'
import { useLabs } from '@/features/labs/useLabs'
import {
  fetchEvidenceSignedUrl,
  useCreateDraftSubmission,
  useStudentSubmissions,
  useSubmitOrResubmit,
} from './useSubmissions'
import { SUBMISSION_STATUS_META } from '@/lib/domain/submissionLifecycle'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function SubmissionsPage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const initialLabId = searchParams.get('labId') ?? ''
  const highlightedId = searchParams.get('id')

  const submissionsQuery = useStudentSubmissions(profile?.id)
  const tasksQuery = useTasks()
  const labsQuery = useLabs()
  const createDraft = useCreateDraftSubmission(profile?.id)
  const submitOrResubmit = useSubmitOrResubmit(profile?.id)

  const [title, setTitle] = useState('')
  const [linkedTarget, setLinkedTarget] = useState(initialLabId ? `lab:${initialLabId}` : '')
  const [explanation, setExplanation] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [formError, setFormError] = useState<string | null>(null)

  const [resubmitNotes, setResubmitNotes] = useState<Record<string, string>>({})
  const [resubmitFiles, setResubmitFiles] = useState<Record<string, File[]>>({})
  const [evidenceError, setEvidenceError] = useState<string | null>(null)

  if (submissionsQuery.isLoading || tasksQuery.isLoading || labsQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = submissionsQuery.error || tasksQuery.error || labsQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void submissionsQuery.refetch()} />
  }

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (title.trim().length < 3 || explanation.trim().length < 10 || !linkedTarget) {
      setFormError('Select a task or lab, enter a title (min 3 chars), and an explanation (min 10 chars).')
      return
    }

    const [kind, targetId] = linkedTarget.split(':')
    try {
      await createDraft.mutateAsync({
        title,
        taskId: kind === 'task' ? (targetId ?? null) : null,
        labId: kind === 'lab' ? (targetId ?? null) : null,
        explanation,
        files,
      })
      setTitle('')
      setExplanation('')
      setFiles([])
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create draft.')
    }
  }

  const handleOpenEvidence = async (evidenceId: string) => {
    setEvidenceError(null)
    try {
      const signedUrl = await fetchEvidenceSignedUrl(evidenceId)
      window.open(signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setEvidenceError(err instanceof Error ? err.message : 'Unable to open evidence file.')
    }
  }

  const submissions = submissionsQuery.data ?? []

  return (
    <div className="space-y-6">
      <Panel
        title="New submission draft"
        description="Attach evidence and explanation for a mission task or authorized lab"
      >
        <form onSubmit={(e) => void handleCreateDraft(e)} className="space-y-4">
          {formError && <ErrorState title="Validation error" message={formError} />}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sub-target">Linked task or lab</Label>
              <select
                id="sub-target"
                value={linkedTarget}
                onChange={(e) => setLinkedTarget(e.target.value)}
                className="w-full min-h-[42px] rounded-[10px] border border-[#303640] bg-[#111318] px-3 py-2 text-sm text-[#EDEFF2] focus:border-[#D65A48] focus:outline-none"
              >
                <option value="">Select task or lab</option>
                <optgroup label="Labs">
                  {(labsQuery.data ?? []).map((lab) => (
                    <option key={lab.id} value={`lab:${lab.id}`}>
                      {lab.title}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Missions & Tasks">
                  {(tasksQuery.data ?? []).map((task) => (
                    <option key={task.id} value={`task:${task.id}`}>
                      {task.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sub-title">Submission title</Label>
              <Input
                id="sub-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Lab 01 socket inventory and packet capture"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sub-explanation">Explanation & methodology</Label>
            <Textarea
              id="sub-explanation"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Summarize what you tested, commands used, observations, and conclusions..."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <Label htmlFor="sub-files">Evidence attachments (PNG, JPEG, PDF, TXT, MD, JSON)</Label>
              <input
                id="sub-files"
                type="file"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                className="block text-xs text-[#A7B0BE] file:mr-3 file:rounded-[8px] file:border file:border-[#303640] file:bg-[#151820] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#EDEFF2] hover:file:border-[#404856]"
              />
            </div>

            <Button type="submit" isLoading={createDraft.isPending}>
              <FileUp className="h-4 w-4" strokeWidth={1.5} />
              <span>Save draft</span>
            </Button>
          </div>
        </form>
      </Panel>

      {evidenceError && <ErrorState title="Evidence access failed" message={evidenceError} />}
      {submitOrResubmit.error && (
        <ErrorState title="Submission failed" message={submitOrResubmit.error.message} />
      )}

      {submissions.length === 0 ? (
        <EmptyState
          title="No submissions yet"
          description="Create a draft above, attach evidence, and submit it for Professor Roy's review."
        />
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => {
            const meta = SUBMISSION_STATUS_META[sub.status]
            const versions = [...(sub.submission_versions ?? [])].sort(
              (a, b) => b.version_number - a.version_number,
            )
            const reviews = [...(sub.reviews ?? [])].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
            )
            const canSubmit = sub.status === 'draft' || sub.status === 'revision_requested'
            const isResubmission = sub.status === 'revision_requested'
            const latestExplanation = versions[0]?.explanation ?? ''

            return (
              <Panel
                key={sub.id}
                className={highlightedId === sub.id ? 'border-[#D65A48]' : undefined}
                title={sub.title}
                description={`Version ${sub.current_version} • Created ${new Date(sub.created_at).toLocaleDateString()}`}
                action={<Badge tone={meta.tone}>{meta.label}</Badge>}
              >
                <div className="space-y-4">
                  {/* Version history */}
                  <div className="space-y-3">
                    {versions.map((ver) => (
                      <div
                        key={ver.id}
                        className="rounded-[10px] border border-[#303640] bg-[#151820] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs text-[#76808F]">
                          <span className="font-mono-data font-medium text-[#EDEFF2]">
                            Version {ver.version_number}
                          </span>
                          <span className="font-mono-data">
                            {new Date(ver.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-[#A7B0BE] whitespace-pre-line">{ver.explanation}</p>

                        {ver.evidence_files.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {ver.evidence_files.map((file) => (
                              <button
                                key={file.id}
                                type="button"
                                onClick={() => void handleOpenEvidence(file.id)}
                                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#303640] bg-[#1B2028] px-2.5 py-1.5 text-xs text-[#EDEFF2] hover:border-[#D65A48] transition-colors"
                              >
                                <span className="truncate max-w-[200px]">{file.file_name}</span>
                                <ExternalLink className="h-3 w-3 text-[#76808F]" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Professor review history */}
                  {reviews.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#76808F]">Professor feedback</div>
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-[10px] border border-[#303640] bg-[#111318] p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <Badge tone={rev.decision === 'approved' ? 'success' : 'error'}>
                              {rev.decision === 'approved' ? 'Approved' : 'Revision requested'}
                            </Badge>
                            <span className="font-mono-data text-xs text-[#76808F]">
                              {new Date(rev.created_at).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-[#EDEFF2]/90 whitespace-pre-line">{rev.feedback}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Submit / Resubmit action */}
                  {canSubmit && (
                    <div className="border-t border-[#303640] pt-4 space-y-3">
                      <Label htmlFor={`resubmit-${sub.id}`}>
                        {isResubmission
                          ? `Correction notes for Version ${sub.current_version + 1}`
                          : 'Final explanation before submitting'}
                      </Label>
                      <Textarea
                        id={`resubmit-${sub.id}`}
                        value={resubmitNotes[sub.id] ?? (isResubmission ? '' : latestExplanation)}
                        onChange={(e) =>
                          setResubmitNotes((prev) => ({ ...prev, [sub.id]: e.target.value }))
                        }
                        placeholder={
                          isResubmission
                            ? 'Explain what you corrected based on Professor Roy’s feedback...'
                            : 'Confirm your explanation...'
                        }
                      />

                      {isResubmission && (
                        <input
                          type="file"
                          multiple
                          aria-label={`Attach updated evidence for ${sub.title}`}
                          onChange={(e) =>
                            setResubmitFiles((prev) => ({
                              ...prev,
                              [sub.id]: Array.from(e.target.files ?? []),
                            }))
                          }
                          className="block text-xs text-[#A7B0BE] file:mr-3 file:rounded-[8px] file:border file:border-[#303640] file:bg-[#151820] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#EDEFF2]"
                        />
                      )}

                      <div className="flex justify-end">
                        <Button
                          isLoading={submitOrResubmit.isPending}
                          onClick={() =>
                            void submitOrResubmit.mutateAsync({
                              submissionId: sub.id,
                              nextVersionNumber: sub.current_version + 1,
                              explanation:
                                resubmitNotes[sub.id] ?? (isResubmission ? '' : latestExplanation),
                              files: resubmitFiles[sub.id] ?? [],
                              isResubmission,
                            })
                          }
                        >
                          <Send className="h-4 w-4" strokeWidth={1.5} />
                          <span>{isResubmission ? 'Submit new version' : 'Submit for review'}</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Panel>
            )
          })}
        </div>
      )}
    </div>
  )
}
