import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertDialog, Badge, Button, Checkbox, Flex, RadioGroup, Select, Text, TextField, Tooltip } from '@radix-ui/themes'
import { CheckCircledIcon, ClockIcon, DesktopIcon, MobileIcon, ResetIcon, TrashIcon } from '@radix-ui/react-icons'
import { ProjectField } from './ProjectChip'
import { Wheel } from './Wheel'
import { MAIN, NOW, PROJECT, clock, dayLabel, dayOption, derivePlans, fixFor, describeFix, gapRange, parseClock, projectOf, when } from '../model'
import type { Fixes, IssueId } from '../model'

type Props = {
  id: IssueId
  fixes: Fixes
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  noTags?: boolean // when the plan is already named above, as on the phone
  wheel?: boolean // phone: pick the stop time on wheels
  hideApply?: boolean // phone: the sheet has its own Stop button at the bottom
  onDraft?: (fix: Fixes[IssueId] | null | 'skip') => void // what the card would apply right now; 'skip' leaves it open
}

// The gap's title follows the timer: deleting it makes the gap longer
export const issueTitle = (id: IssueId, f: Fixes) =>
  f[id] ? (id === 'gap' ? `Gap ${gapRange(f)}` : ISSUE_COPY[id].doneTitle) : id === 'gap' ? `Nothing logged, ${gapRange(f)}` : ISSUE_COPY[id].title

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
      <span className="info-line"><MobileIcon aria-hidden /> No project · started on iPhone · {when(990, now)}</span>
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
      <span className="info-line"><CalendarDot /> Planned · {MAIN}</span>
    ),
  },
}

function CalendarDot() {
  return <span className="cal-dot" style={{ background: projectOf(MAIN)?.color }} aria-hidden />
}

// What "Adjust plans" would do, read from the plans themselves so it matches the calendar
function adjustText(f: Fixes) {
  const ps = derivePlans({ ...f, gap: { kind: 'adjust' } }, {}).filter((p) => p.start < 1440)
  const list = ps.map((p) => `${clock(p.start)}–${clock(p.end)}`).join(' and ')
  return `${ps.length > 1 ? 'The plans become' : 'The plan becomes'} ${list}, and nothing is logged ${gapRange(f)}.`
}

const PlanTag = ({ hidden }: { hidden?: boolean }) =>
  hidden ? null : (
    <Tooltip content={`From your plan: ${MAIN}, 15:00–17:00`}>
      <Badge size="1" variant="soft" className="option-tag">From plan</Badge>
    </Tooltip>
  )

// One option of a choice; what belongs to it opens right under it
function Option({ value, label, tag, children, open }: { value: string; label: string; tag?: ReactNode; children?: ReactNode; open: boolean }) {
  return (
    <>
      <RadioGroup.Item value={value}>
        <Flex gap="2" align="center" className="option-row">
          <Text size="2" className="option-label">{label}</Text>
          {tag}
        </Flex>
      </RadioGroup.Item>
      {open && children && <div className="option-body">{children}</div>}
    </>
  )
}

