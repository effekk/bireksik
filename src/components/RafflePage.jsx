import { useEffect, useState } from 'react'
import { myTickets, myPoints, loadLeaderboard } from '../lib/api.js'

function fmtDate(d) {
  if (!d) return ''
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

// Aralık Raket Çekilişi — herkese açık sayfa: hakkın, kırılım, liderlik, kurallar.
export default function RafflePage() {
  const [tickets, setTickets] = useState(null)
  const [points, setPoints] = useState([])
  const [board, setBoard] = useState([])

  useEffect(() => {
    loadLeaderboard().then(setBoard).catch(() => {})
    myTickets().then(setTickets).catch(() => setTickets(0))
    myPoints().then(setPoints).catch(() => {})
  }, [])

  return (
    <div className="raffle-page">
      <a href="#maclar" className="back">← Maçlar</a>
      <h1>Aralık Raket Çekilişi 🎾</h1>
      <p className="meta">Aralık boyunca sahaya çık, her geçerli maç sana bir çekiliş hakkı kazandırsın. Ne kadar çok oynarsan kazanma şansın o kadar yüksek. 2 Ocak'ta canlı yayında çekiyoruz — ödül: bir padel raketi senin olabilir!</p>

      <section className="panel rp-mine">
        <div className="rp-big">
          <span className="rp-num">{tickets ?? '—'}</span>
          <span className="rp-lbl">çekiliş hakkın</span>
        </div>
        {points.length > 0 ? (
          <ul className="rp-breakdown">
            {points.map((p, i) => (
              <li key={p.matchId + p.kind + i}>
                <span>{fmtDate(p.startsAt)} · {p.place}</span>
                <b>+{p.pts} {p.kind === 'host' ? '(maç açtın)' : ''}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className="meta small">Daha hakkın yok — ilk maçını oyna, fotoğrafı ekle, kadron onaylasın, hak cebe! Geçerli maç: en az 3 kişi + fotoğraf + en az 2 onay.</p>
        )}
      </section>

      <section className="panel">
        <h2>Liderlik tablosu</h2>
        {board.length === 0 ? (
          <p className="meta small">Henüz hak toplayan yok.</p>
        ) : (
          <ol className="rp-board">
            {board.map((r, i) => (
              <li key={i}><span className="rp-rank">{i + 1}</span><span className="rp-name">{r.name}</span><b>{r.tickets}</b></li>
            ))}
          </ol>
        )}
      </section>

      <section className="panel">
        <h2>Çekiliş kuralları</h2>
        <p className="meta small">[Kural metni buraya gelecek — Efe dolduracak.]</p>
      </section>
    </div>
  )
}
