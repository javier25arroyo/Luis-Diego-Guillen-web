import { useCallback, useEffect, useRef, useState } from 'react'
import { useTheme } from '../hooks/useTheme'
import type { Tweaks } from '../hooks/useTheme'

const PANEL_STYLE = `
.twk-panel{position:fixed;right:16px;bottom:16px;z-index:2147483646;width:280px;
  max-height:calc(100vh - 32px);display:flex;flex-direction:column;
  background:rgba(250,249,247,.92);color:#29261b;
  -webkit-backdrop-filter:blur(24px) saturate(160%);backdrop-filter:blur(24px) saturate(160%);
  border:.5px solid rgba(255,255,255,.6);border-radius:14px;
  box-shadow:0 1px 0 rgba(255,255,255,.5) inset,0 12px 40px rgba(0,0,0,.18);
  font:11.5px/1.4 ui-sans-serif,system-ui,-apple-system,sans-serif;overflow:hidden}
[data-theme="dark"] .twk-panel{background:rgba(37,35,32,.92);color:#f8f6f1;border-color:rgba(255,255,255,.1)}
.twk-hd{display:flex;align-items:center;justify-content:space-between;padding:10px 8px 10px 14px;cursor:move;user-select:none}
.twk-hd b{font-size:12px;font-weight:600}
.twk-x{appearance:none;border:0;background:transparent;color:rgba(41,38,27,.55);width:22px;height:22px;border-radius:6px;cursor:pointer;font-size:13px;line-height:1}
.twk-x:hover{background:rgba(0,0,0,.06)}
.twk-body{padding:2px 14px 14px;display:flex;flex-direction:column;gap:10px;overflow-y:auto;overflow-x:hidden;min-height:0}
.twk-row{display:flex;flex-direction:column;gap:5px}
.twk-row-h{flex-direction:row;align-items:center;justify-content:space-between;gap:10px}
.twk-lbl{display:flex;justify-content:space-between;align-items:baseline;color:rgba(41,38,27,.72)}
[data-theme="dark"] .twk-lbl{color:rgba(248,246,241,.72)}
.twk-lbl>span:first-child{font-weight:500}
.twk-sect{font-size:10px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:rgba(41,38,27,.45);padding:10px 0 0}
[data-theme="dark"] .twk-sect{color:rgba(248,246,241,.45)}
.twk-sect:first-child{padding-top:0}
.twk-seg{position:relative;display:flex;padding:2px;border-radius:8px;background:rgba(0,0,0,.06);user-select:none}
.twk-seg-thumb{position:absolute;top:2px;bottom:2px;border-radius:6px;background:rgba(255,255,255,.9);box-shadow:0 1px 2px rgba(0,0,0,.12);transition:left .15s,width .15s}
.twk-seg button{appearance:none;position:relative;z-index:1;flex:1;border:0;background:transparent;color:inherit;font:inherit;font-weight:500;min-height:22px;border-radius:6px;cursor:pointer;padding:4px 6px;line-height:1.2}
.twk-field{appearance:none;box-sizing:border-box;width:100%;min-width:0;height:26px;padding:0 8px;border:.5px solid rgba(0,0,0,.1);border-radius:7px;background:rgba(255,255,255,.6);color:inherit;font:inherit;outline:none}
.twk-field:focus{border-color:rgba(0,0,0,.25)}
select.twk-field{padding-right:22px}
.twk-chips{display:flex;gap:6px}
.twk-chip{position:relative;appearance:none;flex:1;min-width:0;height:36px;padding:0;border:0;border-radius:6px;overflow:hidden;cursor:pointer;box-shadow:0 0 0 .5px rgba(0,0,0,.12),0 1px 2px rgba(0,0,0,.06);transition:transform .12s}
.twk-chip:hover{transform:translateY(-1px)}
.twk-chip[data-on="1"]{box-shadow:0 0 0 1.5px rgba(0,0,0,.85),0 2px 6px rgba(0,0,0,.15)}
.twk-trigger{position:fixed;bottom:16px;right:16px;z-index:2147483645;width:36px;height:36px;border-radius:50%;background:var(--ink);color:var(--page);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 12px rgba(0,0,0,.2);transition:transform .15s;font-size:14px}
.twk-trigger:hover{transform:scale(1.08)}
`

