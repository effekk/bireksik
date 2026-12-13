import { useEffect, useRef, useState } from 'react'

// Ana sayfanın en üstündeki duyuru vitrini. Birden çok duyuru olursa ok + nokta ile gezilir,
// mobilde parmakla kaydırılır ve bir süre dokunulmazsa otomatik geçer (hepsi kayma animasyonlu).
// Tek duyuru varsa oklar çıkmaz. Çarpı ile kapatılır (o oturum boyunca bir daha görünmez).
const HIDE_KEY = 'be_announcements_hidden'
const AUTO_MS = 7000
const EASE = 'transform .45s cubic-bezier(.22,.61,.36,1)'

function RaffleSlide() {
  return (
    <a href="#cekilis" className="rbn" aria-label="Aralık Raket Çekilişi — detayları gör" draggable="false">
      <div className="rbn-text">
        <span className="rbn-badge">7–31 Aralık</span>
        <h2 className="rbn-title">Oyna, hak kazan,<br />raketi kap.</h2>
        <p className="rbn-sub">Aralık'ta oynadığın her maç çekiliş hakkına dönüşüyor. 2 Ocak'ta bir kişiye padel raketi.</p>
        <span className="rbn-cta">Detayları gör →</span>
      </div>
      <picture className="rbn-art">
        <source srcSet="/cekilis-raket.webp" type="image/webp" />
        <img src="/cekilis-raket.png" alt="Padel raketi ve top" loading="eager" draggable="false" />
      </picture>
    </a>
  )
}

function KusadasiSlide() {
  return (
    <a href="#olustur" className="rbn rbn-kus" aria-label="BirEksik artık Kuşadası'nda — ilan aç" draggable="false">
      <div className="rbn-text">
        <span className="rbn-badge">Yeni şehir</span>
        <h2 className="rbn-title">Artık Kuşadası'nda!</h2>
        <p className="rbn-sub">Padel, halı saha, tenis, basket… Kuşadası'nda da eksik oyuncunu dakikalar içinde bul. İlk ilanı sen aç.</p>
        <span className="rbn-cta">İlan aç →</span>
      </div>
      <picture className="rbn-art rbn-art-kus">
        <source srcSet="/kusadasi-duyuru.webp" type="image/webp" />
        <img src="/kusadasi-duyuru.png" alt="Kuşadası konum işareti" loading="eager" draggable="false" />
      </picture>
    </a>
  )
}

// Duyuru listesi — yenisini eklemek için buraya bir bileşen ekle.
const SLIDES = [KusadasiSlide, RaffleSlide]

export default function Announcements() {
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(HIDE_KEY) === '1' } catch { return false }
  })
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = SLIDES.length
  const trackRef = useRef(null)
  const drag = useRef({ x: 0, dx: 0, active: false, moved: false })

  // idx değişince kayma animasyonuyla o slayta git
  useEffect(() => {
    const el = trackRef.current
    if (el) { el.style.transition = EASE; el.style.transform = `translateX(${-idx * 100}%)` }
  }, [idx])

  // Otomatik geçiş; sürüklerken ve her idx değişiminde sayaç sıfırlanır
  useEffect(() => {
    if (hidden || n < 2 || paused) return
    const t = setTimeout(() => setIdx((i) => (i + 1) % n), AUTO_MS)
    return () => clearTimeout(t)
  }, [idx, hidden, n, paused])

  if (hidden) return null

  const close = (e) => {
    e.preventDefault(); e.stopPropagation()
    try { sessionStorage.setItem(HIDE_KEY, '1') } catch { /* yoksay */ }
    setHidden(true)
  }
  const go = (e, d) => { e.preventDefault(); e.stopPropagation(); setIdx((i) => ((i + d) % n + n) % n) }

  // --- Dokunmayla kaydırma ---
  const onTouchStart = (e) => {
    if (n < 2) return
    drag.current = { x: e.touches[0].clientX, dx: 0, active: true, moved: false }
    const el = trackRef.current; if (el) el.style.transition = 'none'
    setPaused(true)
  }
  const onTouchMove = (e) => {
    if (!drag.current.active) return
    const dx = e.touches[0].clientX - drag.current.x
    drag.current.dx = dx
    if (Math.abs(dx) > 8) drag.current.moved = true
    const el = trackRef.current
    if (el) el.style.transform = `translateX(calc(${-idx * 100}% + ${dx}px))`
  }
  const onTouchEnd = () => {
    if (!drag.current.active) return
    drag.current.active = false
    const el = trackRef.current
    const w = el ? el.offsetWidth : 1
    const dx = drag.current.dx
    let ni = idx
    if (Math.abs(dx) > Math.min(70, w * 0.2)) ni = ((idx + (dx < 0 ? 1 : -1)) % n + n) % n
    if (el) { el.style.transition = EASE; el.style.transform = `translateX(${-ni * 100}%)` }
    setIdx(ni)
    setPaused(false)
  }
  // Kaydırma sonrası yanlışlıkla linke gitmeyi engelle
  const onClickCapture = (e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false } }

  return (
    <div className="rbn-wrap"
      onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}
      onClickCapture={onClickCapture}>
      <div className="rbn-track" ref={trackRef}>
        {SLIDES.map((S, i) => <S key={i} />)}
      </div>
      {n > 1 && <button type="button" className="rbn-nav prev" onClick={(e) => go(e, -1)} aria-label="Önceki duyuru">‹</button>}
      {n > 1 && <button type="button" className="rbn-nav next" onClick={(e) => go(e, 1)} aria-label="Sonraki duyuru">›</button>}
      <button type="button" className="rbn-close" onClick={close} aria-label="Kapat">×</button>
      {n > 1 && (
        <div className="rbn-dots">
          {SLIDES.map((_, i) => (
            <button type="button" key={i} className={'rbn-dot' + (i === idx ? ' on' : '')}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setIdx(i) }} aria-label={`Duyuru ${i + 1}`} />
          ))}
        </div>
      )}
    </div>
  )
}
