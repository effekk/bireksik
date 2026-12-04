import { useEffect, useState } from 'react'
import { ME } from '../data/mock.js'
import { trError } from '../lib/supabase.js'
import {
  adminAllPlayers, adminPhotos, adminRaffleStatus, adminRunRaffle,
  adminFlagMatch, adminDisqualify, adminSourceCounts,
} from '../lib/api.js'

function fmtDT(d) {
  if (!d) return ''
  const x = typeof d === 'string' ? new Date(d) : d
  return x.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function AdminRaffle() {
  const [players, setPlayers] = useState([])
  const [photos, setPhotos] = useState([])
  const [status, setStatus] = useState(null)   // {drawn_at, winner, backup1, backup2}
  const [result, setResult] = useState(null)   // [{role,name,tickets}]
  const [sources, setSources] = useState([])   // [{source, members}]
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function refresh() {
    try {
      const [pl, ph, st] = await Promise.all([adminAllPlayers(), adminPhotos(), adminRaffleStatus()])
      setPlayers(pl); setPhotos(ph); setStatus(st)
    } catch (e) { setErr(trError(e)) }
    // Kaynak sayımı ayrı: migration henüz çalışmadıysa sayfayı bozmasın
    adminSourceCounts().then(setSources, () => {})
  }
  useEffect(() => { refresh() }, [])

  if (!ME.dev) {
    return <div className="admin-raffle"><a href="#maclar" className="back">← Maçlar</a><p className="err">Bu sayfa yalnızca yöneticiye açık.</p></div>
  }

  const drawn = !!status?.drawn_at

  async function draw() {
    if (!confirm('Çekilişi şimdi yapmak istediğine emin misin? Bir kez yapılır, geri alınamaz.')) return
    setBusy(true); setErr('')
    try { setResult(await adminRunRaffle()); await refresh() }
    catch (e) { setErr(trError(e)) } finally { setBusy(false) }
  }
  async function toggleDQ(p) {
    setBusy(true); setErr('')
    try { await adminDisqualify(p.userId, !p.disqualified); await refresh() }
    catch (e) { setErr(trError(e)) } finally { setBusy(false) }
  }
  async function toggleFlag(ph) {
    setBusy(true); setErr('')
    try { await adminFlagMatch(ph.matchId, !ph.flagged); await refresh() }
    catch (e) { setErr(trError(e)) } finally { setBusy(false) }
  }

  return (
    <div className="admin-raffle">
      <a href="#maclar" className="back">← Maçlar</a>
      <h1>Çekiliş — Yönetim</h1>
      {err && <p className="err">{err}</p>}

      {/* SONUÇ / ÇEKİLİŞ */}
      <section className="panel ar-draw">
        {drawn ? (
          <div className="ar-winners">
            <h2>Çekiliş yapıldı ✓</h2>
            <p className="meta small">{fmtDT(status.drawn_at)}</p>
            <div className="ar-win-row"><span className="ar-role asil">ASİL</span><b>{status.winner || '—'}</b></div>
            <div className="ar-win-row"><span className="ar-role">1. YEDEK</span><b>{status.backup1 || '—'}</b></div>
            <div className="ar-win-row"><span className="ar-role">2. YEDEK</span><b>{status.backup2 || '—'}</b></div>
          </div>
        ) : result ? (
          <div className="ar-winners">
            <h2>Kazananlar 🎉</h2>
            {result.map((r) => (
              <div key={r.role} className="ar-win-row">
                <span className={'ar-role' + (r.role === 'asil' ? ' asil' : '')}>{r.role === 'asil' ? 'ASİL' : r.role === 'yedek1' ? '1. YEDEK' : '2. YEDEK'}</span>
                <b>{r.name}</b><small>{r.tickets} hak</small>
              </div>
            ))}
          </div>
        ) : (
          <>
            <h2>Çekilişi başlat</h2>
            <p className="meta small">Hakkı fazla olanın kazanma şansı orantılı olarak yüksektir. 1 asil + 2 yedek seçilir.</p>
            <button type="button" className="btn primary big" disabled={busy} onClick={draw}>
              {busy ? 'Çekiliyor…' : 'Ağırlıklı çekilişi yap'}
            </button>
          </>
        )}
      </section>

      {/* ÜYE KAYNAĞI (reklam ölçümü) */}
      {sources.length > 0 && (
        <section className="panel">
          <h2>Üye kaynağı</h2>
          <p className="meta small">Hangi kaynaktan kaç kişi üye oldu. Reklam linki: bireksik.com/?utm_source=meta&utm_campaign=cekilis</p>
          <ul className="ar-list">
            {sources.map((s) => (
              <li key={s.source}>
                <span className="ar-nm">{s.source === 'meta' ? '📣 Meta (reklam)' : s.source}</span>
                <b className="ar-tk">{s.members} üye</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* KATILIMCILAR */}
      <section className="panel">
        <h2>Katılımcılar <span className="kcount">{players.length}</span></h2>
        <ul className="ar-list">
          {players.map((p) => (
            <li key={p.userId} className={p.disqualified ? 'dq' : ''}>
              <span className="ar-nm">{p.name}</span>
              <b className="ar-tk">{p.tickets} hak</b>
              <button type="button" className={'link ' + (p.disqualified ? '' : 'danger-link')} disabled={busy} onClick={() => toggleDQ(p)}>
                {p.disqualified ? 'Geri al' : 'Diskalifiye'}
              </button>
            </li>
          ))}
          {players.length === 0 && <li className="meta small">Henüz katılımcı yok.</li>}
        </ul>
      </section>

      {/* FOTOĞRAFLAR / MODERASYON */}
      <section className="panel">
        <h2>Fotoğraflar</h2>
        <p className="meta small">IG rozeti = Instagram'da paylaşım izni verilmiş. Şüpheli maçı işaretleyince puanları düşer.</p>
        <ul className="ar-photos">
          {photos.map((ph) => (
            <li key={ph.matchId} className={ph.flagged ? 'flagged' : ''}>
              <a href={'#mac-' + ph.matchId} className="ar-thumb"><img src={ph.url} alt="" loading="lazy" /></a>
              <div className="ar-pmeta">
                <b>{ph.place}</b>
                <small>{fmtDT(ph.startsAt)} · {ph.uploader} · {ph.approvals} onay</small>
                <div className="ar-badges">
                  {ph.igConsent && <span className="ar-ig">📸 IG izni</span>}
                  {ph.flagged && <span className="ar-flag">İşaretli</span>}
                </div>
              </div>
              <button type="button" className={'link ' + (ph.flagged ? '' : 'danger-link')} disabled={busy} onClick={() => toggleFlag(ph)}>
                {ph.flagged ? 'İşareti kaldır' : 'Şüpheli işaretle'}
              </button>
            </li>
          ))}
          {photos.length === 0 && <li className="meta small">Henüz fotoğraf yok.</li>}
        </ul>
      </section>
    </div>
  )
}
