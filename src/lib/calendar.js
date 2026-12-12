// Takvime ekleme — .ics (Apple/Outlook) ve Google Calendar linki. Backend yok.
import { venueCity } from '../data/venues.js'

const DURATION_MIN = 90

const fmtUTC = (d) => {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00Z`
}

function parts(match) {
  const start = match.start instanceof Date ? match.start : new Date(match.start)
  const end = new Date(start.getTime() + DURATION_MIN * 60000)
  const label = match.sport === 'padel' ? 'Padel' : match.sport === 'halisaha' ? 'Halı saha' : 'Maç'
  const title = `BirEksik · ${label} — ${match.place || 'Maç'}`
  const city = (match.city && match.city !== 'İzmir') ? match.city : venueCity(match.place)
  const loc = (match.place || '') + ' · ' + city
  const link = `https://bireksik.com/#mac-${match.id}`
  const desc = [match.note ? `"${match.note}"` : '', `Seviye: ${match.level || '-'}`, link].filter(Boolean).join('\\n')
  return { start, end, title, loc, link, desc }
}

export function googleCalUrl(match) {
  const { start, end, title, loc, desc } = parts(match)
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: title, dates: `${fmtUTC(start)}/${fmtUTC(end)}`,
    location: loc, details: desc.replace(/\\n/g, '\n'),
  })
  return 'https://calendar.google.com/calendar/render?' + q.toString()
}

// .ics metni (2 saat önce hatırlatıcı dahil) → tarayıcıda indirir / Apple Takvim açar
export function downloadIcs(match) {
  const { start, end, title, loc, desc } = parts(match)
  const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BirEksik//TR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:mac-${match.id}@bireksik.com`,
    `DTSTAMP:${fmtUTC(new Date())}`,
    `DTSTART:${fmtUTC(start)}`,
    `DTEND:${fmtUTC(end)}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(loc)}`,
    `DESCRIPTION:${esc(desc)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Maç hatırlatması', 'TRIGGER:-PT2H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `bireksik-mac-${match.id}.ics`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
