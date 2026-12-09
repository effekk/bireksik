import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Foto seç → sabit en-boy oranlı çerçevede sürükle + yakınlaştır → kırpıp data URL üret.
// Masaüstü (fare) ve telefon (dokunma) için pointer olaylarıyla çalışır.
export default function PhotoCropper({ aspect = 4 / 3, outW = 1200, title = 'Fotoğrafı ayarla', onSave, onCancel }) {
  const [src, setSrc] = useState(null)
  const [img, setImg] = useState(null)
  const [z, setZ] = useState(1)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const frameRef = useRef(null)
  const imgElRef = useRef(null)
  const tr = useRef({ x: 0, y: 0 })        // görüntünün çerçeve içindeki sol-üst kayması
  const geo = useRef({ Fw: 0, Fh: 0, cover: 1 })
  const drag = useRef(null)

  const pick = (e) => {
    const f = e.target.files?.[0]; if (!f) return
    if (!f.type.startsWith('image/')) { setErr('Görsel dosya seç.'); return }
    setErr('')
    const url = URL.createObjectURL(f)
    const im = new Image()
    im.onload = () => { setImg(im); setSrc(url); setZ(1); tr.current = { x: 0, y: 0 } }
    im.onerror = () => setErr('Fotoğraf açılamadı.')
    im.src = url
  }

  const dispSize = (zoom) => {
    const { cover } = geo.current
    return { w: img.naturalWidth * cover * zoom, h: img.naturalHeight * cover * zoom }
  }
  const apply = (zoom) => {
    const { Fw, Fh } = geo.current
    const { w, h } = dispSize(zoom)
    let { x, y } = tr.current
    x = Math.min(0, Math.max(Fw - w, x))
    y = Math.min(0, Math.max(Fh - h, y))
    tr.current = { x, y }
    const el = imgElRef.current
    if (el) { el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = `translate(${x}px,${y}px)` }
  }
  const recompute = (zoom = z) => {
    const el = frameRef.current; if (!el || !img) return
    const Fw = el.clientWidth, Fh = el.clientHeight
    geo.current = { Fw, Fh, cover: Math.max(Fw / img.naturalWidth, Fh / img.naturalHeight) }
    apply(zoom)
  }

  useEffect(() => { if (img) recompute(1) }, [img])
  useEffect(() => {
    if (!img) return
    const on = () => recompute(z)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [img, z])

  const onZoom = (e) => {
    const nz = Number(e.target.value)
    const { Fw, Fh } = geo.current
    const b = dispSize(z), a = dispSize(nz)
    const fx = (Fw / 2 - tr.current.x) / b.w
    const fy = (Fh / 2 - tr.current.y) / b.h
    tr.current = { x: Fw / 2 - fx * a.w, y: Fh / 2 - fy * a.h }
    setZ(nz); apply(nz)
  }

  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId) }
  const move = (e) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
    drag.current = { x: e.clientX, y: e.clientY }
    tr.current = { x: tr.current.x + dx, y: tr.current.y + dy }
    apply(z)
  }
  const up = () => { drag.current = null }

  const save = async () => {
    if (!img) return
    setBusy(true); setErr('')
    try {
      const { Fw, Fh } = geo.current
      const { w, h } = dispSize(z)
      const rx = img.naturalWidth / w, ry = img.naturalHeight / h
      const sx = (-tr.current.x) * rx, sy = (-tr.current.y) * ry
      const sw = Fw * rx, sh = Fh * ry
      const outH = Math.round(outW / aspect)
      const cv = document.createElement('canvas')
      cv.width = outW; cv.height = outH
      cv.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH)
      const toBlob = (q) => new Promise((r) => cv.toBlob(r, 'image/jpeg', q))
      let q = 0.8, blob = await toBlob(q)
      while (blob && blob.size > 300 * 1024 && q > 0.4) { q -= 0.12; blob = await toBlob(q) }
      if (!blob) throw new Error('Fotoğraf işlenemedi')
      const dataUrl = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob) })
      await onSave(dataUrl)
    } catch (e) { setErr(e.message || 'Kaydedilemedi'); setBusy(false) }
  }

  return createPortal((
    <div className="pc-overlay" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget && !busy) onCancel?.() }}>
      <div className="pc-box">
        <h3>{title}</h3>
        {!img && (
          <label className="pc-pick">
            <input type="file" accept="image/*" onChange={pick} hidden />
            <span>📷 Fotoğraf seç</span>
          </label>
        )}
        {img && (
          <>
            <div className="pc-frame" ref={frameRef} style={{ aspectRatio: String(aspect) }}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <img ref={imgElRef} src={src} alt="" draggable="false" className="pc-img" />
            </div>
            <p className="pc-hint">Sürükleyerek konumlandır · kaydırarak yakınlaştır</p>
            <input className="pc-zoom" type="range" min="1" max="3" step="0.01" value={z} onChange={onZoom} aria-label="Yakınlaştır" />
          </>
        )}
        {err && <p className="err">{err}</p>}
        <div className="pc-btns">
          <button type="button" className="btn ghost" onClick={onCancel} disabled={busy}>Vazgeç</button>
          {img && <button type="button" className="btn primary" onClick={save} disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>}
        </div>
      </div>
    </div>
  ), document.body)
}
