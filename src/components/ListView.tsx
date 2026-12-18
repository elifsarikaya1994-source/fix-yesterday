import { useContext } from 'react'
import { PhoneLogs } from '../phoneLogs'
import { Badge, Flex, Heading, Text } from '@radix-ui/themes'
import { DesktopIcon, ExclamationTriangleIcon, MobileIcon } from '@radix-ui/react-icons'
import { CLIENT, PROJECT, clock, colorOf, dur, gapEnd, gapRange, isOpen, logLabel } from '../model'
import type { Fixes, IssueId } from '../model'
import { YESTERDAY, dayTotal, longDate, piecesOn, relative } from '../week'
import { IssuePopover } from './IssuePopover'

type Props = {
  fixes: Fixes
  now: number
  days: number[]
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
}

export function ListView({ fixes, now, days, onApply, onUndo }: Props) {
  const pop = { fixes, now, onApply, onUndo }
  const extra = useContext(PhoneLogs).logs
  const withData = [...days].reverse().filter((d) => piecesOn(d, fixes, now, extra).length > 0)
  if (withData.length === 0) return <Text as="p" size="2" color="gray" className="empty">Nothing tracked in these days.</Text>

  return (
    <Flex direction="column" gap="5" className="list">
      {withData.map((d) => {
        const pieces = piecesOn(d, fixes, now, extra).sort((a, b) => b.from - a.from)
        const rows = pieces.map((p) => {
          const overlapping = d === YESTERDAY && !fixes.overlap && (p.log.id === 'a' || p.log.id === 'b')
          const issue: IssueId | null = p.running && p.log.id !== 'fresh' ? 'timer' : overlapping ? 'overlap' : p.log.id === 't' && isOpen('project', fixes) ? 'project' : null
          const row = (
            <div className={issue ? 'list-row issue' : 'list-row'}>
              <span className="swatch" style={{ background: colorOf(logLabel(p.log)) }} aria-hidden />
              <Flex direction="column" className="list-main">
                {p.log.noProject ? <Text size="2" weight="medium" color="gray">No project</Text> : <Text size="2" weight="medium">{p.log.desc ? `${p.log.desc} · ` : ''}{p.log.otherProject ?? `${PROJECT} · ${CLIENT}`}</Text>}
                <Flex align="center" gap="1" wrap="wrap">
                  {p.log.source === 'web' ? <DesktopIcon aria-hidden /> : <MobileIcon aria-hidden />}
                  <Text size="1" color="gray">{p.log.source === 'web' ? 'Web' : 'iPhone'}</Text>
                  {p.log.note && <Badge size="1" color="grass" variant="soft">{p.log.note}</Badge>}
                  {issue === 'timer' && <Badge size="1" color="amber"><ExclamationTriangleIcon aria-hidden /> Still running</Badge>}
                  {p.log.noProject && <Badge size="1" color="amber"><ExclamationTriangleIcon aria-hidden /> No project</Badge>}
                  {issue === 'overlap' && <Badge size="1" color="amber"><ExclamationTriangleIcon aria-hidden /> Overlaps</Badge>}
                </Flex>
              </Flex>
              <Text size="2" color="gray" className="mono">{clock(p.from)}–{p.running && d !== YESTERDAY ? 'now' : p.to === 1440 ? '24:00' : clock(p.to)}</Text>
              <Text size="2" weight="medium" className="mono list-dur">{dur(p.to - p.from)}</Text>
            </div>
          )
          return issue ? (
            <IssuePopover key={p.log.id} id={issue} side="bottom" {...pop}>
              <button className="list-btn" aria-label={`${clock(p.from)} log needs a look. Review this`}>{row}</button>
            </IssuePopover>
          ) : <div key={p.log.id}>{row}</div>
        })
        if (d === YESTERDAY && !fixes.gap) {
          const at = pieces.findIndex((p) => p.from < 870)
          rows.splice(at === -1 ? rows.length : at, 0, (
            <IssuePopover key="gap" id="gap" side="bottom" {...pop}>
              <button className="list-btn" aria-label={`Nothing logged, ${gapRange(fixes)}. Review this`}>
                <div className="list-row gap">
                  <ExclamationTriangleIcon aria-hidden />
                  <Text size="2" weight="medium" className="list-main">Nothing logged, but your plan says you were working</Text>
                  <Text size="2" color="gray" className="mono">{gapRange(fixes)}</Text>
                  <Text size="2" className="mono list-dur">{dur(gapEnd(fixes) - 870)}</Text>
                </div>
              </button>
            </IssuePopover>
          ))
        }
        return (
          <section key={d}>
            <Flex justify="between" align="baseline" mb="2">
              <Heading size="3">{relative(d) ? `${relative(d)} · ` : ''}{longDate(d)}</Heading>
              <Text size="2" weight="medium">{dur(dayTotal(d, fixes, now, extra))}</Text>
            </Flex>
            <div className="list-card">{rows}</div>
          </section>
        )
      })}
    </Flex>
  )
}
