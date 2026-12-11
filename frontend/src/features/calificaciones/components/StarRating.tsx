import { Star } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

const sizes = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-8',
}

export function StarRating({
  value,
  onChange,
  size = 'md',
  disabled = false,
  label,
}: {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  label?: string
}) {
  return (
    <div className="flex items-center gap-1" role={onChange ? 'radiogroup' : undefined} aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value

        if (!onChange) {
          return (
            <Star
              key={star}
              className={cn(sizes[size], active ? 'fill-gold text-gold' : 'text-line')}
              aria-hidden="true"
            />
          )
        }

        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} de 5 estrellas`}
            disabled={disabled}
            onClick={() => onChange(star)}
            className={cn(
              'rounded-md p-0.5 transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50',
              active ? 'text-gold' : 'text-line hover:text-gold/60',
            )}
          >
            <Star className={cn(sizes[size], active && 'fill-gold')} />
          </button>
        )
      })}
    </div>
  )
}
