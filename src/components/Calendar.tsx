import { useContext, useEffect, useRef } from 'react'
import { PhoneLogs } from '../phoneLogs'
import { Badge, Flex, Text, Tooltip } from '@radix-ui/themes'
import { CalendarIcon, CheckCircledIcon, DesktopIcon, ExclamationTriangleIcon, Link2Icon, MobileIcon } from '@radix-ui/react-icons'
import { clock, colorOf, gapEnd, gapRange, dur, isOpen, logLabel, openCount, projectLabel, projectOf, when } from '../model'
import type { Fixes, IssueId, Plan, PlanEdit, PlanEdits } from '../model'
import { DAY, TODAY, YESTERDAY, dayNum, dayTotal, piecesOn, relative, weekday } from '../week'
import type { Piece } from '../week'
import { IssuePopover } from './IssuePopover'
import { EntryPopover } from './EntryPopover'

const HOURS = Array.from({ length: 25 }, (_, i) => i * 60)

type Props = {
  fixes: Fixes
  now: number
  days: number[]
  compact: boolean
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  plans: Plan[]
  planEdits: PlanEdits
  onPlanEdit: (id: string, edit: PlanEdit) => void
}

function lanes(pieces: Piece[]) {
  const ends: number[] = []
  return pieces.map((p) => {
    let lane = ends.findIndex((e) => e <= p.from)
    if (lane === -1) {
      lane = ends.length
      ends.push(p.to)
    } else ends[lane] = p.to
    return lane
  })
}

