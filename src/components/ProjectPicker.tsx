import { useState } from 'react'
import { Text, TextField } from '@radix-ui/themes'
import { ChevronDownIcon, MagnifyingGlassIcon } from '@radix-ui/react-icons'
import { PLANS, PROJECTS, clock, dayLabel, projectLabel } from '../model'
import type { Project } from '../model'

type Pick = (label: string, task?: string) => void
type Props = { at: number; now: number; onPick: Pick; bare?: boolean }

// The plan that was running when the time started, or the next one within 5 hours
export function planFor(at: number) {
  return PLANS.find((p) => p.start <= at && at < p.end) ?? PLANS.find((p) => p.start > at && p.start - at <= 5 * 60)
}

// Every row reads the same way: folder, project, then client (never a heading)
function Row({ p, note, q, onPick }: { p: Project; note?: string; q: string; onPick: Pick }) {
  const [open, setOpen] = useState(false)
  const tasks = p.tasks ?? []
  const taskHit = q && tasks.some((t) => t.toLowerCase().includes(q))
  const shown = open || taskHit
  return (
    <>
      <div className="picker-line">
        <button role="option" aria-selected={false} className="picker-row" onClick={() => onPick(projectLabel(p))}>
          <span className="picker-main">
            <span className="ph-folder" style={{ color: p.color }} aria-hidden />
            <Text size="2" weight="medium" style={{ color: p.color }}>{p.name}</Text>
            <Text size="2" color="gray"> · {p.client ?? 'No client'}</Text>
          </span>
          {note && <span className="picker-note">{note}</span>}
        </button>
        {tasks.length > 0 && (
          <button className="picker-tasks" aria-expanded={!!shown} onClick={() => setOpen((v) => !v)}>
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} <ChevronDownIcon className={shown ? 'flip' : ''} aria-hidden />
          </button>
        )}
      </div>
      {shown && tasks.map((t) => (
        <button key={t} role="option" aria-selected={false} className="picker-row task" onClick={() => onPick(projectLabel(p), t)}>
          <Text size="2">{t}</Text><Text size="2" color="gray"> · {p.name}</Text>
        </button>
      ))}
    </>
  )
}

export function ProjectPicker({ at, now, onPick, bare }: Props) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const plan = planFor(at)
  const match = (p: Project) => [projectLabel(p), ...(p.tasks ?? [])].some((s) => s.toLowerCase().includes(q))
  const fromPlan = plan ? PROJECTS.find((p) => projectLabel(p) === plan.label && match(p)) : undefined
  const rest = PROJECTS.filter((p) => p !== fromPlan && match(p))
  const day = plan && dayLabel(plan.start, now) !== dayLabel(at, now) ? `${dayLabel(plan.start, now)} ` : ''

  return (
    <div className={bare ? 'picker bare' : 'picker'}>
      <TextField.Root size="2" placeholder="Search by project, task or client" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search projects">
        <TextField.Slot><MagnifyingGlassIcon /></TextField.Slot>
      </TextField.Root>
      <div role="listbox" aria-label="Projects">
        {fromPlan && plan && (
          <>
            <Text as="div" size="1" weight="bold" color="gray" className="picker-head caps">From your plan</Text>
            <Row p={fromPlan} q={q} note={`Planned ${day}${clock(plan.start)}–${clock(plan.end)}`} onPick={onPick} />
          </>
        )}
        {rest.length > 0 && <Text as="div" size="1" weight="bold" color="gray" className="picker-head caps">{fromPlan ? 'Other projects' : 'Projects'}</Text>}
        {rest.map((p) => <Row key={p.name} p={p} q={q} onPick={onPick} />)}
        {!fromPlan && rest.length === 0 && <Text as="p" size="2" color="gray" className="picker-head">Nothing matches "{query}".</Text>}
      </div>
    </div>
  )
}
