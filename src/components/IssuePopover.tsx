import type { ReactElement } from 'react'
import { Flex, Heading, Popover, Text } from '@radix-ui/themes'
import type { Fixes, IssueId } from '../model'
import { ISSUE_COPY, IssueFix, issueTitle } from './IssueFix'

type Props = {
  id: IssueId
  fixes: Fixes
  now: number
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  children: ReactElement
  side?: 'right' | 'bottom'
}

export function IssuePopover({ id, fixes, now, onApply, onUndo, children, side = 'right' }: Props) {
  return (
    <Popover.Root>
      <Popover.Trigger>{children}</Popover.Trigger>
      <Popover.Content width="360px" className="entry-pop" side={side} align="start" collisionPadding={12}>
        <Flex direction="column" gap="2">
          <Heading size="3">{issueTitle(id, fixes)}</Heading>
          <Text size="2" color="gray">{ISSUE_COPY[id].body(now)}</Text>
          <IssueFix id={id} fixes={fixes} onApply={onApply} onUndo={onUndo} />
        </Flex>
      </Popover.Content>
    </Popover.Root>
  )
}
