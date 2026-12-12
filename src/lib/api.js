// Veritabanı ile konuşan bütün fonksiyonlar burada.
// Veritabanındaki satırları, bileşenlerin kullandığı şekle çevirir.
import { supabase } from './supabase.js'
import { ME, USERS, SPORTS } from '../data/mock.js'
import { compressImage, sha256Hex } from './photo.js'

const SPORT_LABEL = Object.fromEntries(SPORTS.map((s) => [s.key, s.label]))

// İletişim / geri bildirim gönder
export async function sendFeedback({ kind, message, contact }) {
  const { error } = await supabase.from('feedback').insert({
    user_id: ME.id, kind, message: message.trim(), contact: contact?.trim() || null,
  })
  if (error) throw error
}

const KUDOS_WINDOW_H = 48
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

export function dayLabel(date) {
  const diff = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
  if (diff === 0) return 'Bugün'
  if (diff === 1) return 'Yarın'
  if (diff === -1) return 'Dün'
  if (diff > 1 && diff < 7) return DAY_NAMES[date.getDay()]
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
}

export const timeLabel = (date) => date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })

function toUser(p, counts) {
  return {
    id: p.id,
    name: p.name || 'İsimsiz',
    dept: p.dept,
    trust: p.trust,
    photo: p.photo_url || undefined,
    positions: p.positions,
    instagram: p.instagram || '',
    kudos: counts[p.id] || {},
  }
}

const one = (x) => (Array.isArray(x) ? x[0] : x)

// Maç satırını bileşenlerin beklediği şekle çevir
function toMatch(r) {
  const start = new Date(r.starts_at)
  const joins = (r.joins || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at))
  const wait = (r.waitlist || []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at))
  return {
    id: r.id,
    sport: r.sport,
    mode: r.mode,
    start,
    day: dayLabel(start),
    time: timeLabel(start),
    hoursLeft: (start - Date.now()) / 3600000,
    place: r.place,
    level: r.level,
    size: r.size,
    ready: r.ready,
    wanted: r.wanted || {},
    pinned: r.pinned || false,
    joins: joins.map((j) => ({ u: j.user_id, plus: j.plus, companions: j.companions || [], ...(j.team ? { team: j.team } : {}), ...(j.pos ? { pos: j.pos } : {}) })),
    hostCompanions: r.host_companions || [],
    city: r.city || 'İzmir',
    hostPos: r.host_pos || 'Üst',
    waitlist: wait.map((w) => w.user_id),
    confirmed: Object.fromEntries(joins.filter((j) => j.confirmed).map((j) => [j.user_id, true])),
    host: r.host,
    minTrust: r.min_trust,
    note: r.note,
    wa: one(r.match_private)?.wa_link || undefined,
  }
}

