import { Badge, Box, Button, Callout, Card, Flex, Heading, Text } from '@radix-ui/themes'
import {
  BarChartIcon,
  CalendarIcon,
  ClockIcon,
  DesktopIcon,
  InfoCircledIcon,
  MobileIcon,
  PersonIcon,
  UpdateIcon,
} from '@radix-ui/react-icons'
import { CLIENT, PROJECT, allFixed, clock, deriveLogs, dur, duration, stopwatch, total, when } from '../model'
import type { Fixes } from '../model'
import { Summary } from './Summary'

type Props = {
  fixes: Fixes
  now: number
  syncing: boolean
  notice: string
  remind: boolean
  onRemind: (v: boolean) => void
  onSwitchToWeb: () => void
}

const TABS = [
  { label: 'Timer', icon: ClockIcon },
  { label: 'Calendar', icon: CalendarIcon, active: true },
  { label: 'Reports', icon: BarChartIcon },
  { label: 'Profile', icon: PersonIcon },
]

export function Phone({ fixes, now, syncing, notice, remind, onRemind, onSwitchToWeb }: Props) {
  const logs = deriveLogs(fixes)
  const running = logs.find((l) => l.end === null)
  const done = allFixed(fixes)

  return (
    <div className="phone" role="region" aria-label="Phone app">
      <div className="phone-screen">
        <Flex justify="between" align="center" className="phone-status">
          <Text size="1" weight="bold">09:12</Text>
          <Flex align="center" gap="1">
            <UpdateIcon className={syncing ? 'spin' : ''} width={12} height={12} aria-hidden />
            <Text size="1" color="gray">{syncing ? 'Syncing…' : 'Up to date'}</Text>
          </Flex>
        </Flex>

        <div className="phone-body">
          {running && (
            <Card size="1" className="phone-timer">
              <Flex direction="column" gap="1">
                <Flex align="center" gap="2">
                  <span className="dot" aria-hidden />
                  <Text size="1" weight="medium">{CLIENT} · {PROJECT}</Text>
                </Flex>
                <Text size="1" color="gray">Running for</Text>
                <Text size="6" weight="bold" className="mono">{stopwatch(now - running.start)}</Text>
                <Flex align="center" gap="1"><MobileIcon width={12} aria-hidden /><Text size="1" color="gray">Started on this phone · {when(990, now)}</Text></Flex>
              </Flex>
            </Card>
          )}

          {notice && (
            <Callout.Root size="1" color="grass" mt="2" role="status">
              <Callout.Icon><DesktopIcon /></Callout.Icon>
              <Callout.Text size="1">Updated on the web: {notice}</Callout.Text>
            </Callout.Root>
          )}

          {!done && running && !notice && (
            <Callout.Root size="1" color="amber" mt="2">
              <Callout.Icon><InfoCircledIcon /></Callout.Icon>
              <Callout.Text size="1">This timer has run all night. Review yesterday on the web.</Callout.Text>
              <Button size="1" variant="soft" color="amber" onClick={onSwitchToWeb}><DesktopIcon aria-hidden /> Switch to web</Button>
            </Callout.Root>
          )}

          <Flex justify="between" align="baseline" mt="3" mb="1">
            <Heading size="3">Yesterday · Thu 17 Dec</Heading>
            <Text size="2" weight="bold" color={done ? undefined : 'amber'}>{dur(total(logs, now))}</Text>
          </Flex>

          <Flex direction="column">
            {logs.map((l) => (
              <Flex key={l.id} justify="between" align="center" className="phone-row">
                <Box>
                  <Text as="div" size="2" weight="medium">{CLIENT}</Text>
                  <Flex align="center" gap="1" wrap="wrap">
                    {l.source === 'web' ? <DesktopIcon width={11} aria-hidden /> : <MobileIcon width={11} aria-hidden />}
                    <Text size="1" color="gray">
                      {clock(l.start)}–{l.end === null ? 'now' : clock(l.end)} · {l.source === 'web' ? 'Web' : 'iPhone'}
                    </Text>
                    {l.note && <Badge size="1" color="grass" variant="soft">{l.note}</Badge>}
                  </Flex>
                </Box>
                <Text size="2" weight="medium">{dur(duration(l, now))}</Text>
              </Flex>
            ))}
          </Flex>

          {done && (
            <Box mt="3">
              <Summary fixes={fixes} now={now} remind={remind} onRemind={onRemind} compact />
            </Box>
          )}
        </div>

        <nav className="phone-tabs" aria-label="Phone tabs">
          {TABS.map(({ label, icon: Icon, active }) => (
            <div key={label} className={active ? 'tab active' : 'tab'} aria-current={active ? 'page' : undefined}>
              <Icon aria-hidden />
              <span>{label}</span>
            </div>
          ))}
        </nav>
      </div>
    </div>
  )
}
