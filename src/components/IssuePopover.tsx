import type { ReactElement } from 'react'
import { Flex, Heading, Popover, Text } from '@radix-ui/themes'
import type { Fixes, IssueId } from '../model'
import { ISSUE_COPY, IssueFix } from './IssueFix'

type Props = {
  id: IssueId
  fixes: Fixes
  now: number
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  children: ReactElement
}

export function IssuePopover({ id, fixes, now, onApply, onUndo, children }: Props) {
  return (
    <Popover.Root>
      <Popover.Trigger>{children}</Popover.Trigger>
      <Popover.Content width="360px" className="entry-pop" side="right" align="start" collisionPadding={12}>
        <Flex direction="column" gap="2">
          <Heading size="3">{fixes[id] ? ISSUE_COPY[id].doneTitle : ISSUE_COPY[id].title}</Heading>
          <Text size="2" color="gray">{ISSUE_COPY[id].body(now)}</Text>
          <IssueFix id={id} fixes={fixes} onApply={onApply} onUndo={onUndo} />
        </Flex>
      </Popover.Content>
    </Popover.Root>
  )
}
