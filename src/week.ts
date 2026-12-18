// Day indexes count from Monday 14 Dec 2026 (0). Yesterday is Thu (3), today is Fri (4).
import { deriveLogs } from './model'
import type { Fixes, Log } from './model'

export const DAY = 1440
export const YESTERDAY = 3
export const TODAY = 4

export const dateOf = (d: number) => new Date(2026, 11, 14 + d)
export const weekday = (d: number) => dateOf(d).toLocaleDateString('en-GB', { weekday: 'short' })
export const dayNum = (d: number) => dateOf(d).getDate()
export const shortDate = (d: number) => dateOf(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const longDate = (d: number) => `${weekday(d)} ${shortDate(d)}`
export const relative = (d: number) => (d === YESTERDAY ? 'Yesterday' : d === TODAY ? 'Today' : '')

export type Piece = { log: Log; from: number; to: number; running: boolean }

// The part of each log that falls inside day d, in minutes since that day's midnight.
export function piecesOn(d: number, fixes: Fixes, now: number, extra: Log[] = []): Piece[] {
  const s = (d - YESTERDAY) * DAY
  const e = s + DAY
  const out: Piece[] = []
  for (const log of [...deriveLogs(fixes), ...extra]) {
    const end = log.end ?? now
    if (end <= s || log.start >= e) continue
    out.push({ log, from: Math.max(log.start, s) - s, to: Math.min(end, e) - s, running: log.end === null })
  }
  return out
}

export const dayTotal = (d: number, fixes: Fixes, now: number, extra: Log[] = []) =>
  piecesOn(d, fixes, now, extra).reduce((sum, p) => sum + (p.to - p.from), 0)

export type Range = 'week' | '3day' | 'day'

export function daysFor(range: Range, anchor: number) {
  if (range === 'day') return [anchor]
  if (range === '3day') return [anchor - 1, anchor, anchor + 1]
  const w = Math.floor(anchor / 7) * 7
  return Array.from({ length: 7 }, (_, i) => w + i)
}

export function rangeLabel(range: Range, anchor: number) {
  const days = daysFor(range, anchor)
  if (range === 'day') return relative(anchor) ? `${relative(anchor)} · ${longDate(anchor)}` : longDate(anchor)
  if (range === 'week') {
    const w = Math.floor(anchor / 7)
    const name = w === 0 ? 'This week' : w === -1 ? 'Last week' : w === 1 ? 'Next week' : `${shortDate(days[0])} – ${shortDate(days[6])}`
    return `${name} · W${51 + w}`
  }
  return `${shortDate(days[0])} – ${shortDate(days[2])}`
}
