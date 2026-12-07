import { useState } from 'react'

// Ana sayfanın en üstünde yatay çekiliş banner'ı. Tıklayınca çekiliş sayfasına gider.
// Kapatılınca o oturum boyunca bir daha görünmez (sayfayı tekrar açınca yine çıkar).
const HIDE_KEY = 'be_raffle_banner_hidden'

export default function RaffleBanner() {
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(HIDE_KEY) === '1' } catch { return false }
  })
  if (hidden) return null

  const close = (e) => {
    e.preventDefault()
    e.stopPropagation()
    try { sessionStorage.setItem(HIDE_KEY, '1') } catch { /* yoksay */ }
    setHidden(true)
  }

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
      <button type="button" className="rbn-close" onClick={close} aria-label="Kapat">×</button>
    </a>
  )
}
