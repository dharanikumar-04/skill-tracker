export type UserRole = 'student' | 'professor'

export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'blocked'

export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'revision_requested'
  | 'resubmitted'
  | 'approved'

export type SkillLevel =
  | 'not_started'
  | 'learning'
  | 'practicing'
  | 'demonstrated'
  | 'verified'

export type ReviewDecision = 'approved' | 'revision_requested'

export type NotificationType =
  | 'submission_reviewed'
  | 'revision_requested'
  | 'new_feedback'
  | 'submission_approved'
  | 'milestone_update'
  | 'mentor_message'
  | 'upcoming_deadline'

export interface UserProfile {
  id: string
  username: string
  fullName: string
  role: UserRole
  avatarUrl: string | null
  mustChangePassword: boolean
  createdAt: string
  updatedAt: string
}
