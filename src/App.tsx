import { useEffect, useRef, useState } from 'react'
import { Badge, Box, Button, Flex, Heading, Text } from '@radix-ui/themes'
import { DesktopIcon, MobileIcon, ResetIcon } from '@radix-ui/react-icons'
import { EMPTY, ISSUE_ORDER, NOW, SUGGESTED, describeFix } from './model'
import type { Fixes, IssueId } from './model'
import { Calendar } from './components/Calendar'
import { FixPanel } from './components/FixPanel'
import { Phone } from './components/Phone'

const SYNC_DELAY = 1200

function changes(before: Fixes, after: Fixes) {
  const out: string[] = []
  for (const id of ISSUE_ORDER) {
    if (before[id] === after[id]) continue
    if (after[id] === null) out.push(`undid "${describeFix(id, before).toLowerCase()}"`)
    else out.push(describeFix(id, after).toLowerCase())
  }
  return out.join(' · ')
}

export default function App() {
  const [fixes, setFixes] = useState<Fixes>(EMPTY)
  const [phoneFixes, setPhoneFixes] = useState<Fixes>(EMPTY)
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')
  const [remind, setRemind] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const phoneRef = useRef(phoneFixes)
  const quietSync = useRef(false)

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (fixes === phoneRef.current) return
    setSyncing(true)
    const t = setTimeout(() => {
      const msg = changes(phoneRef.current, fixes)
      phoneRef.current = fixes
      setPhoneFixes(fixes)
      setSyncing(false)
      if (quietSync.current) { quietSync.current = false; setNotice('') }
      else if (msg) setNotice(msg)
    }, SYNC_DELAY)
    return () => clearTimeout(t)
  }, [fixes])

  const now = NOW + seconds / 60

  const apply = (id: IssueId, fix: Fixes[IssueId]) => setFixes((f) => ({ ...f, [id]: fix }))
  const undo = (id: IssueId) => setFixes((f) => ({ ...f, [id]: null }))
  const applyAll = () =>
    setFixes((f) => ({
      timer: f.timer ?? SUGGESTED.timer,
      overlap: f.overlap ?? SUGGESTED.overlap,
      gap: f.gap ?? SUGGESTED.gap,
    }))
  const reset = () => {
    quietSync.current = true
    setFixes(EMPTY)
    setRemind(false)
    setNotice('')
  }

  return (
    <Box className="page">
      <Flex justify="between" align="center" wrap="wrap" gap="3" mb="4">
        <Box>
          <Heading size="5">Fix yesterday</Heading>
          <Text size="2" color="gray">
            Prototype with fake data. It's Friday 09:12. You signed up yesterday and you're opening the web app on your laptop.
          </Text>
        </Box>
        <Button variant="soft" color="gray" onClick={reset}>
          <ResetIcon /> Start over
        </Button>
      </Flex>

      <div className="stage">
        <section className="device web" aria-label="Web app">
          <Flex align="center" gap="2" className="device-label">
            <DesktopIcon /> <Text size="1" weight="medium">Web</Text>
            <Badge size="1" variant="soft" color="gray">Laptop</Badge>
          </Flex>
          <div className="web-body">
            <Calendar fixes={fixes} now={now} onApply={apply} onUndo={undo} />
            <FixPanel
              fixes={fixes}
              now={now}
              remind={remind}
              onRemind={setRemind}
              onApply={apply}
              onUndo={undo}
              onApplyAll={applyAll}
            />
          </div>
        </section>

        <section className="device mobile">
          <Flex align="center" gap="2" className="device-label">
            <MobileIcon /> <Text size="1" weight="medium">Phone</Text>
            <Badge size="1" variant="soft" color="gray">Same account</Badge>
          </Flex>
          <Phone
            fixes={phoneFixes}
            now={now}
            syncing={syncing}
            notice={notice}
            remind={remind}
            onRemind={setRemind}
          />
        </section>
      </div>
    </Box>
  )
}