// Ana sayfa için her şeyi yükle: yaklaşan maçlar + takdir bekleyen biten maçlar
export async function loadAll() {
  // Biten maçların +2 puanını al (her maç bir kez; sunucu kontrol eder)
  await supabase.rpc('settle_my_matches').then(() => {}, () => {})
  // Yaklaşan maçlar + bu haftanın (son 7 gün) geçmiş maçları için yeterince geri git
  const since = new Date(Date.now() - 7 * 24 * 3600000).toISOString()
  const { data: rows, error } = await supabase
    .from('matches')
    .select('*, joins(*), waitlist(*), match_private(wa_link)')
    .eq('status', 'open')
    .gte('starts_at', since)
    .order('starts_at')
  if (error) throw error

  // Maçlarda geçen herkesin profilini ve rozet sayılarını getir
  const ids = new Set([ME.id])
  for (const r of rows) {
    ids.add(r.host)
    for (const c of r.host_companions || []) ids.add(c)
    for (const j of r.joins || []) { ids.add(j.user_id); for (const c of j.companions || []) ids.add(c) }
    for (const w of r.waitlist || []) ids.add(w.user_id)
  }
  const idList = [...ids].filter(Boolean)
  const [{ data: profs, error: e1 }, { data: kc, error: e2 }, { data: given, error: e3 }] = await Promise.all([
    supabase.from('profiles').select('*').in('id', idList),
    supabase.from('kudos_counts').select('*').in('user_id', idList),
    supabase.from('kudos').select('match_id').eq('from_user', ME.id),
  ])
  if (e1 || e2 || e3) throw e1 || e2 || e3

  const counts = {}
  for (const c of kc) (counts[c.user_id] ||= {})[c.tag] = c.count
  for (const p of profs) {
    if (p.id === ME.id) {
      Object.assign(ME, { trust: p.trust, played: p.played, photo: p.photo_url || undefined, phone: p.phone || '', instagram: p.instagram || '', kudos: counts[p.id] || {} })
      USERS[p.id] = ME
    } else {
      USERS[p.id] = toUser(p, counts)
    }
  }

  const now = Date.now()
  const all = rows.map(toMatch)
  const upcoming = all.filter((m) => m.start > now)

  // Ana sayfada "Geçmiş maçlar" bölümü: bu haftanın (son 7 gün) oynanan maçları
  // (içinde en az bir katılan olanlar), en yeniden eskiye
  const pastMatches = all
    .filter((m) => m.start <= now)
    .filter((m) => (m.joins?.length || 0) >= 1)
    .sort((a, b) => b.start - a.start)

  // Biten, içinde olduğum ve henüz takdir etmediğim maçlar (takdir penceresi: 48s)
  const givenSet = new Set(given.map((g) => g.match_id))
  const past = all
    .filter((m) => m.start <= now)
    .filter((m) => (now - m.start) / 3600000 <= KUDOS_WINDOW_H)
    .filter((m) => m.host === ME.id || m.joins.some((j) => j.u === ME.id))
    .map((m) => {
      const players = [m.host, ...m.joins.map((j) => j.u)].filter((v, i, a) => a.indexOf(v) === i)
      return {
        id: m.id,
        sport: m.sport,
        title: `${SPORT_LABEL[m.sport] || m.sport} · ${m.place}`,
        when: `${m.day} ${m.time}`,
        hoursAgo: (now - m.start) / 3600000,
        players,
        given: givenSet.has(m.id),
      }
    })
    .filter((p) => p.players.length > 1)

  // "Bu maç oynandı mı?" bandı: bana onay bekleyen maçlar
  const { data: pa } = await supabase.rpc('my_pending_approvals')
  const pendingApprovals = (pa || []).map((r) => ({
    id: r.match_id,
    title: `${SPORT_LABEL[r.sport] || r.sport} · ${r.place}`,
  }))

  return { upcoming, past, pastMatches, pendingApprovals }
}

// Misafir (üye olmayan) için: açık maçlar, isim/profil olmadan.
// Sunucu sadece maç + katılım sayılarını döndürür (13_public_browse.sql).
export async function loadPublic() {
  const since = new Date(Date.now() - 2 * 3600000).toISOString()
  const { data: rows, error } = await supabase
    .from('matches')
    .select('*, joins(*), waitlist(*)')
    .eq('status', 'open')
    .gte('starts_at', since)
    .order('starts_at')
  if (error) throw error
  // İsimler misafire gelmez; her kimlik için yer tutucu koy (bileşenler çökmesin)
  const ids = new Set()
  for (const r of rows) {
    ids.add(r.host)
    for (const c of r.host_companions || []) ids.add(c)
    for (const j of r.joins || []) { ids.add(j.user_id); for (const c of j.companions || []) ids.add(c) }
    for (const w of r.waitlist || []) ids.add(w.user_id)
  }
  for (const id of ids) if (id && !USERS[id]) USERS[id] = { id, name: 'Üye', trust: 0, kudos: {} }
  const now = Date.now()
  return rows.map(toMatch).filter((m) => m.start > now)
}

// Maç aç
export async function createMatch(f) {
  const base = {
    host: ME.id,
    sport: f.sport,
    mode: f.mode,
    starts_at: f.startsAt.toISOString(),
    place: f.place,
    level: f.level,
    size: f.size,
    ready: f.ready,
    wanted: f.wanted || {},
    min_trust: f.minTrust,
    note: f.note,
  }
  const full = { ...base, host_companions: f.hostCompanions || [], city: f.city || 'İzmir' }
  let { data, error } = await supabase.from('matches').insert(full).select('id').single()
  // 50/51 migrasyonu henüz çalışmadıysa (kolon yok) yeni alanlar olmadan tekrar dene
  if (error && /column|host_companions|city/i.test(error.message || '')) {
    ;({ data, error } = await supabase.from('matches').insert(base).select('id').single())
  }
  if (error) throw error
  if (f.wa) {
    const { error: e2 } = await supabase.from('match_private').insert({ match_id: data.id, wa_link: f.wa })
    if (e2) throw e2
  }
  return data.id
}

