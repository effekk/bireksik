// Maç günü hava durumu — Open-Meteo (ücretsiz, anahtarsız).
// Önce sahanın kayıtlı koordinatı; yoksa metinde geçen ilçe/şehir; yoksa İzmir merkezi.
import { venueCoords, venueCity } from '../data/venues.js'

const KUSADASI = { lat: 37.8579, lng: 27.2610 }

const IZMIR = { lat: 38.4237, lng: 27.1428 }
const ILCE = {
  bornova: { lat: 38.4698, lng: 27.2169 },
  buca: { lat: 38.3869, lng: 27.1772 },
  konak: { lat: 38.4189, lng: 27.1287 },
  karşıyaka: { lat: 38.4616, lng: 27.1203 },
  karsiyaka: { lat: 38.4616, lng: 27.1203 },
  bayraklı: { lat: 38.4625, lng: 27.1667 },
  bayrakli: { lat: 38.4625, lng: 27.1667 },
  çiğli: { lat: 38.4950, lng: 27.0803 },
  cigli: { lat: 38.4950, lng: 27.0803 },
  gaziemir: { lat: 38.3197, lng: 27.1200 },
  balçova: { lat: 38.3890, lng: 27.0470 },
  balcova: { lat: 38.3890, lng: 27.0470 },
  narlıdere: { lat: 38.3930, lng: 27.0000 },
  narlidere: { lat: 38.3930, lng: 27.0000 },
  güzelbahçe: { lat: 38.3660, lng: 26.8900 },
  urla: { lat: 38.3230, lng: 26.7650 },
  çeşme: { lat: 38.3230, lng: 26.3050 },
  cesme: { lat: 38.3230, lng: 26.3050 },
  menemen: { lat: 38.6080, lng: 27.0680 },
  torbalı: { lat: 38.1540, lng: 27.3620 },
  torbali: { lat: 38.1540, lng: 27.3620 },
  kuşadası: { lat: 37.8600, lng: 27.2590 },
  kusadasi: { lat: 37.8600, lng: 27.2590 },
}

export function coordsFor(place = '') {
  const p = (place || '').toLowerCase()
  for (const key of Object.keys(ILCE)) if (p.includes(key)) return ILCE[key]
  return IZMIR
}

// WMO hava kodu → emoji + Türkçe
const CODE = {
  0: ['☀️', 'Açık'], 1: ['🌤️', 'Az bulutlu'], 2: ['⛅️', 'Parçalı bulutlu'], 3: ['☁️', 'Bulutlu'],
  45: ['🌫️', 'Sisli'], 48: ['🌫️', 'Sisli'],
  51: ['🌦️', 'Çiseliyor'], 53: ['🌦️', 'Çiseliyor'], 55: ['🌦️', 'Çiseliyor'],
  56: ['🌧️', 'Çiseliyor'], 57: ['🌧️', 'Çiseliyor'],
  61: ['🌧️', 'Hafif yağmur'], 63: ['🌧️', 'Yağmur'], 65: ['🌧️', 'Kuvvetli yağmur'],
  66: ['🌨️', 'Dondurucu yağmur'], 67: ['🌨️', 'Dondurucu yağmur'],
  71: ['🌨️', 'Hafif kar'], 73: ['🌨️', 'Kar'], 75: ['❄️', 'Yoğun kar'], 77: ['❄️', 'Kar tanesi'],
  80: ['🌦️', 'Sağanak'], 81: ['🌧️', 'Sağanak'], 82: ['⛈️', 'Kuvvetli sağanak'],
  85: ['🌨️', 'Kar sağanağı'], 86: ['🌨️', 'Kar sağanağı'],
  95: ['⛈️', 'Gök gürültülü'], 96: ['⛈️', 'Dolu + gök gürültüsü'], 99: ['⛈️', 'Dolu + gök gürültüsü'],
}
export const describe = (code) => CODE[code] || ['🌡️', '—']

const p2 = (n) => String(n).padStart(2, '0')
const localKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:00`

// start: Date (maç başlangıcı). Döner: { match, hours[] } veya null.
export async function fetchMatchWeather(start, place, city) {
  if (!(start instanceof Date) || isNaN(start)) return null
  const now = Date.now()
  if (start.getTime() < now - 3 * 3600e3) return null              // geçmiş maç
  if (start.getTime() > now + 15 * 86400e3) return { tooFar: true } // tahmin penceresi dışı
  const resolvedCity = (city && city !== 'İzmir') ? city : venueCity(place)
  const { lat, lng } = venueCoords(place) || (resolvedCity === 'Kuşadası' ? KUSADASI : coordsFor(place))
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&hourly=temperature_2m,weather_code,precipitation_probability&timezone=Europe%2FIstanbul&forecast_days=16`
  const r = await fetch(url)
  if (!r.ok) throw new Error('weather')
  const d = await r.json()
  const times = d.hourly?.time || []
  if (!times.length) return null
  const target = localKey(start)
  let idx = times.indexOf(target)
  if (idx < 0) {
    const ts = start.getTime()
    idx = times.reduce((b, t, i) => (Math.abs(new Date(t).getTime() - ts) < Math.abs(new Date(times[b]).getTime() - ts) ? i : b), 0)
  }
  const at = (i) => ({
    time: times[i].slice(11, 16),
    temp: Math.round(d.hourly.temperature_2m[i]),
    code: d.hourly.weather_code[i],
    pop: d.hourly.precipitation_probability?.[i] ?? 0,
  })
  const hours = [-1, 0, 1, 2, 3].map((o) => idx + o).filter((i) => i >= 0 && i < times.length).map(at)
  return { match: at(idx), hours, matchTime: target.slice(11, 16) }
}
