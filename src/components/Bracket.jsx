import { useState } from 'react'

const roundLabel = (r, R) =>
  r === R ? 'Final' : r === R - 1 ? 'Yarı final' : r === R - 2 ? 'Çeyrek final' : `${r}. tur`

// Tek eleme turnuva ağacı. Admin maç sonucunu girebilir.
export default function Bracket({ matches, isAdmin = false, onResult = () => {} }) {
  const rounds = matches.length ? Math.max(...matches.map((m) => m.round)) : 0
  const byRound = {}
  matches.forEach((m) => (byRound[m.round] ||= []).push(m))
  Object.values(byRound).forEach((a) => a.sort((x, y) => x.slot - y.slot))

  return (
    <div className="bracket">
      {Array.from({ length: rounds }, (_, i) => i + 1).map((r) => (
        <div className="br-col" key={r}>
          <h4>{roundLabel(r, rounds)}</h4>
          {(byRound[r] || []).map((m) => <BracketMatch key={m.id} m={m} isAdmin={isAdmin} onResult={onResult} />)}
        </div>
      ))}
    </div>
  )
}

function Side({ id, name, winner }) {
  const bye = !id
  const win = winner && winner === id
  const lose = winner && id && winner !== id
  return (
    <div className={'br-side' + (win ? ' win' : '') + (lose ? ' lose' : '')}>
      <span className="br-team">{name || (bye ? '—' : 'Belli değil')}</span>
      {win && <span className="br-check">✓</span>}
    </div>
  )
}

function BracketMatch({ m, isAdmin, onResult }) {
  const [open, setOpen] = useState(false)
  const [score, setScore] = useState(m.score || '')
  const canEdit = isAdmin && m.teamA && m.teamB

  return (
    <div className="br-match">
      <Side id={m.teamA} name={m.teamAName} winner={m.winner} />
      <Side id={m.teamB} name={m.teamBName} winner={m.winner} />
      {m.score && !open && <div className="br-score">{m.score}</div>}
      {canEdit && (open ? (
        <div className="br-edit">
          <input value={score} onChange={(e) => setScore(e.target.value)} placeholder="Skor (örn 6-3 6-4)" />
          <div className="br-edit-btns">
            <button type="button" className="btn primary sm" onClick={() => { onResult(m.id, m.teamA, score); setOpen(false) }}>{m.teamAName} kazandı</button>
            <button type="button" className="btn primary sm" onClick={() => { onResult(m.id, m.teamB, score); setOpen(false) }}>{m.teamBName} kazandı</button>
          </div>
          <button type="button" className="link muted" onClick={() => setOpen(false)}>vazgeç</button>
        </div>
      ) : (
        <button type="button" className="link br-setbtn" onClick={() => setOpen(true)}>{m.winner ? 'Sonucu düzenle' : 'Sonuç gir'}</button>
      ))}
    </div>
  )
}
