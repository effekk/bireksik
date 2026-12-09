import { useEffect, useState } from 'react'
import { useGuest } from '../lib/guest.js'
import { trError } from '../lib/supabase.js'
import {
  clubBySlug, clubMembers, clubTournaments, joinClub, leaveClub,
  clubAddMember, clubRemoveMember, clubSetRole, clubUpdateInfo,
  createTournament, setTournamentStatus, deleteTournament, loadPeople,
} from '../lib/api.js'

const STATUS = {
  registration: { label: 'Kayıtlar açık', cls: 'open' },
  bracket: { label: 'Fikstür belli', cls: 'live' },
  done: { label: 'Tamamlandı', cls: 'done' },
}
const DEFAULT_SLUG = 'iue-padel'

export default function ClubPage({ slug, onAuth }) {
  const guest = useGuest()
  const s = slug || DEFAULT_SLUG
  const [club, setClub] = useState(undefined)
  const [members, setMembers] = useState([])
  const [tourneys, setTourneys] = useState([])
  const [err, setErr] = useState('')

  async function load() {
    try {
      const c = await clubBySlug(s)
      setClub(c)
      if (c) {
        const [m, t] = await Promise.all([clubMembers(c.id), clubTournaments(c.id)])
        setMembers(m); setTourneys(t)
      }
    } catch (e) { setErr(trError(e)) }
  }
  useEffect(() => { load() }, [s])

  if (club === undefined) return <div className="club-theme club-page"><p className="meta">Yükleniyor…</p></div>
  if (club === null) return <div className="club-theme club-page"><a href="#maclar" className="back">← BirEksik</a><p className="meta">Kulüp bulunamadı.</p></div>

  return (
    <div className="club-theme club-page">
      <a href="#maclar" className="back">← BirEksik</a>

      <header className="club-hero">
        {club.logo && (
          <picture className="club-logo">
            <img src={club.logo} alt={club.name} width="120" height="120" />
          </picture>
        )}
        <span className="club-kicker">BirEksik iş birliğiyle</span>
        <h1>{club.name}</h1>
        {club.tagline && <p className="club-sub">{club.tagline}</p>}
        {club.about && <p>{club.about}</p>}
        {!guest && !club.isMember && !club.isAdmin && (
          <button type="button" className="btn primary" onClick={async () => { try { await joinClub(club.id); load() } catch (e) { setErr(trError(e)) } }}>Kulübe katıl</button>
        )}
        {!guest && club.isMember && !club.isAdmin && (
          <button type="button" className="link muted" onClick={async () => { try { await leaveClub(club.id); load() } catch (e) { setErr(trError(e)) } }}>Kulüpten ayrıl</button>
        )}
        {guest && <p className="meta small">Kulübe katılmak için <button type="button" className="link" onClick={() => onAuth?.('signup')}>üye ol</button>.</p>}
      </header>

      {err && <p className="err">{err}</p>}

      {club.isAdmin && <InfoEditor club={club} onDone={load} />}

      {/* İLETİŞİM / ULAŞIM */}
      {(club.phone || club.email || club.instagram || club.address || club.mapsUrl) && (
        <section className="club-sec">
          <h2>İletişim & Ulaşım</h2>
          <ul className="club-contact">
            {club.phone && <li>📞 <a href={'tel:' + club.phone}>{club.phone}</a></li>}
            {club.email && <li>✉️ <a href={'mailto:' + club.email}>{club.email}</a></li>}
            {club.instagram && <li>📸 <a href={'https://instagram.com/' + club.instagram} target="_blank" rel="noopener">@{club.instagram}</a></li>}
            {club.address && <li>📍 {club.address}</li>}
            {club.mapsUrl && <li>🗺️ <a href={club.mapsUrl} target="_blank" rel="noopener">Haritada aç</a></li>}
          </ul>
        </section>
      )}

      {/* TURNUVALAR */}
      <section className="club-sec">
        <h2>Turnuvalar</h2>
        {tourneys.length === 0 && <p className="meta">Şu an turnuva yok.</p>}
        <div className="trn-list">
          {tourneys.map((t) => {
            const st = STATUS[t.status] || { label: t.status, cls: '' }
            return (
              <div key={t.id} className="trn-card">
                <a href={'#turnuva-' + t.slug} className="trn-card-main">
                  <div className="trn-top"><b>{t.title}</b><span className={'trn-badge ' + st.cls}>{st.label}</span></div>
                  <p className="meta small">{t.teams}/{t.size} takım</p>
                </a>
                {club.isAdmin && (
                  <div className="trn-admin">
                    {t.status !== 'registration'
                      ? <button type="button" className="link" onClick={async () => { try { await setTournamentStatus(t.id, 'registration'); load() } catch (e) { setErr(trError(e)) } }}>Kayıtları aç</button>
                      : <button type="button" className="link" onClick={async () => { try { await setTournamentStatus(t.id, 'done'); load() } catch (e) { setErr(trError(e)) } }}>Kapat</button>}
                    <button type="button" className="link danger" onClick={async () => { if (window.confirm('Turnuva silinsin mi? Takımlar ve fikstür silinir.')) { try { await deleteTournament(t.id); load() } catch (e) { setErr(trError(e)) } } }}>Sil</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
        {club.isAdmin && <NewTournament clubId={club.id} onDone={load} />}
      </section>

      {/* ÜYELER */}
      <section className="club-sec">
        <h2>Üyeler <span className="trn-count">{members.length}</span></h2>
        {members.length === 0 && <p className="meta">Henüz üye yok.</p>}
        <ul className="club-members">
          {members.map((m) => (
            <li key={m.id}>
              <a className="plink" href={'#kisi-' + m.id}>{m.name}</a>
              {m.role === 'admin' && <span className="role-badge">yönetici</span>}
              {club.isAdmin && !m.mine && (
                <span className="cm-actions">
                  <button type="button" className="link" onClick={async () => { try { await clubSetRole(club.id, m.id, m.role === 'admin' ? 'member' : 'admin'); load() } catch (e) { setErr(trError(e)) } }}>{m.role === 'admin' ? 'yöneticiliği al' : 'yönetici yap'}</button>
                  <button type="button" className="link danger" onClick={async () => { try { await clubRemoveMember(club.id, m.id); load() } catch (e) { setErr(trError(e)) } }}>çıkar</button>
                </span>
              )}
            </li>
          ))}
        </ul>
        {club.isAdmin && <AddMember clubId={club.id} onDone={load} />}
      </section>
    </div>
  )
}

function InfoEditor({ club, onDone }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ ...club })
  const [err, setErr] = useState('')
  const save = async () => {
    setErr('')
    try { await clubUpdateInfo(club.id, f); setOpen(false); onDone() } catch (e) { setErr(trError(e)) }
  }
  if (!open) return <section className="club-sec"><button type="button" className="link" onClick={() => { setF({ ...club }); setOpen(true) }}>⚙️ Kulüp bilgilerini düzenle</button></section>
  return (
    <section className="club-sec admin-strip">
      <h2>Kulüp bilgileri</h2>
      <div className="club-edit">
        {[['name', 'Kulüp adı'], ['tagline', 'Alt başlık'], ['phone', 'Telefon'], ['email', 'E-posta'], ['instagram', 'Instagram (@ olmadan)'], ['address', 'Adres'], ['mapsUrl', 'Harita linki']].map(([k, label]) => (
          <label key={k}>{label}<input value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}
        <label>Hakkında<textarea rows={3} value={f.about || ''} onChange={(e) => setF({ ...f, about: e.target.value })} /></label>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="ap-confirm-btns">
        <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Vazgeç</button>
        <button type="button" className="btn primary" onClick={save}>Kaydet</button>
      </div>
    </section>
  )
}

function NewTournament({ clubId, onDone }) {
  const [title, setTitle] = useState('')
  const [size, setSize] = useState(16)
  const [err, setErr] = useState('')
  const create = async () => {
    if (title.trim().length < 2) return setErr('Turnuva adı gir.')
    setErr('')
    try { await createTournament(clubId, title.trim(), Number(size)); setTitle(''); onDone() } catch (e) { setErr(trError(e)) }
  }
  return (
    <div className="new-trn">
      <h3>Yeni turnuva aç</h3>
      <div className="new-trn-row">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Turnuva adı (örn: Bahar Kupası)" />
        <select value={size} onChange={(e) => setSize(e.target.value)} aria-label="Takım sayısı">
          {[4, 8, 16, 32].map((n) => <option key={n} value={n}>{n} takım</option>)}
        </select>
        <button type="button" className="btn primary" onClick={create}>Aç</button>
      </div>
      {err && <p className="err">{err}</p>}
    </div>
  )
}

function AddMember({ clubId, onDone }) {
  const [q, setQ] = useState('')
  const [people, setPeople] = useState([])
  const [err, setErr] = useState('')
  useEffect(() => { loadPeople().then(setPeople).catch(() => {}) }, [])
  const matches = q.trim().length < 2 ? [] :
    people.filter((p) => (p.name || '').toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6)
  return (
    <div className="add-member">
      <h3>Üye ekle</h3>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Üye ara (isim)" />
      {matches.length > 0 && (
        <ul className="trn-results">
          {matches.map((p) => (
            <li key={p.id}><button type="button" className="link" onClick={async () => { try { await clubAddMember(clubId, p.id); setQ(''); onDone() } catch (e) { setErr(trError(e)) } }}>{p.name} ekle</button></li>
          ))}
        </ul>
      )}
      {err && <p className="err">{err}</p>}
    </div>
  )
}
