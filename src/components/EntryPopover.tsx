import type { ReactElement } from 'react'
import { Badge, Flex, Heading, IconButton, Popover, Separator, Text } from '@radix-ui/themes'
import {
  CalendarIcon,
  ClockIcon,
  Cross2Icon,
  DesktopIcon,
  ExclamationTriangleIcon,
  LayersIcon,
  MobileIcon,
  PersonIcon,
} from '@radix-ui/react-icons'
import { CLIENT, PROJECT, clock, deriveLogs, dur, fixFor, fullDate, logLabel, when } from '../model'
import { ProjectField } from './ProjectChip'
import type { Fixes, IssueId, Log, Plan } from '../model'
import { ISSUE_COPY, IssueFix } from './IssueFix'

type Common = {
  fixes: Fixes
  now: number
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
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

export function EntryPopover(p: Props) {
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
            <Popover.Close>
              <IconButton size="1" variant="ghost" color="gray" aria-label="Close"><Cross2Icon /></IconButton>
            </Popover.Close>
          </Flex>

          <Text size="4" color={isPlan ? undefined : 'gray'}>{isPlan ? PROJECT : 'No description'}</Text>

          <Flex gap="2" wrap="wrap">
            {!isPlan && p.log!.id === 't' ? (
              <>
                <ProjectField label={logLabel(p.log!)} task={p.log!.task} at={990} now={p.now} onPick={(l, t) => p.onApply('project', fixFor(l, t))} onRemove={() => p.onUndo('project')} />
                {!noProject && <Chip>$ Billable</Chip>}
              </>
            ) : !isPlan && p.log!.otherProject ? (
              <Chip icon={<LayersIcon aria-hidden />}>{p.log!.otherProject}</Chip>
            ) : noProject ? (
              <span className="chip warn"><LayersIcon aria-hidden />No project</span>
            ) : (
              <>
                <Chip icon={<LayersIcon aria-hidden />}>{PROJECT}</Chip>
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
            <Text size="2" color="gray">Logged in this time: {dur(loggedWithin(start, end, p.fixes, p.now))} of {dur(end - start)}</Text>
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
                  <Heading size="3">{ISSUE_COPY[issue].title}</Heading>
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
