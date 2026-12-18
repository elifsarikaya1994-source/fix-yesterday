import { useState } from 'react'
import { Text, TextField } from '@radix-ui/themes'
import { MagnifyingGlassIcon } from '@radix-ui/react-icons'
import { PLANS, PROJECTS, clock, dayLabel, projectLabel } from '../model'
import type { Project } from '../model'

type Props = { at: number; now: number; onPick: (label: string) => void }

// The plan that was running when the time started, or the next one within 5 hours
export function planFor(at: number) {
  return PLANS.find((p) => p.start <= at && at < p.end) ?? PLANS.find((p) => p.start > at && p.start - at <= 5 * 60)
}

// Every row reads the same way: folder, project, then client (never a heading)
function Row({ p, note, onPick }: { p: Project; note?: string; onPick: (label: string) => void }) {
  return (
    <button role="option" aria-selected={false} className="picker-row" onClick={() => onPick(projectLabel(p))}>
      <span className="picker-main">
        <span className="ph-folder" style={{ color: p.color }} aria-hidden />
        <Text size="2" weight="medium" style={{ color: p.color }}>{p.name}</Text>
        <Text size="2" color="gray"> · {p.client ?? 'No client'}</Text>
      </span>
      {note && <span className="picker-note">{note}</span>}
    </button>
  )
}

export function ProjectPicker({ at, now, onPick }: Props) {
  const [q, setQ] = useState('')
  const plan = planFor(at)
  const match = (p: Project) => projectLabel(p).toLowerCase().includes(q.trim().toLowerCase())
  const fromPlan = plan ? PROJECTS.find((p) => projectLabel(p) === plan.label && match(p)) : undefined
  const rest = PROJECTS.filter((p) => p !== fromPlan && match(p))
  const day = plan && dayLabel(plan.start, now) !== dayLabel(at, now) ? `${dayLabel(plan.start, now)} ` : ''

  return (
    <div className="picker">
      <TextField.Root size="2" placeholder="Search by project or client" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search projects">
        <TextField.Slot><MagnifyingGlassIcon /></TextField.Slot>
      </TextField.Root>
      <div role="listbox" aria-label="Projects">
        {fromPlan && plan && (
          <>
            <Text as="div" size="1" weight="bold" color="gray" className="picker-head caps">From your plan</Text>
            <Row p={fromPlan} note={`Planned ${day}${clock(plan.start)}–${clock(plan.end)}`} onPick={onPick} />
          </>
        )}
        {rest.length > 0 && <Text as="div" size="1" weight="bold" color="gray" className="picker-head caps">{fromPlan ? 'Other projects' : 'Projects'}</Text>}
        {rest.map((p) => <Row key={p.name} p={p} onPick={onPick} />)}
        {!fromPlan && rest.length === 0 && <Text as="p" size="2" color="gray" className="picker-head">No project matches "{q}".</Text>}
      </div>
    </div>
  )
}
