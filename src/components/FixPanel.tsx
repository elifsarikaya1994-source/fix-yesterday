import { Box, Button, Card, Flex, Heading, Text } from '@radix-ui/themes'
import { ArrowRightIcon, MagicWandIcon } from '@radix-ui/react-icons'
import { SUGGESTED, activeIssues, allFixed, deriveLogs, dur, openCount, total } from '../model'
import type { Fixes, IssueId } from '../model'
import { ISSUE_COPY, IssueFix } from './IssueFix'
import { Summary } from './Summary'

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  onApplyAll: () => void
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
  const open = openCount(fixes)
  const issues = activeIssues(fixes)
  const n = issues.length
  const done = allFixed(fixes)

  return (
    <Flex direction="column" gap="3">
      {done ? (
        <Summary fixes={fixes} now={now} remind={remind} onRemind={onRemind} />
      ) : (
        <Card size="2">
          <Flex direction="column" gap="3">
            <Box>
              <Heading size="4">Yesterday needs a look</Heading>
              <Text size="2" color="gray">
                {open === n ? `${n} things` : `${open} of ${n} things`} don't add up. Nothing changes until you choose.
              </Text>
            </Box>
            <Flex align="center" gap="3" wrap="wrap" aria-live="polite">
              <Box>
                <Text as="div" size="1" color="gray">Total now</Text>
                <Text size="6" weight="bold" color="amber">{dur(current)}</Text>
              </Box>
              <ArrowRightIcon />
              <Box>
                <Text as="div" size="1" color="gray">With the suggestions</Text>
                <Text size="6" weight="bold">{dur(after)}</Text>
              </Box>
            </Flex>
            <Button size="2" onClick={onApplyAll}>
              <MagicWandIcon /> Apply all suggestions
            </Button>
            <Text size="1" color="gray">Every change can be undone, here or on the calendar.</Text>
          </Flex>
        </Card>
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
          </Flex>
        </Card>
      ))}
    </Flex>
  )
}
