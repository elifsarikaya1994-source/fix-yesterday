import { Box, Button, Card, Flex, Heading, Text } from '@radix-ui/themes'
import { ArrowRightIcon, MagicWandIcon } from '@radix-ui/react-icons'
import { MAIN, PROJECT, SUGGESTED, fixFor, logLabel, activeIssues, allFixed, colorOf, deriveLogs, dur, total, when } from '../model'
import type { Fixes, IssueId } from '../model'
import { ISSUE_COPY, IssueFix } from './IssueFix'
import { Summary } from './Summary'
import { ProjectField } from './ProjectChip'

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  onApplyAll: () => void
}

// What "Apply all" would do, one short line per open issue
const SUGGESTION: Record<IssueId, string> = {
  timer: `Stop the timer at ${when(17 * 60)}`,
  project: `Put the timer on ${PROJECT}`,
  overlap: 'Merge the two logs into 13:00–14:30',
  gap: `Add 14:30–16:30 to ${PROJECT}`,
}

export function FixPanel({ fixes, now, remind, onRemind, onApply, onUndo, onApplyAll }: Props) {
  const current = total(deriveLogs(fixes), now)
  const merged: Fixes = {
    timer: fixes.timer ?? SUGGESTED.timer,
    project: fixes.project ?? SUGGESTED.project,
    overlap: fixes.overlap ?? SUGGESTED.overlap,
    gap: fixes.gap ?? SUGGESTED.gap,
  }
  const after = total(deriveLogs(merged), now)
  const issues = activeIssues(fixes)
  const openIds = issues.filter((k) => fixes[k] === null)
  const done = allFixed(fixes)
  const tlog = deriveLogs(fixes).find((l) => l.id === 't')

  return (
    <Flex direction="column" gap="3" className="fix-panel">
      {done ? (
        <Summary fixes={fixes} now={now} remind={remind} onRemind={onRemind} />
      ) : (
        <Flex direction="column" gap="2" className="panel-head">
          <Heading size="5">Yesterday needs a look</Heading>
          <Flex align="center" gap="3" wrap="wrap" aria-live="polite">
            <Box>
              <Text as="div" size="1" color="gray">Total now</Text>
              <Text size="6" weight="bold" color="amber">{dur(current)}</Text>
            </Box>
            <ArrowRightIcon />
            <Box>
              <Text as="div" size="1" color="gray">Suggested</Text>
              <Text size="6" weight="bold">{dur(after)}</Text>
            </Box>
          </Flex>
          <span className="info-line"><span className="cal-dot" style={{ background: colorOf(MAIN) }} aria-hidden /><Text size="2" color="gray">On {MAIN}, from your plan</Text></span>
        </Flex>
      )}

      {issues.map((id, i) => (
        <Card key={id} size="2" className={fixes[id] ? 'issue fixed' : 'issue'}>
          <Flex direction="column" gap="2">
            <Flex gap="2" align="center">
              <span className="num">{i + 1}</span>
              <Heading size="3">{fixes[id] ? ISSUE_COPY[id].doneTitle : ISSUE_COPY[id].title}</Heading>
            </Flex>
            {!fixes[id] && <Text size="2" color="gray">{ISSUE_COPY[id].body(now)}</Text>}
            <IssueFix id={id} fixes={fixes} onApply={onApply} onUndo={onUndo} />
            {id === 'timer' && fixes.timer && fixes.timer.kind !== 'delete' && tlog && (
              <Flex align="center" gap="2" wrap="wrap">
                <ProjectField label={logLabel(tlog)} task={tlog.task} at={990} now={now} onPick={(l, t) => onApply('project', fixFor(l, t))} onRemove={() => onUndo('project')} />
              </Flex>
            )}
          </Flex>
        </Card>
      ))}

      {!done && openIds.length > 0 && (
        <div className="panel-foot">
          <Flex direction="column" gap="1" mb="3">
            {openIds.map((id) => (
              <Flex key={id} align="center" gap="2">
                <span className="num sm">{issues.indexOf(id) + 1}</span>
                <Text size="1">{SUGGESTION[id]}</Text>
              </Flex>
            ))}
          </Flex>
          <Button size="3" className="apply-all" onClick={onApplyAll}>
            <MagicWandIcon /> Apply all suggestions
          </Button>
        </div>
      )}
    </Flex>
  )
}
