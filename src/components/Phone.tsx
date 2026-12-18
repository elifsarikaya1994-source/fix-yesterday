import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { Badge, Box, Button, Callout, Flex, IconButton, SegmentedControl, Text } from '@radix-ui/themes'
import {
  BarChartIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  Cross2Icon,
  DesktopIcon,
  ExclamationTriangleIcon,
  GearIcon,
  Link2Icon,
  ListBulletIcon,
  MobileIcon,
  PlayIcon,
  PlusIcon,
  UpdateIcon,
} from '@radix-ui/react-icons'
import { ProjectPicker } from './ProjectPicker'
import { ProjectChip } from './ProjectChip'
import { TagsField } from './EntryFields'
import { IssueFix } from './IssueFix'
import { Wheel } from './Wheel'
import { CLIENT, PLANS, dayLabel, fixFor, logLabel, PROJECTS, projectLabel, allFixed, clock, deriveLogs, dur, duration, isOpen, openCount, when } from '../model'
import type { Done, Fixes, Fresh, IssueId } from '../model'
import { Summary } from './Summary'

type Props = {
  fixes: Fixes
  now: number
  syncing: boolean
  notice: string
  remind: boolean
  onRemind: (v: boolean) => void
  onApply: (id: IssueId, fix: Fixes[IssueId]) => void
  onUndo: (id: IssueId) => void
  // Kept by the app, so the web sees them and they survive switching devices
  fresh: Fresh | null
  setFresh: Dispatch<SetStateAction<Fresh | null>>
  today: Done[]
  setToday: Dispatch<SetStateAction<Done[]>>
}


const TABS = [
  { label: 'Timer', icon: ClockIcon },
  { label: 'Calendar', icon: CalendarIcon },
  { label: 'Tasks', icon: ListBulletIcon },
  { label: 'Reports', icon: BarChartIcon },
]
const PLAN_END_YESTERDAY = 17 * 60
const LOOKAHEAD = 5 * 60

// "1m 54s", "16h 42m"
function short(min: number, withSeconds = false) {
  const s = Math.max(0, Math.floor(min * 60))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h) return withSeconds ? `${h}h ${m}m ${s % 60}s` : `${h}h ${m}m`
  return `${m}m ${s % 60}s`
}


const ProjectLine = ({ label }: { label: string | null }) => {
  const p = PROJECTS.find((x) => projectLabel(x) === label)
  return p ? (
    <Text size="2" style={{ color: p.color }}><span className="ph-folder" aria-hidden />{p.name} <Text color="gray">· {p.client ?? 'No client'}</Text></Text>
  ) : (
    <Text size="2" color="gray"><span className="ph-folder none" aria-hidden />No project</Text>
  )
}

