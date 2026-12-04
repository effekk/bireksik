import { useEffect, useState } from 'react'
import { consentStatus, setConsent } from '../lib/pixel.js'

// Çerez onay bandı. Pixel pazarlama çerezi kullandığı için, pixel yalnızca
// kullanıcı "Kabul et"e basınca yüklenir. Seçim localStorage'da saklanır,
// seçim yapılınca band bir daha görünmez.
export default function CookieConsent() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    // Henüz seçim yapılmadıysa göster
    if (consentStatus() == null) setShow(true)
  }, [])

  if (!show) return null

  const choose = (yes) => { setConsent(yes); setShow(false) }

  return (
    <div className="cookie-bar" role="dialog" aria-label="Çerez tercihi">
      <p className="cookie-text">
        Reklamlarımızın işe yarayıp yaramadığını ölçmek için Meta Pixel çerezi kullanıyoruz.
        Sadece kabul edersen yüklenir. Detaylar <a href="#gizlilik">Gizlilik Politikası</a>'nda.
      </p>
      <div className="cookie-btns">
        <button type="button" className="btn ghost" onClick={() => choose(false)}>Reddet</button>
        <button type="button" className="btn primary" onClick={() => choose(true)}>Kabul et</button>
      </div>
    </div>
  )
}