// Kurallar sunucuda (02_functions.sql) çalışır
export async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw error
  return data
}

// Takdirleri gönder: vals = { kullanıcıId: { tags, note } }
export async function sendKudos(matchId, vals) {
  for (const [to, v] of Object.entries(vals)) {
    if (!v.tags.length) continue
    await rpc('give_kudos', { p_match: matchId, p_to: to, p_tags: v.tags, p_note: v.note || '' })
  }
}

export async function sendReport(matchId, reported, reason, detail) {
  const { error } = await supabase.from('reports').insert({ match_id: matchId, reporter: ME.id, reported, reason, detail: detail || '' })
  if (error) throw error
}

// Profil: bana gelen notlar ve puan geçmişi
export async function loadMyProfileExtras() {
  const [{ data: notes, error: e1 }, { data: events, error: e2 }] = await Promise.all([
    supabase.from('kudos').select('match_id, from_user, tags, note, note_public, created_at').eq('to_user', ME.id).order('created_at', { ascending: false }),
    supabase.from('trust_events').select('*').eq('user_id', ME.id).order('created_at', { ascending: false }).limit(20),
  ])
  if (e1 || e2) throw e1 || e2
  // Not yazanların isimleri
  const missing = [...new Set(notes.map((n) => n.from_user))].filter((id) => !USERS[id])
  if (missing.length) {
    const { data: profs } = await supabase.from('profiles').select('*').in('id', missing)
    for (const p of profs || []) USERS[p.id] = toUser(p, {})
  }
  ME.cancels = events.filter((e) => e.delta < 0).length
  return {
    notes: notes.map((n) => ({ id: n.match_id + ':' + n.from_user, matchId: n.match_id, from: n.from_user, tags: n.tags, text: n.note, public: n.note_public })),
    history: events.map((e) => ({ what: e.reason, when: dayLabel(new Date(e.created_at)), delta: e.delta })),
  }
}

export async function setNotePublic(matchId, from, value) {
  const { error } = await supabase.from('kudos').update({ note_public: value })
    .eq('match_id', matchId).eq('from_user', from).eq('to_user', ME.id)
  if (error) throw error
}

// Profil fotoğrafı: tarayıcıda küçült ve profile metin olarak kaydet.
// Supabase depolama servisine hiç dokunmuyoruz; her şey normal veritabanı yolundan
// (profiles.photo_url) gidiyor — maçlar ve profil gibi, sorunsuz çalışan yol.
function shrinkToDataUrl(file, size = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const side = Math.min(img.width, img.height)
      const sx = (img.width - side) / 2
      const sy = (img.height - side) / 2
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
      let q = 0.8
      let out = canvas.toDataURL('image/jpeg', q)
      while (out.length > 60000 && q > 0.4) { q -= 0.15; out = canvas.toDataURL('image/jpeg', q) }
      resolve(out)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Fotoğraf okunamadı. Başka bir dosya dene.')) }
    img.src = url
  })
}

export async function uploadPhoto(file) {
  const dataUrl = await shrinkToDataUrl(file)
  const { error } = await supabase.from('profiles').update({ photo_url: dataUrl }).eq('id', ME.id)
  if (error) throw error
  ME.photo = dataUrl
  return dataUrl
}

export async function removePhoto() {
  const { error } = await supabase.from('profiles').update({ photo_url: null }).eq('id', ME.id)
  if (error) throw error
  ME.photo = undefined
}


// ---------- Bildirimler ----------
function timeAgo(iso) {
  const sec = Math.floor((Date.now() - new Date(iso)) / 1000)
  if (sec < 60) return 'az önce'
  const m = Math.floor(sec / 60); if (m < 60) return m + ' dk önce'
  const h = Math.floor(m / 60); if (h < 24) return h + ' saat önce'
  const d = Math.floor(h / 24); return d + ' gün önce'
}