export function Phone({ fixes, now, syncing, notice, remind, onRemind, onApply, onUndo, fresh, setFresh, today, setToday }: Props) {
  const logs = deriveLogs(fixes)
  const overnight = logs.find((l) => l.end === null)
  const done = allFixed(fixes)
  const [sheet, setSheet] = useState<'overnight' | 'fresh' | null>(null)
  // What the Stop button at the bottom of the sheet will do: the time chosen on the wheels
  const [stopDraft, setStopDraft] = useState<Fixes['timer']>(null)
  // A yesterday card opened in its own sheet
  const [logSheet, setLogSheet] = useState<string | null>(null)
  const [picker, setPicker] = useState(false)
  const [editStart, setEditStart] = useState(false)
  const [billable, setBillable] = useState(true)
  // Warnings the person closed; they come back if something changes
  const [closed, setClosed] = useState<string[]>([])
  const close = (key: string) => setClosed((c) => [...c, key])
  const isClosed = (key: string) => closed.includes(key)

  const upcoming = PLANS.find((p) => p.end > now && p.start <= now + LOOKAHEAD)
  const yesterday = logs.filter((l) => l.end !== null).sort((a, b) => b.start - a.start)
  const yesterdayTotal = logs.reduce((s, l) => s + Math.min(duration(l, now), (l.end ?? 1440) - l.start), 0)
  const todayTotal = today.reduce((s, t) => s + t.end - t.start, 0) + (overnight ? now - 1440 : 0) + (fresh ? now - fresh.start : 0)

  const startTimer = () => {
    setFresh({ start: now, project: null, linked: null, created: false, dismissed: false })
    setBillable(false)
    setSheet('fresh')
  }
  const stopFresh = () => {
    if (!fresh) return
    setToday((t) => [{ start: fresh.start, end: now, project: fresh.project, linked: fresh.linked }, ...t])
    setFresh(null)
    setSheet(null)
  }
  const fixOvernight = (fix: Fixes['timer']) => {
    onApply('timer', fix)
    setSheet(null)
  }

  const running = sheet === 'fresh' ? fresh : sheet === 'overnight' ? overnight : null
  const runStart = sheet === 'fresh' ? fresh?.start ?? now : overnight?.start ?? now
  const hasProject = sheet === 'overnight' ? !overnight?.noProject : !!fresh?.project
  const stopAt = (f: NonNullable<Fixes['timer']>) => when(f.kind === 'custom' ? f.end : PLAN_END_YESTERDAY, now)
  const assign = () => onApply('project', { kind: 'plan' })
  const pickForTimer = (label: string, task?: string) => onApply('project', fixFor(label, task))
  // The latest stop on any log: today's, or yesterday's last one
  // Only today's stops: yesterday's last stop would bring back the overnight run
  const ends = today.map((t) => t.end)
  const lastStop = ends.length ? Math.max(...ends) : null
  const openLog = logSheet ? logs.find((l) => l.id === logSheet && l.end !== null) : undefined
  const logIssue: IssueId | null = !openLog ? null
    : isOpen('overlap', fixes) && (openLog.id === 'a' || openLog.id === 'b') ? 'overlap'
    : openLog.id === 't' && isOpen('project', fixes) ? 'project' : null
  const currentTask = sheet === 'overnight' ? overnight?.task : fresh?.task
  const currentLabel = sheet === 'overnight' ? (overnight ? logLabel(overnight) : null) : fresh?.project ?? null

  return (
    <div className="phone" role="region" aria-label="Phone app">
      <div className="phone-screen">
        <Flex justify="between" align="center" className="phone-status">
          <Text size="1" weight="bold">09:12</Text>
          <Flex align="center" gap="1">
            <UpdateIcon className={syncing ? 'spin' : ''} width={12} height={12} aria-hidden />
            <Text size="1" color="gray">{syncing ? 'Syncing…' : 'Up to date'}</Text>
          </Flex>
        </Flex>

        <div className="ph-head">
          <Flex justify="between" align="end">
            <Box>
              <Text as="div" size="1" color="gray">My organization</Text>
              <Flex align="center" gap="1"><Text size="5" weight="bold">Workspace</Text><ChevronDownIcon aria-hidden /></Flex>
            </Box>
            <Flex gap="3" className="ph-head-icons">
              <PlusIcon width={20} height={20} aria-label="Add time log" />
              <GearIcon width={20} height={20} aria-label="Settings" />
            </Flex>
          </Flex>
          <SegmentedControl.Root value="list" size="1" className="ph-seg" aria-label="Timer view">
            <SegmentedControl.Item value="list">List</SegmentedControl.Item>
            <SegmentedControl.Item value="pomodoro">Pomodoro</SegmentedControl.Item>
          </SegmentedControl.Root>
        </div>

        <div className="phone-body">
          {notice && !isClosed(notice) && (
            <Callout.Root size="1" color="grass" mb="2" role="status" className="ph-callout">
              <Callout.Icon><DesktopIcon /></Callout.Icon>
              <Callout.Text size="1">Updated on the web: {notice}</Callout.Text>
              <IconButton size="1" variant="ghost" color="grass" className="callout-x" aria-label="Close" onClick={() => close(notice)}><Cross2Icon /></IconButton>
            </Callout.Root>
          )}
          {overnight && !isClosed('overnight') && (
            <Callout.Root size="1" color="amber" mb="2" className="ph-callout">
              <Callout.Icon><ExclamationTriangleIcon /></Callout.Icon>
              <Callout.Text size="1"><Text weight="bold">Timer still running</Text> · since {when(990, now)}</Callout.Text>
              <Button size="1" color="amber" onClick={() => setSheet('overnight')}>Review</Button>
              <IconButton size="1" variant="ghost" color="amber" className="callout-x" aria-label="Close" onClick={() => close('overnight')}><Cross2Icon /></IconButton>
            </Callout.Root>
          )}

          {!overnight && !done && (!notice || isClosed(notice)) && !isClosed(`open-${openCount(fixes)}`) && (
            <Callout.Root size="1" color="amber" mb="2" className="ph-callout">
              <Callout.Icon><ExclamationTriangleIcon /></Callout.Icon>
              <Callout.Text size="1">{openCount(fixes) === 1 ? '1 thing' : `${openCount(fixes)} things`} in yesterday still need a look. They'll be waiting on the web, on your computer.</Callout.Text>
              <IconButton size="1" variant="ghost" color="amber" className="callout-x" aria-label="Close" onClick={() => close(`open-${openCount(fixes)}`)}><Cross2Icon /></IconButton>
            </Callout.Root>
          )}

          {(today.length > 0 || overnight || fresh) && (
            <>
              <Flex justify="between" className="ph-group"><Text weight="bold">Today</Text><Text weight="bold" size="2">{short(todayTotal)}</Text></Flex>
              {today.map((t, i) => (
                <div key={i} className="ph-card">
                  <Box>
                    <Text as="div" size="2" color="gray">+ Add description</Text>
                    <ProjectLine label={t.project} />
                    {t.linked && <Flex align="center" gap="1"><Link2Icon aria-hidden /><Text size="1" color="gray">Linked to plan {t.linked}</Text></Flex>}
                  </Box>
                  <Flex direction="column" align="end" justify="between"><Text size="2" weight="medium">{short(t.end - t.start)}</Text><PlayIcon aria-label="Continue" /></Flex>
                </div>
              ))}
              {overnight && <Text as="p" size="1" color="gray" className="ph-carry">Includes the timer still running from yesterday.</Text>}
            </>
          )}

          <Flex justify="between" className="ph-group"><Text weight="bold">Yesterday</Text><Text weight="bold" size="2" color={done ? undefined : 'amber'}>{dur(yesterdayTotal)}</Text></Flex>
          {yesterday.map((l) => {
            const overlapping = !fixes.overlap && (l.id === 'a' || l.id === 'b')
            return (
              <div key={l.id} className={overlapping || (l.id === 't' && isOpen('project', fixes)) ? 'ph-card issue tappable' : 'ph-card tappable'} role="button" tabIndex={0} aria-label={`Open time log ${clock(l.start)}–${clock(l.end!)}`} onClick={() => setLogSheet(l.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setLogSheet(l.id)}>
                <Box>
                  <Text as="div" size="2" color="gray">+ Add description</Text>
                  <ProjectLine label={logLabel(l)} />
                  <Flex align="center" gap="1" wrap="wrap" mt="1">
                    {l.source === 'web' ? <DesktopIcon width={11} aria-hidden /> : <MobileIcon width={11} aria-hidden />}
                    <Text size="1" color="gray">{clock(l.start)}–{clock(l.end!)} · {l.source === 'web' ? 'Web' : 'iPhone'}</Text>
                    {l.note && <Badge size="1" color="grass" variant="soft">{l.note}</Badge>}
                    {overlapping && <Badge size="1" color="amber"><ExclamationTriangleIcon aria-hidden /> Overlaps</Badge>}
                  </Flex>
                  {l.id === 't' && isOpen('project', fixes) && (
                    <Button size="1" color="amber" mt="2" onClick={(e) => { e.stopPropagation(); assign() }}>Assign to {CLIENT} (from plan)</Button>
                  )}
                </Box>
                <Flex direction="column" align="end" justify="between"><Text size="2" weight="medium">{dur(duration(l, now))}</Text><PlayIcon aria-label="Continue" /></Flex>
              </div>
            )
          })}

          {done && (
            <Box mt="3">
              <Summary fixes={fixes} now={now} remind={remind} onRemind={onRemind} compact />
            </Box>
          )}
        </div>

        {/* Bottom timer bar, as in the phone app */}
        {overnight || fresh ? (
          <div className="ph-bar">
            <span className="ph-handle" aria-hidden />
            <Flex align="center" justify="between" gap="3">
              <button className="ph-bar-open" onClick={() => setSheet(fresh ? 'fresh' : 'overnight')} aria-label="Open the running timer">
                <Text as="div" size="5" weight="bold" className="mono">{short(now - (fresh ? fresh.start : overnight!.start))}</Text>
                <Text as="div" size="2" color="gray">+ Add description</Text>
                <ProjectLine label={fresh ? fresh.project : logLabel(overnight!)} />
              </button>
              {/* A fresh timer stops now; the overnight one needs a stop time first, so it opens the sheet */}
              <button className="stop-btn small" aria-label="Stop timer" onClick={() => (fresh ? stopFresh() : setSheet('overnight'))}><span /></button>
            </Flex>
          </div>
        ) : (
          <div className="ph-bar">
            <span className="ph-handle" aria-hidden />
            <Flex align="center" gap="3">
              <div className="ph-input">What are you working on?</div>
              <IconButton size="4" radius="full" className="play-btn" aria-label="Start timer" onClick={startTimer}><PlayIcon width={22} height={22} /></IconButton>
            </Flex>
          </div>
        )}

        <nav className="phone-tabs" aria-label="Phone tabs">
          {TABS.map(({ label, icon: Icon }, i) => (
            <div key={label} className={i === 0 ? 'tab active' : 'tab'} aria-current={i === 0 ? 'page' : undefined}>
              <Icon aria-hidden />
              <span>{i === 0 && (overnight || fresh) ? short(now - (fresh ? fresh.start : overnight!.start)) : label}</span>
            </div>
          ))}
        </nav>

        {/* Edit time log sheet: the timer counts here while the person adds the project */}
        {sheet && running && (
          <div className="ph-sheet-wrap">
            <div className="ph-sheet" role="dialog" aria-label="Edit time log">
              <span className="ph-handle" aria-hidden />
              <Flex align="center" justify="between">
                <IconButton size="3" radius="full" variant="soft" color="gray" aria-label="Close" onClick={() => { setSheet(null); setPicker(false) }}><Cross2Icon /></IconButton>
                <Text size="2" weight="bold" className="caps">Edit time log</Text>
                {sheet === 'fresh' ? <IconButton size="3" radius="full" aria-label="Save" onClick={() => { setSheet(null); setPicker(false) }}><CheckIcon /></IconButton> : <span className="ph-head-gap" aria-hidden />}
              </Flex>

              <Text as="div" size="7" weight="bold" mt="2" className="mono">{short(now - runStart, true)}</Text>
              <Text as="div" size="3" color="gray">What are you working on?</Text>

              <Flex gap="2" wrap="wrap" mt="3">
                {currentLabel ? (
                  <ProjectChip label={currentLabel} task={currentTask} onClick={() => setPicker((v) => !v)}
                    onRemove={() => (sheet === 'fresh' ? setFresh((f) => f && { ...f, project: null, task: undefined, linked: null }) : onUndo('project'))} />
                ) : (
                  <button className="chip dashed" onClick={() => setPicker((v) => !v)}>+ Project or task</button>
                )}
                {sheet === 'overnight' ? <TagsField /> : <span className="chip dashed"># Add tags</span>}
                {sheet === 'overnight' ? (
                  <span className={hasProject ? 'chip' : 'chip outline'}>$ {hasProject ? 'Billable' : 'Make billable'}</span>
                ) : (
                  <button className={billable ? 'chip' : 'chip outline'} onClick={() => setBillable((b) => !b)}>$ {billable ? 'Billable' : 'Make billable'}</button>
                )}
              </Flex>
              {picker && (
                <ProjectPicker at={runStart} now={now} onPick={(label, task) => { if (sheet === 'overnight') pickForTimer(label, task); else setFresh((f) => f && { ...f, project: label, task }); setPicker(false) }} />
              )}

              {/* Plan link: ask, never assign silently */}
              {sheet === 'fresh' && fresh && (
                <div className="ph-plan">
                  {fresh.linked ? (
                    <Flex align="center" justify="between" gap="2">
                      <Flex align="center" gap="2"><Link2Icon aria-hidden /><Text size="2">Linked to plan {fresh.linked}</Text></Flex>
                      <Button size="1" variant="ghost" onClick={() => setFresh({ ...fresh, linked: null, linkedId: null })}>Unlink</Button>
                    </Flex>
                  ) : fresh.created ? (
                    <Flex align="center" justify="between" gap="2">
                      <Flex align="center" gap="2"><CalendarIcon aria-hidden /><Text size="2">Plan created from this timer · {when(fresh.start, now)}</Text></Flex>
                      <Button size="1" variant="ghost" onClick={() => setFresh({ ...fresh, created: false })}>Undo</Button>
                    </Flex>
                  ) : upcoming && !fresh.dismissed ? (
                    <Flex direction="column" gap="2">
                      <span className="info-line"><CalendarIcon aria-hidden /><Text size="2">Plan · {clock(upcoming.start)}–{clock(upcoming.end)} · {upcoming.label}</Text></span>
                      <Text size="2" weight="medium">Link this timer to it?</Text>
                      <Flex gap="2">
                        <Button size="2" onClick={() => setFresh({ ...fresh, linked: `${clock(upcoming.start)}–${clock(upcoming.end)}`, project: upcoming.label, linkedId: upcoming.id })}><Link2Icon aria-hidden /> Link to plan</Button>
                        <Button size="2" variant="soft" color="gray" onClick={() => setFresh({ ...fresh, dismissed: true })}>Not this one</Button>
                      </Flex>
                    </Flex>
                  ) : (
                    <Flex direction="column" gap="2">
                      <Text size="2" color="gray">No plan in the next 5 hours.</Text>
                      <Button size="2" variant="soft" onClick={() => setFresh({ ...fresh, created: true })}><PlusIcon aria-hidden /> Create a plan from this timer</Button>
                    </Flex>
                  )}
                </div>
              )}

              {/* The overnight timer: its plan ended long ago */}
              {sheet === 'overnight' && (
                <div className="ph-plan warn">
                  <span className="info-line"><CalendarIcon aria-hidden /><Text size="2" weight="medium">Plan · {clock(PLANS[1].start)}–{clock(PLANS[1].end)} · {PLANS[1].label}</Text></span>
                  <span className="info-line"><MobileIcon aria-hidden /><Text size="2">Started on iPhone · {when(990, now)}{overnight?.noProject ? ' · No project' : ''}</Text></span>
                  <span className="info-line"><ExclamationTriangleIcon aria-hidden /><Text size="2">Plan ended {when(PLAN_END_YESTERDAY, now)}, timer still running</Text></span>
                  <IssueFix id="timer" fixes={fixes} noTags wheel hideApply onDraft={(d) => setStopDraft(d && d !== 'skip' ? (d as Fixes['timer']) : null)} onApply={(id, fix) => { onApply(id, fix); setSheet(null) }} onUndo={onUndo} />
                </div>
              )}

              <Flex align="center" gap="2" mt="3"><ClockIcon aria-hidden /><Text size="2" weight="medium">Edit start time</Text></Flex>
              <div className="ph-timepanel">
                <Flex align="center" gap="3">
                  {sheet === 'fresh' ? (
                    <button className={editStart ? 'ph-time on' : 'ph-time'} aria-expanded={editStart} onClick={() => setEditStart((v) => !v)}>
                      <span>{dayLabel(runStart, now)}</span><span>{clock(runStart)}</span>
                    </button>
                  ) : (
                    <span className="ph-time static"><span>{dayLabel(runStart, now)}</span><span>{clock(runStart)}</span></span>
                  )}
                  <Text>→</Text><Text size="3">now</Text>
                </Flex>
                {sheet === 'fresh' && fresh && lastStop !== null && (
                  <button className="link-caps" onClick={() => setFresh({ ...fresh, start: lastStop })}>Set to last stop time</button>
                )}
                {sheet === 'fresh' && fresh && editStart && (
                  <Wheel value={fresh.start} min={Math.floor(now / 1440) * 1440 - 6 * 1440} max={now} now={now} onChange={(v) => setFresh({ ...fresh, start: v })} />
                )}
                {sheet === 'overnight' && <Text as="p" size="1" color="gray" mt="2">To change when it stopped, use "Stop at" above.</Text>}
              </div>

              <div className="ph-ring" aria-hidden>
                <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" className="ring-bg" /><circle cx="50" cy="50" r="44" className="ring-fg" style={{ strokeDashoffset: 276 * (1 - (((now - runStart) % 60) / 60)) }} /></svg>
                <span className="ring-time mono">{short(now - runStart, true)}</span>
              </div>

              {sheet === 'overnight' ? (
                <Flex direction="column" align="center" gap="2">
                  <button className="stop-btn" aria-label={stopDraft ? `Stop timer at ${stopAt(stopDraft)}` : 'Stop timer'} disabled={!stopDraft} onClick={() => stopDraft && fixOvernight(stopDraft)}><span /></button>
                  <Text size="2" weight="medium">{stopDraft ? `Stop at ${stopAt(stopDraft)}` : 'Pick a valid stop time'}</Text>
                </Flex>
              ) : (
                <Flex direction="column" align="center" gap="2">
                  <button className="stop-btn" aria-label="Stop timer" onClick={stopFresh}><span /></button>
                  <Text size="2" weight="medium">Stop now</Text>
                </Flex>
              )}
            </div>
          </div>
        )}
        {/* A yesterday log in its own sheet: what it is, and its fix if it has one */}
        {openLog && (
          <div className="ph-sheet-wrap" onClick={(e) => e.target === e.currentTarget && setLogSheet(null)}>
            <div className="ph-sheet" role="dialog" aria-label="Time log">
              <span className="ph-handle" aria-hidden />
              <Flex align="center" justify="between">
                <IconButton size="3" radius="full" variant="soft" color="gray" aria-label="Close" onClick={() => setLogSheet(null)}><Cross2Icon /></IconButton>
                <Text size="2" weight="bold" className="caps">Time log</Text>
                <span className="ph-head-gap" aria-hidden />
              </Flex>
              <Text as="div" size="7" weight="bold" mt="2" className="mono">{dur(duration(openLog, now))}</Text>
              <Text as="div" size="3" color="gray">{openLog.desc ?? 'No description'}</Text>
              <Flex direction="column" gap="1" mt="3">
                <ProjectLine label={logLabel(openLog)} />
                <span className="info-line">{openLog.source === 'web' ? <DesktopIcon aria-hidden /> : <MobileIcon aria-hidden />}<Text size="2">{dayLabel(openLog.start, now)} · {clock(openLog.start)}–{clock(openLog.end!)} · {openLog.source === 'web' ? 'Web' : 'iPhone'}</Text></span>
              </Flex>
              {logIssue ? (
                <div className="ph-plan warn">
                  <span className="info-line"><ExclamationTriangleIcon aria-hidden /><Text size="2" weight="medium">{logIssue === 'overlap' ? 'Overlaps the other log 13:50–14:10' : 'No project yet'}</Text></span>
                  <IssueFix id={logIssue} fixes={fixes} noTags onApply={(id, fix) => { onApply(id, fix); setLogSheet(null) }} onUndo={onUndo} />
                </div>
              ) : (
                <Text as="p" size="1" color="gray" mt="3">Nothing to fix here.</Text>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
