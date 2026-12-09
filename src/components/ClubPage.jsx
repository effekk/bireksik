import { useEffect, useRef, useState } from 'react'
import { useGuest } from '../lib/guest.js'
import { trError } from '../lib/supabase.js'
import {
  clubBySlug, clubMembers, clubTournaments, joinClub, leaveClub,
  clubAddMember, clubRemoveMember, clubSetRole, clubUpdateInfo,
  createTournament, setTournamentStatus, deleteTournament, loadPeople,
  clubMedia, clubAddPhoto, clubDeletePhoto,
} from '../lib/api.js'
import PhotoCropper from './PhotoCropper.jsx'

const STATUS = {
  registration: { label: 'Kayıtlar açık', cls: 'open' },
  bracket: { label: 'Fikstür belli', cls: 'live' },
  done: { label: 'Tamamlandı', cls: 'done' },
}
const DEFAULT_SLUG = 'iue-padel'

function useInView(threshold = 0.3) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen]
}

// Görününce 0'dan değere sayan rakam
function CountNum({ value }) {
  const [ref, seen] = useInView(0.4)
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    let raf
    const start = performance.now(); const dur = 900
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur)
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, value])
  return <b ref={ref}>{n}</b>
}

export default function ClubPage({ slug, onAuth }) {
  const guest = useGuest()
  const s = slug || DEFAULT_SLUG
  const [club, setClub] = useState(undefined)
  const [members, setMembers] = useState([])
  const [tourneys, setTourneys] = useState([])
  const [media, setMedia] = useState([])
  const [err, setErr] = useState('')
  const trnRef = useRef(null)

  async function load() {
    try {
      const c = await clubBySlug(s)
      setClub(c)
      if (c) {
        const [m, t] = await Promise.all([clubMembers(c.id), clubTournaments(c.id)])
        setMembers(m); setTourneys(t)
        // Medya ayrı çekilir: 48 numaralı migrasyon çalışmadıysa sayfa yine de açılsın.
        clubMedia(c.id).then(setMedia).catch(() => setMedia([]))
      }
    } catch (e) { setErr(trError(e)) }
  }
  useEffect(() => { load() }, [s])

  if (club === undefined) return <div className="clubx"><p className="meta" style={{ padding: 24 }}>Yükleniyor…</p></div>
  if (club === null) return <div className="clubx"><a href="#maclar" className="clubx-back">← BirEksik</a><p className="meta" style={{ padding: 24 }}>Kulüp bulunamadı.</p></div>

  const openT = tourneys.find((t) => t.status === 'registration')
  const aboutPhoto = media.find((p) => p.kind === 'about')
  const moments = media.filter((p) => p.kind === 'moment')
  const champions = media.filter((p) => p.kind === 'champion')

  return (
    <div className="clubx club-theme">
      <a href="#maclar" className="clubx-back">← BirEksik</a>

      {/* HERO */}
      <header className="cx-hero">
        <div className="cx-hero-inner reveal">
          {club.logo && <img className="cx-logo" src={club.logo} alt={club.name} width="132" height="132" />}
          <div className="cx-hero-text">
          <span className="cx-kicker">📍 İzmir · BirEksik iş birliğiyle</span>
          <h1>{club.name}</h1>
          {club.tagline && <p className="cx-sub">{club.tagline}</p>}
          <div className="cx-btns">
            {openT
              ? <a className="btn primary" href={'#turnuva-' + openT.slug}>Turnuvaya kayıt ol →</a>
              : <button type="button" className="btn primary" onClick={() => trnRef.current?.scrollIntoView({ behavior: 'smooth' })}>Turnuvalar</button>}
            <a className="btn ghost" href="#maclar">Oyuncu bul →</a>
          </div>
          {!guest && !club.isMember && !club.isAdmin && (
            <button type="button" className="cx-join" onClick={async () => { try { await joinClub(club.id); load() } catch (e) { setErr(trError(e)) } }}>+ Kulübe katıl</button>
          )}
          {!guest && club.isMember && !club.isAdmin && (
            <button type="button" className="cx-leave" onClick={async () => { try { await leaveClub(club.id); load() } catch (e) { setErr(trError(e)) } }}>Kulüpten ayrıl</button>
          )}
          {guest && <p className="cx-note">Kulübe katılmak için <button type="button" className="link" onClick={() => onAuth?.('signup')}>üye ol</button>.</p>}
          </div>
        </div>
      </header>

      <div className="cx-body">
        {err && <p className="err">{err}</p>}

        {/* HAKKIMIZDA + istatistik */}
        <section className="cx-sec reveal">
          <span className="eyebrow">Hakkımızda</span>
          {aboutPhoto ? (
            <div className="cx-about-row">
              <div className="cx-about-txt">
                <h2 className="lead">{club.tagline || 'Sahada buluşan topluluk.'}</h2>
                {club.about && <p className="sub">{club.about}</p>}
              </div>
              <div className="cx-about-media">
                <img className="cx-about-img" src={aboutPhoto.url} alt={club.name} />
                {club.isAdmin && <button type="button" className="media-del" title="Fotoğrafı sil" onClick={async () => { if (window.confirm('Hakkımızda fotoğrafı silinsin mi?')) { try { await clubDeletePhoto(aboutPhoto.id); load() } catch (e) { setErr(trError(e)) } } }}>Sil</button>}
              </div>
            </div>
          ) : (
            <>
              <h2 className="lead">{club.tagline || 'Sahada buluşan topluluk.'}</h2>
              {club.about && <p className="sub">{club.about}</p>}
            </>
          )}
          <div className="cx-stats">
            <div className="cx-stat"><CountNum value={tourneys.length} /><span>turnuva</span></div>
            <div className="cx-stat"><CountNum value={members.length} /><span>üye</span></div>
            <div className="cx-stat"><b>Padel</b><span>branş</span></div>
            <div className="cx-stat"><b>BirEksik</b><span>iş birliği</span></div>
          </div>
          {club.isAdmin && <MediaAdder clubId={club.id} kind="about" aspect={16 / 9} outW={1400} label={aboutPhoto ? 'Hakkımızda fotoğrafını değiştir' : 'Hakkımızda fotoğrafı ekle'} title="Hakkımızda fotoğrafı" onDone={load} />}
          {club.isAdmin && <InfoEditor club={club} onDone={load} />}
        </section>

        {/* TURNUVALAR */}
        <section className="cx-sec reveal" ref={trnRef}>
          <span className="eyebrow">Turnuvalar</span>
          <h2 className="lead">Takımını kur, fikstürde yerini al.</h2>
          {tourneys.length === 0 && <p className="sub">Şu an turnuva yok.</p>}
          <div className="trn-list cx-trn">
            {tourneys.map((t) => {
              const st = STATUS[t.status] || { label: t.status, cls: '' }
              return (
                <div key={t.id} className="trn-card">
                  <a href={'#turnuva-' + t.slug} className="trn-card-main">
                    <div className="trn-photo" aria-hidden="true" />
                    <div className="trn-body">
                      <div className="trn-top"><b>{t.title}</b><span className={'trn-badge ' + st.cls}>{st.label}</span></div>
                      <p className="meta small">{t.teams}/{t.size} takım</p>
                    </div>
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
        <section className="cx-sec reveal">
          <span className="eyebrow">Üyeler</span>
          <h2 className="lead">BirEksik'teki Üyeler <span className="trn-count">{members.length}</span></h2>
          {members.length === 0 && <p className="meta small">Henüz BirEksik'e üye olan oyuncu eklenmedi.</p>}
          <ul className="club-members">
            {members.map((m) => (
              <li key={m.id} className="cm-row">
                <a className="plink cm-link" href={'#kisi-' + m.id}>
                  {m.photo
                    ? <img className="cm-avatar" src={m.photo} alt="" loading="lazy" />
                    : <span className="cm-avatar cm-avatar-ph" aria-hidden="true">{(m.name || '?').trim().charAt(0).toUpperCase()}</span>}
                  <span className="cm-name">{m.name}</span>
                </a>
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

        {/* ANLAR ŞERİDİ */}
        {(moments.length > 0 || club.isAdmin) && (
          <section className="cx-sec reveal">
            <span className="eyebrow">Anlar</span>
            <h2 className="lead">Sahadan kareler</h2>
            {moments.length === 0 && <p className="sub">Henüz foto eklenmedi. İlk kareyi sen ekle.</p>}
            {moments.length > 0 && <MomentsStrip photos={moments} admin={club.isAdmin} onDelete={async (id) => { try { await clubDeletePhoto(id); load() } catch (e) { setErr(trError(e)) } }} />}
            {club.isAdmin && <MediaAdder clubId={club.id} kind="moment" aspect={4 / 3} outW={1100} label="Anlara foto ekle" title="Anlar fotoğrafı" onDone={load} />}
          </section>
        )}

        {/* GEÇMİŞ ŞAMPİYONLAR */}
        {(champions.length > 0 || club.isAdmin) && (
          <section className="cx-sec reveal">
            <span className="eyebrow">Şampiyonlar</span>
            <h2 className="lead">Geçmiş Şampiyonlar</h2>
            {champions.length === 0 && <p className="sub">Geçmiş şampiyonların fotoğraflarını buraya ekleyebilirsin.</p>}
            {champions.length > 0 && (
              <div className="champ-grid">
                {champions.map((c) => (
                  <figure key={c.id} className="champ">
                    <img src={c.url} alt={c.caption || 'Şampiyon'} loading="lazy" />
                    {c.caption && <figcaption>{c.caption}</figcaption>}
                    {club.isAdmin && <button type="button" className="media-del" onClick={async () => { if (window.confirm('Bu şampiyon fotoğrafı silinsin mi?')) { try { await clubDeletePhoto(c.id); load() } catch (e) { setErr(trError(e)) } } }}>Sil</button>}
                  </figure>
                ))}
              </div>
            )}
            {club.isAdmin && <MediaAdder clubId={club.id} kind="champion" aspect={4 / 3} outW={1100} label="Şampiyon ekle" title="Şampiyon fotoğrafı" withCaption onDone={load} />}
          </section>
        )}

        {/* İLETİŞİM */}
        {(club.phone || club.email || club.instagram) && (
          <section className="cx-sec reveal">
            <span className="eyebrow">İletişim</span>
            <h2 className="lead">Bize ulaş.</h2>
            <p className="sub">Belirli bir adresimiz yok — sahalarda buluşan bir topluluğuz. Bize şuradan ulaşabilirsin:</p>
            <div className="ilist">
              {club.instagram && <div className="it"><span className="k">Instagram</span><span><a href={'https://instagram.com/' + club.instagram} target="_blank" rel="noopener">@{club.instagram}</a></span></div>}
              {club.phone && <div className="it"><span className="k">Telefon</span><span><a href={'tel:' + club.phone}>{club.phone}</a></span></div>}
              {club.email && <div className="it"><span className="k">E-posta</span><span><a href={'mailto:' + club.email}>{club.email}</a></span></div>}
            </div>
          </section>
        )}

        {/* BİREKSİK ŞERİDİ */}
        <section className="cx-sec reveal">
          <div className="cx-be">
            <div>
              <span className="eyebrow light">BirEksik</span>
              <h2>Kadron eksikse, biz tamamlarız.</h2>
              <p>Partner ya da rakip mi arıyorsun? İlanını aç, eksik oyuncunu dakikalar içinde bul.</p>
              <a className="btn primary" style={{ marginTop: 20 }} href="#maclar">İlan aç / maç bul →</a>
            </div>
            <ul className="cx-be-card">
              <li><span className="ic">🎾</span> İlanını aç, seviyeni belirt</li>
              <li><span className="ic">👥</span> Eksik oyuncular katılsın</li>
              <li><span className="ic">🛡️</span> Güven Puanı ile güvenle oyna</li>
              <li><span className="ic">📍</span> Sahada buluşun</li>
            </ul>
          </div>
        </section>
      </div>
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
  if (!open) return <button type="button" className="link cx-editbtn" onClick={() => { setF({ ...club }); setOpen(true) }}>⚙️ Kulüp bilgilerini düzenle</button>
  return (
    <div className="admin-strip">
      <h3>Kulüp bilgileri</h3>
      <div className="club-edit">
        {[['name', 'Kulüp adı'], ['tagline', 'Alt başlık'], ['phone', 'Telefon'], ['email', 'E-posta'], ['instagram', 'Instagram (@ olmadan)']].map(([k, label]) => (
          <label key={k}>{label}<input value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}
        <label>Hakkında<textarea rows={3} value={f.about || ''} onChange={(e) => setF({ ...f, about: e.target.value })} /></label>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="ap-confirm-btns">
        <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Vazgeç</button>
        <button type="button" className="btn primary" onClick={save}>Kaydet</button>
      </div>
    </div>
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

// Anlar şeridi — yatay kaydırılır; merkeze gelen foto smooth büyür (coverflow).
// Performans: her karede getBoundingClientRect yerine offsetLeft/scrollLeft (reflow yok),
// transform'da CSS transition yok (rAF sürüyor), fotolar decoding=async ile peşin çözülür.
function MomentsStrip({ photos, admin, onDelete }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const items = Array.from(el.querySelectorAll('.moment'))
    let raf = 0
    let W = el.clientWidth
    let centers = items.map((it) => it.offsetLeft + it.offsetWidth / 2) // track'e göre, sabit
    const measure = () => { W = el.clientWidth; centers = items.map((it) => it.offsetLeft + it.offsetWidth / 2) }
    const render = () => {
      raf = 0
      const mid = el.scrollLeft + W / 2
      const half = W / 2
      for (let i = 0; i < items.length; i++) {
        const t = Math.max(0, 1 - Math.abs(mid - centers[i]) / half) // 1 merkezde → 0 kenarda
        const st = items[i].style
        // Merkez hafif büyür (1.06), kenardakiler küçülüp geri çekilir (0.82) → çakışma olmaz.
        st.transform = `scale(${(0.82 + 0.24 * t).toFixed(3)})`
        st.opacity = (0.5 + 0.5 * t).toFixed(3)
        st.zIndex = t > 0.5 ? '2' : '1'
      }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(render) }
    const onResize = () => { measure(); render() }
    measure(); render()
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    return () => { el.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); if (raf) cancelAnimationFrame(raf) }
  }, [photos])
  return (
    <div className="moments" ref={ref}>
      {photos.map((p) => (
        <div key={p.id} className="moment">
          <img src={p.url} alt={p.caption || ''} decoding="async" draggable="false" />
          {admin && <button type="button" className="media-del" onClick={() => { if (window.confirm('Bu foto silinsin mi?')) onDelete(p.id) }}>Sil</button>}
        </div>
      ))}
    </div>
  )
}

// Admin: foto ekleme (kırpma penceresini açar). withCaption → önce başlık ister (şampiyon).
function MediaAdder({ clubId, kind, aspect, outW, label, title, withCaption, onDone }) {
  const [open, setOpen] = useState(false)
  const [caption, setCaption] = useState('')
  const [err, setErr] = useState('')
  const start = () => {
    if (withCaption && caption.trim().length < 2) { setErr('Önce başlık yaz (örn: 2026 Kış · Ahmet & Mehmet).'); return }
    setErr(''); setOpen(true)
  }
  return (
    <div className="media-adder">
      {withCaption && (
        <input className="media-cap" value={caption} onChange={(e) => setCaption(e.target.value)}
          placeholder="Şampiyon başlığı (örn: 2026 Kış · Ahmet & Mehmet)" />
      )}
      <button type="button" className="link" onClick={start}>＋ {label}</button>
      {err && <p className="err">{err}</p>}
      {open && (
        <PhotoCropper aspect={aspect} outW={outW} title={title}
          onCancel={() => setOpen(false)}
          onSave={async (url) => {
            try { await clubAddPhoto(clubId, kind, url, withCaption ? caption.trim() : null); setOpen(false); setCaption(''); onDone() }
            catch (e) { setErr(trError(e)); setOpen(false) }
          }} />
      )}
    </div>
  )
}
