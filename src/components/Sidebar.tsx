import type { ComponentType, ReactElement } from 'react'
import { Badge, Flex, IconButton, Text, Tooltip } from '@radix-ui/themes'
import {
  BarChartIcon,
  BellIcon,
  CalendarIcon,
  CardStackIcon,
  CaretDownIcon,
  CheckboxIcon,
  ClockIcon,
  FileTextIcon,
  GearIcon,
  LayersIcon,
  MagicWandIcon,
  PersonIcon,
  PlayIcon,
  ViewVerticalIcon,
} from '@radix-ui/react-icons'

type Item = { label: string; icon: ComponentType<{ 'aria-hidden'?: boolean }>; active?: boolean; extra?: 'play' }
const SECTIONS: { title?: string; items: Item[] }[] = [
  { items: [{ label: 'Timer', icon: ClockIcon, extra: 'play' }, { label: 'Calendar', icon: CalendarIcon, active: true }] },
  { title: 'Analyze', items: [{ label: 'Reports', icon: BarChartIcon }] },
  { title: 'Plan', items: [{ label: 'Projects', icon: LayersIcon }, { label: 'Clients', icon: PersonIcon }, { label: 'Tasks', icon: CheckboxIcon }] },
  { title: 'Bill', items: [{ label: 'Invoices', icon: FileTextIcon }, { label: 'Billable rates', icon: CardStackIcon }] },
]

type Props = { collapsed: boolean; onToggle: () => void }

export function Sidebar({ collapsed, onToggle }: Props) {
  const tip = (label: string, node: ReactElement) =>
    collapsed ? <Tooltip key={label} content={label} side="right">{node}</Tooltip> : node

  return (
    <nav className="sidebar" aria-label="Main">
      <Flex align="center" justify="between" className="side-head">
        {!collapsed && (
          <Flex align="center" gap="1" className="workspace">
            <Text size="2" weight="bold" truncate>My workspace</Text>
            <CaretDownIcon aria-hidden />
          </Flex>
        )}
        <Tooltip content={collapsed ? 'Expand menu' : 'Collapse menu'} side="right">
          <IconButton size="1" variant="ghost" color="gray" aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} onClick={onToggle}>
            <ViewVerticalIcon />
          </IconButton>
        </Tooltip>
      </Flex>

      {tip('Ask AI', (
        <div className="side-ai" aria-disabled>
          <MagicWandIcon aria-hidden />
          {!collapsed && <><span>Ask AI…</span><kbd>⌘K</kbd></>}
        </div>
      ))}

      <div className="side-scroll">
        {SECTIONS.map((s, i) => (
          <div key={i} className="side-section">
            {s.title && !collapsed && (
              <Flex align="center" gap="1" className="side-title"><span>{s.title}</span><CaretDownIcon aria-hidden /></Flex>
            )}
            {s.title && collapsed && <div className="side-rule" aria-hidden />}
            {s.items.map(({ label, icon: Icon, active, extra }) =>
              tip(label, (
                <div key={label} className={active ? 'nav-item active' : 'nav-item'} aria-current={active ? 'page' : undefined}>
                  <Icon aria-hidden />
                  <span>{label}</span>
                  {extra === 'play' && !collapsed && <PlayIcon className="nav-extra" aria-hidden />}
                </div>
              )),
            )}
          </div>
        ))}
      </div>

      <div className="side-foot">
        {!collapsed && <Text size="1" color="gray" className="nav-note">Only Calendar works in this prototype.</Text>}
        {tip('Settings', <div className="nav-item"><GearIcon aria-hidden /><span>Settings</span></div>)}
        <Flex align="center" gap="2" className="side-user">
          <span className="avatar" aria-hidden>YO</span>
          {!collapsed && (
            <>
              <Flex direction="column" className="side-user-name">
                <Text size="2" weight="medium">You</Text>
                <Flex align="center" gap="1"><Badge size="1" variant="soft">Free trial</Badge></Flex>
              </Flex>
              <BellIcon aria-label="Notifications" />
            </>
          )}
        </Flex>
      </div>
    </nav>
  )
}