export async function loadNotifications() {
  const { data, error } = await supabase
    .from('notifications').select('*').eq('user_id', ME.id)
    .order('created_at', { ascending: false }).limit(30)
  if (error) throw error
  return data.map((n) => ({ id: n.id, kind: n.kind, text: n.text, matchId: n.match_id, read: n.read, when: timeAgo(n.created_at) }))
}

export async function markNotificationsRead(ids) {
  if (!ids || !ids.length) return
  await supabase.from('notifications').update({ read: true }).in('id', ids)
}


// ---------- Kişiler (profil arama) ----------
// Profil satırını, kişi kartı/profili için gereken tüm alanlarla çevir
function fullUser(p, counts) {
  return {
    id: p.id,
    name: p.name || 'İsimsiz',
    dept: p.dept || '',
    age: p.age || null,
    gender: p.gender || '',
    dev: p.is_dev || false,
    trust: p.trust,
    played: p.played,
    photo: p.photo_url || undefined,
    sports: p.sports || [],
    levelPadel: p.level_padel,
    levelHalisaha: p.level_halisaha,
    levelTenis: p.level_tenis,
    levelVoleybol: p.level_voleybol,
    levelBasket: p.level_basket,
    positions: p.positions || [],
    instagram: p.instagram || '',
    kudos: counts[p.id] || {},
  }
}

// Kurulumunu tamamlamış bütün oyuncular (kendim hariç). Okul küçük; hepsini çekmek yeterli.
export async function loadPeople() {
  const [{ data: profs, error }, { data: kc }] = await Promise.all([
    supabase.from('profiles').select('*').eq('onboarded', true).neq('id', ME.id).order('name'),
    supabase.from('kudos_counts').select('*'),
  ])
  if (error) throw error
  const counts = {}
  for (const c of kc || []) (counts[c.user_id] ||= {})[c.tag] = c.count
  const people = profs.map((p) => fullUser(p, counts))
  for (const u of people) USERS[u.id] = USERS[u.id] || u
  return people
}

// Tek bir kişinin profili: bilgiler + rozetler + profilinde açık notlar
export async function loadPerson(id) {
  const [{ data: p, error }, { data: kc }, { data: notes }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    supabase.from('kudos_counts').select('*').eq('user_id', id),
    supabase.from('kudos').select('match_id, note, tags, from_user').eq('to_user', id).eq('note_public', true).order('created_at', { ascending: false }).limit(12),
  ])
  if (error) throw error
  if (!p) throw new Error('Kişi bulunamadı.')
  const counts = {}
  for (const c of kc || []) (counts[id] ||= {})[c.tag] = c.count
  const u = fullUser(p, counts)
  USERS[id] = u
  const froms = [...new Set((notes || []).map((n) => n.from_user))].filter((x) => !USERS[x])
  if (froms.length) {
    const { data: fp } = await supabase.from('profiles').select('id, name, photo_url').in('id', froms)
    for (const x of fp || []) USERS[x.id] = { id: x.id, name: x.name || 'Bir oyuncu', photo: x.photo_url || undefined }
  }
  u.notes = (notes || []).filter((n) => n.note).map((n) => ({ matchId: n.match_id, from: n.from_user, tags: n.tags, text: n.note }))
  return u
}

// Profildeki bir notu kaldır (notu yazan kişi veya geliştirici). Rozetler kalır, sadece not metni silinir.
export async function removeNote(matchId, from, to) {
  return rpc('clear_kudos_note', { p_match: matchId, p_from: from, p_to: to })
}

// Uygunsuz bir notu bildir — uygulama mailine e-posta düşer (reports trigger'ı)
export async function reportNote(matchId, fromUser, text) {
  const { error } = await supabase.from('reports').insert({
    match_id: matchId, reported: fromUser, reason: 'Uygunsuz yorum', detail: (text || '').slice(0, 300),
  })
  if (error) throw error
}


