'use client'
import { useState, useRef, useEffect, useCallback } from 'react'

const CARD_W = 1254
const CARD_H = 1254

type Cfg = {
  photoX: number; photoY: number; photoD: number
  nameX: number;  nameY: number;  nameW: number; nameH: number
  fontSize: number
}

const DEFAULT: Cfg = {
  photoX: 118,  photoY: 799, photoD: 232,
  nameX:  375, nameY:  793, nameW: 491, nameH: 227,
  fontSize: 100,
}

function Slider({ label, k, cfg, set, min, max }: {
  label: string; k: keyof Cfg; cfg: Cfg
  set: (c: Cfg) => void; min: number; max: number
}) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <label style={{ color: '#c8d0ff', fontSize: 13, fontWeight: 600 }}>{label}</label>
        <input
          type="number"
          value={cfg[k]}
          min={min} max={max}
          onChange={e => set({ ...cfg, [k]: Number(e.target.value) })}
          style={{
            width: 64, padding: '2px 6px', borderRadius: 6,
            border: '1px solid #3a3fff', background: '#0d0d2b',
            color: '#fff', fontSize: 13, textAlign: 'right'
          }}
        />
      </div>
      <input
        type="range" min={min} max={max} value={cfg[k]}
        onChange={e => set({ ...cfg, [k]: Number(e.target.value) })}
        style={{ width: '100%', accentColor: '#6c63ff' }}
      />
    </div>
  )
}

