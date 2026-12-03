// Pazarlama ekran görüntüleri için demo sahnesi — ÜRETİM KODUNA DAHİL DEĞİL.
// index.html bunu import etmez; sadece demo.html kullanır. Tüm veri sahtedir.
import { createRoot } from 'react-dom/client'
import './theme.css'
import './styles.css'
import { ME, USERS } from './data/mock.js'
import { GuestContext } from './lib/guest.js'
import './lib/reveal.js'
import { Landing } from './components/Guest.jsx'
import Login from './components/Login.jsx'
import Profile from './components/Profile.jsx'
import Logo from './components/Logo.jsx'
import Header from './components/Header.jsx'
import Feed from './components/Feed.jsx'
import MatchCard from './components/MatchCard.jsx'
import MatchDetail from './components/MatchDetail.jsx'
import CreateMatch from './components/CreateMatch.jsx'

// --- Giriş yapan sahte kullanıcı ---
Object.assign(ME, { id: 'me', name: 'Efe', trust: 100, played: 14, instagram: 'efe.k', kudos: {}, photo: '/og.png', dev: true })

// --- Sahte oyuncular ---
const U = (id, name, trust, extra = {}) => { USERS[id] = { id, name, trust, instagram: '', kudos: {}, ...extra }; return id }
U('me', 'Efe', 100, { instagram: 'efe.k' })
U('ayse', 'Ayşe Y.', 96, { instagram: 'ayse.y' })
U('mert', 'Mert D.', 88)
U('can', 'Can T.', 74)
U('deniz', 'Deniz A.', 91, { instagram: 'deniz' })
U('zeynep', 'Zeynep K.', 99)
U('kerem', 'Kerem B.', 82)
U('burak', 'Burak S.', 90)

const h = (hrs) => new Date(Date.now() + hrs * 3600000)
const mk = (o) => ({ mode: 'players', wanted: {}, joins: [], waitlist: [], confirmed: {}, minTrust: 0, note: '', wa: '', ready: 1, ...o,
  day: o.day, time: o.time, hoursLeft: (o.start - Date.now()) / 3600000 })

// --- Akış için maçlar ---
const matches = [
  mk({ id: 'm1', sport: 'padel', mode: 'players', start: h(4), day: 'Bugün', time: '19:00',
    place: 'Parla Padel & Tenis', level: 'Orta', size: 4, ready: 1, host: 'ayse', joins: [],
    note: 'Keyifli bir maç, fazladan raketim var.' }),
  mk({ id: 'm2', sport: 'halisaha', mode: 'players', start: h(6), day: 'Bugün', time: '21:00',
    place: 'Eforyum Halı Saha', level: 'İyi', size: 14, ready: 9, host: 'mert',
    joins: [{ u: 'can', plus: 0, pos: 'Forvet' }, { u: 'deniz', plus: 1 }],
    wanted: { Kaleci: 1, Defans: 1 } }),
  mk({ id: 'm3', sport: 'padel', mode: 'team', start: h(26), day: 'Yarın', time: '20:00',
    place: 'Parla Padel & Tenis', level: 'İleri', size: 4, ready: 2, host: 'zeynep' }),
  mk({ id: 'm4', sport: 'padel', mode: 'players', start: h(28), day: 'Yarın', time: '18:30',
    place: 'Parla Padel & Tenis', level: 'Başlangıç', size: 4, ready: 3, host: 'kerem', joins: [] }),
  mk({ id: 'm5', sport: 'halisaha', mode: 'players', start: h(50), day: 'Çarşamba', time: '22:00',
    place: 'Eforyum Halı Saha', level: 'Orta', size: 14, ready: 1, host: 'me',
    joins: [{ u: 'can', plus: 0 }, { u: 'deniz', plus: 0 }, { u: 'burak', plus: 0 }], wanted: { Kaleci: 2 } }),
  mk({ id: 'm6', sport: 'tenis', mode: 'players', start: h(7), day: 'Bugün', time: '20:00',
    place: 'Kültürpark Tenis Kulübü', level: 'Orta', size: 2, ready: 1, host: 'deniz', joins: [] }),
  mk({ id: 'm7', sport: 'basket', mode: 'players', start: h(30), day: 'Yarın', time: '19:00',
    place: 'Celal Atik Spor Salonu (Kültürpark)', level: 'İyi', size: 10, ready: 5, host: 'kerem',
    joins: [{ u: 'can', plus: 1 }, { u: 'burak', plus: 0 }] }),
  mk({ id: 'm8', sport: 'voleybol', mode: 'players', start: h(32), day: 'Yarın', time: '21:00',
    place: 'İzmir Atatürk Spor Salonu (Alsancak)', level: 'Başlangıç', size: 12, ready: 6, host: 'zeynep', joins: [] }),
  mk({ id: 'm9', sport: 'kosu', mode: 'players', start: h(9), day: 'Bugün', time: '07:30',
    place: 'Bostanlı sahili', level: '6 dk/km', size: 6, ready: 1, host: 'ayse', joins: [{ u: 'deniz', plus: 0 }] }),
]

