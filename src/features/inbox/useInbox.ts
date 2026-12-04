import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase/client'
import type { NotificationType } from '@/types/domain'

export interface NotificationRecord {
  id: string
  user_id: string
  type: NotificationType
  title: string
  preview: string
  related_type: string
  related_id: string | null
  read_at: string | null
  created_at: string
}

export function resolveNotificationLink(
  relatedType: string,
  relatedId: string | null,
): string {
  switch (relatedType) {
    case 'submission':
      return relatedId ? `/student/submissions?id=${relatedId}` : '/student/submissions'
    case 'skill':
      return '/student/skills'
    case 'milestone':
      return '/student/roadmap'
    case 'task':
      return '/student/tasks'
    case 'mentor_message':
      return '/student/inbox'
    default:
      return '/student'
  }
}

export function useNotifications(userId: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return
    const supabase = getSupabaseClient()

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['notifications', userId] })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [queryClient, userId])

  return useQuery({
    queryKey: ['notifications', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<NotificationRecord[]> => {
      const supabase = getSupabaseClient()
      const { data, error } = await supabase
        .from('notifications')
        .select('id, user_id, type, title, preview, related_type, related_id, read_at, created_at')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return (data ?? []) as NotificationRecord[]
    },
  })
}

export function useMarkNotificationRead(userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const supabase = getSupabaseClient()
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId)
        .eq('user_id', userId!)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications', userId] })
    },
  })
}

export function useMarkAllNotificationsRead(userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const supabase = getSupabaseClient()
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId!)
        .is('read_at', null)
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications', userId] })
    },
  })
}
