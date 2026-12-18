import { Badge, Button, Card, Flex, Heading, Separator, Switch, Text } from '@radix-ui/themes'
import { CheckCircledIcon, ExclamationTriangleIcon, ResetIcon } from '@radix-ui/react-icons'
import { CLIENT, activeIssues, billable, deriveLogs, describeFix, dur, duration, total } from '../model'
import type { Fixes, IssueId } from '../model'

type Props = {
  fixes: Fixes
  now: number
  remind: boolean
  onRemind: (v: boolean) => void
  compact?: boolean
  onUndo?: (id: IssueId) => void
}

export function Summary({ fixes, now, remind, onRemind, compact, onUndo }: Props) {
  const logs = deriveLogs(fixes)
  const t = billable(logs, now)
  // Kept the overlap: the total still counts 13:50–14:10 twice, so it isn't ready to bill
  const twice = fixes.overlap?.kind === 'keep'
  const unassigned = total(logs, now) - t
  // Time that isn't on the client's project, grouped by where it went
  const others = Object.entries(logs.filter((l) => l.noProject || l.otherProject).reduce<Record<string, number>>((acc, l) => {
    const k = l.noProject ? 'none' : l.otherProject!
    acc[k] = (acc[k] ?? 0) + duration(l, now)
    return acc
  }, {}))
  return (
    <Card size={compact ? '1' : '2'} className="summary">
      <Flex direction="column" gap={compact ? '2' : '3'}>
        <Flex align="center" gap="2">
          {twice ? <ExclamationTriangleIcon color="var(--amber-10)" width={18} height={18} /> : <CheckCircledIcon color="var(--grass-10)" width={18} height={18} />}
          <Heading size={compact ? '3' : '4'}>{twice ? 'Yesterday is reviewed' : 'Yesterday is right'}</Heading>
        </Flex>
        <Flex align="baseline" gap="2" wrap="wrap">
          <Text size={compact ? '6' : '7'} weight="bold">{dur(t)}</Text>
          <Text size="2" color="gray">billable · {CLIENT}</Text>
        </Flex>
        {unassigned > 0 && others.map(([k, m]) => <Text key={k} size="1" color="gray">{k === 'none' ? `${dur(m)} without a project, not billed` : `${dur(m)} on ${k}`}</Text>)}
        {twice && <Text size="1" color="amber">13:50–14:10 is in this total twice. Merge or trim the overlap before you bill.</Text>}
        {!compact && (
          <Flex direction="column" gap="1">
            {activeIssues(fixes).map((id) => (
              <Flex key={id} align="center" justify="between" gap="2">
                <Text size="1" color="gray">✓ {describeFix(id, fixes)}</Text>
                {onUndo && <Button size="1" variant="ghost" onClick={() => onUndo(id)} aria-label={`Undo: ${describeFix(id, fixes)}`}><ResetIcon /> Undo</Button>}
              </Flex>
            ))}
          </Flex>
        )}
        <Separator size="4" />
        <Flex direction="column" gap="1">
          <Flex align="center" gap="2" wrap="wrap">
            <Text size="2" weight="medium">{CLIENT} · December 2026</Text>
            {twice ? <Badge color="amber" variant="soft">20 min counted twice</Badge> : <Badge color="grass" variant="soft">Ready to bill</Badge>}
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
            </span>
          </Flex>
        </Text>
      </Flex>
    </Card>
  )
}