// ---------- Teklifler ve davetler ----------
export async function loadOffers() {
  const { data, error } = await supabase
    .from('offers')
    .select('*, match:matches(id, sport, place, starts_at, status)')
    .or(`from_user.eq.${ME.id},to_user.eq.${ME.id}`)
    .order('created_at', { ascending: false })
  if (error) throw error

  // İlgili kişilerin isimleri
  const ids = new Set()
  for (const o of data) { ids.add(o.from_user); ids.add(o.to_user) }
  const miss = [...ids].filter((id) => id && id !== ME.id && !USERS[id])
  if (miss.length) {
    const { data: profs } = await supabase.from('profiles').select('*').in('id', miss)
    for (const p of profs || []) USERS[p.id] = fullUser(p, {})
  }

  const map = (o) => ({
    id: o.id,
    kind: o.kind,
    status: o.status,
    from: o.from_user,
    to: o.to_user,
    sport: o.sport,
    place: o.place,
    level: o.level,
    size: o.size,
    note: o.note,
    startsAt: o.starts_at ? new Date(o.starts_at) : null,
    match: o.match ? { id: o.match.id, sport: o.match.sport, place: o.match.place, startsAt: new Date(o.match.starts_at), status: o.match.status } : null,
    when: timeAgo(o.created_at),
  })
  return {
    incoming: data.filter((o) => o.to_user === ME.id).map(map),
    outgoing: data.filter((o) => o.from_user === ME.id).map(map),
  }
}

// f: { sport, startsAt(Date), place, level, size, note }
export const makeOffer = (to, f) =>
  rpc('make_offer', { p_to: to, p_sport: f.sport, p_starts_at: f.startsAt.toISOString(), p_place: f.place, p_level: f.level, p_size: f.size || null, p_note: f.note || '' })

export const inviteToMatch = (to, matchId, note) =>
  rpc('invite_to_match', { p_to: to, p_match: matchId, p_note: note || '' })

export const respondOffer = (id, accept) => rpc('respond_offer', { p_offer: id, p_accept: accept })

// İlan sahibi bir katılımcıyı maçtan çıkarır (çıkarılana bildirim gider)
export const removeParticipant = (matchId, userId) => rpc('remove_participant', { p_match: matchId, p_user: userId })

// Padel: katıldıktan sonra taraf değiştir (Üst/Alt)
export const setMatchSide = (matchId, side) => rpc('set_match_side', { p_match: matchId, p_side: side })
export const setHostSide = (matchId, side) => rpc('set_host_side', { p_match: matchId, p_side: side })

export const cancelOffer = (id) => rpc('cancel_offer', { p_offer: id })

// ============================================================
// Aralık Raket Çekilişi — maç fotoğrafı, onay, puan/çekiliş
// ============================================================

const PHOTO_BUCKET = 'match-photos'

export function matchPhotoUrl(path) {
  if (!path) return null
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
}

// Maç fotoğrafını + onay durumunu getir
export async function loadMatchPhoto(matchId) {
  const [{ data: photo }, { data: apps }] = await Promise.all([
    supabase.from('match_photos').select('uploader, path, ig_consent, created_at').eq('match_id', matchId).maybeSingle(),
    supabase.from('match_photo_approvals').select('voter').eq('match_id', matchId),
  ])
  if (!photo) return null
  const voters = (apps || []).map((a) => a.voter)
  return {
    uploader: photo.uploader,
    path: photo.path,
    url: matchPhotoUrl(photo.path),
    igConsent: photo.ig_consent,
    createdAt: photo.created_at,
    approvals: voters.length,
    approvedByMe: voters.includes(ME.id),
    mine: photo.uploader === ME.id,
  }
}

// Fotoğraf yükle: sıkıştır → hash → kaydı al (hash/pencere/oyuncu kontrolü sunucuda) → storage'a yükle
export async function uploadMatchPhoto(matchId, file, consent) {
  const blob = await compressImage(file)
  const hash = await sha256Hex(blob)
  const path = `${matchId}/${hash}.jpg`

  // önce eski fotoğrafı (farklı dosya adıysa) temizlemek için mevcut yolu al
  const { data: existing } = await supabase.from('match_photos').select('path').eq('match_id', matchId).maybeSingle()

  // kaydı oluştur/güncelle (dup hash / süre / oyuncu burada reddedilir)
  const { error: rpcErr } = await supabase.rpc('claim_match_photo', {
    p_match: matchId, p_hash: hash, p_path: path, p_consent: !!consent,
  })
  if (rpcErr) throw rpcErr

  // görseli yükle
  const { error: upErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg', upsert: true,
  })
  if (upErr) throw upErr

  // eski dosya farklıysa sil (çöp bırakma)
  if (existing?.path && existing.path !== path) {
    await supabase.storage.from(PHOTO_BUCKET).remove([existing.path])
  }
  return { path, url: matchPhotoUrl(path) }
}

