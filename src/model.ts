// All times are minutes since midnight of "yesterday" (Thu 17 Dec).
export type Source = 'web' | 'iPhone'

export type Log = {
  id: string
  start: number
  end: number | null // null = still running
  source: Source
  note?: string
  noProject?: boolean // no project picked yet
  otherProject?: string // picked a project other than the planned one
  task?: string
  desc?: string // what the person typed for it
}

// label: the project ("Name · Client"), or null for no project. logged: the plan is done
// ids: the plans a merged plan was made from, so an edit reaches all of them
export type Plan = { id: string; start: number; end: number; label: string | null; title: string; logged?: boolean; tags?: string[]; ids?: string[] }

export const CLIENT = 'Client A'
export const PROJECT = 'Website redesign'

// Same order everywhere, as in the phone app: project, then client
export type Project = { name: string; client: string | null; color: string; tasks?: string[] }
export const PROJECTS: Project[] = [
  { name: PROJECT, client: CLIENT, color: 'var(--accent-10)', tasks: ['Wireframes', 'Homepage build'] },
  { name: 'Landing page', client: 'Client B', color: 'var(--teal-10)' },
  { name: 'Admin', client: null, color: 'var(--gray-10)' },
]
export const projectLabel = (p: Project) => `${p.name} · ${p.client ?? 'No client'}`
export const MAIN = projectLabel(PROJECTS[0])

export const PLANS: Plan[] = [
  { id: 'p1', start: 13 * 60, end: 15 * 60, label: MAIN, title: 'Wireframes' },
  { id: 'p2', start: 15 * 60, end: 17 * 60, label: MAIN, title: 'Homepage build' },
  // Today (Fri): lets the phone offer "link to a plan in the next 5 hours"
  { id: 'p3', start: 1440 + 10 * 60, end: 1440 + 12 * 60, label: MAIN, title: 'Homepage build' },
]

