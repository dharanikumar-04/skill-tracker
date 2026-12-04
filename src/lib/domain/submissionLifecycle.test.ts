import { describe, expect, it } from 'vitest'
import { canTransitionSubmission, validateReviewDecision } from './submissionLifecycle'

describe('submissionLifecycle', () => {
  it('enforces allowed status transitions', () => {
    expect(canTransitionSubmission('draft', 'submitted')).toBe(true)
    expect(canTransitionSubmission('draft', 'approved')).toBe(false)
    expect(canTransitionSubmission('revision_requested', 'resubmitted')).toBe(true)
    expect(canTransitionSubmission('approved', 'revision_requested')).toBe(false)
  })

  it('requires actionable feedback for revision requests and approvals', () => {
    const shortFeedback = validateReviewDecision('submitted', 'revision_requested', 'fix it')
    expect(shortFeedback.valid).toBe(false)

    const validRevision = validateReviewDecision(
      'under_review',
      'revision_requested',
      'Include the tcpdump packet header screenshot for step 3.',
    )
    expect(validRevision).toEqual({ valid: true, nextStatus: 'revision_requested' })
  })
})
