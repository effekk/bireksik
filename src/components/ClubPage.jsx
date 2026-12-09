import { useEffect, useState } from 'react'
import { tournamentsList } from '../lib/api.js'

const STATUS = {
  registration: { label: 'Kayıtlar açık', cls: 'open' },
  bracket: { label: 'Fikstür belli', cls: 'live' },
  done: { label: 'Tamamlandı', cls: 'done' },
}

// Kulübe özel sayfa (turuncu tema) + altında Turnuvalar listesi.
export default function ClubPage() {
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => { tournamentsList().then(setItems, () => setErr('Turnuvalar yüklenemedi.')) }, [])

  return (
    <div className="club-theme club-page">
      <a href="#maclar" className="back">← BirEksik</a>

      <header className="club-hero">
        <div className="club-logo" aria-hidden="true">🎾</div>
        <h1>Padel Kulübü</h1>
        <p>Kulübün turnuvaları, fikstürleri ve eşleşmeleri burada. Takımını kur, kayıt ol, ağaçta yerini al.</p>
      </header>

      <section className="club-sec">
        <h2>Turnuvalar</h2>
        {err && <p className="err">{err}</p>}
        {items && items.length === 0 && <p className="meta">Şu an aktif turnuva yok.</p>}
        {!items && !err && <p className="meta">Yükleniyor…</p>}
        <div className="trn-list">
          {(items || []).map((t) => {
            const s = STATUS[t.status] || { label: t.status, cls: '' }
            return (
              <a key={t.id} className="trn-card" href={'#turnuva-' + t.slug}>
                <div className="trn-top">
                  <b>{t.title}</b>
                  <span className={'trn-badge ' + s.cls}>{s.label}</span>
                </div>
                <p className="meta small">{t.club} · {t.teams}/{t.size} takım</p>
              </a>
            )
          })}
        </div>
      </section>
    </div>
  )
}
