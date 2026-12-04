import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { SkillLevel } from '@/types/domain'

export interface SkillRecord {
  id: string
  name: string
  description: string
  category: string
}

export interface SkillProgressRecord {
  id: string
  student_id: string
  skill_id: string
  self_level: Exclude<SkillLevel, 'verified'>
  verified_level: SkillLevel
  verified_by: string | null
  rationale: string
  verified_at: string | null
  updated_at: string
}

export function useSkillsCatalog() {
  return useQuery({
    queryKey: ['skills'],
    queryFn: async (): Promise<SkillRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('skills')
        .select('id, name, description, category')
        .order('category', { ascending: true })
      if (error) throw new Error(error.message)
      return data ?? []
    },
  })
}

export function useSkillProgress(studentId: string | undefined) {
  return useQuery({
    queryKey: ['skill_progress', studentId],
    enabled: Boolean(studentId),
    queryFn: async (): Promise<SkillProgressRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('skill_progress')
        .select(
          'id, student_id, skill_id, self_level, verified_level, verified_by, rationale, verified_at, updated_at',
        )
        .eq('student_id', studentId!)
      if (error) throw new Error(error.message)
      return (data ?? []) as SkillProgressRecord[]
    },
  })
}

export function useUpdateSelfSkillLevel(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      skillId: string
      selfLevel: Exclude<SkillLevel, 'verified'>
    }) => {
      if (!studentId) throw new Error('Authenticated student is required.')
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('skill_progress')
        .upsert(
          {
            student_id: studentId,
            skill_id: input.skillId,
            self_level: input.selfLevel,
          },
          { onConflict: 'student_id,skill_id' },
        )
        .select()
        .single()
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['skill_progress', studentId] })
    },
  })
}

export function useVerifyStudentSkill(studentId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      skillId: string
      verifiedLevel: SkillLevel
      rationale: string
    }) => {
      if (!studentId) throw new Error('Assigned student is required.')
      if (input.rationale.trim().length < 10) {
        throw new Error('Verification rationale must be at least 10 characters.')
      }
      const supabase = getSupabaseClient()
      const { data, error } = await supabase.rpc('verify_student_skill', {
        p_student_id: studentId,
        p_skill_id: input.skillId,
        p_verified_level: input.verifiedLevel,
        p_rationale: input.rationale.trim(),
      })
      if (error) throw new Error(error.message)
      return data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['skill_progress', studentId] })
    },
  })
}
