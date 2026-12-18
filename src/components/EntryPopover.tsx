import { useContext, useState } from 'react'
import { EditLog } from '../phoneLogs'
import type { ReactElement } from 'react'
import { Badge, Box, Button, Flex, Heading, IconButton, Popover, Separator, Text, TextField, Tooltip } from '@radix-ui/themes'
import {
  CalendarIcon,
  ClockIcon,
  Cross2Icon,
  DesktopIcon,
  ExclamationTriangleIcon,
  LayersIcon,
  MobileIcon,
  PersonIcon,
  CheckCircledIcon,
  ResetIcon,
} from '@radix-ui/react-icons'
import { CLIENT, MAIN, clock, deriveLogs, dur, fixFor, fullDate, logLabel, openCount, allFixed, projectOf, when } from '../model'
import { EntryFields } from './EntryFields'
import { ProjectChip } from './ProjectChip'
import type { Fixes, IssueId, Log, Plan, PlanEdit } from '../model'
import { ISSUE_COPY, IssueFix, issueTitle } from './IssueFix'

type Common = {
  fixes: Fixes
  now: number
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  onPlanEdit?: (id: string, edit: PlanEdit) => void
  planEdit?: PlanEdit
  children: ReactElement
}
type Props = Common & ({ plan: Plan; log?: never; issue?: never } | { log: Log; plan?: never; issue?: IssueId | null })

// Minutes logged inside a window, counting overlapping logs once
function loggedWithin(start: number, end: number, fixes: Fixes, now: number) {
  const parts = deriveLogs(fixes)
    .map((l) => [Math.max(l.start, start), Math.min(l.end ?? now, end)] as const)
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0])
  let sum = 0
  let reach = -Infinity
  for (const [s, e] of parts) {
    if (e <= reach) continue
    sum += e - Math.max(s, reach)
    reach = e
  }
  return sum
}

const Chip = ({ icon, children }: { icon?: ReactElement; children: React.ReactNode }) => (
  <span className="chip">{icon}{children}</span>
)

export const SparkleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M10 2l1.8 5.2L17 9l-5.2 1.8L10 16l-1.8-5.2L3 9l5.2-1.8zM18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9z" />
  </svg>
)

// Ask AI about a plan: answers come from the data on this page, nothing is changed
export function AiMenu({ plan, fixes, now }: { plan: Plan; fixes: Fixes; now: number }) {
  const [answer, setAnswer] = useState<string | null>(null)
  const name = projectOf(plan.label)?.name ?? 'this plan'
  const logged = loggedWithin(plan.start, plan.end, fixes, now)
  const open = openCount(fixes)
  const qs = [
    { q: 'How much of this plan did I log?', a: `${dur(logged)} logged of the ${dur(plan.end - plan.start)} planned, ${clock(plan.start)}–${clock(plan.end)}.` },
    { q: 'Is anything wrong on this day?', a: plan.start >= 1440 ? 'This plan is today. Nothing to fix yet.' : open ? `${open} thing${open > 1 ? 's' : ''} on yesterday still need a look. They're in the panel on the right.` : 'No. Yesterday is right and ready to bill.' },
  ]
  return (
    <Popover.Root onOpenChange={() => setAnswer(null)}>
      <Tooltip content="Ask AI · concept">
        <Popover.Trigger>
          <IconButton size="2" variant="ghost" aria-label="Ask AI about this plan"><SparkleIcon /></IconButton>
        </Popover.Trigger>
      </Tooltip>
      <Popover.Content width="320px" side="bottom" align="start" collisionPadding={12}>
        <Flex direction="column" gap="2">
          <Flex align="center" gap="2"><SparkleIcon /><Text size="2" weight="medium">Ask AI about {name}</Text><Badge size="1" color="gray" variant="surface">Concept</Badge></Flex>
          <Text size="1" color="gray">A future idea, not built. These answers are written in advance from this page's data.</Text>
          {qs.map((x) => (
            <button key={x.q} className="ai-q" onClick={() => setAnswer(x.a)}>{x.q}</button>
          ))}
          {answer && <Box className="ai-a"><Text size="2">{answer}</Text></Box>}
          <TextField.Root size="2" disabled placeholder={`Ask anything about ${name}…`} aria-label="Ask anything" />
        </Flex>
      </Popover.Content>
    </Popover.Root>
  )
}

