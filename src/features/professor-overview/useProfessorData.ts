import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { ReviewDecision, SubmissionStatus } from '@/types/domain'
import type { SubmissionRecord } from '@/features/submissions/useSubmissions'
import { validateReviewDecision } from '@/lib/domain/submissionLifecycle'

export interface AssignedStudent {
  id: string
  username: string
  full_name: string
}

export function useAssignedStudent(professorId: string | undefined) {
  return useQuery({
    queryKey: ['assigned_student', professorId],
    enabled: Boolean(professorId),
    queryFn: async (): Promise<AssignedStudent | null> => {
      const supabase = getSupabaseClient()
      const { data: assignment, error: assignErr } = await supabase
        .from('mentor_assignments')
        .select('student_id')
        .eq('professor_id', professorId!)
        .limit(1)
        .maybeSingle<{ student_id: string }>()

      if (assignErr) throw new Error(assignErr.message)
      if (!assignment) return null

      const { data: student, error: studentErr } = await supabase
        .from('profiles')
        .select('id, username, full_name')
        .eq('id', assignment.student_id)
        .single<AssignedStudent>()

      if (studentErr) throw new Error(studentErr.message)
      return student
    },
  })
}

export function useAssignedSubmissions(studentId: string | undefined) {
  return useQuery({
    queryKey: ['professor_submissions', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<SubmissionRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('submissions')
        .select(
          `
          id, student_id, task_id, lab_id, title, status, current_version, submitted_at, created_at, updated_at,
          submission_versions (
            id, submission_id, version_number, explanation, created_at,
            evidence_files ( id, submission_version_id, storage_path, file_name, mime_type, size_bytes, created_at )
          ),
          reviews ( id, submission_id, submission_version_id, professor_id, decision, feedback, created_at )
        `,
        )
        .eq('student_id', studentId!)
        .order('updated_at', { ascending: false })

      if (error) throw new Error(error.message)
      return (data ?? []) as SubmissionRecord[]
    },
  })
}

export function useSubmitReviewDecision(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      submissionId: string
      currentStatus: SubmissionStatus
      decision: ReviewDecision
      feedback: string
    }) => {
      const check = validateReviewDecision(input.currentStatus, input.decision, input.feedback)
      if (!check.valid) {
        throw new Error(check.reason)
      }

      const supabase = getSupabaseClient()
      const { data, error } = await supabase.rpc('review_submission_decision', {
        p_submission_id: input.submissionId,
        p_decision: input.decision,
        p_feedback: input.feedback.trim(),
      })

      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['professor_submissions', studentId] })
      void queryClient.invalidateQueries({ queryKey: ['submissions', studentId] })
    },
  })
}
