import type { ReactNode } from 'react'
import { AlertCircle, Inbox } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils/cn'

interface EmptyStateProps {
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-start justify-center gap-3 rounded-[12px] border border-dashed border-[#303640] bg-[#151820] p-6 text-left',
        className,
      )}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#303640] bg-[#1B2028] text-[#A7B0BE]">
        <Inbox className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-[60ch]">
        <h3 className="text-sm font-medium text-[#EDEFF2]">{title}</h3>
        <p className="text-sm text-[#A7B0BE]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}

export function ErrorState({
  title = 'Unable to load this section',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-[12px] border border-[#D85C62]/40 bg-[#D85C62]/10 p-5',
        className,
      )}
    >
      <div className="flex items-center gap-2 text-[#F1999D]">
        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <h3 className="text-sm font-medium">{title}</h3>
      </div>
      <p className="text-sm text-[#EDEFF2]/90 max-w-[65ch]">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function LoadingSkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 w-full rounded-[10px] border border-[#303640] bg-[#1B2028]/70"
        />
      ))}
    </div>
  )
}
