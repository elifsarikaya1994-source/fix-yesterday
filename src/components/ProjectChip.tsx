import { useState } from 'react'
import { Popover, Tooltip } from '@radix-ui/themes'
import { Cross2Icon, PlusIcon } from '@radix-ui/react-icons'
import { PROJECTS, projectLabel } from '../model'
import { ProjectPicker } from './ProjectPicker'

export const FolderIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
)

type ChipProps = { label: string; task?: string; onClick?: () => void; onRemove?: () => void; trigger?: boolean }

// The chosen project, in its own color; a task shows after a divider
export function ProjectChip({ label, task, onClick, onRemove, trigger }: ChipProps) {
  const p = PROJECTS.find((x) => projectLabel(x) === label)
  if (!p) return null
  const main = (
    <button className="pchip-main" onClick={onClick} aria-label={`Project ${p.name}${task ? `, task ${task}` : ''}. Change`}>
      <FolderIcon /><span>{p.name}</span>
      {task && <span className="pchip-task">{task}</span>}
    </button>
  )
  const full = `${projectLabel(p)}${task ? ` · ${task}` : ''}`
  return (
    <Tooltip content={full}>
    <span className="pchip" style={{ color: p.color, background: `color-mix(in srgb, ${p.color} 12%, var(--color-panel-solid))` }}>
      {trigger ? <Popover.Trigger>{main}</Popover.Trigger> : main}
      {onRemove && <button className="pchip-x" aria-label={`Remove ${p.name}`} onClick={onRemove}><Cross2Icon /></button>}
    </span>
    </Tooltip>
  )
}

type FieldProps = {
  label: string | null
  task?: string
  at: number
  now: number
  onPick: (label: string, task?: string) => void
  onRemove: () => void
}

// Web: a dashed "+ Project or task" button, or the chip; both open the picker as a dropdown
export function ProjectField({ label, task, at, now, onPick, onRemove }: FieldProps) {
  const [open, setOpen] = useState(false)
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {label ? (
        <ProjectChip label={label} task={task} onRemove={onRemove} trigger />
      ) : (
        <Popover.Trigger>
          <button className="chip dashed"><PlusIcon aria-hidden /> Project or task</button>
        </Popover.Trigger>
      )}
      <Popover.Content width="360px" align="start" className="picker-pop">
        <ProjectPicker bare at={at} now={now} onPick={(l, t) => { setOpen(false); onPick(l, t) }} />
      </Popover.Content>
    </Popover.Root>
  )
}
