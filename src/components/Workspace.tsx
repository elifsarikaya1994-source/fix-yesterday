import { Badge, Flex, Heading, Text } from '@radix-ui/themes'
import { CalendarIcon, CheckIcon, ExclamationTriangleIcon } from '@radix-ui/react-icons'
import { MAIN, PLANS, allFixed, clock, colorOf, projectOf } from '../model'
import type { Fixes } from '../model'

// Goals and tasks stay in the right panel, under the review: the review never takes their place
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const THU = 3
const FRI = 4

export function Workspace({ fixes }: { fixes: Fixes }) {
  const done = allFixed(fixes)
  const proj = projectOf(MAIN)
  // One task per planned piece of work, with when it is planned
  const tasks = (proj?.tasks ?? []).map((name) => {
    const plans = PLANS.filter((p) => p.title === name)
    const next = plans.find((p) => p.start >= 1440)
    return { name, when: next ? `Today · ${clock(next.start)}–${clock(next.end)}` : 'Planned yesterday' }
  })

  return (
    <Flex direction="column" gap="4" className="ws-panel">
      <Flex direction="column" gap="2">
        <Heading size="3">Goals</Heading>
        <div className="ws-card">
          <Flex align="center" justify="between" gap="2">
            <Text size="2" weight="medium">Track every workday</Text>
            <Badge size="1" variant="surface" color="gray">Example</Badge>
          </Flex>
          <Flex gap="1" mt="2" role="list" aria-label="This week">
            {WEEK.map((d, i) => {
              const state = i < THU ? 'before' : i === THU ? (done ? 'done' : 'review') : 'today'
              return (
                <span key={d} role="listitem" className={`ws-day ${state}`} aria-label={`${d}: ${state === 'before' ? 'before you signed up' : state === 'done' ? 'tracked' : state === 'review' ? 'needs a look' : 'today'}`}>
                  <span>{d}</span>
                  {state === 'done' && <CheckIcon aria-hidden />}
                  {state === 'review' && <ExclamationTriangleIcon aria-hidden />}
                  {i === FRI && <span className="ws-dot" aria-hidden />}
                </span>
              )
            })}
          </Flex>
        </div>
      </Flex>

      <Flex direction="column" gap="2">
        <Heading size="3">Tasks</Heading>
        {tasks.map((t) => (
          <div key={t.name} className="ws-card">
            <Text as="div" size="2" weight="medium">{t.name}</Text>
            <Flex align="center" gap="2" mt="2" wrap="wrap">
              <span className="ws-chip"><span className="cal-dot" style={{ background: colorOf(MAIN) }} aria-hidden />{proj?.name}<Text color="gray"> · {proj?.client}</Text></span>
              <span className="info-line"><CalendarIcon aria-hidden /><Text size="1" color="gray">{t.when}</Text></span>
            </Flex>
          </div>
        ))}
      </Flex>
    </Flex>
  )
}
