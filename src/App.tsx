import { useEffect, useRef, useState } from 'react'
import { Button, Flex, SegmentedControl, Text } from '@radix-ui/themes'
import { DesktopIcon, MobileIcon, ResetIcon } from '@radix-ui/react-icons'
import { EMPTY, ISSUE_ORDER, NOW, derivePlans, describeFix, phoneLog } from './model'
import type { Done, Fixes, Fresh, IssueId, LogEdit, PlanEdit, PlanEdits } from './model'
import { EditLog, PhoneLogs } from './phoneLogs'
import { WebApp } from './components/WebApp'
import { Phone } from './components/Phone'
import { Start } from './components/Start'
import { TagsContext } from './tags'

const SYNC_DELAY = 1200

function changes(before: Fixes, after: Fixes) {
  const out: string[] = []
  for (const id of ISSUE_ORDER) {
    if (before[id] === after[id]) continue
    if (after[id] === null) out.push(`Undid "${describeFix(id, before)}"`)
    else out.push(describeFix(id, after))
  }
  return out.join(' · ')
}

type Device = 'web' | 'phone'

export default function App() {
  const [device, setDevice] = useState<Device | null>(null)
  const [fixes, setFixes] = useState<Fixes>(EMPTY)
  const [phoneFixes, setPhoneFixes] = useState<Fixes>(EMPTY)
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')
  const [synced, setSynced] = useState(false)
  const [remind, setRemind] = useState(false)
  const [tags, setTags] = useState<string[]>([])
  const [planEdits, setPlanEdits] = useState<PlanEdits>({})
  // Timers on the phone this morning: kept here so the web shows them as well
  const [fresh, setFresh] = useState<Fresh | null>(null)
  const [today, setToday] = useState<Done[]>([])
  // Fixes made on the phone, so the web can say where they came from
  const [fromPhone, setFromPhone] = useState<IssueId[]>([])
  const [phoneNote, setPhoneNote] = useState('')
  const notPhone = (id: IssueId) => setFromPhone((s) => s.filter((x) => x !== id))
  const editPlan = (id: string, e: PlanEdit) => setPlanEdits((m) => ({ ...m, [id]: { ...m[id], ...e } }))
  const toggleTag = (t: string) => setTags((ts) => (ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t]))
  const [seconds, setSeconds] = useState(0)
  const phoneRef = useRef(phoneFixes)
  const quietSync = useRef(false)

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (fixes === phoneRef.current) {
      setSyncing(false)
      return
    }
    setSyncing(true)
    setSynced(false)
    const t = setTimeout(() => {
      const msg = changes(phoneRef.current, fixes)
      phoneRef.current = fixes
      setPhoneFixes(fixes)
      setSyncing(false)
      if (quietSync.current) {
        quietSync.current = false
        setNotice('')
      } else if (msg) {
        setNotice(msg)
        setSynced(true)
      }
    }, SYNC_DELAY)
    return () => clearTimeout(t)
  }, [fixes])

  const now = NOW + seconds / 60
  const phoneLogs = {
    logs: [
      ...today.map((t, i) => phoneLog(`ph${i}`, t.start, t.end, t.project, undefined, t.linked)),
      ...(fresh ? [phoneLog('fresh', fresh.start, null, fresh.project, fresh.task, fresh.linked)] : []),
    ],
    linkedPlan: fresh?.linkedId ?? null,
  }

  const apply = (id: IssueId, fix: Fixes[IssueId]) => { notPhone(id); setFixes((f) => ({ ...f, [id]: fix })) }
  const editLog = (id: string, e: LogEdit) => setFixes((f) => ({ ...f, edits: { ...f.edits, [id]: e } }))
  const undo = (id: IssueId) => { notPhone(id); setFixes((f) => ({ ...f, [id]: null })) }
  // The panel sends what each card currently shows, so Apply all respects choices made there
  const applyAll = (target: Fixes) => setFixes(target)
  const reset = () => {
    phoneRef.current = EMPTY
    setPhoneFixes(EMPTY)
    setSyncing(false)
    setFixes(EMPTY)
    setRemind(false)
    setTags([])
    setPlanEdits({})
    setFresh(null)
    setToday([])
    setFromPhone([])
    setPhoneNote('')
    setNotice('')
    setSynced(false)
    setDevice(null)
  }

  return (
    <TagsContext.Provider value={{ tags, toggle: toggleTag }}>
    <PhoneLogs.Provider value={phoneLogs}>
    <EditLog.Provider value={editLog}>
    <div className="shell">
      <header className="topbar">
        <Flex align="center" gap="3" className="topbar-left">
          <Text size="2" weight="bold">Fix yesterday</Text>
          <Text size="1" color="gray" className="hide-sm">Prototype · fake data · Friday 09:12, the morning after</Text>
        </Flex>
        {device ? (
          <SegmentedControl.Root value={device} onValueChange={(v) => setDevice(v as Device)} size="2">
            <SegmentedControl.Item value="web">
              <Flex align="center" gap="1"><DesktopIcon aria-hidden /> Web</Flex>
            </SegmentedControl.Item>
            <SegmentedControl.Item value="phone">
              <Flex align="center" gap="1"><MobileIcon aria-hidden /> Phone</Flex>
            </SegmentedControl.Item>
          </SegmentedControl.Root>
        ) : <span />}
        {device ? (
          <Flex justify="end" className="topbar-right">
            <Button variant="soft" color="gray" size="2" onClick={reset}>
              <ResetIcon /> Start over
            </Button>
          </Flex>
        ) : <span />}
      </header>

      {device === null ? (
        <Start onPick={setDevice} />
      ) : device === 'web' ? (
        <WebApp
          fixes={fixes}
          now={now}
          remind={remind}
          onRemind={setRemind}
          onApply={apply}
          onUndo={undo}
          onApplyAll={applyAll}
          syncing={syncing}
          synced={synced}
          plans={derivePlans(fixes, planEdits)}
          planEdits={planEdits}
          onPlanEdit={editPlan}
          fromPhone={fromPhone}
          phoneNote={phoneNote}
          onPhoneNoteClose={() => setPhoneNote('')}
        />
      ) : (
        <main className="phone-stage">
          <Phone
            fixes={phoneFixes}
            now={now}
            syncing={syncing}
            notice={notice}
            remind={remind}
            onRemind={setRemind}
            fresh={fresh}
            setFresh={setFresh}
            today={today}
            setToday={setToday}
            onUndo={(id) => {
              const next = { ...fixes, [id]: null }
              notPhone(id)
              setPhoneNote(`Undid "${describeFix(id, fixes)}"`)
              phoneRef.current = next
              setPhoneFixes(next)
              setFixes(next)
            }}
            onApply={(id, fix) => {
              // Made on the phone: shows there at once, nothing to sync back
              const next = { ...fixes, [id]: fix }
              setFromPhone((s) => [...s.filter((x) => x !== id), id])
              setPhoneNote(describeFix(id, next))
              phoneRef.current = next
              setPhoneFixes(next)
              setFixes(next)
            }}
          />
        </main>
      )}
    </div>
    </EditLog.Provider>
    </PhoneLogs.Provider>
    </TagsContext.Provider>
  )
}
