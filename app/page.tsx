'use client'
import { useState, useRef, useEffect, useCallback } from 'react'

// The template JPEG is 1254×1254 — we draw the canvas at native size for max quality
const CARD_W = 1254
const CARD_H = 1254

// Default config matching the latest pixel-precise coordinates
const DEFAULT_CFG = {
  photoX: 118,
  photoY: 799,
  photoD: 232,
  nameX: 375,
  nameY: 793,
  nameW: 491,
  nameH: 227,
}

export default function Home() {
  const [name, setName] = useState('')
  const [photo, setPhoto] = useState<string>('')
  const [cfg, setCfg] = useState(DEFAULT_CFG)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const posterRef = useRef<HTMLImageElement | null>(null)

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

  // Pre-load the poster once
  useEffect(() => {
    const img = new Image()
    img.src = '/participant_card.jpeg'
    img.onload = () => {
      posterRef.current = img
      render('', '')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const render = useCallback((currentName: string, currentPhoto: string) => {
    const canvas = canvasRef.current
    const poster = posterRef.current
    if (!canvas || !poster) return
    const ctx = canvas.getContext('2d')!

    // Draw the poster at its native resolution
    ctx.drawImage(poster, 0, 0, CARD_W, CARD_H)

    // ---- Draw user photo clipped to the circle outline ----
    const cx = cfg.photoX + cfg.photoD / 2
    const cy = cfg.photoY + cfg.photoD / 2
    const r  = cfg.photoD / 2

    if (currentPhoto) {
      const userImg = new Image()
      userImg.src = currentPhoto
      const drawPhoto = () => {
        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, r - 4, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(userImg, cfg.photoX + 4, cfg.photoY + 4, cfg.photoD - 8, cfg.photoD - 8)
        ctx.restore()
        drawName(currentName)
      }
      if (userImg.complete) drawPhoto()
      else userImg.onload = drawPhoto
    } else {
      drawName(currentName)
    }

    function drawName(n: string) {
      if (!n) return
      ctx.save()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      // Start large and shrink until the text fits inside NAME_W
      let fontSize = 100
      ctx.font = `900 ${fontSize}px 'Arial Black', Arial, sans-serif`
      while (ctx.measureText(n).width > cfg.nameW - 16 && fontSize > 28) {
        fontSize -= 2
        ctx.font = `900 ${fontSize}px 'Arial Black', Arial, sans-serif`
      }

      ctx.fillStyle = '#1f2dbd'
      // Center text inside the name box, with maxWidth as final hard guardrail
      ctx.fillText(
        n,
        cfg.nameX + cfg.nameW / 2,
        cfg.nameY + cfg.nameH / 2,
        cfg.nameW - 12
      )
      ctx.restore()
    }
  }, [cfg])

  // Re-render whenever name, photo, or configuration changes
  useEffect(() => {
    if (posterRef.current) render(name, photo)
  }, [name, photo, cfg, render])

  const upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const r = new FileReader()
    r.onload = () => setPhoto(r.result as string)
    r.readAsDataURL(file)
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `${name.replace(/\s+/g, '_') || 'participant'}_ai_foundry_card.png`
    a.click()
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f0c29, #1a1a6e, #24243e)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      fontFamily: "'Segoe UI', sans-serif",
      boxSizing: 'border-box',
    }}>
      <h1 style={{ color: '#fff', fontSize: 26, fontWeight: 700, marginBottom: 6, textAlign: 'center' }}>
        🚀 AI Foundry Participant Card Generator
      </h1>
      <p style={{ color: '#aab4ff', fontSize: 13, marginBottom: 32, textAlign: 'center' }}>
        Enter your name &amp; upload your photo — download your personalized card!
      </p>

      {/* Controls */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 36, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
        <input
          placeholder="Enter your name"
          value={name}
          onChange={e => setName(e.target.value.toUpperCase())}
          maxLength={20}
          style={{
            padding: '12px 20px', borderRadius: 12,
            border: '2px solid #3a3fff',
            background: 'rgba(255,255,255,0.08)',
            color: '#fff', fontSize: 16, fontWeight: 600,
            outline: 'none', minWidth: 220,
          }}
        />
        <label style={{
          padding: '12px 20px', borderRadius: 12,
          border: '2px dashed #f7c948',
          background: 'rgba(247,201,72,0.08)',
          color: '#f7c948', fontSize: 14, fontWeight: 600,
          cursor: 'pointer', whiteSpace: 'nowrap',
        }}>
          📷 Upload Photo
          <input type="file" accept="image/*" onChange={upload} style={{ display: 'none' }} />
        </label>
        <button
          onClick={download}
          style={{
            padding: '12px 28px', borderRadius: 12, border: 'none',
            background: 'linear-gradient(90deg, #3a3fff, #6c63ff)',
            color: '#fff', fontSize: 15, fontWeight: 700,
            cursor: 'pointer', boxShadow: '0 4px 20px rgba(58,63,255,0.4)',
          }}
        >
          ⬇️ Download Card
        </button>
      </div>

      {/* Canvas preview — CSS scales it down, native res stays 1254×1254 */}
      <div style={{
        width: '100%',
        maxWidth: 520,
        aspectRatio: '1 / 1',
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: '0 20px 80px rgba(0,0,0,0.6)',
      }}>
        <canvas
          ref={canvasRef}
          width={CARD_W}
          height={CARD_H}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>
    </div>
  )
}
