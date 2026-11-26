import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

const variants: Record<Variant, string> = {
  primary:
    'bg-gold text-ink shadow-[0_10px_30px_-14px_rgba(216,168,78,0.8)] hover:bg-gold-soft focus-visible:outline-gold',
  secondary:
    'bg-smoke text-cream border border-line hover:border-gold/50 hover:bg-[#202026] focus-visible:outline-gold',
  outline:
    'border border-line bg-transparent text-cream hover:border-gold/60 hover:text-gold-soft focus-visible:outline-gold',
  ghost: 'bg-transparent text-muted hover:bg-white/5 hover:text-cream focus-visible:outline-gold',
  danger:
    'border border-danger/30 bg-danger/10 text-danger hover:bg-danger/20 focus-visible:outline-danger',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2.5',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-bold tracking-wide transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  )
}