export const projectOf = (label: string | null | undefined) => PROJECTS.find((p) => projectLabel(p) === label)
export const colorOf = (label: string | null | undefined) => projectOf(label)?.color ?? 'var(--gray-9)'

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
// Day picker options: "Yesterday · Thu 17 Dec", "Today · Fri 18 Dec", older days as the date only
export function dayOption(m: number, now: number = NOW) {
  const rel = dayLabel(m, now)
  const date = fullDate(m)
  return rel === date ? date : `${rel} · ${date}`
}
export const when = (m: number, now: number = NOW) => `${dayLabel(m, now)}, ${clock(m)}`
export function fullDate(m: number) {
  const d = new Date(DAY0)
  d.setDate(d.getDate() + Math.floor(m / 1440))
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export type TimerFix = { kind: 'plan' } | { kind: 'custom'; end: number } | { kind: 'delete' }
export type OverlapFix = { kind: 'merge' } | { kind: 'trim' } | { kind: 'trimFirst' } | { kind: 'keep' }
export type ProjectFix = { kind: 'plan'; task?: string } | { kind: 'other'; label: string; task?: string } | { kind: 'none' }
// What the picker returns, as a fix: the plan's project, or another one
export const fixFor = (label: string, task?: string): ProjectFix =>
  label === MAIN ? { kind: 'plan', task } : { kind: 'other', label, task }
// plan: log the gap on the planned project. other: log it as something else (and maybe change the plan too).
// adjust: nothing was worked, so the plans move to what happened.
export type GapFix = { kind: 'plan' } | { kind: 'other'; label: string; task?: string; desc?: string; updatePlan: boolean } | { kind: 'adjust' }

export type Fixes = {
  timer: TimerFix | null
  project: ProjectFix | null
  overlap: OverlapFix | null
  gap: GapFix | null
  // Project changes made on a single log, by its id; they travel with the fixes to the phone
  edits?: Record<string, LogEdit>
}
export type LogEdit = { label: string | null; task?: string }

export type IssueId = Exclude<keyof Fixes, 'edits'>
export const ISSUE_ORDER: IssueId[] = ['timer', 'project', 'overlap', 'gap']

export const EMPTY: Fixes = { timer: null, project: null, overlap: null, gap: null }
export const SUGGESTED: Fixes = {
  timer: { kind: 'plan' },
  project: { kind: 'plan' },
  overlap: { kind: 'merge' },
  gap: { kind: 'plan' },
}

// The gap runs up to the phone timer; if the timer is deleted, up to the end of the plan
export const gapEnd = (f: Fixes) => (f.timer?.kind === 'delete' ? 1020 : 990)
export const gapRange = (f: Fixes) => `14:30–${clock(gapEnd(f))}`

export function deriveLogs(f: Fixes): Log[] {
  const logs: Log[] = []
  if (f.overlap?.kind === 'merge') {
    logs.push({ id: 'ab', start: 780, end: 870, source: 'web', note: 'Merged' })
  } else if (f.overlap?.kind === 'trim') {
    logs.push({ id: 'a', start: 780, end: 850, source: 'web' })
    logs.push({ id: 'b', start: 850, end: 870, source: 'iPhone', note: 'Trimmed' })
  } else if (f.overlap?.kind === 'trimFirst') {
    logs.push({ id: 'a', start: 780, end: 830, source: 'web', note: 'Trimmed' })
    logs.push({ id: 'b', start: 830, end: 870, source: 'iPhone' })
  } else {
    logs.push({ id: 'a', start: 780, end: 850, source: 'web' })
    logs.push({ id: 'b', start: 830, end: 870, source: 'iPhone' })
  }

  if (f.gap?.kind === 'plan') {
    logs.push({ id: 'g', start: 870, end: gapEnd(f), source: 'web', note: 'Added from plan' })
  } else if (f.gap?.kind === 'other') {
    const g: Log = { id: 'g', start: 870, end: gapEnd(f), source: 'web', note: 'Added', desc: f.gap.desc, task: f.gap.task }
    if (f.gap.label !== MAIN) g.otherProject = f.gap.label
    logs.push(g)
  }

  if (!f.timer) {
    logs.push({ id: 't', start: 990, end: null, source: 'iPhone' })
  } else if (f.timer.kind === 'plan') {
    logs.push({ id: 't', start: 990, end: 1020, source: 'iPhone', note: 'Stopped' })
  } else if (f.timer.kind === 'custom') {
    logs.push({ id: 't', start: 990, end: f.timer.end, source: 'iPhone', note: 'Stopped' })
  }

  // The phone timer started without a project, as the phone app does
  const t = logs.find((l) => l.id === 't')
  if (t && f.project?.kind === 'other') t.otherProject = f.project.label
  else if (t && f.project?.kind !== 'plan') t.noProject = true
  if (t && f.project && f.project.kind !== 'none') t.task = f.project.task

  for (const l of logs) {
    const e = l.id !== 't' ? f.edits?.[l.id] : undefined
    if (!e) continue
    l.noProject = e.label === null || undefined
    l.otherProject = e.label && e.label !== MAIN ? e.label : undefined
    l.task = e.task
  }

  return logs.sort((a, b) => a.start - b.start)
}

// A timer started on the phone this morning, and the ones already stopped
export type Fresh = { start: number; project: string | null; task?: string; linked: string | null; linkedId?: string | null; created: boolean; dismissed: boolean }
export type Done = { start: number; end: number; project: string | null; linked: string | null }
export const phoneLog = (id: string, start: number, end: number | null, project: string | null, task: string | undefined, linked: string | null): Log => ({
  id, start, end, source: 'iPhone', task,
  noProject: !project, otherProject: project && project !== MAIN ? project : undefined,
  note: linked ? 'Linked to plan' : undefined,
})
export const logLabel = (l: Log) => (l.noProject ? null : l.otherProject ?? MAIN)

export type PlanEdit = { label?: string | null; logged?: boolean; tags?: string[] }
export type PlanEdits = Record<string, PlanEdit>

// The plans as the calendar shows them. Fixing yesterday can change them:
// "adjust" moves them to what happened, "other" with updatePlan puts the other project in the plan,
// and once yesterday is right its plans are done, and neighbours on the same project become one.
export function derivePlans(f: Fixes, edits: PlanEdits): Plan[] {
  let ps: Plan[] = PLANS.map((p) => ({
    ...p,
    label: edits[p.id]?.label !== undefined ? edits[p.id]!.label! : p.label,
    logged: !!edits[p.id]?.logged,
    tags: edits[p.id]?.tags ?? [],
  }))
  const tEnd = f.timer?.kind === 'custom' ? Math.min(f.timer.end, 1440) : 1020
  const ge = gapEnd(f)
  if (f.gap?.kind === 'adjust') {
    ps = ps.flatMap((p) =>
      p.id === 'p1' ? [{ ...p, end: 870 }] : p.id === 'p2' ? (f.timer?.kind === 'delete' ? [] : [{ ...p, start: 990, end: tEnd }]) : [p])
  } else if (f.gap?.kind === 'other' && f.gap.updatePlan) {
    const g = f.gap
    ps = ps.flatMap((p) =>
      p.id === 'p1' ? [{ ...p, end: 870 }]
        : p.id === 'p2' ? [
            { ...p, id: 'pg', start: 870, end: ge, label: edits.pg?.label !== undefined ? edits.pg.label : g.label, title: g.desc || projectOf(g.label)?.name || 'Untitled', logged: !!edits.pg?.logged, tags: edits.pg?.tags ?? [] },
            ...(ge < p.end ? [{ ...p, start: ge }] : []),
          ]
        : [p])
  }
  if (allFixed(f)) {
    ps = ps.map((p) => (p.start < 1440 ? { ...p, logged: true } : p))
    const out: Plan[] = []
    for (const p of [...ps].sort((a, b) => a.start - b.start)) {
      const prev = out[out.length - 1]
      if (prev && prev.end === p.start && prev.label === p.label && p.start < 1440) {
        out[out.length - 1] = {
          ...prev, end: p.end, ids: [...(prev.ids ?? [prev.id]), p.id],
          title: prev.title === p.title ? prev.title : `${prev.title}, ${p.title}`,
          tags: [...new Set([...(prev.tags ?? []), ...(p.tags ?? [])])],
        }
      } else out.push(p)
    }
    ps = out
  }
  return ps
}

export const duration = (l: Log, now: number) => (l.end ?? now) - l.start

// Like the real app: totals add up every log, so overlaps count twice.
export const total = (logs: Log[], now: number) =>
  logs.reduce((sum, l) => sum + duration(l, now), 0)

// Billable means it belongs to a client: a log without a project can't be billed
export const billable = (logs: Log[], now: number) =>
  logs.filter((l) => !l.noProject && !l.otherProject).reduce((sum, l) => sum + duration(l, now), 0)

// A deleted timer has no project to pick
export const activeIssues = (f: Fixes) =>
  ISSUE_ORDER.filter((k) => !(k === 'project' && f.timer?.kind === 'delete'))
export const isOpen = (id: IssueId, f: Fixes) => f[id] === null && activeIssues(f).includes(id)
export const allFixed = (f: Fixes) => activeIssues(f).every((k) => f[k] !== null)
export const openCount = (f: Fixes) => activeIssues(f).filter((k) => f[k] === null).length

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
  if (id === 'project') {
    const p = f.project
    if (!p) return ''
    if (p.kind === 'none') return 'Left without a project'
    const label = p.kind === 'other' ? p.label : MAIN
    return `Assigned to ${label}${p.task ? ` · ${p.task}` : ''}`
  }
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
    if (o.kind === 'trimFirst') return 'First log now ends at 13:50'
    return 'Kept both as they are'
  }
  const g = f.gap
  if (!g) return ''
  if (g.kind === 'plan') return `Added ${gapRange(f)} to ${MAIN}`
  if (g.kind === 'other') return `Added ${gapRange(f)} to ${projectOf(g.label)?.name ?? g.label}${g.desc ? ` · ${g.desc}` : ''}${g.updatePlan ? ' · plan changed' : ''}`
  return 'Plans changed to what happened'
}