interface TweaksPanel {
  children: React.ReactNode
  title?: string
}

export function TweaksPanel({ children, title = 'Tweaks' }: TweaksPanel) {
  const [open, setOpen] = useState(false)
  const dragRef = useRef<HTMLDivElement>(null)
  const offsetRef = useRef({ x: 16, y: 16 })

  const clamp = useCallback(() => {
    const panel = dragRef.current
    if (!panel) return
    const w = panel.offsetWidth, h = panel.offsetHeight
    offsetRef.current = {
      x: Math.min(Math.max(16, window.innerWidth - w - 16), Math.max(16, offsetRef.current.x)),
      y: Math.min(Math.max(16, window.innerHeight - h - 16), Math.max(16, offsetRef.current.y)),
    }
    panel.style.right = offsetRef.current.x + 'px'
    panel.style.bottom = offsetRef.current.y + 'px'
  }, [])

  useEffect(() => { if (open) clamp() }, [open, clamp])

  const onDragStart = (e: React.MouseEvent) => {
    const panel = dragRef.current
    if (!panel) return
    const r = panel.getBoundingClientRect()
    const sx = e.clientX, sy = e.clientY
    const startRight = window.innerWidth - r.right
    const startBottom = window.innerHeight - r.bottom
    const move = (ev: MouseEvent) => {
      offsetRef.current = { x: startRight - (ev.clientX - sx), y: startBottom - (ev.clientY - sy) }
      clamp()
    }
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  return (
    <>
      <style>{PANEL_STYLE}</style>
      {!open && (
        <button className="twk-trigger" onClick={() => setOpen(true)} aria-label="Abrir panel de ajustes">
          ✦
        </button>
      )}
      {open && (
        <div ref={dragRef} className="twk-panel" style={{ right: offsetRef.current.x, bottom: offsetRef.current.y }}>
          <div className="twk-hd" onMouseDown={onDragStart}>
            <b>{title}</b>
            <button className="twk-x" onClick={() => setOpen(false)} aria-label="Cerrar">✕</button>
          </div>
          <div className="twk-body">{children}</div>
        </div>
      )}
    </>
  )
}

/* ---- Control helpers ---- */

interface TweakSectionProps { label: string }
export function TweakSection({ label }: TweakSectionProps) {
  return <div className="twk-sect">{label}</div>
}

interface TweakRadioProps<T extends string> {
  label: string
  value: T
  options: T[]
  onChange: (v: T) => void
}

export function TweakRadio<T extends string>({ label, value, options, onChange }: TweakRadioProps<T>) {
  const n = options.length
  const idx = Math.max(0, options.indexOf(value))
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span></div>
      <div className="twk-seg">
        <div className="twk-seg-thumb" style={{ left: `calc(2px + ${idx} * (100% - 4px) / ${n})`, width: `calc((100% - 4px) / ${n})` }} />
        {options.map((o) => (
          <button key={o} type="button" onClick={() => onChange(o)}>{o}</button>
        ))}
      </div>
    </div>
  )
}

interface TweakSelectProps<T extends string> {
  label: string
  value: T
  options: T[]
  onChange: (v: T) => void
}

export function TweakSelect<T extends string>({ label, value, options, onChange }: TweakSelectProps<T>) {
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span></div>
      <select className="twk-field" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

interface TweakColorProps {
  label: string
  value: string
  options: string[]
  onChange: (v: string) => void
}

export function TweakColor({ label, value, options, onChange }: TweakColorProps) {
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>{label}</span></div>
      <div className="twk-chips">
        {options.map((o) => (
          <button key={o} type="button" className="twk-chip" data-on={o === value ? '1' : '0'}
            style={{ background: o }} onClick={() => onChange(o)} aria-label={o} />
        ))}
      </div>
    </div>
  )
}

/* Convenient hook accessor for App-level theme binding */
export function useTweakBindings() {
  const { tweaks, setTweak } = useTheme()
  return { tweaks, setTweak } as { tweaks: Tweaks; setTweak: <K extends keyof Tweaks>(key: K, value: Tweaks[K]) => void }
}
