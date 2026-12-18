import { useState } from 'react'
import type { ReactNode } from 'react'
import { Badge, Flex, Heading, IconButton, Text, Tooltip } from '@radix-ui/themes'
import { CalendarIcon, CheckIcon, ChevronRightIcon, ExclamationTriangleIcon, PlusIcon } from '@radix-ui/react-icons'
import { MAIN, PLANS, allFixed, clock, colorOf, projectOf } from '../model'
import type { Fixes } from '../model'

// Goals and tasks stay in the right panel, under the review: the review never takes their place
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const THU = 3
const FRI = 4

// A section that opens and closes from its header, as in the app
function Section({ title, open: start, children }: { title: string; open: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(start)
  return (
    <Flex direction="column" gap="2">
      <Flex align="center" gap="2">
        <button className="ws-title" aria-expanded={open} onClick={() => setOpen((v) => !v)}><Heading size="3" as="h3">{title}</Heading></button>
        <Tooltip content="Not part of this prototype">
          <IconButton size="1" variant="outline" color="gray" aria-label={`Add ${title.toLowerCase().replace(/s$/, "")}`}><PlusIcon /></IconButton>
        </Tooltip>
        <IconButton size="1" variant="ghost" color="gray" className="ws-toggle" aria-label={open ? `Close ${title}` : `Open ${title}`} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <ChevronRightIcon className={open ? "ws-chev open" : "ws-chev"} />
        </IconButton>
      </Flex>
      {open && children}
    </Flex>
  )
}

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
      <Section title="Goals" open={false}>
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
      </Section>

      <div className="ws-sep" role="separator" />

      <Section title="Tasks" open>
        {tasks.map((t) => (
          <div key={t.name} className="ws-card">
            <Text as="div" size="2" weight="medium">{t.name}</Text>
            <Flex align="center" gap="2" mt="2" wrap="wrap">
              <span className="ws-chip"><span className="cal-dot" style={{ background: colorOf(MAIN) }} aria-hidden />{proj?.name}<Text color="gray"> · {proj?.client}</Text></span>
              <span className="info-line"><CalendarIcon aria-hidden /><Text size="1" color="gray">{t.when}</Text></span>
            </Flex>
          </div>
        ))}
      </Section>
    </Flex>
  )
}
