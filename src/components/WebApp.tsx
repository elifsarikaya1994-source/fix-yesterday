import { useContext, useState } from 'react'
import { PhoneLogs } from '../phoneLogs'
import { Button, Callout, Flex, Heading, IconButton, Popover, Select, Separator, Text, Tooltip } from '@radix-ui/themes'
import {
  Link2Icon,
  CalendarIcon,
  CheckCircledIcon,
  Cross2Icon,
  ResetIcon,
  ChevronLeftIcon,
  ExclamationTriangleIcon,
  ChevronRightIcon,
  ListBulletIcon,
  TableIcon,
  ViewVerticalIcon,
  MobileIcon,
  UpdateIcon,
} from '@radix-ui/react-icons'
import { ProjectField } from './ProjectChip'
import { EntryFields } from './EntryFields'
import { deriveLogs, fixFor, logLabel, activeIssues, describeFix, openCount, stopwatch, when } from '../model'
import type { Fixes, IssueId, Plan, PlanEdit, PlanEdits } from '../model'
import { Calendar } from './Calendar'
import { FixPanel } from './FixPanel'
import { Sidebar } from './Sidebar'
import { ISSUE_COPY, IssueFix, issueTitle } from './IssueFix'
import { ListView } from './ListView'
import { Timesheet } from './Timesheet'
import { TODAY, YESTERDAY, daysFor, rangeLabel } from '../week'
import type { Range } from '../week'

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  onApplyAll: (target: Fixes) => void
  fromPhone: IssueId[]
  phoneNote: string
  onPhoneNoteClose: () => void
  syncing: boolean
  synced: boolean
  plans: Plan[]
  planEdits: PlanEdits
  onPlanEdit: (id: string, edit: PlanEdit) => void
}

