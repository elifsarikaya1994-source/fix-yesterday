// All times are minutes since midnight of "yesterday" (Thu 17 Dec).
export type Source = 'web' | 'iPhone'

export type Log = {
  id: string
  start: number
  end: number | null // null = still running
  source: Source
  note?: string
}

export type Plan = { id: string; start: number; end: number; label: string }

export const CLIENT = 'Client A'
export const PROJECT = 'Website redesign'

export const PLANS: Plan[] = [
  { id: 'p1', start: 13 * 60, end: 15 * 60, label: `${CLIENT} · ${PROJECT}` },
  { id: 'p2', start: 15 * 60, end: 17 * 60, label: `${CLIENT} · ${PROJECT}` },
  // Today (Fri): lets the phone offer "link to a plan in the next 5 hours"
  { id: 'p3', start: 1440 + 10 * 60, end: 1440 + 12 * 60, label: `${CLIENT} · ${PROJECT}` },
]

// "This morning": Fri 18 Dec, 09:12
export const NOW = 24 * 60 + 9 * 60 + 12

// Minute 0 of the timeline is midnight on Thu 17 Dec 2026. Day words are worked out
// from NOW, so "Yesterday" becomes "Wed 16 Dec" if the person looks two days later.
const DAY0 = new Date(2026, 11, 17)
export function dayLabel(m: number, now: number = NOW) {
  const day = Math.floor(m / 1440)
  const diff = Math.floor(now / 1440) - day
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  const d = new Date(DAY0)
  d.setDate(d.getDate() + day)
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}
export const when = (m: number, now: number = NOW) => `${dayLabel(m, now)}, ${clock(m)}`
export function fullDate(m: number) {
  const d = new Date(DAY0)
  d.setDate(d.getDate() + Math.floor(m / 1440))
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export type TimerFix = { kind: 'plan' } | { kind: 'custom'; end: number } | { kind: 'delete' }
export type OverlapFix = { kind: 'merge' } | { kind: 'trim' } | { kind: 'keep' }
export type GapFix = { kind: 'plan' } | { kind: 'custom'; start: number; end: number } | { kind: 'empty' }

export type Fixes = {
  timer: TimerFix | null
  overlap: OverlapFix | null
  gap: GapFix | null
}

export type IssueId = keyof Fixes
export const ISSUE_ORDER: IssueId[] = ['timer', 'overlap', 'gap']

export const EMPTY: Fixes = { timer: null, overlap: null, gap: null }
export const SUGGESTED: Fixes = {
  timer: { kind: 'plan' },
  overlap: { kind: 'merge' },
  gap: { kind: 'plan' },
}

export function deriveLogs(f: Fixes): Log[] {
  const logs: Log[] = []
  if (f.overlap?.kind === 'merge') {
    logs.push({ id: 'ab', start: 780, end: 870, source: 'web', note: 'Merged' })
  } else if (f.overlap?.kind === 'trim') {
    logs.push({ id: 'a', start: 780, end: 850, source: 'web' })
    logs.push({ id: 'b', start: 850, end: 870, source: 'iPhone', note: 'Trimmed' })
  } else {
    logs.push({ id: 'a', start: 780, end: 850, source: 'web' })
    logs.push({ id: 'b', start: 830, end: 870, source: 'iPhone' })
  }

  if (f.gap?.kind === 'plan') {
    logs.push({ id: 'g', start: 870, end: 990, source: 'web', note: 'Added from plan' })
  } else if (f.gap?.kind === 'custom') {
    logs.push({ id: 'g', start: f.gap.start, end: f.gap.end, source: 'web', note: 'Added' })
  }

  if (!f.timer) {
    logs.push({ id: 't', start: 990, end: null, source: 'iPhone' })
  } else if (f.timer.kind === 'plan') {
    logs.push({ id: 't', start: 990, end: 1020, source: 'iPhone', note: 'Stopped' })
  } else if (f.timer.kind === 'custom') {
    logs.push({ id: 't', start: 990, end: f.timer.end, source: 'iPhone', note: 'Stopped' })
  }

  return logs.sort((a, b) => a.start - b.start)
}

export const duration = (l: Log, now: number) => (l.end ?? now) - l.start

// Like the real app: totals add up every log, so overlaps count twice.
export const total = (logs: Log[], now: number) =>
  logs.reduce((sum, l) => sum + duration(l, now), 0)

export const allFixed = (f: Fixes) => ISSUE_ORDER.every((k) => f[k] !== null)
export const openCount = (f: Fixes) => ISSUE_ORDER.filter((k) => f[k] === null).length

export function clock(m: number) {
  const d = ((Math.floor(m) % 1440) + 1440) % 1440
  return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`
}

export function dur(m: number) {
  const mins = Math.floor(m)
  const h = Math.floor(mins / 60)
  const r = mins % 60
  if (h === 0) return `${r}m`
  return `${h}h ${String(r).padStart(2, '0')}m`
}

// A running duration, written so it can't be read as a time of day.
export function stopwatch(minutes: number) {
  const s = Math.floor(minutes * 60)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`
}

export function parseClock(v: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

export function describeFix(id: IssueId, f: Fixes): string {
  if (id === 'timer') {
    const t = f.timer
    if (!t) return ''
    if (t.kind === 'plan') return `Stopped · ${when(17 * 60)}`
    if (t.kind === 'custom') return `Stopped · ${when(t.end)}`
    return 'Timer deleted'
  }
  if (id === 'overlap') {
    const o = f.overlap
    if (!o) return ''
    if (o.kind === 'merge') return 'Merged into 13:00–14:30'
    if (o.kind === 'trim') return 'Second log now starts at 14:10'
    return 'Kept both as they are'
  }
  const g = f.gap
  if (!g) return ''
  if (g.kind === 'plan') return 'Added 14:30–16:30'
  if (g.kind === 'custom') return `Added ${clock(g.start)}–${clock(g.end)}`
  return 'Left empty'
}