export default function AdminPage() {
  const [cfg, setCfg] = useState<Cfg>(DEFAULT)
  const [photo, setPhoto] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const posterRef = useRef<HTMLImageElement | null>(null)
  const photoRef  = useRef<HTMLImageElement | null>(null)

  // Load configuration from localStorage on mount (client-side only)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ai-foundry-card-config')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          setCfg(prev => ({ ...prev, ...parsed }))
        } catch (e) {
          console.error('Failed to load card config', e)
        }
      }
    }
  }, [])

  // Save configuration to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ai-foundry-card-config', JSON.stringify(cfg))
    }
  }, [cfg])

  useEffect(() => {
    const img = new Image()
    img.src = '/participant_card.jpeg'
    img.onload = () => { posterRef.current = img; redraw(cfg) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const redraw = useCallback((c: Cfg) => {
    const canvas = canvasRef.current
    const poster = posterRef.current
    if (!canvas || !poster) return
    const ctx = canvas.getContext('2d')!

    ctx.drawImage(poster, 0, 0, CARD_W, CARD_H)

    const cx = c.photoX + c.photoD / 2
    const cy = c.photoY + c.photoD / 2
    const r  = c.photoD / 2

    // Draw photo inside circle
    if (photoRef.current) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r - 4, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(photoRef.current, c.photoX + 4, c.photoY + 4, c.photoD - 8, c.photoD - 8)
      ctx.restore()
      // Ring
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = '#1f2dbd'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.restore()
    } else {
      // Placeholder ring
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(100,120,255,0.8)'
      ctx.lineWidth = 3
      ctx.setLineDash([10, 6])
      ctx.stroke()
      ctx.restore()
    }

    // Draw name sample
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let fs = c.fontSize
    ctx.font = `900 ${fs}px 'Arial Black', Arial, sans-serif`
    while (ctx.measureText('YOUR NAME').width > c.nameW - 12 && fs > 24) {
      fs -= 2
      ctx.font = `900 ${fs}px 'Arial Black', Arial, sans-serif`
    }
    ctx.fillStyle = '#1f2dbd'
    ctx.fillText('YOUR NAME', c.nameX + c.nameW / 2, c.nameY + c.nameH / 2, c.nameW - 12)
    ctx.restore()

    // Debug overlays
    // Name box (dashed red)
    ctx.save()
    ctx.strokeStyle = 'rgba(255,60,60,0.85)'
    ctx.lineWidth = 4
    ctx.setLineDash([12, 7])
    ctx.strokeRect(c.nameX, c.nameY, c.nameW, c.nameH)
    ctx.restore()

    // Photo bounding box (dashed yellow)
    ctx.save()
    ctx.strokeStyle = 'rgba(255,220,0,0.85)'
    ctx.lineWidth = 4
    ctx.setLineDash([12, 7])
    ctx.strokeRect(c.photoX, c.photoY, c.photoD, c.photoD)
    ctx.restore()
  }, [])

  useEffect(() => { redraw(cfg) }, [cfg, redraw])

  const uploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const r = new FileReader()
    r.onload = () => {
      const img = new Image()
      img.src = r.result as string
      img.onload = () => { photoRef.current = img; setPhoto(img.src); redraw(cfg) }
    }
    r.readAsDataURL(file)
  }

  const copyValues = () => {
    const code = `// Photo circle\nconst PHOTO_X = ${cfg.photoX}\nconst PHOTO_Y = ${cfg.photoY}\nconst PHOTO_D = ${cfg.photoD}\n\n// Name text area\nconst NAME_X  = ${cfg.nameX}\nconst NAME_Y  = ${cfg.nameY}\nconst NAME_W  = ${cfg.nameW}\nconst NAME_H  = ${cfg.nameH}`
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const resetDefaults = () => setCfg(DEFAULT)

  const panel: { label: string; k: keyof Cfg; min: number; max: number }[] = [
    { label: '📍 Photo X (left edge)',    k: 'photoX', min: 0,   max: 400 },
    { label: '📍 Photo Y (top edge)',     k: 'photoY', min: 500, max: 1100 },
    { label: '⭕ Photo Diameter',         k: 'photoD', min: 100, max: 400 },
    { label: '─── ─── ─── ─── ───',      k: 'nameX',  min: 0,   max: 0   }, // divider (special)
    { label: '📝 Name X (left edge)',     k: 'nameX',  min: 200, max: 800 },
    { label: '📝 Name Y (top edge)',      k: 'nameY',  min: 500, max: 1100 },
    { label: '↔️ Name Width',             k: 'nameW',  min: 100, max: 700 },
    { label: '↕️ Name Height',            k: 'nameH',  min: 80,  max: 400 },
    { label: '🔤 Font Size',              k: 'fontSize',min: 30, max: 160 },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #08071a, #0f0c29, #1a1a6e)',
      display: 'flex',
      fontFamily: "'Segoe UI', sans-serif",
      color: '#fff',
    }}>
      {/* Sidebar */}
      <div style={{
        width: 320,
        minWidth: 320,
        background: 'rgba(255,255,255,0.04)',
        borderRight: '1px solid rgba(255,255,255,0.08)',
        padding: '24px 20px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#a78bfa' }}>🛠 Admin Panel</h2>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#6b7280' }}>Drag sliders → card updates live</p>
        </div>

        {/* Upload */}
        <label style={{
          display: 'block', textAlign: 'center',
          padding: '10px', borderRadius: 10,
          border: '2px dashed #f7c948',
          background: 'rgba(247,201,72,0.06)',
          color: '#f7c948', fontSize: 13, fontWeight: 600,
          cursor: 'pointer', marginBottom: 20,
        }}>
          {photo ? '✅ Photo loaded — change?' : '📷 Upload test photo'}
          <input type="file" accept="image/*" onChange={uploadPhoto} style={{ display: 'none' }} />
        </label>

        <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 16, paddingBottom: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#6c63ff', letterSpacing: 1 }}>PHOTO CIRCLE</span>
        </div>

        {panel.slice(0, 3).map(p => (
          <Slider key={p.k + p.label} label={p.label} k={p.k} cfg={cfg} set={c => { setCfg(c); redraw(c) }} min={p.min} max={p.max} />
        ))}

        <div style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 16, paddingBottom: 6, marginTop: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#6c63ff', letterSpacing: 1 }}>NAME TEXT BOX</span>
        </div>

        {panel.slice(4).map(p => (
          <Slider key={p.k + p.label} label={p.label} k={p.k} cfg={cfg} set={c => { setCfg(c); redraw(c) }} min={p.min} max={p.max} />
        ))}

        <div style={{ marginTop: 'auto', paddingTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button onClick={copyValues} style={{
            padding: '11px', borderRadius: 10, border: 'none',
            background: copied ? '#16a34a' : 'linear-gradient(90deg,#3a3fff,#6c63ff)',
            color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer',
            transition: 'background 0.3s',
          }}>
            {copied ? '✅ Copied to clipboard!' : '📋 Copy values to code'}
          </button>
          <button onClick={resetDefaults} style={{
            padding: '11px', borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.15)',
            background: 'transparent', color: '#9ca3af',
            fontWeight: 600, fontSize: 13, cursor: 'pointer',
          }}>
            ↺ Reset to defaults
          </button>
        </div>

        {/* Live values readout */}
        <div style={{
          marginTop: 16, padding: 14, background: 'rgba(0,0,0,0.4)',
          borderRadius: 10, fontFamily: 'monospace', fontSize: 11,
          color: '#6ee7b7', lineHeight: 1.7,
          border: '1px solid rgba(110,231,183,0.15)',
        }}>
          <div style={{ color: '#9ca3af', marginBottom: 4 }}>// Current values:</div>
          PHOTO_X = {cfg.photoX}<br/>
          PHOTO_Y = {cfg.photoY}<br/>
          PHOTO_D = {cfg.photoD}<br/>
          NAME_X  = {cfg.nameX}<br/>
          NAME_Y  = {cfg.nameY}<br/>
          NAME_W  = {cfg.nameW}<br/>
          NAME_H  = {cfg.nameH}<br/>
          fontSize = {cfg.fontSize}
        </div>
      </div>

      {/* Canvas area */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
        gap: 16,
      }}>
        <div style={{ color: '#6b7280', fontSize: 12, textAlign: 'center' }}>
          🟡 Yellow = photo bounding box &nbsp;|&nbsp; 🔴 Red dashed = name text box
        </div>
        <div style={{
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 20px 80px rgba(0,0,0,0.7)',
          maxWidth: 680,
          width: '100%',
          aspectRatio: '1 / 1',
        }}>
          <canvas
            ref={canvasRef}
            width={CARD_W}
            height={CARD_H}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
        </div>
        <p style={{ color: '#4b5563', fontSize: 11, textAlign: 'center' }}>
          Card renders at {CARD_W}×{CARD_H}px native resolution
        </p>
      </div>
    </div>
  )
}
