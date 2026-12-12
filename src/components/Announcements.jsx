import { useEffect, useState } from 'react'

// Ana sayfanın en üstündeki duyuru vitrini. Birden çok duyuru olursa ok + nokta ile gezilir,
// bir süre dokunulmazsa otomatik geçer. Tek duyuru varsa oklar çıkmaz. Çarpı ile kapatılır
// (o oturum boyunca bir daha görünmez).
const HIDE_KEY = 'be_announcements_hidden'
const AUTO_MS = 7000

function RaffleSlide() {
  return (
    <a href="#cekilis" className="rbn" aria-label="Aralık Raket Çekilişi — detayları gör">
      <div className="rbn-text">
        <span className="rbn-badge">7–31 Aralık</span>
        <h2 className="rbn-title">Oyna, hak kazan,<br />raketi kap.</h2>
        <p className="rbn-sub">Aralık'ta oynadığın her maç çekiliş hakkına dönüşüyor. 2 Ocak'ta bir kişiye padel raketi.</p>
        <span className="rbn-cta">Detayları gör →</span>
      </div>
      <picture className="rbn-art">
        <source srcSet="/cekilis-raket.webp" type="image/webp" />
        <img src="/cekilis-raket.png" alt="Padel raketi ve top" loading="eager" />
      </picture>
    </a>
  )
}

function KusadasiSlide() {
  return (
    <a href="#olustur" className="rbn rbn-kus" aria-label="BirEksik artık Kuşadası'nda — ilan aç">
      <div className="rbn-text">
        <span className="rbn-badge">Yeni şehir</span>
        <h2 className="rbn-title">Artık Kuşadası'nda!</h2>
        <p className="rbn-sub">Padel, halı saha, tenis, basket… Kuşadası'nda da eksik oyuncunu dakikalar içinde bul. İlk ilanı sen aç.</p>
        <span className="rbn-cta">İlan aç →</span>
      </div>
      <picture className="rbn-art rbn-art-kus">
        <source srcSet="/kusadasi-duyuru.webp" type="image/webp" />
        <img src="/kusadasi-duyuru.png" alt="Kuşadası konum işareti" loading="eager" />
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
  const n = SLIDES.length

  // Otomatik geçiş; idx her değişince (manuel dahil) sayaç sıfırlanır.
  useEffect(() => {
    if (hidden || n < 2) return
    const t = setTimeout(() => setIdx((i) => (i + 1) % n), AUTO_MS)
    return () => clearTimeout(t)
  }, [idx, hidden, n])

  if (hidden) return null

  const close = (e) => {
    e.preventDefault(); e.stopPropagation()
    try { sessionStorage.setItem(HIDE_KEY, '1') } catch { /* yoksay */ }
    setHidden(true)
  }
  const go = (e, d) => { e.preventDefault(); e.stopPropagation(); setIdx((i) => (i + d + n) % n) }
  const Slide = SLIDES[idx]

  return (
    <div className="rbn-wrap">
      <Slide />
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
