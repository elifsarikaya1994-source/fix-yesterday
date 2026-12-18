import { Button, Callout, Flex, Text } from '@radix-ui/themes'
import {
  BarChartIcon,
  CalendarIcon,
  CheckCircledIcon,
  ClockIcon,
  LayersIcon,
  MobileIcon,
  PersonIcon,
  UpdateIcon,
} from '@radix-ui/react-icons'
import { CLIENT, PROJECT, stopwatch } from '../model'
import type { Fixes, IssueId } from '../model'
import { Calendar } from './Calendar'
import { FixPanel } from './FixPanel'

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

export function WebApp(p: Props) {
  const running = p.fixes.timer === null

  return (
    <div className="web">
      <nav className="sidebar" aria-label="Main">
        {NAV.map(({ label, icon: Icon, active }) => (
          <div key={label} className={active ? 'nav-item active' : 'nav-item'} aria-current={active ? 'page' : undefined}>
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

        <div className="web-content">
          <section className="web-cal" aria-label="Calendar">
            <Calendar fixes={p.fixes} now={p.now} onApply={p.onApply} onUndo={p.onUndo} />
          </section>
          <aside className="web-panel" aria-label="Review yesterday">
            <FixPanel
              fixes={p.fixes}
              now={p.now}
              remind={p.remind}
              onRemind={p.onRemind}
              onApply={p.onApply}
              onUndo={p.onUndo}
              onApplyAll={p.onApplyAll}
            />
          </aside>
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