// --- Maç detayı (padel kortu + kadro) ---
const detailMatch = mk({ id: 'd1', sport: 'padel', mode: 'players', start: h(5), day: 'Bugün', time: '19:30',
  place: 'Parla Padel & Tenis', level: 'Orta', size: 4, ready: 1, host: 'ayse',
  joins: [{ u: 'me', plus: 0, pos: 'Alt' }], confirmed: { me: true }, note: 'Partner ve rakip arıyoruz, seviyemiz orta. Gelmeden haber verin.',
  wa: 'https://chat.whatsapp.com/XXXX' })

const params = new URLSearchParams(location.search)
const screen = params.get('s') || 'feed'
const noop = () => {}

const WELCOME_CSS = `
.w-hero{background:linear-gradient(165deg,var(--pitch-deep),var(--pitch));color:#fff;padding:30px 0 40px;}
.w-hero h1{font-size:clamp(32px,8vw,52px);margin:14px 0 10px;line-height:1.02;}
.w-hero p{color:#ffffffe0;font-size:17px;max-width:34ch;margin:0;}
.w-live{display:inline-flex;align-items:center;gap:8px;background:#ffffff1f;color:#fff;padding:6px 13px;border-radius:999px;font-weight:600;font-size:13px;}
.w-live::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ball);animation:wpulse 1.8s infinite;}
@keyframes wpulse{0%{box-shadow:0 0 0 0 #e4f24b88}70%{box-shadow:0 0 0 9px #e4f24b00}100%{box-shadow:0 0 0 0 #e4f24b00}}
.w-cta{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0 10px;}
.g-btn.big{padding:14px 22px;font-size:16px;border-radius:14px;}
.w-mini{color:#ffffffb0;font-size:13px;margin:8px 0 0;}
.w-steps{padding:30px 0 6px;}
.w-steps h2{text-align:center;margin-bottom:18px;}
.w-step-row{display:grid;grid-template-columns:1fr;gap:12px;}
.w-step{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px 18px;display:grid;gap:5px;box-shadow:0 2px 10px #0000000a;}
.w-step i{font-size:28px;font-style:normal;}
.w-step b{font-size:16px;}
.w-step small{color:var(--muted);font-size:14px;line-height:1.45;}
.w-live-list{padding:26px 0 8px;}
.w-live-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;}
.w-live-head span{color:var(--muted);font-size:13px;}
.w-note{text-align:center;color:var(--muted);margin-top:14px;font-size:14px;}
.w-note b{color:var(--pitch);}
.w-final{background:var(--ball);margin-top:26px;padding:30px 0;text-align:center;}
.w-final h2{margin-bottom:16px;color:var(--pitch-deep);font-size:26px;}
@media(min-width:720px){.w-step-row{grid-template-columns:repeat(3,1fr);}}
`

