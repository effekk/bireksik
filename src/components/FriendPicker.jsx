import { useEffect, useRef, useState } from 'react'
import { loadPeople } from '../lib/api.js'
import { USERS } from '../data/mock.js'

// Kişileri bir kez çek, bileşenler arasında paylaş
let PEOPLE_CACHE = null

const norm = (s) => (s || '').toLocaleLowerCase('tr').replace(/İ/g, 'i')

// BirEksik hesabı olan arkadaşları ad ile seçtiren alan. value: uuid[], onChange: (uuid[]) => void
export default function FriendPicker({ value = [], onChange, max = 3, exclude = [], label = 'Arkadaşının adını yaz…' }) {
  const [q, setQ] = useState('')
  const [people, setPeople] = useState(PEOPLE_CACHE || [])
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    if (PEOPLE_CACHE) { setPeople(PEOPLE_CACHE); return }
    loadPeople().then((p) => { PEOPLE_CACHE = p; setPeople(p) }).catch(() => {})
  }, [])
  useEffect(() => {
    const onDoc = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const ex = new Set([...exclude, ...value])
  const nq = norm(q.trim())
  const results = nq
    ? people.filter((p) => !ex.has(p.id) && norm(p.name).includes(nq)).slice(0, 6)
    : []
  const nameOf = (id) => USERS[id]?.name || people.find((p) => p.id === id)?.name || 'Oyuncu'
  const photoOf = (id) => USERS[id]?.photo || people.find((p) => p.id === id)?.photo || null

  const full = value.length >= max
  const add = (id) => { if (value.length >= max) return; onChange([...value, id]); setQ(''); setOpen(false) }
  const remove = (id) => onChange(value.filter((v) => v !== id))

  return (
    <div className="fp" ref={box}>
      {value.length > 0 && (
        <div className="fp-chips">
          {value.map((id) => (
            <span key={id} className="fp-chip">
              {photoOf(id) ? <img src={photoOf(id)} alt="" /> : <span className="fp-ava">{(nameOf(id) || '?')[0]}</span>}
              {nameOf(id)}
              <button type="button" onClick={() => remove(id)} aria-label="Çıkar">×</button>
            </span>
          ))}
        </div>
      )}
      {!full && (
        <div className="fp-search">
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            placeholder={label}
            autoComplete="off"
          />
          {open && nq && (
            <div className="fp-pop">
              {results.length === 0 && <p className="fp-empty">Eşleşme yok. Hesabı yoksa sayıyı artırıp anonim +1 bırakabilirsin.</p>}
              {results.map((p) => (
                <button type="button" key={p.id} className="fp-opt" onClick={() => add(p.id)}>
                  {p.photo ? <img src={p.photo} alt="" /> : <span className="fp-ava">{(p.name || '?')[0]}</span>}
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
