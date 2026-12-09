import { useEffect, useState } from 'react'
import { ME } from '../data/mock.js'
import { useGuest } from '../lib/guest.js'
import { trError } from '../lib/supabase.js'
import {
  tournamentBySlug, tournamentTeams, tournamentBracket,
  registerTeam, withdrawTeam, generateBracket, setMatchResult, loadPeople,
} from '../lib/api.js'
import Bracket from './Bracket.jsx'

const STATUS = {
  registration: 'Kayıtlar açık',
  bracket: 'Fikstür belli',
  done: 'Tamamlandı',
}

export default function TournamentPage({ slug, onAuth }) {
  const guest = useGuest()
  const [t, setT] = useState(undefined) // undefined=loading, null=not found
  const [teams, setTeams] = useState([])
  const [matches, setMatches] = useState([])
  const [err, setErr] = useState('')

  async function load() {
    try {
      const tt = await tournamentBySlug(slug)
      setT(tt)
      if (tt) {
        const [tl, br] = await Promise.all([tournamentTeams(tt.id), tournamentBracket(tt.id)])
        setTeams(tl); setMatches(br)
      }
    } catch (e) { setErr(trError(e)) }
  }
  useEffect(() => { load() }, [slug])

  if (t === undefined) return <div className="club-theme club-page"><p className="meta">Yükleniyor…</p></div>
  if (t === null) return <div className="club-theme club-page"><a href="#kulup" className="back">← Kulüp</a><p className="meta">Turnuva bulunamadı.</p></div>

  const myTeam = teams.find((x) => x.mine)
  const full = teams.length >= t.size

  const onResult = async (matchId, winnerId, score) => {
    setErr('')
    try { await setMatchResult(matchId, winnerId, score); await load() } catch (e) { setErr(trError(e)) }
  }
  const onGenerate = async () => {
    if (!window.confirm('Fikstür oluşturulsun mu? Takımlar rastgele eşleşir ve kayıtlar kapanır.')) return
    setErr('')
    try { await generateBracket(t.id); await load() } catch (e) { setErr(trError(e)) }
  }
  const onWithdraw = async () => {
    if (!window.confirm('Takımını geri çekmek istediğine emin misin?')) return
    setErr('')
    try { await withdrawTeam(t.id); await load() } catch (e) { setErr(trError(e)) }
  }

  return (
    <div className="club-theme club-page">
      <a href="#kulup" className="back">← Kulüp</a>

      <header className="club-hero sm">
        <picture className="club-logo sm">
          <source srcSet="/iue-padel.webp" type="image/webp" />
          <img src="/iue-padel.png" alt="IUE Padel Club" width="64" height="64" />
        </picture>
        <span className="trn-badge big">{STATUS[t.status] || t.status}</span>
        <h1>{t.title}</h1>
        <p>{t.club} · {teams.length}/{t.size} takım</p>
      </header>

      {err && <p className="err">{err}</p>}

      {/* KAYIT */}
      {t.status === 'registration' && (
        <section className="club-sec">
          <h2>Takım kaydı</h2>
          {guest ? (
            <p className="meta">Kayıt için <button type="button" className="link" onClick={() => onAuth?.('signup')}>üye ol</button>. Takımında iki kişi de BirEksik üyesi olmalı.</p>
          ) : myTeam ? (
            <div className="trn-myteam">
              <p>Takımın: <b>{myTeam.name}</b> — {myTeam.captain} &amp; {myTeam.partner}</p>
              <button type="button" className="link danger" onClick={onWithdraw}>Takımı geri çek</button>
            </div>
          ) : full ? (
            <p className="meta">Kontenjan doldu ({t.size} takım).</p>
          ) : (
            <RegisterForm tid={t.id} onDone={load} />
          )}
        </section>
      )}

      {/* FİKSTÜR / BRACKET */}
      {t.status !== 'registration' && (
        <section className="club-sec">
          <h2>Fikstür</h2>
          {matches.length === 0 ? <p className="meta">Fikstür henüz yok.</p>
            : <Bracket matches={matches} isAdmin={t.isAdmin} onResult={onResult} />}
        </section>
      )}

      {/* ADMIN: fikstür oluştur */}
      {t.isAdmin && t.status === 'registration' && (
        <section className="club-sec admin-strip">
          <h2>⚙️ Yönetim</h2>
          <p className="meta small">{teams.length} takım kayıtlı. Fikstür oluşturunca kayıtlar kapanır.</p>
          <button type="button" className="btn primary" disabled={teams.length < 2} onClick={onGenerate}>Fikstürü oluştur</button>
        </section>
      )}

      {/* TAKIMLAR */}
      <section className="club-sec">
        <h2>Takımlar <span className="trn-count">{teams.length}</span></h2>
        {teams.length === 0 ? <p className="meta">Henüz takım yok.</p> : (
          <ol className="trn-teams">
            {teams.map((tm) => (
              <li key={tm.id} className={tm.mine ? 'mine' : ''}>
                <b>{tm.name}</b>
                <span className="meta small">{tm.captain} &amp; {tm.partner}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function RegisterForm({ tid, onDone }) {
  const [name, setName] = useState('')
  const [q, setQ] = useState('')
  const [people, setPeople] = useState([])
  const [partner, setPartner] = useState(null) // {id,name}
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => { loadPeople().then(setPeople).catch(() => {}) }, [])
  const matches = q.trim().length < 2 ? [] :
    people.filter((p) => (p.name || '').toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6)

  const submit = async () => {
    if (busy) return
    if (name.trim().length < 2) return setErr('Takım adı gir.')
    if (!partner) return setErr('Takım arkadaşını seç.')
    setBusy(true); setErr('')
    try { await registerTeam(tid, name.trim(), partner.id); await onDone() }
    catch (e) { setErr(trError(e)); setBusy(false) }
  }

  return (
    <div className="trn-reg">
      <label>Takım adı
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Örn: Çelik Raketler" />
      </label>
      <label>Takım arkadaşın
        {partner ? (
          <div className="trn-partner">
            <span>{partner.name}</span>
            <button type="button" className="link muted" onClick={() => { setPartner(null); setQ('') }}>değiştir</button>
          </div>
        ) : (
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Üye ara (isim)" />
        )}
      </label>
      {!partner && matches.length > 0 && (
        <ul className="trn-results">
          {matches.map((p) => (
            <li key={p.id}><button type="button" className="link" onClick={() => { setPartner({ id: p.id, name: p.name }); setQ('') }}>{p.name}</button></li>
          ))}
        </ul>
      )}
      {err && <p className="err">{err}</p>}
      <button type="button" className="btn primary" disabled={busy} onClick={submit}>{busy ? 'Kaydediliyor…' : 'Takımı kaydet'}</button>
      <p className="hint">İki oyuncu da BirEksik üyesi olmalı. Bir kişi tek takımda yer alabilir.</p>
    </div>
  )
}
