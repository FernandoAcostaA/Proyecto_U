import type { HTMLAttributes } from 'react'
import { cn } from '@/shared/lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean
}

export function Card({ className, hover, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line/80 bg-smoke/70 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.9)] backdrop-blur-sm',
        hover && 'transition duration-300 hover:-translate-y-0.5 hover:border-gold/35',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
