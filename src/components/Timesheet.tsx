import { Flex, Table, Text } from '@radix-ui/themes'
import { ExclamationTriangleIcon } from '@radix-ui/react-icons'
import { CLIENT, PROJECT, dur, openCount } from '../model'
import type { Fixes } from '../model'
import { YESTERDAY, dayNum, dayTotal, relative, weekday } from '../week'

type Props = { fixes: Fixes; now: number; days: number[] }

export function Timesheet({ fixes, now, days }: Props) {
  const totals = days.map((d) => dayTotal(d, fixes, now))
  const sum = totals.reduce((a, b) => a + b, 0)
  const open = openCount(fixes)
  const cell = (d: number, t: number) =>
    t === 0 ? <Text color="gray">–</Text> : d === YESTERDAY && open ? (
      <Flex align="center" justify="end" gap="1" title="This day needs a look"><ExclamationTriangleIcon color="var(--amber-10)" aria-label="Needs a look" /><Text color="amber" weight="medium">{dur(t)}</Text></Flex>
    ) : <Text>{dur(t)}</Text>

  return (
    <Flex direction="column" gap="3" className="timesheet">
      <Table.Root variant="surface" size="2">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>Project</Table.ColumnHeaderCell>
            {days.map((d) => (
              <Table.ColumnHeaderCell key={d} justify="end">
                {weekday(d)} {dayNum(d)}{relative(d) && <Text as="div" size="1" color="gray" weight="regular">{relative(d)}</Text>}
              </Table.ColumnHeaderCell>
            ))}
            <Table.ColumnHeaderCell justify="end">Total</Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.RowHeaderCell><Text weight="medium">{CLIENT}</Text><Text as="div" size="1" color="gray">{PROJECT}</Text></Table.RowHeaderCell>
            {days.map((d, i) => <Table.Cell key={d} justify="end" className="mono">{cell(d, totals[i])}</Table.Cell>)}
            <Table.Cell justify="end" className="mono"><Text weight="bold" color={open ? 'amber' : undefined}>{dur(sum)}</Text></Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>
      {open > 0 && days.includes(YESTERDAY) && (
        <Text size="2" color="gray">Thursday isn't right yet: a timer is still running and 20 minutes are counted twice. Fix it from the review panel or the calendar.</Text>
      )}
    </Flex>
  )
}
