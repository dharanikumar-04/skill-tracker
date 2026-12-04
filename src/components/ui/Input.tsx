import { forwardRef, type InputHTMLAttributes, type LabelHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

export const Label = forwardRef<HTMLLabelElement, LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label
      ref={ref}
      className={cn('block text-sm font-medium text-[#EDEFF2]', className)}
      {...props}
    />
  ),
)
Label.displayName = 'Label'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[42px] rounded-[10px] border border-[#303640] bg-[#111318] px-3.5 py-2 text-sm text-[#EDEFF2] placeholder:text-[#76808F] transition-colors duration-150 focus:border-[#D65A48] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = 'Input'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full min-h-[96px] rounded-[10px] border border-[#303640] bg-[#111318] px-3.5 py-2.5 text-sm text-[#EDEFF2] placeholder:text-[#76808F] transition-colors duration-150 focus:border-[#D65A48] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  ),
)
Textarea.displayName = 'Textarea'
