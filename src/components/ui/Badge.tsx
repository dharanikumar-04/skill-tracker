import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'error'

interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}

const toneClasses: Record<BadgeTone, { wrapper: string; dot: string }> = {
  neutral: {
    wrapper: 'border-[#303640] bg-[#151820] text-[#A7B0BE]',
    dot: 'bg-[#76808F]',
  },
  accent: {
    wrapper: 'border-[#D65A48]/35 bg-[#D65A48]/10 text-[#F09A8E]',
    dot: 'bg-[#D65A48]',
  },
  success: {
    wrapper: 'border-[#39A879]/35 bg-[#39A879]/10 text-[#72D4A9]',
    dot: 'bg-[#39A879]',
  },
  warning: {
    wrapper: 'border-[#D69B42]/35 bg-[#D69B42]/10 text-[#E7BE7A]',
    dot: 'bg-[#D69B42]',
  },
  error: {
    wrapper: 'border-[#D85C62]/35 bg-[#D85C62]/10 text-[#F1999D]',
    dot: 'bg-[#D85C62]',
  },
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  const styles = toneClasses[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs font-medium',
        styles.wrapper,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', styles.dot)} aria-hidden="true" />
      <span>{children}</span>
    </span>
  )
}
