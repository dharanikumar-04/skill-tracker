import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'

export type MilestoneStatus = 'pending' | 'in_progress' | 'achieved' | 'needs_work'

export interface MilestoneRecord {
  id: string
  phase_id: string
  title: string
  criteria: string
  due_at: string | null
}

export interface MilestoneReviewRecord {
  id: string
  milestone_id: string
  student_id: string
  professor_id: string
  status: MilestoneStatus
  feedback: string
  created_at: string
}

export function useMilestones() {
  return useQuery({
    queryKey: ['milestones'],
    queryFn: async (): Promise<MilestoneRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('milestones')
        .select('id, phase_id, title, criteria, due_at')
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useMilestoneReviews(studentId: string | undefined) {
  return useQuery({
    queryKey: ['milestone_reviews', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<MilestoneReviewRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('milestone_reviews')
        .select('id, milestone_id, student_id, professor_id, status, feedback, created_at')
        .eq('student_id', studentId!)
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data ?? []) as MilestoneReviewRecord[]
    },
  })
}

export function useAssessMilestone(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      milestoneId: string
      status: MilestoneStatus
      feedback: string
    }) => {
      if (!studentId) throw new Error('Assigned student is required.')
      if (input.feedback.trim().length < 10) {
        throw new Error('Milestone feedback must be at least 10 characters.')
      }
      const supabase = getSupabaseClient()
      const { data, error } = await supabase.rpc('assess_milestone', {
        p_milestone_id: input.milestoneId,
        p_student_id: studentId,
        p_status: input.status,
        p_feedback: input.feedback.trim(),
      })
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['milestone_reviews', studentId] })
    },
  })
}
