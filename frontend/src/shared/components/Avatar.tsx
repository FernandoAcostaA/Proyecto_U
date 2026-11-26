import { cn } from '@/shared/lib/cn'
import { getInitials } from '@/shared/lib/format'

export function Avatar({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}) {
  const sizes = {
    sm: 'size-8 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-14 text-lg',
    xl: 'size-20 text-2xl',
  }

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'shrink-0 rounded-full border border-line object-cover',
          sizes[size],
          className,
        )}
      />
    )
  }

  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full border border-gold/25 bg-gold/10 font-bold text-gold-soft',
        sizes[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}
