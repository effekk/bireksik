import { useState } from 'react'

// Ana sayfanın en üstünde görünen çekiliş afişi. Tıklayınca çekiliş sayfasına gider.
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
    <div className="raffle-hero">
      <a href="#cekilis" className="raffle-hero-link" aria-label="Aralık Raket Çekilişi — detayları gör">
        <picture>
          <source srcSet="/cekilis-banner.webp" type="image/webp" />
          <img src="/cekilis-banner.jpg" alt="Aralık Raket Çekilişi — oyna, padel raketini kap" loading="eager" />
        </picture>
      </a>
      <button type="button" className="raffle-hero-close" onClick={close} aria-label="Kapat">×</button>
    </div>
  )
}
