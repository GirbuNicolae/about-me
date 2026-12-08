const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parse(ym: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(ym)
  if (!match) throw new Error(`Expected YYYY-MM, got "${ym}"`)
  const month = Number(match[2])
  if (month < 1 || month > 12) throw new Error(`Invalid month in "${ym}"`)
  return { year: Number(match[1]), month }
}

/** '2021-10' → 'Oct 2021' */
export function formatMonth(ym: string): string {
  const { year, month } = parse(ym)
  return `${MONTHS[month - 1]} ${year}`
}

/** ('2021-10', '2025-10') → 'Oct 2021 – Oct 2025'; no end → '… – Present' */
export function formatRange(start: string, end?: string): string {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : 'Present'}`
}

/** Today as YYYY-MM. */
export function currentMonth(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Length of a role, counting both the first and last month (LinkedIn's convention):
 * ('2021-10', '2025-10') → '4 yrs 1 mo'.
 */
export function duration(start: string, end: string = currentMonth()): string {
  const a = parse(start)
  const b = parse(end)
  const total = (b.year - a.year) * 12 + (b.month - a.month) + 1
  if (total < 1) throw new Error(`End "${end}" is before start "${start}"`)
  const years = Math.floor(total / 12)
  const months = total % 12
  const parts = []
  if (years) parts.push(`${years} yr${years > 1 ? 's' : ''}`)
  if (months) parts.push(`${months} mo${months > 1 ? 's' : ''}`)
  return parts.join(' ')
}

/** For rendering: like duration(), but returns '' instead of throwing (e.g. a visitor's clock set in the past). */
export function safeDuration(start: string, end?: string): string {
  try {
    return duration(start, end)
  } catch {
    return ''
  }
}
