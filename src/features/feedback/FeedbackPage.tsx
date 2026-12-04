import { useState } from 'react'
import { Check, Send } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { useAssignedStudent } from '@/features/professor-overview/useProfessorData'
import {
  useMentorMessages,
  useResolveMentorMessage,
  useSendMentorMessage,
} from './useMentorMessages'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function FeedbackPage() {
  const { profile } = useAuth()
  const studentQuery = useAssignedStudent(profile?.id)
  const studentId = studentQuery.data?.id

  const messagesQuery = useMentorMessages(studentId)
  const sendMessage = useSendMentorMessage(studentId, profile?.id)
  const resolveMessage = useResolveMentorMessage(studentId)

  const [body, setBody] = useState('')
  const [followUpAt, setFollowUpAt] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (studentQuery.isLoading || messagesQuery.isLoading) {
    return <LoadingSkeleton rows={4} />
  }

  const error = studentQuery.error || messagesQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void messagesQuery.refetch()} />
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!profile) return
    try {
      await sendMessage.mutateAsync({
        senderId: profile.id,
        body,
        followUpAt: followUpAt || null,
      })
      setBody('')
      setFollowUpAt('')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send message.')
    }
  }

  const messages = messagesQuery.data ?? []

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <Panel
        className="lg:col-span-5"
        title="Send mentoring guidance"
        description="General mentoring notes, study resources, and follow-up dates"
      >
        <form onSubmit={(e) => void handleSend(e)} className="space-y-4">
          {formError && <ErrorState title="Message error" message={formError} />}
          <div className="space-y-1.5">
            <Label htmlFor="mentor-body">Guidance or feedback</Label>
            <Textarea
              id="mentor-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share study guidance, recommended reading, or next focus areas..."
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mentor-followup">Optional follow-up date</Label>
            <Input
              id="mentor-followup"
              type="date"
              value={followUpAt}
              onChange={(e) => setFollowUpAt(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" isLoading={sendMessage.isPending}>
            <Send className="h-4 w-4" strokeWidth={1.5} />
            <span>Send message</span>
          </Button>
        </form>
      </Panel>

      <Panel
        className="lg:col-span-7"
        title="Mentoring thread"
        description="Conversation history with resolution tracking"
      >
        {messages.length === 0 ? (
          <EmptyState
            title="No mentoring messages yet"
            description="Send general guidance or follow-up items using the form."
          />
        ) : (
          <ul className="divide-y divide-[#303640]">
            {messages.map((msg) => (
              <li key={msg.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={msg.resolved_at ? 'success' : 'accent'}>
                      {msg.resolved_at ? 'Resolved' : 'Open'}
                    </Badge>
                    <span className="font-mono-data text-xs text-[#76808F]">
                      {new Date(msg.created_at).toLocaleString()}
                    </span>
                  </div>
                  {!msg.resolved_at && (
                    <Button
                      variant="ghost"
                      onClick={() => void resolveMessage.mutateAsync(msg.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mark resolved</span>
                    </Button>
                  )}
                </div>
                <p className="text-sm text-[#EDEFF2]/90 whitespace-pre-line">{msg.body}</p>
                {msg.follow_up_at && (
                  <div className="font-mono-data text-xs text-[#A7B0BE]">
                    Follow-up: {new Date(msg.follow_up_at).toLocaleDateString()}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