export function IssueFix({ id, fixes, onApply, onUndo, noTags, wheel, hideApply, onDraft }: Props) {
  const [wheelOpen, setWheelOpen] = useState(false)
  const tid = useId()
  const current = fixes[id]
  const [choice, setChoice] = useState<string>(id === 'overlap' ? 'merge' : id === 'project' ? 'pick' : 'plan')
  const [endTime, setEndTime] = useState('17:00')
  const [wheelEnd, setWheelEnd] = useState(17 * 60)
  // Days the timer ran on, from the day it started up to today
  const timerDays = Array.from({ length: Math.floor(NOW / 1440) - Math.floor(990 / 1440) + 1 }, (_, i) => Math.floor(990 / 1440) + i)
  const [endDay, setEndDay] = useState(String(timerDays[0]))
  // The project choice starts on the plan's project: a hint you can change
  const [pick, setPick] = useState<{ label: string; task?: string } | null>({ label: MAIN })
  const [other, setOther] = useState<{ label: string; task?: string } | null>(null)
  const [desc, setDesc] = useState('')
  const [updatePlan, setUpdatePlan] = useState(true)
  const [error, setError] = useState('')

  const stopAt = (() => {
    if (wheel) return wheelEnd
    const t = parseClock(endTime)
    return t === null ? null : Number(endDay) * 1440 + t
  })()
  const draft: Fixes[IssueId] | null | 'skip' =
    id === 'timer' ? (stopAt === null || stopAt <= 990 || stopAt > NOW ? null : stopAt === 17 * 60 ? { kind: 'plan' } : { kind: 'custom', end: stopAt })
    : id === 'project' ? (choice === 'none' ? { kind: 'none' } : pick ? fixFor(pick.label, pick.task) : null)
    : id === 'overlap' ? (choice === 'skip' ? 'skip' : { kind: choice as 'merge' | 'trim' | 'trimFirst' })
    : choice === 'plan' ? { kind: 'plan' } : choice === 'adjust' ? { kind: 'adjust' }
    : other ? { kind: 'other', label: other.label, task: other.task, desc: desc.trim() || undefined, updatePlan: other.label !== MAIN && updatePlan } : null
  const draftKey = JSON.stringify(draft)
  useEffect(() => { onDraft?.(draft) }, [draftKey]) // eslint-disable-line react-hooks/exhaustive-deps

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
      if (stopAt === null || stopAt <= 990 || stopAt > NOW) return setError(`Pick a time between ${when(990)} and now.`)
      return onApply('timer', stopAt === 17 * 60 ? { kind: 'plan' } : { kind: 'custom', end: stopAt })
    }
    if (id === 'project') {
      if (choice === 'none') return onApply('project', { kind: 'none' })
      if (!pick) return setError('Pick a project first.')
      return onApply('project', fixFor(pick.label, pick.task))
    }
    if (id === 'overlap') return onApply('overlap', { kind: choice as 'merge' | 'trim' | 'trimFirst' })
    if (choice === 'plan') return onApply('gap', { kind: 'plan' })
    if (choice === 'adjust') return onApply('gap', { kind: 'adjust' })
    if (!other) return setError('Pick a project for it.')
    return onApply('gap', { kind: 'other', label: other.label, task: other.task, desc: desc.trim() || undefined, updatePlan: other.label !== MAIN && updatePlan })
  }

  const err = error && <Text size="1" color="red" role="alert">{error}</Text>
  const applyBtn = <Button size="2" onClick={apply}>Apply</Button>

  // Timer: one stop time, set to the plan's end; delete sits apart and asks first
  if (id === 'timer') {
    return (
      <Flex direction="column" gap="3">
        <Flex direction="column" gap="1">
          <Flex align="center" gap="2">
            <Text as="label" size="2" weight="medium" htmlFor={tid}>Stop at</Text>
            {stopAt === 17 * 60 && <PlanTag hidden={noTags} />}
          </Flex>
          {wheel ? (
            <Flex direction="column" gap="2">
              {/* The wheels open from the time, as on a phone */}
              <button id={tid} className={wheelOpen ? 'ph-time on' : 'ph-time'} aria-expanded={wheelOpen} onClick={() => setWheelOpen((v) => !v)}>
                <span>{dayLabel(wheelEnd)}</span><span>{clock(wheelEnd)}</span>
              </button>
              {wheelOpen && <Wheel value={wheelEnd} min={991} max={NOW} now={NOW} onChange={(v) => { setWheelEnd(v); setError('') }} />}
            </Flex>
          ) : (
            <Flex align="center" gap="2" wrap="nowrap" className="stop-row">
              <Select.Root size="2" value={endDay} onValueChange={(v) => { setEndDay(v); setError('') }}>
                <Select.Trigger aria-label="Day" />
                <Select.Content position="popper">
                  {timerDays.map((d) => <Select.Item key={d} value={String(d)}>{dayOption(d * 1440)}</Select.Item>)}
                </Select.Content>
              </Select.Root>
              <TextField.Root id={tid} type="time" size="2" value={endTime} onChange={(e) => { setEndTime(e.target.value); setError('') }}>
                <TextField.Slot side="right">
                  <ClockIcon className="time-icon" aria-hidden onClick={() => { const el = document.getElementById(tid) as HTMLInputElement | null; try { el?.showPicker() } catch { el?.focus() } }} />
                </TextField.Slot>
              </TextField.Root>
            </Flex>
          )}
        </Flex>
        {err}
        <Flex justify="between" align="center">
          <AlertDialog.Root>
            <AlertDialog.Trigger>
              <Button size="2" variant="soft" color="red"><TrashIcon aria-hidden /> Delete</Button>
            </AlertDialog.Trigger>
            <AlertDialog.Content maxWidth="400px">
              <AlertDialog.Title>Delete this timer?</AlertDialog.Title>
              <AlertDialog.Description size="2">
                The log that started {when(990)} is removed on every device. You can undo this right after.
              </AlertDialog.Description>
              <Flex gap="3" mt="4" justify="end">
                <AlertDialog.Cancel><Button variant="soft" color="gray">Cancel</Button></AlertDialog.Cancel>
                <AlertDialog.Action><Button color="red" onClick={() => onApply('timer', { kind: 'delete' })}>Delete timer</Button></AlertDialog.Action>
              </Flex>
            </AlertDialog.Content>
          </AlertDialog.Root>
          {!hideApply && applyBtn}
        </Flex>
      </Flex>
    )
  }

  const radio = (children: ReactNode) => (
    <RadioGroup.Root size="2" value={choice} onValueChange={(v) => { setChoice(v); setError('') }}>{children}</RadioGroup.Root>
  )

  return (
    <Flex direction="column" gap="3">
      {id === 'project' && radio(<>
        <Option value="pick" label="Pick a project" open={choice === 'pick'}>
          <Flex align="center" gap="2" wrap="wrap">
            <ProjectField label={pick?.label ?? null} task={pick?.task} at={990} now={NOW} onPick={(l, t) => { setPick({ label: l, task: t }); setError('') }} onRemove={() => setPick(null)} />
            {pick?.label === MAIN && <PlanTag hidden={noTags} />}
          </Flex>
        </Option>
        <Option value="none" label="Leave it without a project" open={choice === 'none'}>
          <Text size="1" color="gray">It won't count toward any client's bill.</Text>
        </Option>
      </>)}

      {id === 'overlap' && radio(<>
        <Option value="merge" label="Merge into 13:00–14:30" open={false} tag={<Badge size="1" variant="soft" className="option-tag">Suggested</Badge>} />
        <Option value="trim" label="Keep both, start the second at 14:10" open={false} />
        <Option value="trimFirst" label="Keep both, end the first at 13:50" open={false} />
        {/* Both logs are on the same project and client, so the same minutes can't be billed twice: no "keep both". */}
        <Option value="skip" label="Skip for now" open={choice === 'skip'}>
          <Text size="1" color="amber">It stays flagged on the calendar, and the total counts 13:50–14:10 twice until you fix it.</Text>
        </Option>
      </>)}

      {id === 'gap' && radio(<>
        <Option value="plan" label={`Add ${gapRange(fixes)} to ${PROJECT}`} open={false} tag={<PlanTag hidden={noTags} />} />
        <Option value="other" label="Add another entry" open={choice === 'other'}>
          <Flex direction="column" gap="2">
            <TextField.Root size="2" placeholder="What were you doing?" value={desc} onChange={(e) => setDesc(e.target.value)} aria-label="Description" />
            <Flex><ProjectField label={other?.label ?? null} task={other?.task} at={870} now={NOW} onPick={(l, t) => { setOther({ label: l, task: t }); setError('') }} onRemove={() => setOther(null)} /></Flex>
            {other && other.label !== MAIN && (
              <Text as="label" size="2">
                <Flex gap="2" align="start">
                  <Checkbox checked={updatePlan} onCheckedChange={(v) => setUpdatePlan(v === true)} mt="1" />
                  <span>Change the plan on the calendar to {projectOf(other.label)?.name} too</span>
                </Flex>
              </Text>
            )}
          </Flex>
        </Option>
        <Option value="adjust" label="Adjust plans accordingly" open={choice === 'adjust'}>
          <Text size="1" color="gray">I wasn't working then. {adjustText(fixes)}</Text>
        </Option>
      </>)}

      {err}
      {!(id === 'overlap' && choice === 'skip') && <Flex justify="end">{applyBtn}</Flex>}
    </Flex>
  )
}
