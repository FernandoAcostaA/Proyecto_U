import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/shared/lib/cn'

interface FieldProps {
  label?: string
  hint?: string
  error?: string
  required?: boolean
  className?: string
  children: ReactNode
}

export function Field({ label, hint, error, required, className, children }: FieldProps) {
  return (
    <label className={cn('block space-y-1.5', className)}>
      {label && (
        <span className="flex items-center gap-1 text-xs font-bold tracking-wide text-muted uppercase">
          {label}
          {required && <span className="text-gold">*</span>}
        </span>
      )}
      {children}
      {error ? (
        <span className="block text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="block text-xs text-muted/80">{hint}</span>
      ) : null}
    </label>
  )
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-xl border border-line bg-coal px-3.5 text-sm text-cream outline-none transition placeholder:text-muted/50 focus:border-gold/70 focus:ring-2 focus:ring-gold/10 disabled:cursor-not-allowed disabled:opacity-50',
        invalid && 'border-danger/60 focus:border-danger focus:ring-danger/10',
        className,
      )}
      {...props}
    />
  )
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean
}

export function Select({ className, invalid, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'h-11 w-full rounded-xl border border-line bg-coal px-3.5 text-sm text-cream outline-none transition focus:border-gold/70 focus:ring-2 focus:ring-gold/10 disabled:cursor-not-allowed disabled:opacity-50',
        invalid && 'border-danger/60 focus:border-danger focus:ring-danger/10',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full rounded-xl border border-line bg-coal px-3.5 py-3 text-sm text-cream outline-none transition placeholder:text-muted/50 focus:border-gold/70 focus:ring-2 focus:ring-gold/10 disabled:cursor-not-allowed disabled:opacity-50',
        invalid && 'border-danger/60 focus:border-danger focus:ring-danger/10',
        className,
      )}
      {...props}
    />
  )
}
