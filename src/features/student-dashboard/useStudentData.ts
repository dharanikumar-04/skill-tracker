import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { TaskStatus } from '@/types/domain'

export interface PhaseRecord {
  id: string
  title: string
  description: string
  objectives: string[]
  week_start: number
  week_end: number
  position: number
}

export interface TaskRecord {
  id: string
  phase_id: string
  title: string
  description: string
  acceptance_criteria: string
  due_at: string | null
  priority: 'low' | 'medium' | 'high' | 'critical'
  position: number
}

export interface TaskProgressRecord {
  id: string
  task_id: string
  student_id: string
  status: TaskStatus
  completed_at: string | null
  notes: string
  updated_at: string
}

export interface CalendarEventRecord {
  id: string
  student_id: string
  created_by: string
  title: string
  description: string
  start_at: string
  end_at: string | null
  source_type: string
  source_id: string | null
}

export interface JournalEntryRecord {
  id: string
  student_id: string
  phase_id: string | null
  title: string
  content: string
  created_at: string
}

export function usePhases() {
  return useQuery({
    queryKey: ['phases'],
    queryFn: async (): Promise<PhaseRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('phases')
        .select('id, title, description, objectives, week_start, week_end, position')
        .order('position', { ascending: true })
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useTasks() {
  return useQuery({
    queryKey: ['tasks'],
    queryFn: async (): Promise<TaskRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('tasks')
        .select('id, phase_id, title, description, acceptance_criteria, due_at, priority, position')
        .order('position', { ascending: true })
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useTaskProgress(studentId: string | undefined) {
  return useQuery({
    queryKey: ['task_progress', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<TaskProgressRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('task_progress')
        .select('id, task_id, student_id, status, completed_at, notes, updated_at')
        .eq('student_id', studentId!)
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useUpsertTaskProgress(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { taskId: string; status: TaskStatus; notes: string }) => {
      if (!studentId) throw new Error('Authenticated student is required.')
      const supabase = getSupabaseClient()
      const completedAt = input.status === 'completed' ? new Date().toISOString() : null

      const { data, error } = await supabase
        .from('task_progress')
        .upsert(
          {
            task_id: input.taskId,
            student_id: studentId,
            status: input.status,
            notes: input.notes,
            completed_at: completedAt,
          },
          { onConflict: 'task_id,student_id' },
        )
        .select()
        .single()

      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['task_progress', studentId] })
    },
  })
}

export function useCalendarEvents(studentId: string | undefined) {
  return useQuery({
    queryKey: ['calendar_events', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<CalendarEventRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('calendar_events')
        .select('id, student_id, created_by, title, description, start_at, end_at, source_type, source_id')
        .eq('student_id', studentId!)
        .order('start_at', { ascending: true })
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useCreateCalendarEvent(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { title: string; description: string; startAt: string }) => {
      if (!studentId) throw new Error('Authenticated user is required.')
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('calendar_events')
        .insert({
          student_id: studentId,
          created_by: studentId,
          title: input.title.trim(),
          description: input.description.trim(),
          start_at: new Date(input.startAt).toISOString(),
          source_type: 'personal',
        })
        .select()
        .single()
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['calendar_events', studentId] })
    },
  })
}

export function useLearningJournal(studentId: string | undefined) {
  return useQuery({
    queryKey: ['learning_journal', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<JournalEntryRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('learning_journal')
        .select('id, student_id, phase_id, title, content, created_at')
        .eq('student_id', studentId!)
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useCreateJournalEntry(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { title: string; content: string; phaseId: string | null }) => {
      if (!studentId) throw new Error('Authenticated student is required.')
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('learning_journal')
        .insert({
          student_id: studentId,
          phase_id: input.phaseId,
          title: input.title.trim(),
          content: input.content.trim(),
        })
        .select()
        .single()
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['learning_journal', studentId] })
    },
  })
}
