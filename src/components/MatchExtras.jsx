import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ME } from '../data/mock.js'
import { fetchMatchWeather, describe } from '../lib/weather.js'
import { googleCalUrl, downloadIcs } from '../lib/calendar.js'
import { loadMatchMessages, sendMatchMessage, subscribeMatchMessages } from '../lib/api.js'
import { venueIlce, venueCoords, venueCity, venueRegionQuery } from '../data/venues.js'

// ---------- Konum + yol tarifi ----------
function LocationCard({ match }) {
  if (!match.place) return null
  const ilce = venueIlce(match.place)
  const coords = venueCoords(match.place)
  // Şehir: maça kayıtlıysa onu kullan (elle yazılan sahalarda da doğru), yoksa sahadan çıkar.
  const city = (match.city && match.city !== 'İzmir') ? match.city : venueCity(match.place)
  const region = city === 'Kuşadası' ? 'Kuşadası, Aydın' : 'İzmir'
  const ilcePart = ilce && !region.includes(ilce) ? ', ' + ilce : ''
  const q = encodeURIComponent(coords ? `${coords.lat},${coords.lng}` : `${match.place}${ilcePart}, ${region}`)
  const kosu = match.sport === 'kosu'
  return (
    <section className="mx">
      <div className="mx-label">{kosu ? 'Rota' : 'Konum'}</div>
      <div className="mx-card">
        <div className="mx-map">
          <iframe
            title="Harita"
            src={`https://www.google.com/maps?q=${q}&z=15&output=embed`}
            loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
        <div className="mx-row static">
          <div className="mx-ic" style={{ background: 'var(--theme)' }}>📍</div>
          <div className="mx-tx"><b>{match.place}</b><span>{ilce ? ilce + ' · ' + city : city}</span></div>
        </div>
        <div className="mx-mapfoot">
          <a className="mx-btn primary" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener noreferrer">🧭 Yol tarifi al</a>
          <a className="mx-btn ghost" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer">Haritada aç</a>
        </div>
      </div>
    </section>
  )
}

