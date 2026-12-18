import { useState } from 'react'
import type { ReactNode } from 'react'
import { Badge, Button, Flex, RadioGroup, Select, Text, TextField, Tooltip } from '@radix-ui/themes'
import { CalendarIcon, CheckCircledIcon, ClockIcon, DesktopIcon, MobileIcon, ResetIcon } from '@radix-ui/react-icons'
import { ProjectPicker } from './ProjectPicker'
import { Wheel } from './Wheel'
import { CLIENT, NOW, PLANS, PROJECT, dayOption, fixFor, describeFix, parseClock, when } from '../model'
import type { Fixes, IssueId } from '../model'

type Props = {
  id: IssueId
  fixes: Fixes
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  noTags?: boolean // when the plan is already named above, as on the phone
  wheel?: boolean // phone: pick the stop time on wheels
}

export const ISSUE_COPY: Record<IssueId, { title: string; doneTitle: string; body: (now: number) => ReactNode }> = {
  timer: {
    title: 'Timer still running',
    doneTitle: 'Phone timer',
    body: (now) => (
      <span className="info-line"><MobileIcon aria-hidden /> Started on iPhone · {when(990, now)}</span>
    ),
  },
  project: {
    title: 'Timer has no project',
    doneTitle: 'Phone timer project',
    body: (now) => (
      <span className="info-lines">
        <span className="info-line"><MobileIcon aria-hidden /> No project · started on iPhone · {when(990, now)}</span>
        <span className="info-line"><CalendarIcon aria-hidden /> Planned then · {PLANS[1].label}</span>
      </span>
    ),
  },
  overlap: {
    title: '20 min counted twice',
    doneTitle: 'Overlapping logs',
body: () => (
  <span className="info-lines">
    <span className="info-line"><DesktopIcon aria-hidden /> 13:00–14:10 · Web</span>
    <span className="info-line"><MobileIcon aria-hidden /> 13:50–14:30 · iPhone</span>
    <span className="info-line overlap-line">Overlap 13:50–14:10</span>
  </span>
),
  },
  gap: {
    title: 'Nothing logged, 14:30–16:30',
    doneTitle: 'Gap 14:30–16:30',
body: () => (
  <span className="info-line"><CalendarIcon aria-hidden /> Planned · {PLANS[1].label}</span>
),
  },
}

