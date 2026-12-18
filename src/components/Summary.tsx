import { Badge, Card, Flex, Heading, Separator, Switch, Text } from '@radix-ui/themes'
import { CheckCircledIcon } from '@radix-ui/react-icons'
import { CLIENT, activeIssues, billable, deriveLogs, describeFix, dur, total } from '../model'
import type { Fixes } from '../model'

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  compact?: boolean
}

export function Summary({ fixes, now, remind, onRemind, compact }: Props) {
  const logs = deriveLogs(fixes)
  const t = billable(logs, now)
  const unassigned = total(logs, now) - t
  return (
    <Card size={compact ? '1' : '2'} className="summary">
      <Flex direction="column" gap={compact ? '2' : '3'}>
        <Flex align="center" gap="2">
          <CheckCircledIcon color="var(--grass-10)" width={18} height={18} />
          <Heading size={compact ? '3' : '4'}>Yesterday is right</Heading>
        </Flex>
        <Flex align="baseline" gap="2" wrap="wrap">
          <Text size={compact ? '6' : '7'} weight="bold">{dur(t)}</Text>
          <Text size="2" color="gray">billable · {CLIENT}</Text>
        </Flex>
        {unassigned > 0 && <Text size="1" color="gray">{fixes.project?.kind === 'other' ? `${dur(unassigned)} on ${fixes.project.label}` : `${dur(unassigned)} without a project, not billed`}</Text>}
        {!compact && (
          <Flex direction="column" gap="1">
            {activeIssues(fixes).map((id) => (
              <Text key={id} size="1" color="gray">✓ {describeFix(id, fixes)}</Text>
            ))}
          </Flex>
        )}
        <Separator size="4" />
        <Flex direction="column" gap="1">
          <Flex align="center" gap="2" wrap="wrap">
            <Text size="2" weight="medium">{CLIENT} this month</Text>
            <Badge color="grass" variant="soft">Ready to bill</Badge>
          </Flex>
          <Text size={compact ? '4' : '5'} weight="bold">{dur(t)}</Text>
          {!compact && <Text size="1" color="gray">You signed up yesterday, so this is everything so far. It grows with every day you track.</Text>}
        </Flex>
        <Separator size="4" />
        <Text as="label" size="2">
          <Flex gap="2" align="start">
            <Switch size="1" checked={remind} onCheckedChange={onRemind} mt="1" />
            <span>
              Tell me on my phone if a timer runs past my plan
              {!compact && <Text as="div" size="1" color="gray">So yesterday doesn't happen again.</Text>}
            </span>
          </Flex>
        </Text>
      </Flex>
    </Card>
  )
}
