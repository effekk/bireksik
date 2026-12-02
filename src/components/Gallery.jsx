import { useEffect, useState } from 'react'
import { loadGallery } from '../lib/api.js'
import { SPORT } from './MatchCard.jsx'

// "Bu haftanın maçları": son 7 günde oynanmış ve fotoğraf eklenmiş maçlar.
function fmt(d) {
  if (!d) return ''
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' · ' +
    d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

export default function Gallery() {
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    loadGallery().then(setItems).catch(() => setErr('Galeri yüklenemedi.'))
  }, [])

  return (
    <div className="gallery-page">
      <a href="#maclar" className="back">← Maçlar</a>
      <h1>Bu haftanın maçları</h1>
      <p className="meta">Son 7 günde oynanan ve fotoğraf eklenen maçlar. Sahada iyi anlar yakala, buraya düşsün.</p>

      {err && <p className="err">{err}</p>}
      {items && items.length === 0 && (
        <p className="meta small">Bu hafta henüz fotoğraflı maç yok. İlk fotoğrafı sen ekle — maç sayfasından.</p>
      )}

      <div className="gal-grid">
        {(items || []).map((it) => (
          <a key={it.matchId} className="gal-card" href={'#mac-' + it.matchId}>
            <div className="gal-img"><img src={it.url} alt="Maç fotoğrafı" loading="lazy" decoding="async" /></div>
            <div className="gal-meta">
              <span className={'sport-tag ' + it.sport}>{SPORT[it.sport]?.label || it.sport}</span>
              <b>{it.place}</b>
              <small>{fmt(it.startsAt)}</small>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}
