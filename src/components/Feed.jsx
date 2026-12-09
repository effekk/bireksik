import { useState, useEffect } from 'react'
import MatchCard from './MatchCard.jsx'
import Reminder from './Reminder.jsx'
import RaffleBanner from './RaffleBanner.jsx'
import { isFull } from '../lib/match.js'
import { ME, SPORTS, applyTheme } from '../data/mock.js'

const FILTERS = [{ key: 'all', label: 'Tümü' }, ...SPORTS]

export default function Feed({ matches, pastMatches = [], pendingApprovals = [], onToggle, pending = [], reminders = [], onConfirm, onShare, mySports = ['padel', 'halisaha'], hideHero = false }) {
  // Tek spor oynayan biri listeyi direkt o sporla görür (istersen filtreden değiştirebilir)
  const [filter, setFilter] = useState(mySports.length === 1 ? mySports[0] : 'all')
  // Seçili spora göre site temasını yumuşakça kaydır
  useEffect(() => {
    applyTheme(filter === 'all' ? null : filter)
    return () => applyTheme(null)
  }, [filter])
  const list = matches.filter((m) => filter === 'all' || m.sport === filter)
  const open = matches.filter((m) => !isFull(m)).length
  const pinned = list.filter((m) => m.pinned)
  const rest = list.filter((m) => !m.pinned)
  const days = [...new Set(rest.map((m) => m.day))]
  const pastList = pastMatches.filter((m) => filter === 'all' || m.sport === filter)

  return (
    <>
      {!hideHero && <RaffleBanner />}

      {!hideHero && (
        <section className="hero">
          <div>
            {(ME.name || '').trim() && <p className="greet">Merhaba {ME.name.split(' ')[0]} 👋</p>}
            <h1>Bir kişi mi eksik? BirEksik'te bulursun.</h1>
            <p>Padel, halı saha, tenis, voleybol, basket — eksik oyuncunu bul.</p>
          </div>
          <div className="hero-stat">
            <span>Bu hafta</span>
            <span className="big">{open}</span>
            <span>açık maç var</span>
          </div>
        </section>
      )}

      {reminders.map((m) => (
        <Reminder key={m.id} match={m} onConfirm={onConfirm} onCancel={onToggle} />
      ))}

      {pendingApprovals.map((p) => (
        <a key={'ap-' + p.id} href={'#mac-' + p.id} className="kbanner">
          <span className="kbanner-icon" aria-hidden="true">📸</span>
          <span><b>{p.title}</b> maçına fotoğraf eklendi. Bu maç oynandı mı? Çekiliş hakkın için onayla.</span>
          <span className="kbanner-go">Onayla →</span>
        </a>
      ))}

      {pending.map((p) => (
        <a key={p.id} href={'#takdir-' + p.id} className="kbanner">
          <span className="kbanner-icon" aria-hidden="true">🤝</span>
          <span><b>{p.title}</b> maçın bitti. Birlikte oynadıklarını takdir etmek ister misin?</span>
          <span className="kbanner-go">Takdir et →</span>
        </a>
      ))}

      <div className="toolbar">
        <div className="chips" role="tablist">
          {FILTERS.map((f) => (
            <button key={f.key} className={'chip' + (filter === f.key ? ' on' : '')} onClick={() => setFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        <a href="#olustur" className="btn primary">+ Maç aç</a>
      </div>

      <a href="#anilar" className="gal-link">📸 Bu Haftanın Maçları — Sahadan Kareler →</a>
      <a href="#kulup" className="gal-link trn-link">🏆 Kulüp Turnuvaları — Takımını kur →</a>

      {days.length === 0 && pinned.length === 0 && (
        <div className="empty-state">
          <p>Şu an açık maç yok.</p>
          <a href="#olustur" className="btn primary">Sen bir maç aç</a>
        </div>
      )}

      {pinned.length > 0 && (
        <section className="day pinned-day">
          <h2>📌 Öne çıkan</h2>
          <div className="cards">
            {pinned.map((m) => <MatchCard key={m.id} match={m} onToggle={onToggle} onShare={onShare} />)}
          </div>
        </section>
      )}

      {days.map((d) => (
        <section key={d} className="day">
          <h2>{d}</h2>
          <div className="cards">
            {rest.filter((m) => m.day === d).sort((a, b) => a.time.localeCompare(b.time)).map((m) => (
              <MatchCard key={m.id} match={m} onToggle={onToggle} onShare={onShare} />
            ))}
          </div>
        </section>
      ))}

      {pastList.length > 0 && (
        <section className="day past-day">
          <h2>Geçmiş maçlar <span className="past-hint">bu hafta · fotoğraf ekleyebilirsin</span></h2>
          <div className="cards">
            {pastList.map((m) => (
              <MatchCard key={m.id} match={m} past onToggle={onToggle} onShare={onShare} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