// "Bu maç oynandı" onayı
export const approveMatch = (matchId) => rpc('approve_match', { p_match: matchId })

// Çekiliş: kendi hakkım + puan kırılımım
export async function myTickets() {
  const { data, error } = await supabase.rpc('my_tickets')
  if (error) throw error
  return data || 0
}
export async function myPoints() {
  const { data, error } = await supabase.rpc('my_points')
  if (error) throw error
  return (data || []).map((r) => ({
    matchId: r.match_id, place: r.place, startsAt: r.starts_at ? new Date(r.starts_at) : null,
    pts: r.pts, kind: r.kind,
  }))
}
export async function loadLeaderboard() {
  const { data, error } = await supabase.rpc('leaderboard')
  if (error) throw error
  return data || []
}

// Admin
export async function adminRaffleList() {
  const { data, error } = await supabase.rpc('admin_raffle_list')
  if (error) throw error
  return (data || []).map((r) => ({ userId: r.user_id, name: r.name, tickets: r.tickets }))
}
export async function adminRaffleStatus() {
  const { data, error } = await supabase.rpc('admin_raffle_status')
  if (error) throw error
  return (data && data[0]) || null
}
export async function adminRunRaffle() {
  const { data, error } = await supabase.rpc('admin_run_raffle')
  if (error) throw error
  return data || []
}
export const adminFlagMatch = (matchId, flag) => rpc('admin_flag_match', { p_match: matchId, p_flag: flag })
export const adminCancelMatch = (matchId) => rpc('admin_cancel_match', { p_match: matchId })
export const adminRemovePlayer = (matchId, userId) => rpc('admin_remove_player', { p_match: matchId, p_user: userId })
export const adminAddPlayer = (matchId, userId, plus = 0) => rpc('admin_add_player', { p_match: matchId, p_user: userId, p_plus: plus })
export async function adminSearchUsers(q) {
  const { data, error } = await supabase.rpc('admin_search_users', { q })
  if (error) throw error
  return (data || []).map((r) => ({ id: r.id, name: r.name, instagram: r.instagram, photo: r.photo_url || undefined }))
}
export const setPhotoConsent = (matchId, consent) => rpc('set_photo_consent', { p_match: matchId, p_consent: !!consent })
export async function adminIgPhotos() {
  const { data, error } = await supabase.rpc('admin_ig_photos')
  if (error) throw error
  return (data || []).map((r) => ({
    matchId: r.match_id, url: matchPhotoUrl(r.path), place: r.place, sport: r.sport,
    startsAt: r.starts_at ? new Date(r.starts_at) : null, uploaderName: r.uploader_name,
  }))
}
export const adminEditMatch = (matchId, f) => rpc('admin_edit_match', {
  p_match: matchId, p_place: f.place ?? null, p_level: f.level ?? null,
  p_size: f.size ?? null, p_starts: f.starts ?? null, p_note: f.note ?? null,
})
export const adminPinMatch = (matchId, flag) => rpc('admin_pin_match', { p_match: matchId, p_flag: flag })
export async function adminBroadcast(text, email) {
  const { data, error } = await supabase.rpc('admin_broadcast', { p_text: text, p_email: !!email })
  if (error) throw error
  return data
}
export async function adminReports() {
  const { data, error } = await supabase.rpc('admin_reports')
  if (error) throw error
  return (data || []).map((r) => ({
    id: r.id, createdAt: r.created_at ? new Date(r.created_at) : null,
    reason: r.reason, detail: r.detail,
    reporter: r.reporter, reporterName: r.reporter_name,
    reported: r.reported, reportedName: r.reported_name,
  }))
}
export const adminDisqualify = (userId, flag) => rpc('admin_disqualify', { p_user: userId, p_flag: flag })

