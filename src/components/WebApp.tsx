import { useState } from 'react'
import { Button, Callout, Flex, IconButton, SegmentedControl, Select, Text, Tooltip } from '@radix-ui/themes'
import {
  BarChartIcon,
  CalendarIcon,
  CheckCircledIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListBulletIcon,
  TableIcon,
  ViewVerticalIcon,
  ClockIcon,
  LayersIcon,
  MobileIcon,
  PersonIcon,
  UpdateIcon,
} from '@radix-ui/react-icons'
import { CLIENT, PROJECT, openCount, stopwatch } from '../model'
import type { Fixes, IssueId } from '../model'
import { Calendar } from './Calendar'
import { FixPanel } from './FixPanel'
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

const NAV = [
  { label: 'Timer', icon: ClockIcon },
  { label: 'Calendar', icon: CalendarIcon, active: true },
  { label: 'Reports', icon: BarChartIcon },
  { label: 'Projects', icon: LayersIcon },
  { label: 'Clients', icon: PersonIcon },
]

type View = 'calendar' | 'list' | 'timesheet'
const STEP: Record<Range, number> = { week: 7, '3day': 3, day: 1 }

export function WebApp(p: Props) {
  const running = p.fixes.timer === null
  const [range, setRange] = useState<Range>('week')
  const [anchor, setAnchor] = useState(YESTERDAY)
  const [view, setView] = useState<View>('calendar')
  const [panel, setPanel] = useState(true)
  const days = daysFor(range, anchor)
  const open = openCount(p.fixes)
  const issue = { fixes: p.fixes, now: p.now, onApply: p.onApply, onUndo: p.onUndo }

  return (
    <div className="web">
      <nav className="sidebar" aria-label="Main">
        {NAV.map(({ label, icon: Icon, active }) => (
          <div key={label} className={active ? 'nav-item active' : 'nav-item'} aria-current={active ? 'page' : undefined} title={label}>
            <Icon aria-hidden /> <span>{label}</span>
          </div>
        ))}
        <Text size="1" color="gray" className="nav-note">Only Calendar is part of this prototype.</Text>
      </nav>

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
    <SegmentedControl.Root value={view} onValueChange={(v) => setView(v as View)} aria-label="View">
      <SegmentedControl.Item value="calendar"><Flex align="center" gap="1"><CalendarIcon aria-hidden /><span className="seg-label">Calendar</span></Flex></SegmentedControl.Item>
      <SegmentedControl.Item value="list"><Flex align="center" gap="1"><ListBulletIcon aria-hidden /><span className="seg-label">List</span></Flex></SegmentedControl.Item>
      <SegmentedControl.Item value="timesheet"><Flex align="center" gap="1"><TableIcon aria-hidden /><span className="seg-label">Timesheet</span></Flex></SegmentedControl.Item>
    </SegmentedControl.Root>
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