export function IssueFix({ id, fixes, onApply, onUndo, noTags, wheel }: Props) {
  const current = fixes[id]
  const [choice, setChoice] = useState<string>(id === 'timer' ? 'plan' : id === 'overlap' ? 'merge' : 'plan')
  const [endTime, setEndTime] = useState('17:00')
  const [wheelEnd, setWheelEnd] = useState(17 * 60)
  // Days the timer ran on, from the day it started up to today
  const timerDays = Array.from({ length: Math.floor(NOW / 1440) - Math.floor(990 / 1440) + 1 }, (_, i) => Math.floor(990 / 1440) + i)
  const [endDay, setEndDay] = useState(String(timerDays[0]))
  const [gapStart, setGapStart] = useState('14:30')
  const [gapEnd, setGapEnd] = useState('15:30')
  const [error, setError] = useState('')

  if (current) {
    return (
      <Flex align="center" justify="between" gap="2">
        <Flex align="center" gap="2">
          <CheckCircledIcon color="var(--grass-10)" />
          <Text size="2">{describeFix(id, fixes)}</Text>
        </Flex>
        <Button size="1" variant="ghost" onClick={() => onUndo(id)}>
          <ResetIcon /> Undo
        </Button>
      </Flex>
    )
  }

  function apply() {
    setError('')
    if (id === 'timer') {
      if (choice === 'plan') return onApply('timer', { kind: 'plan' })
      if (choice === 'delete') return onApply('timer', { kind: 'delete' })
      const t = parseClock(endTime)
      const end = wheel ? wheelEnd : t === null ? null : Number(endDay) * 1440 + t
      if (end === null || end <= 990 || end > NOW) return setError(`Pick a time between ${when(990)} and now.`)
      return onApply('timer', { kind: 'custom', end })
    }
    if (id === 'project') return onApply('project', { kind: choice as 'plan' | 'none' })
    if (id === 'overlap') {
      return onApply('overlap', { kind: choice as 'merge' | 'trim' | 'keep' })
    }
    if (choice === 'plan') return onApply('gap', { kind: 'plan' })
    if (choice === 'empty') return onApply('gap', { kind: 'empty' })
    const s = parseClock(gapStart)
    const e = parseClock(gapEnd)
    if (s === null || e === null || s < 870 || e > 990 || e <= s) {
      return setError('Use a range between 14:30 and 16:30.')
    }
    return onApply('gap', { kind: 'custom', start: s, end: e })
  }

  // The plan the suggestion comes from, named so the person can tell which plan it is
  const planTag = `From plan "${PLANS[1].label}"`
  const options: Record<IssueId, { value: string; label: string; suggested?: boolean; tag?: string }[]> = {
    timer: [
      { value: 'plan', label: `Stop at ${when(17 * 60)}`, suggested: true, tag: planTag },
      { value: 'custom', label: 'Stop at another time' },
      { value: 'delete', label: 'Delete this timer' },
    ],
    project: [
      { value: 'plan', label: `Assign to ${CLIENT}`, suggested: true, tag: planTag },
      { value: 'pick', label: 'Pick another project' },
      { value: 'none', label: 'Leave it without a project' },
    ],
    overlap: [
      { value: 'merge', label: 'Merge into 13:00–14:30', suggested: true, tag: 'Suggested' },
      { value: 'trim', label: 'Keep both, start the second at 14:10' },
      { value: 'keep', label: 'Keep both as they are' },
    ],
    gap: [
      { value: 'plan', label: `Add 14:30–16:30 to ${PROJECT}`, suggested: true },
      { value: 'custom', label: 'Add part of it' },
      { value: 'empty', label: "Leave it empty, I wasn't working" },
    ],
  }

  return (
    <Flex direction="column" gap="3">
      <RadioGroup.Root size="2" value={choice} onValueChange={(v) => { setChoice(v); setError('') }}>
        {options[id].map((o) => (
          <RadioGroup.Item key={o.value} value={o.value}>
            <Flex gap="2" align="center" className="option-row">
              <Text size="2" className="option-label">{o.label}</Text>
              {o.suggested && o.tag && !noTags && <Tooltip content={o.tag}><Badge size="1" variant="soft" className="option-tag">{o.tag}</Badge></Tooltip>}
            </Flex>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      {id === 'timer' && choice === 'custom' && wheel && (
        <Wheel value={wheelEnd} min={991} max={NOW} now={NOW} onChange={(v) => { setWheelEnd(v); setError('') }} />
      )}
      {id === 'timer' && choice === 'custom' && !wheel && (
        <Flex direction="column" gap="1">
          <Text as="label" size="2" weight="medium" htmlFor="timer-end">Stop at</Text>
          <Flex align="center" gap="2" wrap="nowrap" className="stop-row">
<Select.Root size="2" value={endDay} onValueChange={(v) => { setEndDay(v); setError('') }}>
  <Select.Trigger aria-label="Day" />
  <Select.Content position="popper">
    {timerDays.map((d) => <Select.Item key={d} value={String(d)}>{dayOption(d * 1440)}</Select.Item>)}
  </Select.Content>
</Select.Root>
<TextField.Root id="timer-end" type="time" size="2" value={endTime}
  onChange={(e) => { setEndTime(e.target.value); setError('') }}>
  <TextField.Slot side="right">
    <ClockIcon className="time-icon" aria-hidden onClick={() => { const el = document.getElementById('timer-end') as HTMLInputElement | null; try { el?.showPicker() } catch { el?.focus() } }} />
  </TextField.Slot>
</TextField.Root>
          </Flex>
        </Flex>
      )}
      {id === 'gap' && choice === 'custom' && (
        <Flex align="center" gap="2" wrap="wrap">
          <TextField.Root aria-label="From" type="time" size="2" value={gapStart}
            onChange={(e) => { setGapStart(e.target.value); setError('') }} />
          <Text size="2">to</Text>
          <TextField.Root aria-label="To" type="time" size="2" value={gapEnd}
            onChange={(e) => { setGapEnd(e.target.value); setError('') }} />
        </Flex>
      )}
      {id === 'timer' && choice === 'delete' && (
        <Text size="1" color="gray">The log that started {when(990)} is removed on every device.</Text>
      )}
      {id === 'project' && choice === 'pick' && (
        <ProjectPicker at={990} now={NOW} onPick={(label, task) => onApply('project', fixFor(label, task))} />
      )}
      {id === 'project' && choice === 'none' && (
        <Text size="1" color="gray">It won't count toward any client's bill.</Text>
      )}
      {id === 'overlap' && choice === 'keep' && (
        <Text size="1" color="gray">Your total will still count 13:50–14:10 twice.</Text>
      )}
      {error && <Text size="1" color="red" role="alert">{error}</Text>}

      {!(id === 'project' && choice === 'pick') && <Flex justify="end">
        <Button size="2" onClick={apply}>Apply</Button>
      </Flex>}
    </Flex>
  )
}
