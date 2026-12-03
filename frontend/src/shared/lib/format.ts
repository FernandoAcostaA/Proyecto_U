const currency = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: 'BOB',
  minimumFractionDigits: 2,
})

export function formatCurrency(value: number | string | null | undefined) {
  const amount = Number(value ?? 0)
  return currency.format(Number.isFinite(amount) ? amount : 0)
}

function parseDate(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day, 12)
  }

  return new Date(value)
}

export function toIsoDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function todayISO() {
  return toIsoDate(new Date())
}

export function isSundayISO(value: string) {
  return parseDate(value).getDay() === 0
}

export function nextOpenDayISO(value = todayISO()) {
  let cursor = value

  while (isSundayISO(cursor)) {
    cursor = addDaysISO(cursor, 1)
  }

  return cursor
}

export function openDaysISO(start = todayISO(), count = 14) {
  const days: string[] = []
  let cursor = start

  while (days.length < count) {
    if (!isSundayISO(cursor)) {
      days.push(cursor)
    }

    cursor = addDaysISO(cursor, 1)
  }

  return days
}

export function addDaysISO(value: string, days: number) {
  const date = parseDate(value)
  date.setDate(date.getDate() + days)
  return toIsoDate(date)
}

export function startOfWeekISO(value: string) {
  const date = parseDate(value)
  const offset = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - offset)
  return toIsoDate(date)
}

export function endOfWeekISO(value: string) {
  return addDaysISO(startOfWeekISO(value), 6)
}

export function daysBetween(start: string, end: string) {
  const days: string[] = []
  let cursor = start

  while (cursor <= end) {
    days.push(cursor)
    cursor = addDaysISO(cursor, 1)
  }

  return days
}

export function formatDate(value: string, long = false) {
  if (!value) return ''

  return new Intl.DateTimeFormat('es-BO', long
    ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
    : { weekday: 'short', day: '2-digit', month: 'short' }
  ).format(parseDate(value))
}

export function formatTime(value: string) {
  if (!value) return ''

  return new Intl.DateTimeFormat('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

export function formatDateTime(value: string) {
  return `${formatDate(value)} · ${formatTime(value)}`
}

export function formatDuration(minutes: number) {
  return `${minutes} min`
}

export function buildDateTime(fecha: string, hora: string) {
  return `${fecha} ${hora}:00`
}

export function normalizePhone(value: string | null | undefined) {
  let digits = String(value ?? '').replace(/\D/g, '')

  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }

  if (digits.length === 11 && digits.startsWith('591')) {
    digits = digits.slice(3)
  }

  return digits
}

export function isValidBoliviaPhone(value: string | null | undefined) {
  return /^[67]\d{7}$/.test(normalizePhone(value))
}

export function formatPhone(value: string | null | undefined) {
  const digits = normalizePhone(value)

  if (!digits) return ''

  return isValidBoliviaPhone(digits) ? `+591 ${digits}` : String(value)
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
