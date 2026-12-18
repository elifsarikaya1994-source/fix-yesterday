import { Badge, Button, Card, Dialog, Flex, Heading, Separator, Switch, Table, Text, Tooltip } from '@radix-ui/themes'
import { CalendarIcon, CheckCircledIcon, DesktopIcon, DownloadIcon, ExclamationTriangleIcon, MobileIcon, ResetIcon, TableIcon } from '@radix-ui/react-icons'
import { CLIENT, PLANS, PROJECT, activeIssues, billable, clock, colorOf, deriveLogs, describeFix, dur, duration, total } from '../model'
import type { Fixes, IssueId, Log } from '../model'

// Minutes count from Thu 17 Dec 00:00
const dateOf = (m: number) => `2026-12-${String(17 + Math.floor(m / 1440)).padStart(2, '0')}`
const dayName = (m: number) => new Date(2026, 11, 17 + Math.floor(m / 1440)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

// The hours that go on the invoice, as a file the person can take anywhere
function downloadCsv(rows: Log[], now: number) {
  const q = (v: string) => `"${v.replace(/"/g, '""')}"`
  const lines = [
    ['Date', 'Start', 'End', 'Hours', 'Project', 'Client', 'Device', 'Description'].join(','),
    ...rows.map((l) => [dateOf(l.start), clock(l.start), clock(l.end ?? now), ((duration(l, now)) / 60).toFixed(2), q(PROJECT), q(CLIENT), l.source === 'web' ? 'Web' : 'iPhone', q(l.desc ?? '')].join(',')),
  ]
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'client-a-december-2026.csv'
  a.click()
  URL.revokeObjectURL(url)
}

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  compact?: boolean
  onUndo?: (id: IssueId) => void
  fromPhone?: IssueId[]
}