// "Bu haftanın maçları" galerisi — son 7 günde oynanmış + fotoğraflı maçlar
export async function loadGallery() {
  const { data, error } = await supabase.rpc('gallery_matches')
  if (error) throw error
  return (data || []).map((r) => ({
    matchId: r.match_id, sport: r.sport, place: r.place,
    startsAt: r.starts_at ? new Date(r.starts_at) : null,
    url: matchPhotoUrl(r.path), uploader: r.uploader, igConsent: r.ig_consent,
  }))
}

export async function adminAllPlayers() {
  const { data, error } = await supabase.rpc('admin_all_players')
  if (error) throw error
  return (data || []).map((r) => ({ userId: r.user_id, name: r.name, tickets: r.tickets, disqualified: r.disqualified }))
}
export async function adminPhotos() {
  const { data, error } = await supabase.rpc('admin_photos')
  if (error) throw error
  return (data || []).map((r) => ({
    matchId: r.match_id, place: r.place, startsAt: r.starts_at ? new Date(r.starts_at) : null,
    uploader: r.uploader, igConsent: r.ig_consent, flagged: r.flagged, approvals: r.approvals,
    url: matchPhotoUrl(r.path),
  }))
}
export async function adminSourceCounts() {
  const { data, error } = await supabase.rpc('admin_source_counts')
  if (error) throw error
  return (data || []).map((r) => ({ source: r.source, members: r.members }))
}

// ============ Turnuvalar ============
export async function tournamentsList() {
  const { data, error } = await supabase.rpc('tournaments_list')
  if (error) throw error
  return (data || []).map((t) => ({ id: t.id, slug: t.slug, club: t.club, title: t.title, status: t.status, teams: t.teams, size: t.size }))
}
export async function tournamentBySlug(slug) {
  const { data, error } = await supabase.rpc('tournament_by_slug', { p_slug: slug })
  if (error) throw error
  const t = (data || [])[0]
  if (!t) return null
  return { id: t.id, slug: t.slug, club: t.club, title: t.title, sport: t.sport, size: t.size, status: t.status, teams: t.teams, isAdmin: t.is_admin }
}
export async function tournamentTeams(tid) {
  const { data, error } = await supabase.rpc('tournament_teams_list', { p_tid: tid })
  if (error) throw error
  return (data || []).map((r) => ({ id: r.id, name: r.name, captain: r.captain_name, partner: r.partner_name, seed: r.seed, mine: r.mine }))
}
export async function tournamentBracket(tid) {
  const { data, error } = await supabase.rpc('tournament_bracket', { p_tid: tid })
  if (error) throw error
  return (data || []).map((m) => ({
    id: m.id, round: m.round, slot: m.slot,
    teamA: m.team_a, teamAName: m.team_a_name, teamB: m.team_b, teamBName: m.team_b_name,
    winner: m.winner, score: m.score,
  }))
}
export async function registerTeam(tid, name, partnerId) {
  const { data, error } = await supabase.rpc('register_team', { p_tid: tid, p_name: name, p_partner: partnerId })
  if (error) throw error
  return data
}
export const withdrawTeam = (tid) => rpc('withdraw_team', { p_tid: tid })
export const generateBracket = (tid) => rpc('generate_bracket', { p_tid: tid })
export const setMatchResult = (matchId, winnerId, score) => rpc('set_match_result', { p_match: matchId, p_winner: winnerId, p_score: score || null })
export const addTournamentAdmin = (tid, userId) => rpc('admin_add_tournament_admin', { p_tid: tid, p_user: userId })

