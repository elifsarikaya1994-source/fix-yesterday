import { useState } from 'react'
import { Button, Callout, Flex, IconButton, Select, Text, Tooltip } from '@radix-ui/themes'
import {
  CalendarIcon,
  CheckCircledIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListBulletIcon,
  TableIcon,
  ViewVerticalIcon,
  MobileIcon,
  UpdateIcon,
} from '@radix-ui/react-icons'
import { CLIENT, PROJECT, openCount, stopwatch } from '../model'
import type { Fixes, IssueId } from '../model'
import { Calendar } from './Calendar'
import { FixPanel } from './FixPanel'
import { Sidebar } from './Sidebar'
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
  onApplyAll: () => void
  syncing: boolean
  synced: boolean
  onViewPhone: () => void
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
  const issue = { fixes: p.fixes, now: p.now, onApply: p.onApply, onUndo: p.onUndo }

  return (
    <div className={collapsed ? 'web collapsed' : 'web'}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <div className="web-main">
        <div className="timerbar">
          {running ? (
            <Flex align="center" gap="3" wrap="wrap" className="timerbar-inner running">
              <span className="dot" aria-hidden />
              <Text size="2" weight="medium">{CLIENT} · {PROJECT}</Text>
              <Flex align="center" gap="1">
                <MobileIcon aria-hidden /> <Text size="2" color="gray">Started on iPhone, yesterday 16:30</Text>
              </Flex>
              <Flex align="baseline" gap="2" className="timer-clock"><Text size="2" color="gray">Running for</Text><Text size="4" weight="bold" className="mono">{stopwatch(p.now - 990)}</Text></Flex>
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
            {view === 'calendar' && <Calendar {...issue} days={days} compact={range === 'week'} />}
            {view === 'list' && <ListView {...issue} days={days} />}
            {view === 'timesheet' && <Timesheet fixes={p.fixes} now={p.now} days={days} />}
          </section>
          {panel && <aside className="web-panel" aria-label="Review yesterday">
            <FixPanel
              fixes={p.fixes}
              now={p.now}
              remind={p.remind}
              onRemind={p.onRemind}
              onApply={p.onApply}
              onUndo={p.onUndo}
              onApplyAll={p.onApplyAll}
            />
          </aside>}
        </div>

        {(p.syncing || p.synced) && (
          <div className="toast" role="status">
            <Callout.Root size="1" color={p.syncing ? 'gray' : 'grass'} variant="surface">
              <Callout.Icon>{p.syncing ? <UpdateIcon className="spin" /> : <CheckCircledIcon />}</Callout.Icon>
              <Callout.Text>
                <Flex align="center" gap="3">
                  <span>{p.syncing ? 'Sending changes to your phone…' : 'Your phone is up to date'}</span>
                  {!p.syncing && (
                    <Button size="1" variant="soft" onClick={p.onViewPhone}>
                      <MobileIcon aria-hidden /> View on phone
                    </Button>
                  )}
                </Flex>
              </Callout.Text>
            </Callout.Root>
          </div>
        )}
      </div>
    </div>
  )
}