export function EntryPopover(p: Props) {
  const editLog = useContext(EditLog)
  const editPlan = (e: PlanEdit) => (p.plan?.ids ?? (p.plan ? [p.plan.id] : [])).forEach((id) => p.onPlanEdit?.(id, e))
  const isPlan = !!p.plan
  const start = isPlan ? p.plan!.start : p.log!.start
  const running = !isPlan && p.log!.end === null
  const end = isPlan ? p.plan!.end : p.log!.end ?? p.now
  const label = isPlan ? 'Planned' : running ? 'Running' : 'Logged'
  const issue = isPlan ? null : p.issue ?? null
  const noProject = !isPlan && !!p.log!.noProject

  return (
    <Popover.Root>
      <Popover.Trigger>{p.children}</Popover.Trigger>
      <Popover.Content width="380px" className="entry-pop" side="right" align="start" collisionPadding={12}>
        <Flex direction="column" gap="3">
          <Flex justify="between" align="center">
            <Flex align="center" gap="2">
              {running && <span className="dot" aria-hidden />}
              <Text size="1" weight="bold" color="gray" className="caps">{label}</Text>
            </Flex>
            <Flex align="center" gap="3">
            {isPlan && <AiMenu plan={p.plan!} fixes={p.fixes} now={p.now} />}
            <Popover.Close>
              <IconButton size="1" variant="ghost" color="gray" aria-label="Close"><Cross2Icon /></IconButton>
            </Popover.Close>
            </Flex>
          </Flex>

          <Text size="4" color={isPlan || p.log?.desc ? undefined : 'gray'}>{isPlan ? p.plan!.title : p.log!.desc ?? 'No description'}</Text>

          <Flex gap="2" wrap="wrap">
            {isPlan ? (
              <EntryFields label={p.plan!.label} at={start} now={p.now} tags={p.plan!.tags ?? []}
                onToggleTag={(t) => { const ts = p.plan!.tags ?? []; editPlan({ tags: ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t] }) }}
                onPick={(l) => editPlan({ label: l })} onRemove={() => editPlan({ label: null })} />
            ) : !isPlan && p.log!.id === 't' ? (
              <>
                <EntryFields label={logLabel(p.log!)} task={p.log!.task} at={990} now={p.now} onPick={(l, t) => p.onApply('project', fixFor(l, t))} onRemove={() => p.onUndo('project')} />
              </>
            ) : !isPlan && !running ? (
              <EntryFields label={logLabel(p.log!)} task={p.log!.task} at={start} now={p.now}
                onPick={(l, t) => editLog(p.log!.id, { label: l, task: t })} onRemove={() => editLog(p.log!.id, { label: null })} />
            ) : !isPlan && p.log!.otherProject ? (
              <><ProjectChip label={p.log!.otherProject} />{projectOf(p.log!.otherProject)?.client && <Chip icon={<PersonIcon aria-hidden />}>{projectOf(p.log!.otherProject)!.client}</Chip>}</>
            ) : noProject ? (
              <span className="chip warn"><LayersIcon aria-hidden />No project</span>
            ) : (
              <>
                <ProjectChip label={MAIN} />
                <Chip icon={<PersonIcon aria-hidden />}>{CLIENT}</Chip>
                <Chip>$ Billable</Chip>
              </>
            )}
          </Flex>

          <Flex gap="2" wrap="wrap">
            <Chip icon={<CalendarIcon aria-hidden />}>{fullDate(start)}</Chip>
            <Chip>{clock(start)} → {running ? 'now' : clock(end)}</Chip>
            <Chip icon={<ClockIcon aria-hidden />}>{dur(end - start)}</Chip>
          </Flex>

          {isPlan ? (
<>
  <Text size="2" color="gray">Logged in this time: {dur(loggedWithin(start, end, p.fixes, p.now))} of {dur(end - start)}</Text>
  <Separator size="4" />
  {p.plan!.logged ? (
    <Flex align="center" justify="between" gap="2">
      <Flex align="center" gap="2"><CheckCircledIcon color="var(--grass-10)" /><Text size="2">{p.planEdit?.logged && !allFixed(p.fixes) ? 'Done' : 'Done · yesterday is right'}</Text></Flex>
      {p.planEdit?.logged && !(allFixed(p.fixes) && p.plan!.start < 1440) && <Button size="1" variant="ghost" onClick={() => editPlan({ logged: false })}><ResetIcon /> Undo</Button>}
    </Flex>
  ) : (
                <Flex justify="end" align="center" gap="3">
                  {p.plan!.start > p.now && <Text size="1" color="gray">You can mark it done once it starts.</Text>}
                  <Button size="2" variant="outline" color="gray" disabled={p.plan!.start > p.now} onClick={() => editPlan({ logged: true })}>Mark done</Button>
                </Flex>
  )}
</>
          ) : (
            <Flex align="center" gap="2" wrap="wrap">
              <span className="info-line">
                {p.log!.source === 'web' ? <DesktopIcon aria-hidden /> : <MobileIcon aria-hidden />}
                <Text size="2" color="gray">{running ? 'Started' : 'Logged'} on {p.log!.source === 'web' ? 'web' : 'iPhone'} · {when(start, p.now)}</Text>
              </span>
              {p.log!.note && <Badge size="1" color="grass" variant="soft">{p.log!.note}</Badge>}
            </Flex>
          )}

          {issue && (
            <>
              <Separator size="4" />
              <Flex direction="column" gap="2">
                <Flex align="center" gap="2">
                  <ExclamationTriangleIcon color="var(--amber-10)" aria-hidden />
                  <Heading size="3">{issueTitle(issue, p.fixes)}</Heading>
                </Flex>
                {issue !== 'timer' && issue !== 'project' && <Text size="2" color="gray">{ISSUE_COPY[issue].body(p.now)}</Text>}
                <IssueFix id={issue} fixes={p.fixes} onApply={p.onApply} onUndo={p.onUndo} />
              </Flex>
            </>
          )}
        </Flex>
      </Popover.Content>
    </Popover.Root>
  )
}
