import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  description?: string
  action?: ReactNode
}

export function Panel({ title, description, action, children, className, ...props }: PanelProps) {
  return (
    <section
      className={cn(
        'rounded-[12px] border border-[#303640] bg-[#1B2028]',
        className,
      )}
      {...props}
    >
      {(title || description || action) && (
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#303640] px-5 py-4">
          <div className="space-y-1">
            {title && <h2 className="text-base font-medium text-[#EDEFF2]">{title}</h2>}
            {description && <p className="text-sm text-[#A7B0BE]">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}
