import { Panel } from '@/components/ui/Panel'
import { EmptyState } from '@/components/ui/States'

interface PortalSectionNoticeProps {
  title: string
  description: string
  stageLabel: string
}

export function PortalSectionNotice({ title, description, stageLabel }: PortalSectionNoticeProps) {
  return (
    <Panel title={title} description={description}>
      <EmptyState
        title={`${title} is queued for ${stageLabel}`}
        description="This route is wired into the authenticated portal shell and role guard. Live Supabase queries and workflows will be connected in its implementation stage."
      />
    </Panel>
  )
}
