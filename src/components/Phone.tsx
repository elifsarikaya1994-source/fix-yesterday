import { Badge, Box, Callout, Card, Flex, Heading, Text } from '@radix-ui/themes'
import { DesktopIcon, InfoCircledIcon, MobileIcon, UpdateIcon } from '@radix-ui/react-icons'
import { CLIENT, PROJECT, allFixed, clock, deriveLogs, dur, duration, stopwatch, total } from '../model'
import type { Fixes } from '../model'
import { Summary } from './Summary'

type Props = {
  fixes: Fixes
  now: number
  syncing: boolean
  notice: string
  remind: boolean
  onRemind: (v: boolean) => void
}

export function Phone({ fixes, now, syncing, notice, remind, onRemind }: Props) {
  const logs = deriveLogs(fixes)
  const running = logs.find((l) => l.end === null)
  const done = allFixed(fixes)

  return (
    <div className="phone" aria-label="Phone app">
      <div className="phone-screen">
        <Flex justify="between" align="center" className="phone-status">
          <Text size="1" weight="bold">09:12</Text>
          <Flex align="center" gap="1">
            <UpdateIcon className={syncing ? 'spin' : ''} width={12} height={12} />
            <Text size="1" color="gray">{syncing ? 'Syncing…' : 'Up to date'}</Text>
          </Flex>
        </Flex>

        {running && (
          <Card size="1" className="phone-timer">
            <Flex direction="column" gap="1">
              <Flex align="center" gap="2">
                <span className="dot" />
                <Text size="1" weight="medium">{CLIENT} · {PROJECT}</Text>
              </Flex>
              <Text size="6" weight="bold" className="mono">{stopwatch(now - running.start)}</Text>
              <Text size="1" color="gray">Started 16:30 yesterday on this phone</Text>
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
          </Callout.Root>
        )}

        <Flex justify="between" align="baseline" mt="3" mb="1">
          <Heading size="3">Yesterday</Heading>
          <Text size="2" weight="bold" color={done ? undefined : 'amber'}>{dur(total(logs, now))}</Text>
        </Flex>

        <Flex direction="column" gap="1">
          {logs.map((l) => (
            <Flex key={l.id} justify="between" align="center" className="phone-row">
              <Box>
                <Text as="div" size="1" weight="medium">{CLIENT}</Text>
                <Flex align="center" gap="1">
                  {l.source === 'web' ? <DesktopIcon width={11} aria-hidden /> : <MobileIcon width={11} aria-hidden />}
                  <Text size="1" color="gray">
                    {clock(l.start)}–{l.end === null ? 'now' : clock(l.end)} · {l.source === 'web' ? 'Web' : 'iPhone'}
                  </Text>
                  {l.note && <Badge size="1" color="grass" variant="soft">{l.note}</Badge>}
                </Flex>
              </Box>
              <Text size="1" weight="medium">{dur(duration(l, now))}</Text>
            </Flex>
          ))}
        </Flex>

        {done && (
          <Box mt="3">
            <Summary fixes={fixes} now={now} remind={remind} onRemind={onRemind} compact />
          </Box>
        )}
      </div>
    </div>
  )
}