export function Summary({ fixes, now, remind, onRemind, compact, onUndo, fromPhone = [] }: Props) {
  const logs = deriveLogs(fixes)
  const t = billable(logs, now)
  // Kept the overlap: the total still counts 13:50–14:10 twice, so it isn't ready to bill
  const twice = fixes.overlap?.kind === 'keep'
  const unassigned = total(logs, now) - t
  const rows = logs.filter((l) => !l.noProject && !l.otherProject).sort((a, b) => a.start - b.start)
  // Today's plan: the next chance to log it right from the start
  const todayPlan = PLANS.find((p) => p.start >= 1440 && p.end > now)
  // Time that isn't on the client's project, grouped by where it went
  const others = Object.entries(logs.filter((l) => l.noProject || l.otherProject).reduce<Record<string, number>>((acc, l) => {
    const k = l.noProject ? 'none' : l.otherProject!
    acc[k] = (acc[k] ?? 0) + duration(l, now)
    return acc
  }, {}))
  return (
    <Card size={compact ? '1' : '2'} className="summary">
      <Flex direction="column" gap={compact ? '2' : '3'}>
        <Flex align="center" gap="2">
          {twice ? <ExclamationTriangleIcon color="var(--amber-10)" width={18} height={18} /> : <CheckCircledIcon color="var(--grass-10)" width={18} height={18} />}
          <Heading size={compact ? '3' : '4'}>{twice ? 'Yesterday is reviewed' : 'Yesterday is right'}</Heading>
        </Flex>
        <Flex align="baseline" gap="2" wrap="wrap">
          <Text size={compact ? '6' : '7'} weight="bold">{dur(t)}</Text>
          <Text size="2" color="gray">billable · {CLIENT}</Text>
        </Flex>
        {unassigned > 0 && others.map(([k, m]) => <Text key={k} size="1" color="gray">{k === 'none' ? `${dur(m)} without a project, not billed` : `${dur(m)} on ${k}`}</Text>)}
        {twice && <Text size="1" color="amber">13:50–14:10 is in this total twice. Merge or trim the overlap before you bill.</Text>}
        {!compact && (
          <Flex direction="column" gap="1">
            {activeIssues(fixes).map((id) => (
              <Flex key={id} align="center" justify="between" gap="2">
                <Text size="1" color="gray">✓ {describeFix(id, fixes)}{fromPhone.includes(id) && <> · <MobileIcon className="inline-ic" aria-hidden /> on iPhone</>}</Text>
                {onUndo && <Button size="1" variant="ghost" onClick={() => onUndo(id)} aria-label={`Undo: ${describeFix(id, fixes)}`}><ResetIcon /> Undo</Button>}
              </Flex>
            ))}
          </Flex>
        )}
        <Separator size="4" />
        <Flex direction="column" gap="1">
          <Flex align="center" gap="2" wrap="wrap">
            <Text size="2" weight="medium">{CLIENT} · December 2026</Text>
            {twice ? <Badge color="amber" variant="soft">20 min counted twice</Badge> : <Badge color="grass" variant="soft">Ready to bill</Badge>}
          </Flex>
          <Text size={compact ? '4' : '5'} weight="bold">{dur(t)}</Text>
          {!compact && <Text size="1" color="gray">You signed up yesterday, so this is everything so far. It grows with every day you track.</Text>}
          {!compact && (
            <Flex gap="2" mt="2" wrap="wrap">
              <Dialog.Root>
                <Dialog.Trigger><Button size="2" variant="soft"><TableIcon aria-hidden /> See the hours</Button></Dialog.Trigger>
                <Dialog.Content maxWidth="560px">
                  <Dialog.Title>{CLIENT} · December 2026</Dialog.Title>
                  <Dialog.Description size="2" color="gray" mb="3">The hours that go on the invoice. {PROJECT}, billable.</Dialog.Description>
                  <Table.Root size="1" variant="surface">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell>Date</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>Time</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>Device</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell justify="end">Hours</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {rows.map((l) => (
                        <Table.Row key={l.id}>
                          <Table.Cell>{dayName(l.start)}</Table.Cell>
                          <Table.Cell className="mono">{clock(l.start)}–{clock(l.end ?? now)}</Table.Cell>
                          <Table.Cell><Flex align="center" gap="1">{l.source === 'web' ? <DesktopIcon aria-hidden /> : <MobileIcon aria-hidden />}{l.source === 'web' ? 'Web' : 'iPhone'}</Flex></Table.Cell>
                          <Table.Cell justify="end" className="mono">{dur(duration(l, now))}</Table.Cell>
                        </Table.Row>
                      ))}
                      <Table.Row>
                        <Table.RowHeaderCell colSpan={3}>Total</Table.RowHeaderCell>
                        <Table.Cell justify="end" className="mono"><Text weight="bold">{dur(t)}</Text></Table.Cell>
                      </Table.Row>
                    </Table.Body>
                  </Table.Root>
                  <Flex gap="2" mt="4" justify="end">
                    <Dialog.Close><Button variant="soft" color="gray">Close</Button></Dialog.Close>
                    <Button onClick={() => downloadCsv(rows, now)}><DownloadIcon aria-hidden /> Download CSV</Button>
                  </Flex>
                </Dialog.Content>
              </Dialog.Root>
              <Button size="2" variant="outline" color="gray" onClick={() => downloadCsv(rows, now)}><DownloadIcon aria-hidden /> Download CSV</Button>
            </Flex>
          )}
        </Flex>
        {/* No plan today: offer one, once, and only here */}
        {!todayPlan && !compact && (
          <>
            <Separator size="4" />
            <Flex align="center" justify="between" gap="2">
              <Flex direction="column" gap="1">
                <Text size="2" weight="medium">Today</Text>
                <span className="info-line"><CalendarIcon aria-hidden /><Text size="2" color="gray">No plan for today</Text></span>
              </Flex>
              <Tooltip content="Not part of this prototype"><Button size="1" variant="soft">Add one</Button></Tooltip>
            </Flex>
          </>
        )}
        {todayPlan && (
          <>
            <Separator size="4" />
            <Flex direction="column" gap="1">
              <Text size="2" weight="medium">Today</Text>
              <span className="info-line">
                <CalendarIcon aria-hidden />
                <span className="cal-dot" style={{ background: colorOf(todayPlan.label) }} aria-hidden />
                <Text size="2">{clock(todayPlan.start)}–{clock(todayPlan.end)} · {todayPlan.title}</Text>
              </span>
              <Text size="1" color="gray">When you start, link your timer to this plan. Then there's nothing to fix tomorrow.</Text>
            </Flex>
          </>
        )}
        <Separator size="4" />
        <Text as="label" size="2">
          <Flex gap="2" align="start">
            <Switch size="1" checked={remind} onCheckedChange={onRemind} mt="1" />
            <span>
              Tell me on my phone if a timer runs past my plan
            </span>
          </Flex>
        </Text>
      </Flex>
    </Card>
  )
}