// ============ Kulüpler ============
export async function clubsList() {
  const { data, error } = await supabase.rpc('clubs_list')
  if (error) throw error
  return (data || []).map((c) => ({ id: c.id, slug: c.slug, name: c.name, tagline: c.tagline, logo: c.logo_url }))
}
export async function clubBySlug(slug) {
  const { data, error } = await supabase.rpc('club_by_slug', { p_slug: slug })
  if (error) throw error
  const c = (data || [])[0]
  if (!c) return null
  return {
    id: c.id, slug: c.slug, name: c.name, tagline: c.tagline, about: c.about, logo: c.logo_url,
    phone: c.phone, email: c.email, instagram: c.instagram, address: c.address, mapsUrl: c.maps_url,
    members: c.members, isAdmin: c.is_admin, isMember: c.is_member,
  }
}
export async function clubMembers(clubId) {
  const { data, error } = await supabase.rpc('club_members_list', { p_club: clubId })
  if (error) throw error
  return (data || []).map((m) => ({ id: m.user_id, name: m.name, instagram: m.instagram, photo: m.photo_url || undefined, role: m.role, mine: m.mine }))
}
export async function clubTournaments(clubId) {
  const { data, error } = await supabase.rpc('club_tournaments', { p_club: clubId })
  if (error) throw error
  return (data || []).map((t) => ({ id: t.id, slug: t.slug, title: t.title, status: t.status, teams: t.teams, size: t.size }))
}
export const joinClub = (clubId) => rpc('join_club', { p_club: clubId })
export const leaveClub = (clubId) => rpc('leave_club', { p_club: clubId })
export const clubAddMember = (clubId, userId, role = 'member') => rpc('club_add_member', { p_club: clubId, p_user: userId, p_role: role })
export const clubRemoveMember = (clubId, userId) => rpc('club_remove_member', { p_club: clubId, p_user: userId })
export const clubSetRole = (clubId, userId, role) => rpc('club_set_role', { p_club: clubId, p_user: userId, p_role: role })
export const clubUpdateInfo = (clubId, f) => rpc('club_update_info', {
  p_club: clubId, p_name: f.name ?? null, p_tagline: f.tagline ?? null, p_about: f.about ?? null,
  p_phone: f.phone ?? null, p_email: f.email ?? null, p_instagram: f.instagram ?? null,
  p_address: f.address ?? null, p_maps_url: f.mapsUrl ?? null,
})
export async function createTournament(clubId, title, size = 16) {
  const { data, error } = await supabase.rpc('create_tournament', { p_club: clubId, p_title: title, p_size: size })
  if (error) throw error
  return data
}
export const setTournamentStatus = (tid, status) => rpc('set_tournament_status', { p_tid: tid, p_status: status })
export const deleteTournament = (tid) => rpc('delete_tournament', { p_tid: tid })

// Kulüp medyası (Hakkımızda fotosu, Anlar şeridi, Geçmiş Şampiyonlar)
export async function clubMedia(clubId) {
  const { data, error } = await supabase.rpc('club_media', { p_club: clubId })
  if (error) throw error
  return (data || []).map((p) => ({ id: p.id, kind: p.kind, url: p.url, caption: p.caption || '', sort: p.sort }))
}
export const clubAddPhoto = (clubId, kind, url, caption = null) => rpc('club_add_photo', { p_club: clubId, p_kind: kind, p_url: url, p_caption: caption })
export const clubDeletePhoto = (id) => rpc('club_delete_photo', { p_id: id })
export const clubUpdatePhoto = (id, caption) => rpc('club_update_photo', { p_id: id, p_caption: caption })

// --- Maç içi sohbet ---
export async function loadMatchMessages(matchId) {
  const { data, error } = await supabase
    .from('match_messages')
    .select('id, body, created_at, user_id, profiles(name, photo_url)')
    .eq('match_id', matchId)
    .order('created_at', { ascending: true })
    .limit(300)
  if (error) throw error
  return (data || []).map((r) => ({
    id: r.id, body: r.body, at: r.created_at, uid: r.user_id,
    name: r.profiles?.name || 'Üye', photo: r.profiles?.photo_url || null,
  }))
}

export async function sendMatchMessage(matchId, body) {
  const text = (body || '').trim()
  if (!text) return
  const { error } = await supabase.from('match_messages').insert({ match_id: matchId, user_id: ME.id, body: text.slice(0, 500) })
  if (error) throw error
}

// Canlı: yeni mesaj gelince cb(row) çağrılır. Temizlemek için dönen fonksiyonu çağır.
export function subscribeMatchMessages(matchId, cb) {
  const ch = supabase
    .channel('mm-' + matchId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'match_messages', filter: 'match_id=eq.' + matchId }, (p) => cb(p.new))
    .subscribe()
  return () => { try { supabase.removeChannel(ch) } catch { /* yok say */ } }
}
