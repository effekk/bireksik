import { useEffect, useState } from 'react'
import { ME } from '../data/mock.js'
import { adminBroadcast, adminReports, adminIgPhotos } from '../lib/api.js'
import { trError } from '../lib/supabase.js'

// Genel admin paneli (sadece is_dev): duyuru gönder + şikayet kutusu.
export default function AdminPage() {
  if (!ME.dev) {
    return <div className="admin-raffle"><p className="meta">Bu sayfa sadece yöneticiler içindir.</p></div>
  }
  return (
    <div className="admin-raffle admin-page">
      <h1>⚙️ Admin paneli</h1>
      <p className="meta"><a className="link" href="#admin-cekilis">🎾 Çekiliş yönetimi →</a></p>
      <Broadcast />
      <IgPhotos />
      <Reports />
    </div>
  )
}

function IgPhotos() {
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { adminIgPhotos().then(setItems, (e) => setErr(trError(e))) }, [])
  const fmt = (d) => d ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : ''
  return (
    <section className="panel">
      <h2>📸 Instagram’da paylaşılabilir fotoğraflar</h2>
      <p className="meta small">Sahiplerinin “Instagram’da paylaşılabilir” dediği fotoğraflar. Fotoğrafa dokununca maç sayfası açılır; indirmek için fotoğrafa uzun bas / sağ tık → kaydet.</p>
      {err && <p className="err">{err}</p>}
      {items && items.length === 0 && <p className="meta">Henüz izinli fotoğraf yok.</p>}
      {!items && !err && <p className="meta">Yükleniyor…</p>}
      {items && items.length > 0 && (
        <div className="gal-grid">
          {items.map((it) => (
            <a key={it.matchId} className="gal-card" href={'#mac-' + it.matchId}>
              <div className="gal-img"><img src={it.url} alt="Maç fotoğrafı" loading="lazy" decoding="async" /></div>
              <div className="gal-meta">
                <b>{it.place}</b>
                <small>{fmt(it.startsAt)}{it.uploaderName ? ` · ${it.uploaderName}` : ''}</small>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  )
}

function Broadcast() {
  const [text, setText] = useState('')
  const [email, setEmail] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const send = async () => {
    if (text.trim().length < 2 || busy) return
    if (email && !window.confirm('Bu duyuru TÜM kullanıcılara e-posta olarak da gidecek. Emin misin?')) return
    setBusy(true); setErr(''); setMsg('')
    try {
      const n = await adminBroadcast(text.trim(), email)
      setMsg(`Duyuru ${n} kişiye gönderildi${email ? ' (e-posta dahil)' : ''}.`)
      setText('')
    } catch (e) { setErr(trError(e)) } finally { setBusy(false) }
  }

  return (
    <section className="panel">
      <h2>📣 Duyuru gönder</h2>
      <p className="meta small">Tüm kullanıcılara uygulama içi bildirim gider. İstersen e-posta da gönderebilirsin.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={300}
        placeholder="Örn: Bu hafta sonu padel turnuvası var, kayıtlar açıldı!" />
      <label className="ap-check">
        <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} />
        <span>E-posta olarak da gönder</span>
      </label>
      {msg && <p className="reported">{msg}</p>}
      {err && <p className="err">{err}</p>}
      <button className="btn primary" disabled={busy || text.trim().length < 2} onClick={send}>
        {busy ? 'Gönderiliyor…' : 'Duyuruyu gönder'}
      </button>
    </section>
  )
}

function Reports() {
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    adminReports().then(setList, (e) => setErr(trError(e)))
  }, [])

  return (
    <section className="panel">
      <h2>🚩 Şikayetler</h2>
      {err && <p className="err">{err}</p>}
      {list && list.length === 0 && <p className="meta">Henüz şikayet yok.</p>}
      {list && list.length > 0 && (
        <ul className="ap-reports">
          {list.map((r) => (
            <li key={r.id}>
              <div className="ap-rep-top">
                <b>{r.reason}</b>
                <span className="meta small">{r.createdAt ? r.createdAt.toLocaleString('tr-TR') : ''}</span>
              </div>
              <p className="meta">
                <a className="plink" href={'#kisi-' + r.reported}>{r.reportedName || 'Kullanıcı'}</a> hakkında ·
                bildiren: <a className="plink" href={'#kisi-' + r.reporter}>{r.reporterName || 'Kullanıcı'}</a>
              </p>
              {r.detail && <p className="ap-rep-detail">“{r.detail}”</p>}
            </li>
          ))}
        </ul>
      )}
      {!list && !err && <p className="meta">Yükleniyor…</p>}
    </section>
  )
}
