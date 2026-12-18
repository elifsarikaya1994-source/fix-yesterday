import { useEffect, useRef } from 'react'
import { Button, Flex } from '@radix-ui/themes'
import { dayLabel } from '../model'

const ROW = 34
type Item = { key: number; label: string }

// One scrolling column that snaps; the row in the middle is the chosen one
function Column({ items, index, onIndex, label, wide }: { items: Item[]; index: number; onIndex: (i: number) => void; label: string; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<number>(0)
  const target = useRef<number | null>(null) // set while the code, not the person, is scrolling
  const first = useRef(true)
  useEffect(() => {
    const el = ref.current
    if (!el || Math.round(el.scrollTop / ROW) === index) return
    target.current = index * ROW
    el.scrollTo({ top: index * ROW, behavior: first.current ? 'auto' : 'smooth' })
    first.current = false
  }, [index])
  const onScroll = () => {
    const el = ref.current
    if (target.current !== null && el) {
      if (Math.abs(el.scrollTop - target.current) < 2) target.current = null
      return
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const i = Math.max(0, Math.min(items.length - 1, Math.round((ref.current?.scrollTop ?? 0) / ROW)))
      if (i !== index) onIndex(i)
    }, 120)
  }
  return (
    <div ref={ref} className={wide ? 'wheel-col wide' : 'wheel-col'} onScroll={onScroll} role="listbox" aria-label={label} tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); onIndex(Math.min(items.length - 1, index + 1)) }
        if (e.key === 'ArrowUp') { e.preventDefault(); onIndex(Math.max(0, index - 1)) }
      }}>
      {items.map((it, i) => (
        <div key={it.key} role="option" aria-selected={i === index} className={i === index ? 'wheel-item on' : 'wheel-item'} onClick={() => onIndex(i)}>{it.label}</div>
      ))}
    </div>
  )
}

type Props = { value: number; min: number; max: number; now: number; onChange: (v: number) => void }

// Day · hour · minute wheels, as in the phone app, plus quick nudges
export function Wheel({ value, min, max, now, onChange }: Props) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v)))
  const firstDay = Math.floor(min / 1440)
  const days: Item[] = Array.from({ length: Math.floor(max / 1440) - firstDay + 1 }, (_, i) => ({ key: firstDay + i, label: dayLabel((firstDay + i) * 1440, now) }))
  const hours: Item[] = Array.from({ length: 24 }, (_, h) => ({ key: h, label: String(h).padStart(2, '0') }))
  const mins: Item[] = Array.from({ length: 60 }, (_, m) => ({ key: m, label: String(m).padStart(2, '0') }))
  const v = Math.floor(value)
  const day = Math.floor(v / 1440)
  const h = Math.floor((v % 1440) / 60)
  const m = v % 60
  const set = (d: number, hh: number, mm: number) => onChange(clamp(d * 1440 + hh * 60 + mm))

  return (
    <div className="wheel">
      <div className="wheel-cols">
        <span className="wheel-band" aria-hidden />
        <Column wide label="Day" items={days} index={day - firstDay} onIndex={(i) => set(firstDay + i, h, m)} />
        <Column label="Hour" items={hours} index={h} onIndex={(i) => set(day, i, m)} />
        <Column label="Minute" items={mins} index={m} onIndex={(i) => set(day, h, i)} />
      </div>
      <Flex gap="2" mt="2">
        {[-15, -5, 5, 15].map((n) => (
          <Button key={n} size="1" variant="soft" color="gray" className="wheel-nudge" onClick={() => onChange(clamp(v + n))}>{n > 0 ? `+${n}` : `−${-n}`} min</Button>
        ))}
      </Flex>
    </div>
  )
}
