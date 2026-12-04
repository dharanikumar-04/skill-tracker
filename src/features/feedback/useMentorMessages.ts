import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'

export interface MentorMessageRecord {
  id: string
  student_id: string
  professor_id: string
  sender_id: string
  body: string
  follow_up_at: string | null
  resolved_at: string | null
  created_at: string
}

export function useMentorMessages(studentId: string | undefined) {
  return useQuery({
    queryKey: ['mentor_messages', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<MentorMessageRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('mentor_messages')
        .select('id, student_id, professor_id, sender_id, body, follow_up_at, resolved_at, created_at')
        .eq('student_id', studentId!)
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data ?? []) as MentorMessageRecord[]
    },
  })
}

export function useSendMentorMessage(studentId: string | undefined, professorId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { senderId: string; body: string; followUpAt: string | null }) => {
      if (!studentId || !professorId) throw new Error('Mentor assignment is required.')
      const trimmed = input.body.trim()
      if (trimmed.length < 3) throw new Error('Message must be at least 3 characters.')

      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('mentor_messages')
        .insert({
          student_id: studentId,
          professor_id: professorId,
          sender_id: input.senderId,
          body: trimmed,
          follow_up_at: input.followUpAt ? new Date(input.followUpAt).toISOString() : null,
        })
        .select()
        .single()

      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['mentor_messages', studentId] })
    },
  })
}

export function useResolveMentorMessage(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (messageId: string) => {
      const supabase = getSupabaseClient()
      const { error } = await supabase
        .from('mentor_messages')
        .update({ resolved_at: new Date().toISOString() })
        .eq('id', messageId)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['mentor_messages', studentId] })
    },
  })
}
