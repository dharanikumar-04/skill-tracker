import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCheck } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  resolveNotificationLink,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from './useInbox'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

const NOTIFICATION_LABELS: Record<string, string> = {
  submission_reviewed: 'Submission reviewed',
  revision_requested: 'Revision requested',
  new_feedback: 'New feedback',
  submission_approved: 'Approved',
  milestone_update: 'Milestone update',
  mentor_message: 'Professor guidance',
  upcoming_deadline: 'Upcoming deadline',
}

export function InboxPage() {
  const { profile } = useAuth()
  const notificationsQuery = useNotifications(profile?.id)
  const markRead = useMarkNotificationRead(profile?.id)
  const markAllRead = useMarkAllNotificationsRead(profile?.id)

  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  if (notificationsQuery.isLoading) {
    return <LoadingSkeleton rows={4} />
  }

  if (notificationsQuery.error) {
    return (
      <ErrorState
        message={notificationsQuery.error.message}
        onRetry={() => void notificationsQuery.refetch()}
      />
    )
  }

  const allItems = notificationsQuery.data ?? []
  const unreadCount = allItems.filter((n) => !n.read_at).length
  const items = filter === 'unread' ? allItems.filter((n) => !n.read_at) : allItems

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[36px] rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === 'all'
                ? 'border-[#D65A48] bg-[#D65A48]/15 text-[#F09A8E]'
                : 'border-[#303640] bg-[#1B2028] text-[#A7B0BE]'
            }`}
          >
            All ({allItems.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`min-h-[36px] rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === 'unread'
                ? 'border-[#D65A48] bg-[#D65A48]/15 text-[#F09A8E]'
                : 'border-[#303640] bg-[#1B2028] text-[#A7B0BE]'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="secondary"
            isLoading={markAllRead.isPending}
            onClick={() => void markAllRead.mutateAsync()}
          >
            <CheckCheck className="h-4 w-4" strokeWidth={1.5} />
            <span>Mark all as read</span>
          </Button>
        )}
      </div>

      <Panel
        title="Notifications"
        description="Persisted updates for review decisions, feedback, milestones, and deadlines"
      >
        {items.length === 0 ? (
          <EmptyState
            title={filter === 'unread' ? 'No unread notifications' : 'Your Inbox is clear'}
            description="When Professor George Gabriel Richard Roy reviews work or updates a milestone, notifications appear here."
          />
        ) : (
          <ul className="divide-y divide-[#303640]">
            {items.map((item) => {
              const isUnread = !item.read_at
              const target = resolveNotificationLink(item.related_type, item.related_id)
              const tone =
                item.type === 'submission_approved'
                  ? 'success'
                  : item.type === 'revision_requested'
                    ? 'error'
                    : isUnread
                      ? 'accent'
                      : 'neutral'

              return (
                <li
                  key={item.id}
                  className={`py-4 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-4 ${
                    isUnread ? 'opacity-100' : 'opacity-75'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={tone}>
                        {NOTIFICATION_LABELS[item.type] ?? item.type}
                      </Badge>
                      {isUnread && <span className="text-xs font-medium text-[#F09A8E]">Unread</span>}
                      <span className="font-mono-data text-xs text-[#76808F]">
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#EDEFF2]">{item.title}</div>
                    <p className="text-sm text-[#A7B0BE] max-w-[70ch]">{item.preview}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isUnread && (
                      <Button
                        variant="ghost"
                        onClick={() => void markRead.mutateAsync(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                    <Link
                      to={target}
                      onClick={() => {
                        if (isUnread) void markRead.mutateAsync(item.id)
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[#303640] bg-[#151820] px-3 py-1.5 text-xs font-medium text-[#EDEFF2] hover:border-[#D65A48] transition-colors"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
