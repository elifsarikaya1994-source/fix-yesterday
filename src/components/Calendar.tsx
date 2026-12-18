import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Badge, Box, Flex, Heading, Popover, Text } from '@radix-ui/themes'
import { DesktopIcon, ExclamationTriangleIcon, MobileIcon } from '@radix-ui/react-icons'
import { PLANS, clock, deriveLogs, dur, duration } from '../model'
import type { Fixes, IssueId, Log } from '../model'
import { ISSUE_COPY, IssueFix } from './IssueFix'

const START = 8 * 60
const END = 24 * 60
const PX = 1.15
const y = (m: number) => (Math.max(START, Math.min(END, m)) - START) * PX

type Props = {
  fixes: Fixes
  now: number
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
}

function lanes(logs: Log[]) {
  const ends: number[] = []
  return logs.map((l) => {
    const end = l.end ?? Infinity
    let lane = ends.findIndex((e) => e <= l.start)
    if (lane === -1) {
      lane = ends.length
      ends.push(end)
    } else ends[lane] = end
    return lane
  })
}

export function Calendar({ fixes, now, onApply, onUndo }: Props) {
  const logs = deriveLogs(fixes)
  const laneOf = lanes(logs)
  const laneCount = Math.max(1, ...laneOf.map((l) => l + 1))
  const anchor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const a = anchor.current
    let sc = a?.parentElement ?? null
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
    if (!a || !sc) return
    sc.scrollTop += a.getBoundingClientRect().top - sc.getBoundingClientRect().top - 24
  }, [])
  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, i) => START + i * 60)

  const flag = (id: IssueId, top: number, height: number, label: ReactNode, extra = '') => (
    <Popover.Root key={id}>
      <Popover.Trigger>
        <button className={`flag ${extra}`} style={{ top, height }} aria-label={`${ISSUE_COPY[id].title}. Review this`}>
          <ExclamationTriangleIcon /> {label}
        </button>
      </Popover.Trigger>
      <Popover.Content width="340px">
        <Flex direction="column" gap="2">
          <Heading size="3">{fixes[id] ? ISSUE_COPY[id].doneTitle : ISSUE_COPY[id].title}</Heading>
          <Text size="2" color="gray">{ISSUE_COPY[id].body(now)}</Text>
          <IssueFix id={id} fixes={fixes} onApply={onApply} onUndo={onUndo} />
        </Flex>
      </Popover.Content>
    </Popover.Root>
  )

  return (
    <Box>
      <div className="cal-top">
      <Flex justify="between" align="center" mb="2" wrap="wrap" gap="2">
        <Heading size="4">Yesterday · Thu 17 Dec</Heading>
        <Flex gap="3" align="center">
          <span className="legend planned" /> <Text size="1" color="gray">Planned</Text>
          <span className="legend logged" /> <Text size="1" color="gray">Logged</Text>
          <span className="legend issue" /> <Text size="1" color="gray">Needs a look</Text>
        </Flex>
      </Flex>

      <div className="cal-cols">
        <span />
        <Text size="1" color="gray">Planned</Text>
        <Text size="1" color="gray">Logged</Text>
      </div>
      </div>

      <div className="cal">

        <div className="cal-axis" style={{ height: y(END) }}>
          {hours.map((h) => (
            <span key={h} style={{ top: y(h) }}>{clock(h)}</span>
          ))}
        </div>

        <div className="cal-lane" style={{ height: y(END) }}>
          {hours.map((h) => <div key={h} className="hline" style={{ top: y(h) }} />)}
          {PLANS.map((p) => (
            <div key={p.id} className="block plan" style={{ top: y(p.start), height: y(p.end) - y(p.start) }}>
              <Text size="1" weight="medium">{p.label}</Text>
              <Text size="1">{clock(p.start)}–{clock(p.end)}</Text>
            </div>
          ))}
        </div>

        <div className="cal-lane" style={{ height: y(END) }}>
          <div ref={anchor} style={{ position: 'absolute', top: y(12 * 60) }} aria-hidden />
          {hours.map((h) => <div key={h} className="hline" style={{ top: y(h) }} />)}
          {logs.map((l, i) => {
            const running = l.end === null
            const top = y(l.start)
            const height = (running ? y(END) : y(l.end!)) - top
            const w = 100 / laneCount
            const style = { top, height, left: `calc(${laneOf[i] * w}% + 2px)`, width: `calc(${w}% - 4px)` }
            const body = (
              <>
                <Flex align="center" gap="1">
                  {l.source === 'web' ? <DesktopIcon aria-hidden /> : <MobileIcon aria-hidden />}
                  <Text size="1" weight="medium">{running ? 'Running' : `${clock(l.start)}–${clock(l.end!)}`}</Text>
                </Flex>
                <Text size="1">{running ? `since 16:30 · ${dur(now - l.start)}` : dur(duration(l, now))} · {l.source === 'web' ? 'Web' : 'iPhone'}</Text>
                {l.note && <Badge size="1" variant="surface" color="grass">{l.note}</Badge>}
              </>
            )
            if (running) {
              return (
                <Popover.Root key={l.id}>
                  <Popover.Trigger>
                    <button className="block log running" style={style} aria-label="Timer still running. Review this">
                      {body}
                      <span className="continues">continues into today ↓</span>
                    </button>
                  </Popover.Trigger>
                  <Popover.Content width="340px">
                    <Flex direction="column" gap="2">
                      <Heading size="3">{ISSUE_COPY.timer.title}</Heading>
                      <Text size="2" color="gray">{ISSUE_COPY.timer.body(now)}</Text>
                      <IssueFix id="timer" fixes={fixes} onApply={onApply} onUndo={onUndo} />
                    </Flex>
                  </Popover.Content>
                </Popover.Root>
              )
            }
            return (
              <div key={l.id} className="block log" style={style}>
                {body}
              </div>
            )
          })}
          {!fixes.overlap && flag('overlap', y(830), y(850) - y(830), '20m twice', 'overlap')}
          {!fixes.gap && flag('gap', y(870) + 4, y(990) - y(870) - 8, 'Nothing logged · planned', 'gap')}
        </div>
      </div>
    </Box>
  )
}