export function Calendar({ fixes, now, days, compact, onApply, onUndo, plans, planEdits, onPlanEdit }: Props) {
  // The week view uses a tighter vertical scale so more of the day fits.
  const px = compact ? 0.6 : 1
  const y = (m: number) => m * px
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let sc = scroller.current?.parentElement ?? null
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement
    if (sc) sc.scrollTop = y(11 * 60)
  }, [compact])

  const cols = { gridTemplateColumns: `44px repeat(${days.length}, minmax(0, 1fr))` }
  const pop = { fixes, now, onApply, onUndo }
  const open = openCount(fixes)
  const { logs: extra, linkedPlan } = useContext(PhoneLogs)
  // A day is flagged when something on it needs a look. The overnight timer keeps counting into today, so today is flagged too.
  const flagOf = (d: number) =>
    d === YESTERDAY && open > 0
      ? `${open} thing${open > 1 ? 's' : ''} to fix on this day. They're in the panel on the right.`
      : d === TODAY && isOpen('timer', fixes)
        ? "Yesterday's timer is still counting into today. Stop it in the panel on the right."
        : null

  const logBlock = (d: number, p: Piece, lane: number, laneCount: number) => {
    const w = 100 / laneCount
    const style = { top: y(p.from), height: Math.max(14, y(p.to) - y(p.from)), left: `calc(${lane * w}% + 1px)`, width: `calc(${w}% - 2px)`, ['--pc' as string]: colorOf(logLabel(p.log)) }
    const icon = p.log.source === 'web' ? <DesktopIcon aria-hidden /> : <MobileIcon aria-hidden />
    const device = p.log.source === 'web' ? 'Web' : 'iPhone'
    if (p.running) {
      const fromYesterday = p.from === 0 && d > YESTERDAY
      const fromPhone = p.log.id === 'fresh' // started on the phone this morning: nothing to fix
      return (
        <EntryPopover key={`${d}-${p.log.id}`} log={p.log} issue={fromPhone || fixes.timer ? null : 'timer'} {...pop}>
          <button className={p.log.noProject ? 'block log running no-project' : 'block log running'} style={style} aria-label={fromPhone ? `Running, started on ${device} at ${clock(p.from)}${p.log.note ? ', linked to plan' : ''}. Open details` : `Timer still running, started on ${device}. Review this`}>
            <Flex align="center" gap="1">{icon}<Text size="1" weight="medium">{compact ? '' : 'Running'}</Text></Flex>
            {!compact && <Text size="1">{fromYesterday ? `since ${when(990, now)}` : `since ${clock(p.from)} · ${device}`}</Text>}
            {!fromYesterday && !fromPhone && <span className="continues">{compact ? '↓' : 'continues next day ↓'}</span>}
          </button>
        </EntryPopover>
      )
    }
    return (
      <EntryPopover key={`${d}-${p.log.id}`} log={p.log} issue={d === YESTERDAY && !fixes.overlap && (p.log.id === 'a' || p.log.id === 'b') ? 'overlap' : p.log.id === 't' && isOpen('project', fixes) ? 'project' : null} {...pop}>
      <button className={p.log.noProject ? 'block log no-project' : 'block log'} style={style} aria-label={`Logged ${clock(p.from)}–${clock(p.to)}, ${dur(p.to - p.from)}, ${device}. Open details`}>
        <Flex align="center" gap="1">{icon}<Text size="1" weight="medium">{compact ? dur(p.to - p.from) : `${clock(p.from)}–${clock(p.to)}`}</Text></Flex>
        {!compact && <Text size="1">{dur(p.to - p.from)} · {device}</Text>}
        {!compact && p.log.noProject && <Badge size="1" color="amber">No project</Badge>}
        {!compact && p.log.note && !p.log.noProject && <Badge size="1" variant="surface" color="grass">{p.log.note}</Badge>}
      </button>
      </EntryPopover>
    )
  }

  return (
    <div ref={scroller} className={compact ? 'week compact' : 'week'}>
      <div key={`h-${days.join()}`} className="week-head swap" style={cols}>
        <span />
        {days.map((d) => (
          <div key={d} className={d === YESTERDAY ? 'day-head focus' : 'day-head'}>
            {flagOf(d) && (
              <Tooltip content={flagOf(d)}>
                <span className="day-flag" tabIndex={0} aria-label={flagOf(d) ?? undefined}><ExclamationTriangleIcon aria-hidden /></span>
              </Tooltip>
            )}
            <Flex align="baseline" gap="1">
              <Text size="5" weight="bold">{dayNum(d)}</Text>
              <Text size="1" color="gray">{weekday(d)}</Text>
            </Flex>
            <Flex align="center" gap="1" wrap="wrap">
              {relative(d) && <Text size="1" weight="medium">{relative(d)}</Text>}
              {dayTotal(d, fixes, now, extra) > 0 && <Text size="1" color={flagOf(d) ? 'amber' : 'gray'}>{dur(dayTotal(d, fixes, now, extra))}</Text>}
            </Flex>
          </div>
        ))}
      </div>

      <div key={`b-${days.join()}-${compact}`} className="week-body swap" style={cols}>
        <div className="cal-axis" style={{ height: y(DAY) }}>
          {HOURS.slice(1, -1).map((h) => <span key={h} style={{ top: y(h) }}>{clock(h)}</span>)}
        </div>
        {days.map((d) => {
          const pieces = piecesOn(d, fixes, now, extra)
          const laneOf = lanes(pieces)
          // Only pieces that actually overlap share the width.
          const countOf = pieces.map((p) => 1 + Math.max(laneOf[pieces.indexOf(p)], ...pieces.map((q, j) => (q !== p && q.from < p.to && p.from < q.to ? laneOf[j] : 0))))
          return (
            <div key={d} className={d === YESTERDAY ? 'day-col focus' : 'day-col'} style={{ height: y(DAY) }}>
              {HOURS.map((h) => <div key={h} className="hline" style={{ top: y(h) }} />)}
              <div className="plan-strip">
                {plans.filter((p) => Math.floor(p.start / DAY) === d - YESTERDAY).map((p) => {
                  const proj = projectOf(p.label)
                  return (
                  <EntryPopover key={p.id} plan={p} planEdit={planEdits[p.id]} onPlanEdit={onPlanEdit} {...pop}>
                  <button className={`block plan${p.logged ? ' logged' : ''}${y(p.end - p.start) < 30 ? ' tiny' : y(p.end - p.start) < 48 ? ' short' : ''}`} style={{ top: y(p.start % DAY), height: y(p.end - p.start), ['--pc' as string]: colorOf(p.label) }}
                    aria-label={`Planned ${clock(p.start)}–${clock(p.end)}: ${p.title}, ${proj ? projectLabel(proj) : 'no project'}${p.logged ? ', logged' : ''}${linkedPlan === p.id ? ', linked to the running timer' : ''}. Open details`}>
                    <span className="plan-title">{p.title}</span>
                    <span className="plan-proj">{proj ? projectLabel(proj) : 'No project'}</span>
                    <span className="plan-meta">{p.logged ? <CheckCircledIcon aria-hidden /> : <CalendarIcon aria-hidden />}{dur(p.end - p.start)}{linkedPlan === p.id && <Link2Icon aria-label="Linked to the running timer" />}{p.tags && p.tags.length > 0 && <span className="plan-tag" aria-hidden>#</span>}</span>
                  </button>
                  </EntryPopover>
                  )
                })}
              </div>
              <div className="log-area">
                {pieces.map((p, i) => logBlock(d, p, laneOf[i], countOf[i]))}
                {d === YESTERDAY && !fixes.overlap && (
                  <IssuePopover id="overlap" {...pop}>
                    <button className="flag overlap" style={{ top: y(830), height: y(850) - y(830) }} aria-label="20 min counted twice. Review this">
                      <ExclamationTriangleIcon aria-hidden /> {compact ? '20m' : '20m twice'}
                    </button>
                  </IssuePopover>
                )}
                {d === YESTERDAY && !fixes.gap && (
                  <IssuePopover id="gap" {...pop}>
                    <button className="flag gap" style={{ top: y(870) + 3, height: y(gapEnd(fixes)) - y(870) - 6 }} aria-label={`Nothing logged, ${gapRange(fixes)}. Review this`}>
                      <ExclamationTriangleIcon aria-hidden /> {compact ? 'Gap' : 'Nothing logged · planned'}
                    </button>
                  </IssuePopover>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