type View = 'calendar' | 'list' | 'timesheet'
const VIEWS: { value: View; label: string; icon: typeof CalendarIcon }[] = [
  { value: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { value: 'list', label: 'List', icon: ListBulletIcon },
  { value: 'timesheet', label: 'Timesheet', icon: TableIcon },
]
const STEP: Record<Range, number> = { week: 7, '3day': 3, day: 1 }

export function WebApp(p: Props) {
  const running = p.fixes.timer === null
  const [range, setRange] = useState<Range>('week')
  const [anchor, setAnchor] = useState(YESTERDAY)
  const [view, setView] = useState<View>('calendar')
  const [panel, setPanel] = useState(true)
  const [collapsed, setCollapsed] = useState(() => window.innerWidth <= 1280)
  const days = daysFor(range, anchor)
  const open = openCount(p.fixes)
const tlog = deriveLogs(p.fixes).find((l) => l.id === 't')
// A timer started on the phone this morning shows here too
const phoneTimer = useContext(PhoneLogs).logs.find((l) => l.id === 'fresh')
const [lastFix, setLastFix] = useState<IssueId[]>([])
const [reviewOpen, setReviewOpen] = useState(false)
const [closed, setClosed] = useState(false)
const apply = (id: IssueId, fix: Fixes[IssueId]) => {
  p.onApply(id, fix)
setClosed(false)
  setLastFix([id])
  setReviewOpen(false)
}
const undo = (id: IssueId) => {
  p.onUndo(id)
setClosed(false)
  setLastFix((l) => l.filter((x) => x !== id))
}
const applyAll = (target: Fixes) => {
  setLastFix(activeIssues(p.fixes).filter((k) => p.fixes[k] === null))
setClosed(false)
  p.onApplyAll(target)
}
const undoLast = () => {
  lastFix.forEach((id) => p.onUndo(id))
  setLastFix([])
}
const shown = lastFix.filter((id) => p.fixes[id] !== null)
const fixText = shown.length === 1
  ? `${ISSUE_COPY[shown[0]].doneTitle} · ${describeFix(shown[0], p.fixes)}`
  : `${shown.length} fixes applied`
const issue = { fixes: p.fixes, now: p.now, onApply: apply, onUndo: undo }

  return (
    <div className={collapsed ? 'web collapsed' : 'web'}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <div className="web-main">
        <div className="timerbar">
          {running ? (
            <Flex align="center" gap="3" wrap="wrap" className="timerbar-inner running">
              <span className="dot" aria-hidden />
              {tlog && <ProjectField label={logLabel(tlog)} task={tlog.task} at={990} now={p.now} onPick={(l, t) => apply('project', fixFor(l, t))} onRemove={() => undo('project')} />}
              <Flex align="center" gap="1">
  <MobileIcon aria-hidden /> <Text size="2" color="gray">Started on iPhone · {when(990, p.now)}</Text>
</Flex>
<Popover.Root open={reviewOpen} onOpenChange={setReviewOpen}>
  <Popover.Trigger>
    <Button size="2" color="amber" variant="solid" className="review-btn"><ExclamationTriangleIcon aria-hidden /> Review</Button>
  </Popover.Trigger>
  <Popover.Content width="380px" align="start" className="entry-pop">
    <Flex direction="column" gap="2">
      <Heading size="3">{issueTitle('timer', p.fixes)}</Heading>
      <Text size="2" color="gray">{ISSUE_COPY.timer.body(p.now)}</Text>
      {tlog && (
        <Flex gap="2" wrap="wrap" my="1">
          <EntryFields label={logLabel(tlog)} task={tlog.task} at={990} now={p.now} onPick={(l, t) => { p.onApply('project', fixFor(l, t)); setLastFix(['project']); setClosed(false) }} onRemove={() => undo('project')} />
        </Flex>
      )}
      <IssueFix id="timer" fixes={p.fixes} onApply={apply} onUndo={undo} />
    </Flex>
  </Popover.Content>
</Popover.Root>
              <Flex align="baseline" gap="2" className="timer-clock"><Text size="2" color="gray">Running for</Text><Text size="4" weight="bold" className="mono">{stopwatch(p.now - 990)}</Text></Flex>
            </Flex>
          ) : phoneTimer ? (
            <Flex align="center" gap="3" wrap="wrap" className="timerbar-inner running">
              <span className="dot" aria-hidden />
              <Text size="2" weight="medium">{logLabel(phoneTimer) ?? "No project"}</Text>
              <Flex align="center" gap="1"><MobileIcon aria-hidden /> <Text size="2" color="gray">Started on iPhone · {when(phoneTimer.start, p.now)}</Text></Flex>
              {phoneTimer.note && <Flex align="center" gap="1"><Link2Icon aria-hidden /> <Text size="2" color="gray">Linked to plan</Text></Flex>}
              <Flex align="baseline" gap="2" className="timer-clock"><Text size="2" color="gray">Running for</Text><Text size="4" weight="bold" className="mono">{stopwatch(p.now - phoneTimer.start)}</Text></Flex>
            </Flex>
          ) : (
            <Flex align="center" gap="2" className="timerbar-inner">
              <Text size="2" color="gray">No timer running</Text>
            </Flex>
          )}
        </div>

<div className="toolbar">
  <Flex align="center" gap="2">
    <Flex align="center" className="range-nav">
      <IconButton variant="ghost" color="gray" aria-label="Previous" onClick={() => setAnchor((a) => a - STEP[range])}><ChevronLeftIcon /></IconButton>
      <Flex align="center" gap="2" className="range-label"><CalendarIcon aria-hidden /><Text size="2" weight="medium">{rangeLabel(range, anchor)}</Text></Flex>
      <IconButton variant="ghost" color="gray" aria-label="Next" onClick={() => setAnchor((a) => a + STEP[range])}><ChevronRightIcon /></IconButton>
    </Flex>
    <Button variant="outline" color="gray" onClick={() => setAnchor(range === 'day' ? TODAY : YESTERDAY)}>Today</Button>
  </Flex>
  <Flex align="center" gap="2" wrap="wrap" justify="end">
      <Select.Root value={range} onValueChange={(v) => setRange(v as Range)}>
        <Select.Trigger aria-label="Days shown" />
        <Select.Content position="popper">
          <Select.Item value="week">Week</Select.Item>
          <Select.Item value="3day">3 days</Select.Item>
          <Select.Item value="day">Day</Select.Item>
        </Select.Content>
      </Select.Root>
    <div className="view-switch" role="radiogroup" aria-label="View">
      {VIEWS.map(({ value, label, icon: Icon }) =>
        view === value ? (
          <Button key={value} size="2" variant="soft" role="radio" aria-checked onClick={() => setView(value)}><Icon aria-hidden /> {label}</Button>
        ) : (
          <Tooltip key={value} content={label}>
            <IconButton size="2" variant="ghost" color="gray" role="radio" aria-checked={false} aria-label={label} onClick={() => setView(value)}><Icon /></IconButton>
          </Tooltip>
        ),
      )}
    </div>
    <Tooltip content={panel ? 'Hide review panel' : 'Show review panel'}>
      <IconButton variant={panel ? 'soft' : 'outline'} color="gray" aria-label={panel ? 'Hide review panel' : 'Show review panel'} aria-pressed={panel} onClick={() => setPanel((v) => !v)} className="panel-toggle">
        <ViewVerticalIcon />
        {!panel && open > 0 && <span className="toggle-dot" aria-hidden />}
      </IconButton>
    </Tooltip>
  </Flex>
</div>

        <div className={panel ? 'web-content' : 'web-content no-panel'}>
          <section className="web-cal" aria-label="Calendar">
            {view === 'calendar' && <Calendar {...issue} days={days} compact={range === 'week'} plans={p.plans} planEdits={p.planEdits} onPlanEdit={p.onPlanEdit} />}
            {view === 'list' && <ListView {...issue} days={days} />}
            {view === 'timesheet' && <Timesheet fixes={p.fixes} now={p.now} days={days} />}
          </section>
          <aside className="web-panel" aria-label="Review yesterday" inert={!panel} aria-hidden={!panel}>
            {/* A change made on the phone says so here, as the web's change says so on the phone */}
            {p.phoneNote && (
              <Callout.Root size="1" color="grass" mb="3" role="status" className="ph-callout">
                <Callout.Icon><MobileIcon /></Callout.Icon>
                <Callout.Text size="1">Updated on your iPhone: {p.phoneNote}</Callout.Text>
                <IconButton size="1" variant="ghost" color="grass" className="callout-x" aria-label="Close" onClick={p.onPhoneNoteClose}><Cross2Icon /></IconButton>
              </Callout.Root>
            )}
            <FixPanel
              fixes={p.fixes}
              now={p.now}
              remind={p.remind}
              onRemind={p.onRemind}
              onApply={apply}
              onUndo={undo}
              onApplyAll={applyAll}
              fromPhone={p.fromPhone}
            />
          </aside>
        </div>

{!closed && (shown.length > 0 || p.syncing || p.synced) && (
  <div className={panel ? "snackbar with-panel" : "snackbar"} role="status">
    {shown.length > 0 && (
      <>
        <CheckCircledIcon className="snack-ok" aria-hidden />
        <Text size="2" weight="medium">{fixText}</Text>
        <Button size="1" variant="soft" onClick={undoLast}><ResetIcon aria-hidden /> Undo</Button>
        <Separator orientation="vertical" />
      </>
    )}
    <Flex align="center" gap="1" className="snack-sync">
      {p.syncing ? <UpdateIcon className="spin" aria-hidden /> : <MobileIcon aria-hidden />}
      <Text size="1" color="gray">{p.syncing ? 'Sending to your phone…' : 'Phone up to date'}</Text>
    </Flex>
    <IconButton size="1" variant="ghost" color="gray" aria-label="Close" onClick={() => { setLastFix([]); setClosed(true) }}><Cross2Icon /></IconButton>
  </div>
)}
      </div>
    </div>
  )
}
