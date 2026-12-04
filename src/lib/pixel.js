// =====================================================================
// Meta (Facebook) Pixel — yalnızca kullanıcı çerez onayı verince yüklenir.
// Pixel ID koda gömülü DEĞİL: ortam değişkeninden okunur (VITE_META_PIXEL_ID).
// Cloudflare Pages → proje ayarları → Environment variables'a eklenmeli.
//
// Kişisel veri (e-posta, telefon, isim) HİÇBİR olayda gönderilmez.
// Olaylarda yalnızca spor adı taşınır.
// =====================================================================

const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || ''

const CONSENT_KEY = 'be_cookie_consent'   // 'yes' | 'no'
const UTM_KEY = 'be_utm_source'           // ör: 'meta'

let loaded = false // fbq base kodu sayfaya enjekte edildi mi

function ls(get, key, val) {
  try { return get ? localStorage.getItem(key) : (localStorage.setItem(key, val), null) }
  catch { return null }
}

export function consentStatus() {
  return ls(true, CONSENT_KEY) // 'yes' | 'no' | null (henüz seçmemiş)
}
export function setConsent(yes) {
  ls(false, CONSENT_KEY, yes ? 'yes' : 'no')
  if (yes) loadPixel()
}

// Reklam linkindeki utm_source'u ilk gelişte sakla (sonraki gelişler ezmez).
export function captureUtm() {
  try {
    const src = new URLSearchParams(window.location.search).get('utm_source')
    if (src && !localStorage.getItem(UTM_KEY)) {
      localStorage.setItem(UTM_KEY, src.slice(0, 40))
    }
  } catch { /* yoksay */ }
}
export function getSource() {
  return ls(true, UTM_KEY) || null
}

// fbq base kodunu sayfaya bir kez enjekte eder, init eder, ilk PageView'ı atar.
export function loadPixel() {
  if (loaded) return
  if (!PIXEL_ID) return // ID tanımlı değilse hiçbir şey yükleme (geliştirme ortamı)
  if (consentStatus() !== 'yes') return

  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js')
  /* eslint-enable */

  window.fbq('init', PIXEL_ID)
  window.fbq('track', 'PageView')
  loaded = true
}

// Tek sayfa uygulamasında her adres (hash) değişiminde PageView.
function pageView() {
  if (loaded && window.fbq) window.fbq('track', 'PageView')
}

// --- Olaylar: yalnızca pixel yüklüyse çalışır, yoksa sessizce atlanır ---
export function trackRegistration() {
  if (loaded && window.fbq) window.fbq('track', 'CompleteRegistration')
}
export function trackMatchCreated(sport) {
  if (loaded && window.fbq) window.fbq('trackCustom', 'MacActi', { spor: sport || '' })
}
export function trackMatchJoined(sport) {
  if (loaded && window.fbq) window.fbq('trackCustom', 'MacaKatildi', { spor: sport || '' })
}

// Uygulama açılışında bir kez çağrılır (main.jsx).
let inited = false
export function initPixel() {
  if (inited) return
  inited = true
  captureUtm()
  loadPixel() // onay daha önce verildiyse hemen yükler; verilmediyse hiçbir şey yapmaz
  window.addEventListener('hashchange', pageView)
}
