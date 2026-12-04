import { useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import {
  useCalendarEvents,
  useCreateCalendarEvent,
  useTasks,
} from '@/features/student-dashboard/useStudentData'
import { Panel } from '@/components/ui/Panel'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Label, Textarea } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/ui/States'

export function CalendarPage() {
  const { profile } = useAuth()
  const eventsQuery = useCalendarEvents(profile?.id)
  const tasksQuery = useTasks()
  const createEvent = useCreateCalendarEvent(profile?.id)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startAt, setStartAt] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  if (eventsQuery.isLoading || tasksQuery.isLoading) {
    return <LoadingSkeleton rows={4} />
  }

  const error = eventsQuery.error || tasksQuery.error
  if (error) {
    return <ErrorState message={error.message} onRetry={() => void eventsQuery.refetch()} />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (title.trim().length < 3 || !startAt) {
      setFormError('Provide an event title and date/time.')
      return
    }
    try {
      await createEvent.mutateAsync({ title, description, startAt })
      setTitle('')
      setDescription('')
      setStartAt('')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save event.')
    }
  }

  const taskDeadlines = (tasksQuery.data ?? []).filter((t) => Boolean(t.due_at))
  const events = eventsQuery.data ?? []

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <Panel
        className="lg:col-span-7"
        title="Schedule & Deadlines"
        description="Task deadlines, milestones, professor events, and personal study blocks"
      >
        {taskDeadlines.length === 0 && events.length === 0 ? (
          <EmptyState
            title="No scheduled items yet"
            description="Add a personal study block or wait for professor-assigned milestones."
          />
        ) : (
          <ul className="divide-y divide-[#303640]">
            {taskDeadlines.map((t) => (
              <li key={t.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#EDEFF2]">{t.title}</div>
                  <div className="font-mono-data text-xs text-[#76808F]">
                    Due {new Date(t.due_at!).toLocaleString()}
                  </div>
                </div>
                <Badge tone="accent">Task deadline</Badge>
              </li>
            ))}
            {events.map((ev) => (
              <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#EDEFF2]">{ev.title}</div>
                  {ev.description && (
                    <p className="text-xs text-[#A7B0BE] mt-0.5">{ev.description}</p>
                  )}
                  <div className="font-mono-data text-xs text-[#76808F] mt-0.5">
                    {new Date(ev.start_at).toLocaleString()}
                  </div>
                </div>
                <Badge tone="neutral">{ev.source_type}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        className="lg:col-span-5"
        title="Add study block"
        description="Schedule personal lab time or review preparation"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && <ErrorState title="Invalid event" message={formError} />}
          <div className="space-y-1.5">
            <Label htmlFor="event-title">Title</Label>
            <Input
              id="event-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Lab 01 packet capture practice"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event-start">Date & time</Label>
            <Input
              id="event-start"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event-desc">Notes</Label>
            <Textarea
              id="event-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Objectives for this session..."
            />
          </div>
          <Button type="submit" className="w-full" isLoading={createEvent.isPending}>
            <CalendarPlus className="h-4 w-4" strokeWidth={1.5} />
            <span>Add to calendar</span>
          </Button>
        </form>
      </Panel>
    </div>
  )
}
