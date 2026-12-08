import type { Vehicle } from '../content.ts'

/** 'VW Polo 2010 (grey hatchback, facelift)' or 'On foot'. */
export function vehicleName(v: Vehicle): string {
  if (v.body === 'on foot') return v.model
  const details = [`${v.colour} ${v.body}`, v.note].filter(Boolean).join(', ')
  return `${v.model}${v.year ? ` ${v.year}` : ''} (${details})`
}
