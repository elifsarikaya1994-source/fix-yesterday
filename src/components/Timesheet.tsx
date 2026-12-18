import { useContext } from 'react'
import { PhoneLogs } from '../phoneLogs'
import { Flex, Table, Text } from '@radix-ui/themes'
import { ExclamationTriangleIcon } from '@radix-ui/react-icons'
import { MAIN, PROJECTS, dur, isOpen, openCount, projectLabel } from '../model'
import type { Fixes, Log } from '../model'
import { TODAY, YESTERDAY, dayNum, piecesOn, relative, weekday } from '../week'

type Props = { fixes: Fixes; now: number; days: number[] }

const keyOf = (l: Log) => (l.noProject ? 'none' : l.otherProject ?? MAIN)

export function Timesheet({ fixes, now, days }: Props) {
  const extra = useContext(PhoneLogs).logs
  const open = openCount(fixes)
  // One row per project; time without a project gets its own row
  const part = (d: number, key: string) =>
    piecesOn(d, fixes, now, extra).filter((p) => keyOf(p.log) === key).reduce((s, p) => s + p.to - p.from, 0)
  const keys = [MAIN, ...new Set(days.flatMap((d) => piecesOn(d, fixes, now, extra).map((p) => keyOf(p.log))))].filter((k, i, a) => a.indexOf(k) === i)
  keys.sort((a, b) => (a === 'none' ? 1 : b === 'none' ? -1 : 0))

  const cell = (d: number, t: number) =>
    t === 0 ? <Text color="gray">–</Text> : (d === YESTERDAY && open) || (d === TODAY && isOpen('timer', fixes)) ? (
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
          {keys.map((k) => {
            const p = PROJECTS.find((x) => projectLabel(x) === k)
            const row = days.map((d) => part(d, k))
            const sum = row.reduce((a, b) => a + b, 0)
            return (
              <Table.Row key={k}>
                <Table.RowHeaderCell>
                  {p ? (
                    <><Text weight="medium">{p.name}</Text><Text as="div" size="1" color="gray">{p.client ?? 'No client'}</Text></>
                  ) : (
                    <><Text weight="medium" color="gray">No project</Text><Text as="div" size="1" color="gray">Not billable</Text></>
                  )}
                </Table.RowHeaderCell>
                {days.map((d, i) => <Table.Cell key={d} justify="end" className="mono">{cell(d, row[i])}</Table.Cell>)}
                <Table.Cell justify="end" className="mono"><Text weight="bold" color={open || !p ? 'amber' : undefined}>{dur(sum)}</Text></Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
      {open > 0 && days.includes(YESTERDAY) && (
        <Text size="2" color="gray">Thursday isn't right yet. Fix it from the review panel or the calendar.</Text>
      )}
    </Flex>
  )
}
