import { useEffect, useRef, useState } from 'react'
import { ME, USERS } from '../data/mock.js'
import { loadMatchPhoto, uploadMatchPhoto, approveMatch, setPhotoConsent } from '../lib/api.js'
import { trError } from '../lib/supabase.js'
import { useGuest } from '../lib/guest.js'

// Maç fotoğrafı: maç bittikten sonraki 12 saat içinde o maçın bir oyuncusu yükler.
export default function MatchPhoto({ match }) {
  const guest = useGuest()
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [approving, setApproving] = useState(false)
  const [err, setErr] = useState('')
  const [consent, setConsent] = useState(false)
  const fileRef = useRef(null)

  const sinceStartH = (Date.now() - match.start.getTime()) / 3600000
  const started = sinceStartH >= 0
  const windowOpen = sinceStartH >= 0 && sinceStartH <= 24
  const isParticipant = !guest && (match.host === ME.id || (match.joins || []).some((j) => j.u === ME.id))

  async function refresh() {
    try {
      const p = await loadMatchPhoto(match.id)
      setPhoto(p)
      if (p?.mine) setConsent(!!p.igConsent) // kayıtlı izni kutuya yansıt
    } catch (_) {} finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [match.id])

  async function onPick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setErr(''); setBusy(true)
    try {
      await uploadMatchPhoto(match.id, file, consent)
      await refresh()
    } catch (ex) { setErr(trError(ex)) } finally { setBusy(false) }
  }

  if (!started) return null // maç başlamadan foto alanı yok

  const canUpload = isParticipant && windowOpen && (!photo || photo.mine)

  return (
    <section className="panel match-photo">
      <h2>Maç fotoğrafı</h2>

      {photo ? (
        <figure className="mp-fig">
          <img src={photo.url} alt="Maç fotoğrafı" loading="lazy" decoding="async" />
          <figcaption>
            {photo.uploader === ME.id ? 'Sen yükledin' : `${USERS[photo.uploader]?.name || 'Bir oyuncu'} yükledi`}
          </figcaption>
          {isParticipant && (
            <div className="mp-approve">
              <p className="meta small">{photo.approvals} onay · Maçın çekilişe sayılması için yükleyen hariç en az 2 onay gerekiyor.</p>
              {photo.mine ? (
                <>
                  <p className="meta small">Fotoğrafı sen yükledin; onayı diğer oyuncular verir.</p>
                  <label className="mp-consent">
                    <input type="checkbox" checked={consent}
                      onChange={async (e) => { const v = e.target.checked; setConsent(v); try { await setPhotoConsent(match.id, v); await refresh() } catch (ex) { setErr(trError(ex)) } }} />
                    <span>Bu fotoğraf BirEksik’in Instagram’ında paylaşılabilir.</span>
                  </label>
                </>
              ) : photo.approvedByMe ? (
                <p className="reported">Bu maçın oynandığını onayladın ✓</p>
              ) : (
                <button type="button" className="btn primary" disabled={approving}
                  onClick={async () => { setApproving(true); setErr(''); try { await approveMatch(match.id); await refresh() } catch (ex) { setErr(trError(ex)) } finally { setApproving(false) } }}>
                  {approving ? 'Gönderiliyor…' : 'Bu maç oynandı, onaylıyorum'}
                </button>
              )}
            </div>
          )}
        </figure>
      ) : (
        <p className="meta small">
          {loading ? 'Yükleniyor…'
            : windowOpen ? (isParticipant ? 'Henüz fotoğraf yok. Maçın geçerli sayılması için bir oyuncunun fotoğraf eklemesi gerekiyor.' : 'Henüz fotoğraf eklenmedi.')
            : 'Bu maça fotoğraf eklenmedi.'}
        </p>
      )}

      {canUpload && (
        <div className="mp-upload">
          {!photo && (
            <label className="mp-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>Bu fotoğraf BirEksik’in Instagram’ında paylaşılabilir. (isteğe bağlı)</span>
            </label>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} />
          <button type="button" className="btn primary" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Yükleniyor…' : photo ? 'Fotoğrafı değiştir' : 'Maç fotoğrafı ekle'}
          </button>
          <p className="hint">Maç bitişinden sonra 24 saat içinde ekleyebilirsin. Fotoğraf telefonunda küçültülüp yüklenir.</p>
        </div>
      )}

      {err && <p className="err">{err}</p>}
    </section>
  )
}
