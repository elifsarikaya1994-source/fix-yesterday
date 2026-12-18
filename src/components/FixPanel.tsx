import { useState } from 'react'
import { Box, Button, Card, Flex, Heading, Text } from '@radix-ui/themes'
import { ArrowRightIcon, CalendarIcon, CheckCircledIcon, MagicWandIcon, MobileIcon, ResetIcon } from '@radix-ui/react-icons'
import { MAIN, SUGGESTED, activeIssues, allFixed, clock, colorOf, derivePlans, deriveLogs, describeFix, dur, gapRange, projectOf, total, when } from '../model'
import type { Fixes, IssueId } from '../model'
import { IssueFix, ISSUE_COPY, issueTitle } from './IssueFix'
import { Summary } from './Summary'
import { Workspace } from './Workspace'

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  onApplyAll: (target: Fixes) => void
  fromPhone?: IssueId[]
}

type Drafts = Partial<{ [K in IssueId]: Fixes[K] | null | 'skip' }>

// What Apply all will do with each card as it stands now, one short line each
function willDo(id: IssueId, f: Fixes): string {
  if (id === 'timer') {
    const t = f.timer!
    return t.kind === 'delete' ? 'Delete the timer' : `Stop the timer at ${when(t.kind === 'custom' ? t.end : 17 * 60)}`
  }
  if (id === 'project') {
    const p = f.project!
    return p.kind === 'none' ? 'Leave the timer without a project' : `Put the timer on ${projectOf(p.kind === 'other' ? p.label : MAIN)?.name}`
  }
  if (id === 'overlap') {
    const o = f.overlap!
    return o.kind === 'merge' ? 'Merge the two logs into 13:00–14:30'
      : o.kind === 'trim' ? 'Start the second log at 14:10'
      : o.kind === 'trimFirst' ? 'End the first log at 13:50'
      : 'Keep both logs, 20 min still counted twice'
  }
  const g = f.gap!
  return g.kind === 'plan' ? `Add ${gapRange(f)} to ${projectOf(MAIN)?.name}`
    : g.kind === 'other' ? `Add ${gapRange(f)} to ${projectOf(g.label)?.name}${g.updatePlan ? ', and change the plan' : ''}`
    : 'Change the plans to what happened'
}

export function FixPanel({ fixes, now, remind, onRemind, onApply, onUndo, onApplyAll, fromPhone = [] }: Props) {
  const [drafts, setDrafts] = useState<Drafts>({})
  const current = total(deriveLogs(fixes), now)
  // Each open card counts as what it shows now; a card with nothing valid falls back to the suggestion
  // A skipped card stays open: Apply all leaves it as it is
  const pickFix = <K extends IssueId>(k: K): Fixes[K] => (fixes[k] ?? (drafts[k] === 'skip' ? null : drafts[k] ?? SUGGESTED[k])) as Fixes[K]
  const merged: Fixes = { ...fixes, timer: pickFix('timer'), project: pickFix('project'), overlap: pickFix('overlap'), gap: pickFix('gap') }
  const after = total(deriveLogs(merged), now)
  const issues = activeIssues(fixes)
  const openIds = activeIssues(merged).filter((k) => fixes[k] === null)
  const skipped = openIds.filter((k) => merged[k] === null)
  const done = allFixed(fixes)
  // Plans change too once yesterday is right: say so before it happens
  const planAfter = allFixed(merged) ? derivePlans(merged, {}).filter((p) => p.start < 1440) : []
  const planText = (p: (typeof planAfter)[number]) =>
    p.ids && p.ids.length > 1
      ? `Merge plans ${p.title.split(', ').join(' + ')} into ${clock(p.start)}–${clock(p.end)}, marked done`
      : `Mark plan ${p.title} (${clock(p.start)}–${clock(p.end)}) done`

  return (
    <Flex direction="column" gap="3" className="fix-panel">
      {done ? (
        <Summary fixes={fixes} now={now} remind={remind} onRemind={onRemind} onUndo={onUndo} fromPhone={fromPhone} />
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
          <span className="info-line"><span className="cal-dot" style={{ background: colorOf(MAIN) }} aria-hidden /><Text size="2" color="gray">Your plan: {MAIN}</Text></span>
        </Flex>
      )}

      {/* A fixed card shrinks to one line with Undo; once all are fixed the summary lists them instead */}
      {!done && issues.map((id, i) => fixes[id] ? (
        <Flex key={id} align="center" gap="2" className="issue-done">
          <CheckCircledIcon color="var(--grass-10)" aria-hidden />
          <Text size="2" className="issue-done-text">{describeFix(id, fixes)}{fromPhone.includes(id) && <Text color="gray"> · <MobileIcon className="inline-ic" aria-hidden /> on iPhone</Text>}</Text>
          <Button size="1" variant="ghost" onClick={() => onUndo(id)} aria-label={`Undo: ${describeFix(id, fixes)}`}><ResetIcon /> Undo</Button>
        </Flex>
      ) : (
        <Card key={id} size="2" className={fixes[id] ? 'issue fixed' : 'issue'}>
          <Flex direction="column" gap="2">
            <Flex gap="2" align="center">
              <span className="num">{i + 1}</span>
              <Heading size="3">{issueTitle(id, fixes)}</Heading>
            </Flex>
            {!fixes[id] && <Text size="2" color="gray">{ISSUE_COPY[id].body(now)}</Text>}
            <IssueFix id={id} fixes={fixes} onApply={onApply} onUndo={onUndo} onDraft={(d) => setDrafts((m) => ({ ...m, [id]: d }))} />
          </Flex>
        </Card>
      ))}

      {!done && openIds.length > 0 && (
        <div className="panel-foot">
          <Flex direction="column" gap="1" mb="3">
            {openIds.map((id) => (
              <Flex key={id} align="center" gap="2">
                <span className="num sm">{issues.indexOf(id) + 1}</span>
                <Text size="1" color={skipped.includes(id) ? 'amber' : undefined}>{skipped.includes(id) ? 'Skip the overlap for now: it stays flagged' : willDo(id, merged)}</Text>
              </Flex>
            ))}
            {planAfter.map((p) => (
              <Flex key={p.id} align="center" gap="2">
                <CalendarIcon width={14} height={14} aria-hidden />
                <Text size="1">{planText(p)}</Text>
              </Flex>
            ))}
          </Flex>
          <Button size="3" className="apply-all" onClick={() => onApplyAll(merged)}>
            <MagicWandIcon /> Apply all
          </Button>
        </div>
      )}
      <Workspace fixes={fixes} />
    </Flex>
  )
}
