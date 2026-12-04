import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, ExternalLink, RotateCcw } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  useAssignedStudent,
  useAssignedSubmissions,
  useSubmitReviewDecision,
} from '@/features/professor-overview/useProfessorData'
import { fetchEvidenceSignedUrl } from '@/features/submissions/useSubmissions'
import { SUBMISSION_STATUS_META } from '@/lib/domain/submissionLifecycle'
import type { ReviewDecision } from '@/types/domain'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Label, Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

type ReviewTab = 'pending' | 'under_review' | 'revision_requested' | 'approved' | 'all'

const TABS: { key: ReviewTab; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'revision_requested', label: 'Revision Requested' },
  { key: 'approved', label: 'Approved' },
  { key: 'all', label: 'All' },
]

export function ReviewCenterPage() {
  const { profile } = useAuth()
  const [searchParams] = useSearchParams()
  const highlightedId = searchParams.get('id')

  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id
  const submissionsQuery = useAssignedSubmissions(studentId)
  const submitDecision = useSubmitReviewDecision(studentId)

  const [activeTab, setActiveTab] = useState<ReviewTab>(highlightedId ? 'all' : 'pending')
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({})
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [evidenceError, setEvidenceError] = useState<string | null>(null)

  if (studentQuery.isLoading || submissionsQuery.isLoading) {
    return <LoadingSkeleton rows={5} />
  }

  const error = studentQuery.error || submissionsQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void submissionsQuery.refetch()} />
  }

  const submissions = (submissionsQuery.data ?? []).filter((sub) => {
    if (activeTab === 'all') return true
    if (activeTab === 'pending') {
      return sub.status === 'submitted' || sub.status === 'resubmitted'
    }
    return sub.status === activeTab
  })

  const handleDecision = async (
    submissionId: string,
    currentStatus: (typeof submissions)[number]['status'],
    decision: ReviewDecision,
  ) => {
    setDecisionError(null)
    const feedback = feedbackMap[submissionId] ?? ''
    try {
      await submitDecision.mutateAsync({
        submissionId,
        currentStatus,
        decision,
        feedback,
      })
      setFeedbackMap((prev) => ({ ...prev, [submissionId]: '' }))
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : 'Unable to record review decision.')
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`min-h-[36px] rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? 'border-[#D65A48] bg-[#D65A48]/15 text-[#F09A8E]'
                : 'border-[#303640] bg-[#1B2028] text-[#A7B0BE] hover:text-[#EDEFF2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {decisionError && <ErrorState title="Review error" message={decisionError} />}
      {evidenceError && <ErrorState title="Evidence error" message={evidenceError} />}

      {submissions.length === 0 ? (
        <EmptyState
          title="No submissions in this queue"
          description="Switch tabs to inspect approved, revision-requested, or all submissions."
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
            const canDecide =
              sub.status === 'submitted' ||
              sub.status === 'resubmitted' ||
              sub.status === 'under_review'

            return (
              <Panel
                key={sub.id}
                className={highlightedId === sub.id ? 'border-[#D65A48]' : undefined}
                title={sub.title}
                description={`Version ${sub.current_version} • ${sub.submitted_at ? `Submitted ${new Date(sub.submitted_at).toLocaleString()}` : 'Draft'}`}
                action={<Badge tone={meta.tone}>{meta.label}</Badge>}
              >
                <div className="space-y-4">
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
                                <span className="truncate max-w-[220px]">{file.file_name}</span>
                                <ExternalLink className="h-3 w-3 text-[#76808F]" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {reviews.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#76808F]">Prior review decisions</div>
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-[10px] border border-[#303640] bg-[#111318] p-3.5 space-y-1"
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

                  {canDecide && (
                    <div className="border-t border-[#303640] pt-4 space-y-3">
                      <Label htmlFor={`review-feedback-${sub.id}`}>
                        Review feedback (required for approval or revision request)
                      </Label>
                      <Textarea
                        id={`review-feedback-${sub.id}`}
                        value={feedbackMap[sub.id] ?? ''}
                        onChange={(e) =>
                          setFeedbackMap((prev) => ({ ...prev, [sub.id]: e.target.value }))
                        }
                        placeholder="Provide specific, actionable feedback referencing the submitted evidence..."
                      />
                      <div className="flex flex-wrap justify-end gap-3">
                        <Button
                          variant="danger"
                          isLoading={submitDecision.isPending}
                          onClick={() =>
                            void handleDecision(sub.id, sub.status, 'revision_requested')
                          }
                        >
                          <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
                          <span>Request revision</span>
                        </Button>
                        <Button
                          isLoading={submitDecision.isPending}
                          onClick={() => void handleDecision(sub.id, sub.status, 'approved')}
                        >
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                          <span>Approve submission</span>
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