if (screen === 'profil') {
  const prefs = { sports: ['padel', 'halisaha'], level: { padel: 'Orta', halisaha: 'İyi' }, positions: ['Kaleci'] }
  createRoot(document.getElementById('root')).render(
    <>
      <Header page="profil" notifications={[]} offerCount={0} />
      <main className="wrap page">
        <Profile prefs={prefs} onPrefs={noop} onSaveInfo={noop} alerts={{ padel: true, halisaha: false }} onAlert={noop} email="efe@ornek.com" onLogout={noop} />
      </main>
    </>
  )
} else if (screen === 'signup') {
  createRoot(document.getElementById('root')).render(
    <Login mode="signup" onBack={noop} onSwitch={noop} />
  )
} else if (screen === 'welcome') {
  createRoot(document.getElementById('root')).render(
    <GuestContext.Provider value={true}>
      <header className="top">
        <div className="wrap top-in">
          <a href="#maclar" className="top-logo"><Logo light /></a>
          <div className="guest-auth">
            <button type="button" className="g-btn ghost">Giriş yap</button>
            <button type="button" className="g-btn solid">Üye ol</button>
          </div>
        </div>
      </header>
      <Landing matches={matches} onAuth={noop} prompt={noop} />
      <footer className="foot wrap">
        <nav className="foot-links">
          <a href="#kosullar">Kullanım Koşulları</a>
          <a href="#gizlilik">Gizlilik</a>
          <a href="#kvkk">KVKK</a>
        </nav>
        <p className="foot-copy">© 2026 BirEksik · Bir kişi mi eksik? BirEksik'te bulursun.</p>
      </footer>
    </GuestContext.Provider>
  )
} else if (screen === 'guest') {
  createRoot(document.getElementById('root')).render(
    <GuestContext.Provider value={true}>
      <header className="top">
        <div className="wrap top-in">
          <a href="#maclar" className="top-logo"><Logo light /></a>
          <div className="guest-auth">
            <button type="button" className="g-btn ghost">Giriş yap</button>
            <button type="button" className="g-btn solid">Üye ol</button>
          </div>
        </div>
      </header>
      <div className="guest-banner">
        <div className="wrap">
          <span>Sadece bakıyorsun. Maça katılmak, maç açmak ve oyuncuları görmek için üye ol.</span>
          <span className="guest-banner-cta"><button className="link">Üye ol</button><span> · </span><button className="link">Giriş yap</button></span>
        </div>
      </div>
      <main className="wrap page">
        <Feed matches={matches} onToggle={noop} pending={[]} reminders={[]} onConfirm={noop} onShare={noop} mySports={['padel', 'halisaha']} />
      </main>
      <footer className="foot wrap">
        <p className="foot-note">Öneri, istek ya da şikayetin mi var? <button type="button" className="link">Üye ol</button>, bize ileti bırak.</p>
        <nav className="foot-links">
          <a href="#kosullar">Kullanım Koşulları</a>
          <a href="#gizlilik">Gizlilik</a>
          <a href="#kvkk">KVKK</a>
        </nav>
        <p className="foot-copy">© 2026 BirEksik · Bir kişi mi eksik? BirEksik'te bulursun.</p>
      </footer>
    </GuestContext.Provider>
  )
} else {
  let body, page
  if (screen === 'detail') { body = <MatchDetail match={detailMatch} onToggle={noop} onShare={noop} onCancel={noop} myPositions={[]} />; page = 'detail' }
  else if (screen === 'create') { body = <CreateMatch onCreate={noop} />; page = 'olustur' }
  else { body = <Feed matches={matches} onToggle={noop} pending={[]} reminders={[]} onConfirm={noop} onShare={noop} mySports={['padel', 'halisaha']} />; page = 'maclar' }

  createRoot(document.getElementById('root')).render(
    <>
      <Header page={page} notifications={[]} offerCount={2} />
      <main className="wrap page">{body}</main>
    </>
  )
}
