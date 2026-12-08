import { useRef, useState } from 'react'
import Logo from './Logo.jsx'
import { GENDERS, POSITIONS, SPORTS } from '../data/mock.js'
import { cleanInstagram, SKILL_LEVELS } from '../lib/util.js'
import { uploadPhoto } from '../lib/api.js'

const LEVEL_INIT = Object.fromEntries(SPORTS.map((s) => [s.key, 'Orta']))
const MAX_MB = 5

// İlk giriş karşılama + kurulum ekranı.
// İsim ve oynanan sporlar burada bir kerede ayarlanır.
export default function Welcome({ onDone }) {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('')
  const [sports, setSports] = useState(['padel', 'halisaha'])
  const [level, setLevel] = useState(LEVEL_INIT)
  const [positions, setPositions] = useState([])
  const [phone, setPhone] = useState('')
  const [instagram, setInstagram] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [photoErr, setPhotoErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const photoInput = useRef(null)

  const first = name.trim().split(' ')[0]

  const pickPhoto = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setPhotoErr('Lütfen bir fotoğraf seç.')
    if (file.size > MAX_MB * 1024 * 1024) return setPhotoErr(`Fotoğraf ${MAX_MB} MB'tan küçük olmalı.`)
    setPhotoErr('')
    if (preview) URL.revokeObjectURL(preview)
    setPhotoFile(file)
    setPreview(URL.createObjectURL(file))
  }
  const clearPhoto = () => {
    if (preview) URL.revokeObjectURL(preview)
    setPhotoFile(null)
    setPreview('')
  }
  const toggleSport = (k) => setSports((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]))
  const togglePos = (p) => setPositions((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]))
  const valid = name.trim().length >= 2 && sports.length >= 1

  const submit = async () => {
    if (!valid || busy) return
    setBusy(true); setErr('')
    try {
      // Profil fotoğrafı (isteğe bağlı) — kayıt tamamlanmadan yükle; hata olursa engelleme
      if (photoFile) {
        try { await uploadPhoto(photoFile) } catch { /* fotoğraf opsiyonel, atla */ }
      }
      await onDone({
        name: name.trim(),
        age: age ? Number(age) : null,
        gender: gender || null,
        sports,
        level,
        positions: sports.includes('halisaha') ? positions : [],
        phone: phone.trim(),
        instagram: cleanInstagram(instagram),
      })
    } catch (e) {
      setErr(e?.message || 'Kaydedilemedi, tekrar dene.')
      setBusy(false)
    }
  }

  return (
    <div className="welcome">
      <div className="wel-card">
        <div className="wel-top"><Logo size={34} /></div>
        <h1 className="wel-hi">{first ? `Hoş geldin, ${first}! 👋` : 'BirEksik’e hoş geldin! 👋'}</h1>
        <p className="meta">Seni biraz tanıyalım ki maçlarda doğru kişilerle eşleşelim. Hepsini sonra profilinden değiştirebilirsin.</p>

        <div className="photo-pick wel-photo">
          <button type="button" className="photo-btn" onClick={() => photoInput.current?.click()} aria-label="Profil fotoğrafı ekle">
            {preview
              ? <span className="avatar has-photo xl"><img src={preview} alt="" width="80" height="80" /></span>
              : <span className="avatar xl">{first ? first[0].toUpperCase() : '🙂'}</span>}
            <span className="cam" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </span>
          </button>
          <input ref={photoInput} type="file" accept="image/*" hidden onChange={pickPhoto} />
          <div className="photo-actions">
            <button type="button" className="link" onClick={() => photoInput.current?.click()}>{preview ? 'Fotoğrafı değiştir' : 'Profil fotoğrafı ekle'}</button>
            {preview && <button type="button" className="link muted" onClick={clearPhoto}>Kaldır</button>}
          </div>
          <p className="meta small">İsteğe bağlı — sonra profilinden de ekleyebilirsin.</p>
          {photoErr && <p className="err">{photoErr}</p>}
        </div>

        <label className="wel-field">Adın <small>(diğer oyuncular bu ismi görecek)</small>
          <input value={name} maxLength={40} autoFocus onChange={(e) => setName(e.target.value)} placeholder="Örn: Efe K." />
        </label>

        <div className="wel-field two">
          <label>Yaşın <small>(isteğe bağlı)</small>
            <input type="number" inputMode="numeric" min={13} max={99} value={age} onChange={(e) => setAge(e.target.value)} placeholder="Örn: 21" />
          </label>
          <label>Cinsiyet <small>(isteğe bağlı)</small>
            <select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="">Seçilmedi</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
        </div>

        <label className="wel-field">Telefon <small>(maç hatırlatmaları için, isteğe bağlı)</small>
          <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xx xxx xx xx" />
        </label>

        <label className="wel-field">Instagram <small>(isteğe bağlı — kiminle oynadığın görünsün)</small>
          <div className="ig-input"><span>@</span><input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="kullanici.adi" autoCapitalize="none" autoCorrect="off" /></div>
        </label>

        <div className="wel-field">
          Hangi sporları oynuyorsun?
          <div className="wel-sports">
            {SPORTS.map((s) => {
              const on = sports.includes(s.key)
              return (
                <div key={s.key} className={'wel-sport ' + s.key + (on ? ' on' : '')}>
                  <button type="button" className="wel-sport-head" onClick={() => toggleSport(s.key)}>
                    <span className={'wel-check' + (on ? ' on' : '')} aria-hidden="true">{on ? '✓' : ''}</span>
                    <b>{s.label}</b>
                  </button>
                  {on && s.key !== 'kosu' && (
                    <div className="wel-sport-body">
                      <label>Seviyen
                        <select value={level[s.key]} onChange={(e) => setLevel((l) => ({ ...l, [s.key]: e.target.value }))}>
                          {SKILL_LEVELS.map((l) => <option key={l}>{l}</option>)}
                        </select>
                      </label>
                      {s.key === 'halisaha' && (
                        <div className="pos-block">
                          <span>Pozisyonların <small>(birden fazla seçebilirsin)</small></span>
                          <div className="pos-row">
                            {POSITIONS.map((p) => (
                              <button type="button" key={p} className={'pos-tag btn-like' + (positions.includes(p) ? ' on' : '')} onClick={() => togglePos(p)}>{p}</button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {err && <p className="err">{err}</p>}
        <button className="btn primary big wel-go" disabled={!valid || busy} onClick={submit}>
          {busy ? 'Kaydediliyor…' : 'Hadi başlayalım 🎾'}
        </button>
        <p className="meta small">En az adını ve bir spor seçmen yeterli.</p>
      </div>
    </div>
  )
}
