import { useState } from 'react'
import { Badge, Button, Flex, RadioGroup, Text, TextField } from '@radix-ui/themes'
import { CheckCircledIcon, ResetIcon } from '@radix-ui/react-icons'
import { describeFix, dur, parseClock } from '../model'
import type { Fixes, IssueId } from '../model'

type Props = {
  id: IssueId
  fixes: Fixes
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
}

export const ISSUE_COPY: Record<IssueId, { title: string; doneTitle: string; body: (now: number) => string }> = {
  timer: {
    title: 'Timer still running',
    doneTitle: 'Phone timer',
    body: (now) =>
      `Started on your iPhone yesterday at 16:30. It has been counting for ${dur(now - 990)}.`,
  },
  overlap: {
    title: '20 min counted twice',
    doneTitle: 'Overlapping logs',
    body: () => '13:00–14:10 (web) and 13:50–14:30 (iPhone) overlap from 13:50 to 14:10.',
  },
  gap: {
    title: 'Nothing logged, 14:30–16:30',
    doneTitle: 'Gap 14:30–16:30',
    body: () => 'Your plan says you were working for Client A then.',
  },
}

export function IssueFix({ id, fixes, onApply, onUndo }: Props) {
  const current = fixes[id]
  const [choice, setChoice] = useState<string>(id === 'timer' ? 'plan' : id === 'overlap' ? 'merge' : 'plan')
  const [endTime, setEndTime] = useState('17:00')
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
      const end = parseClock(endTime)
      if (end === null || end <= 990) return setError('Pick a time after 16:30 yesterday.')
      return onApply('timer', { kind: 'custom', end })
    }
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

  const options: Record<IssueId, { value: string; label: string; suggested?: boolean; tag?: string }[]> = {
    timer: [
      { value: 'plan', label: 'Stop at 17:00, when your plan ended', suggested: true },
      { value: 'custom', label: 'Stop at another time' },
      { value: 'delete', label: 'Delete this timer' },
    ],
    overlap: [
      { value: 'merge', label: 'Merge into one log, 13:00–14:30', suggested: true, tag: 'Suggested' },
      { value: 'trim', label: 'Keep both, start the second at 14:10' },
      { value: 'keep', label: 'Keep both as they are' },
    ],
    gap: [
      { value: 'plan', label: 'Add 14:30–16:30 for Client A', suggested: true },
      { value: 'custom', label: 'Add part of it' },
      { value: 'empty', label: "Leave it empty, I wasn't working" },
    ],
  }

  return (
    <Flex direction="column" gap="3">
      <RadioGroup.Root size="2" value={choice} onValueChange={(v) => { setChoice(v); setError('') }}>
        {options[id].map((o) => (
          <RadioGroup.Item key={o.value} value={o.value}>
            <Flex gap="2" align="center" wrap="wrap">
              <Text size="2">{o.label}</Text>
              {o.suggested && <Badge size="1" variant="soft">{o.tag ?? 'From your plan'}</Badge>}
            </Flex>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      {id === 'timer' && choice === 'custom' && (
        <Flex align="center" gap="2">
          <Text as="label" size="2" htmlFor="timer-end">Stopped at</Text>
          <TextField.Root id="timer-end" type="time" size="2" value={endTime}
            onChange={(e) => { setEndTime(e.target.value); setError('') }} />
          <Text size="1" color="gray">yesterday</Text>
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
        <Text size="1" color="gray">The 16:30 log is removed from yesterday on every device.</Text>
      )}
      {id === 'overlap' && choice === 'keep' && (
        <Text size="1" color="gray">Your total will still count 13:50–14:10 twice.</Text>
      )}
      {error && <Text size="1" color="red" role="alert">{error}</Text>}

      <Flex justify="end">
        <Button size="2" onClick={apply}>Apply</Button>
      </Flex>
    </Flex>
  )
}