// ---------- Maç günü hava durumu ----------
function WeatherCard({ match }) {
  const [wx, setWx] = useState(null)
  useEffect(() => {
    let alive = true
    fetchMatchWeather(match.start instanceof Date ? match.start : new Date(match.start), match.place, match.city)
      .then((d) => { if (alive) setWx(d) })
      .catch(() => { if (alive) setWx({ error: true }) })
    return () => { alive = false }
  }, [match.id])

  if (!wx || wx.error) return null
  if (wx.tooFar) {
    return (
      <section className="mx">
        <div className="mx-label">Maç günü hava durumu</div>
        <div className="mx-card"><div className="mx-row static"><div className="mx-ic" style={{ background: '#8a8f98' }}>🌤️</div><div className="mx-tx"><b>Tahmin yakında</b><span>Maça birkaç gün kala burada görünecek</span></div></div></div>
      </section>
    )
  }
  const [em, text] = describe(wx.match.code)
  const rain = wx.match.pop
  const note = rain >= 50 ? `☔️ Yağış %${rain}` : rain >= 20 ? `Yağış %${rain}` : 'Yağış yok'
  const noteCls = rain >= 50 ? 'warn' : rain >= 20 ? 'mid' : 'ok'
  return (
    <section className="mx">
      <div className="mx-label">Maç günü hava durumu</div>
      <div className="mx-card">
        <div className="wx-top">
          <div className="wx-big">{em}</div>
          <div className="wx-t"><b>{wx.match.temp}°</b><span>{text} · maç saatinde</span></div>
          <div className={'wx-note ' + noteCls}>{note}</div>
        </div>
        <div className="wx-hours">
          {wx.hours.map((h) => {
            const [e] = describe(h.code)
            const now = h.time === wx.matchTime
            return (
              <div key={h.time} className={'wx-h' + (now ? ' now' : '')}>
                <div className="hh">{h.time}</div>
                <div className="em">{e}</div>
                <div className="dg">{h.temp}°</div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ---------- Takvime ekle ----------
function CalendarCard({ match }) {
  const [open, setOpen] = useState(false)
  const act = (fn) => { fn(); setOpen(false) }
  return (
    <section className="mx">
      <div className="mx-label">Hatırlatma</div>
      <div className="mx-card">
        <button type="button" className="mx-row tap" onClick={() => setOpen(true)}>
          <div className="mx-ic" style={{ background: '#d9602a' }}>📅</div>
          <div className="mx-tx"><b>Takvime ekle</b><span>{match.day} {match.time} · 2 saat önce hatırlatıcı</span></div>
          <span className="mx-chev">›</span>
        </button>
      </div>
      {open && createPortal(
        <div className="mx-sheet-wrap" onClick={(e) => { if (e.currentTarget === e.target) setOpen(false) }}>
          <div className="mx-sheet">
            <div className="grp">
              <div className="shead">“{match.place}” · {match.day} {match.time}</div>
              <button type="button" className="opt" onClick={() => act(() => downloadIcs(match))}> Apple Takvim</button>
              <button type="button" className="opt" onClick={() => act(() => window.open(googleCalUrl(match), '_blank', 'noopener'))}>📅 Google Takvim</button>
              <button type="button" className="opt" onClick={() => act(() => downloadIcs(match))}>📥 .ics indir (Outlook vb.)</button>
            </div>
            <button type="button" className="cancel" onClick={() => setOpen(false)}>Vazgeç</button>
          </div>
        </div>, document.body)}
    </section>
  )
}

// ---------- Maç içi sohbet ----------
function Bubble({ m, mine }) {
  const t = new Date(m.at)
  const hhmm = isNaN(t) ? '' : `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
  return (
    <div className={'bub ' + (mine ? 'me' : 'them')}>
      {!mine && <div className="who">{m.name}</div>}
      <span className="bd">{m.body}</span>
      <span className="tm">{hhmm}</span>
    </div>
  )
}

function Chat({ match }) {
  const [msgs, setMsgs] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const boxRef = useRef(null)
  const timer = useRef(null)

  const load = () => loadMatchMessages(match.id).then(setMsgs).catch(() => setMsgs([]))
  useEffect(() => {
    load()
    const off = subscribeMatchMessages(match.id, () => {
      clearTimeout(timer.current)
      timer.current = setTimeout(load, 150) // yeni mesajda listeyi tazele (isimler doğru gelsin)
    })
    return () => { clearTimeout(timer.current); off() }
  }, [match.id])

  useEffect(() => { const el = boxRef.current; if (el) el.scrollTop = el.scrollHeight }, [msgs])

  const send = async () => {
    const v = text.trim()
    if (!v || sending) return
    setSending(true)
    try { await sendMatchMessage(match.id, v); setText(''); await load() }
    catch { /* yok say */ }
    finally { setSending(false) }
  }

  return (
    <section className="mx">
      <div className="mx-label">Maç sohbeti</div>
      <div className="mx-card">
        <div className="mx-chat" ref={boxRef}>
          {msgs === null && <p className="mx-empty">Yükleniyor…</p>}
          {msgs && msgs.length === 0 && <p className="mx-empty">Henüz mesaj yok. Koordinasyon için ilk mesajı sen yaz 👋</p>}
          {msgs && msgs.map((m) => <Bubble key={m.id} m={m} mine={m.uid === ME.id} />)}
        </div>
        <div className="mx-composer">
          <input
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send() }}
            placeholder="Mesaj yaz…" maxLength={500} autoComplete="off" />
          <button type="button" className="mx-send" onClick={send} disabled={!text.trim() || sending} aria-label="Gönder">↑</button>
        </div>
      </div>
    </section>
  )
}

export default function MatchExtras({ match, guest, canChat }) {
  return (
    <div className="mx-wrap">
      <LocationCard match={match} />
      <WeatherCard match={match} />
      {!guest && <CalendarCard match={match} />}
      {canChat && <Chat match={match} />}
    </div>
  )
}
