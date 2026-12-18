import { Checkbox, Flex, Popover, Text, Tooltip } from '@radix-ui/themes'
import { Cross2Icon, PersonIcon } from '@radix-ui/react-icons'
import { PROJECTS, projectLabel } from '../model'
import { TAGS, useTags } from '../tags'
import { ProjectField } from './ProjectChip'

const TagIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" />
  </svg>
)

// Tags: a dashed button when empty, chips with × once picked
export function TagsField({ value, onToggle }: { value?: string[]; onToggle?: (t: string) => void } = {}) {
  const ctx = useTags()
  const tags = value ?? ctx.tags
  const toggle = onToggle ?? ctx.toggle
  return (
    <Popover.Root>
      {tags.map((t) => (
        <span key={t} className="tchip">
          <TagIcon /><span>{t}</span>
          <button className="pchip-x" aria-label={`Remove tag ${t}`} onClick={() => toggle(t)}><Cross2Icon /></button>
        </span>
      ))}
      <Popover.Trigger>
        <button className="chip dashed" aria-label={tags.length ? 'Add another tag' : 'Add tags'}><TagIcon />{tags.length ? '' : ' Tags'}</button>
      </Popover.Trigger>
      <Popover.Content width="200px" align="start">
        <Flex direction="column" gap="2">
          <Text size="1" weight="bold" color="gray" className="caps">Tags</Text>
          {TAGS.map((t) => (
            <Text as="label" size="2" key={t}>
              <Flex gap="2" align="center"><Checkbox checked={tags.includes(t)} onCheckedChange={() => toggle(t)} />{t}</Flex>
            </Text>
          ))}
        </Flex>
      </Popover.Content>
    </Popover.Root>
  )
}

type Props = {
  label: string | null
  task?: string
  at: number
  now: number
  onPick: (label: string, task?: string) => void
  onRemove: () => void
}

// The fields of a time log, in one order everywhere: project (and task), client, tags, billable
export function EntryFields({ label, task, at, now, onPick, onRemove, tags, onToggleTag }: Props & { tags?: string[]; onToggleTag?: (t: string) => void }) {
  const p = PROJECTS.find((x) => projectLabel(x) === label)
  const billable = !!p?.client
  return (
    <>
      <ProjectField label={label} task={task} at={at} now={now} onPick={onPick} onRemove={onRemove} />
      {p?.client && <span className="chip"><PersonIcon aria-hidden />{p.client}</span>}
      <TagsField value={tags} onToggle={onToggleTag} />
      <Tooltip content={billable ? 'Billable: the project has a client' : 'Pick a project with a client to bill this time'}>
        <span className={billable ? 'chip billable' : 'chip dashed'} aria-label={billable ? 'Billable' : 'Not billable'}>$ {billable ? 'Billable' : ''}</span>
      </Tooltip>
    </>
  )
}
