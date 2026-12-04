import type { ReviewDecision, SubmissionStatus } from '@/types/domain'
import type { BadgeTone } from '@/components/ui/Badge'

const ALLOWED_TRANSITIONS: Record<SubmissionStatus, SubmissionStatus[]> = {
  draft: ['submitted'],
  submitted: ['under_review', 'revision_requested', 'approved'],
  under_review: ['revision_requested', 'approved'],
  revision_requested: ['resubmitted'],
  resubmitted: ['under_review', 'revision_requested', 'approved'],
  approved: [],
}

export function canTransitionSubmission(
  from: SubmissionStatus,
  to: SubmissionStatus,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function validateReviewDecision(
  currentStatus: SubmissionStatus,
  decision: ReviewDecision,
  feedback: string,
): { valid: true; nextStatus: SubmissionStatus } | { valid: false; reason: string } {
  const nextStatus: SubmissionStatus =
    decision === 'approved' ? 'approved' : 'revision_requested'

  if (!canTransitionSubmission(currentStatus, nextStatus)) {
    return {
      valid: false,
      reason: `Cannot ${decision === 'approved' ? 'approve' : 'request revision'} from status "${currentStatus}".`,
    }
  }

  if (feedback.trim().length < 10) {
    return {
      valid: false,
      reason: 'Actionable feedback of at least 10 characters is required.',
    }
  }

  return { valid: true, nextStatus }
}

export const SUBMISSION_STATUS_META: Record<
  SubmissionStatus,
  { label: string; tone: BadgeTone }
> = {
  draft: { label: 'Draft', tone: 'neutral' },
  submitted: { label: 'Submitted', tone: 'accent' },
  under_review: { label: 'Under Review', tone: 'warning' },
  revision_requested: { label: 'Revision Requested', tone: 'error' },
  resubmitted: { label: 'Resubmitted', tone: 'accent' },
  approved: { label: 'Approved', tone: 'success' },
}
