import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { TaskStatus } from '@/types/domain'

export interface LabRecord {
  id: string
  phase_id: string
  title: string
  objective: string
  instructions: string
  safety_scope: string
  environment_details: string
  completion_criteria: string
  position: number
}

export interface LabSessionRecord {
  id: string
  lab_id: string
  student_id: string
  notes: string
  status: TaskStatus
  updated_at: string
}

export function useLabs() {
  return useQuery({
    queryKey: ['labs'],
    queryFn: async (): Promise<LabRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('labs')
        .select(
          'id, phase_id, title, objective, instructions, safety_scope, environment_details, completion_criteria, position',
        )
        .order('position', { ascending: true })
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useLabSessions(studentId: string | undefined) {
  return useQuery({
    queryKey: ['lab_sessions', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<LabSessionRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('lab_sessions')
        .select('id, lab_id, student_id, notes, status, updated_at')
        .eq('student_id', studentId!)
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useUpsertLabSession(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { labId: string; status: TaskStatus; notes: string }) => {
      if (!studentId) throw new Error('Authenticated student is required.')
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('lab_sessions')
        .upsert(
          {
            lab_id: input.labId,
            student_id: studentId,
            status: input.status,
            notes: input.notes,
          },
          { onConflict: 'lab_id,student_id' },
        )
        .select()
        .single()
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['lab_sessions', studentId] })
    },
  })
}
