import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'md' | 'lg'
  isLoading?: boolean
}

const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#D65A48] text-[#111318] font-medium hover:bg-[#DF6B5A] active:scale-[0.99] border border-transparent',
  secondary:
    'bg-[#1B2028] text-[#EDEFF2] font-medium hover:bg-[#222832] border border-[#303640] hover:border-[#404856]',
  ghost:
    'bg-transparent text-[#A7B0BE] font-medium hover:text-[#EDEFF2] hover:bg-[#1B2028] border border-transparent',
  danger:
    'bg-[#D85C62]/15 text-[#F1999D] font-medium hover:bg-[#D85C62]/25 border border-[#D85C62]/40',
}

const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
  md: 'min-h-[40px] px-4 py-2 text-sm rounded-[10px]',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm rounded-[10px]',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading = false, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2 transition-[background-color,border-color,color,transform] duration-150 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'
