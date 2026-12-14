import { useEffect, useState } from 'react'
import '../splash.css'

// Açılış animasyonu: hem sitede hem uygulamada, oturumda bir kez gösterilir.
// (Aynı sekmede sayfa yenilense/gezilse tekrar çıkmaz; yeni oturumda yine çıkar.)
const KEY = 'be_splash_shown'
function shouldShow() {
  try { if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(KEY)) return false } catch {}
  return true
}

export default function AppSplash() {
  const [show, setShow] = useState(shouldShow)
  const [out, setOut] = useState(false)

  useEffect(() => {
    if (!show) return
    try { sessionStorage.setItem(KEY, '1') } catch {}
    const t1 = setTimeout(() => setOut(true), 1500)   // animasyon oynadı, açılarak çık
    const t2 = setTimeout(() => setShow(false), 2050)  // katmanı tamamen kaldır
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [show])

  if (!show) return null
  return (
    <div className={'appsplash' + (out ? ' out' : '')} aria-hidden="true">
      <div className="mark">
        <span className="dot" />
        <span className="dot" />
        <span className="dot" />
        <span className="ring" />
      </div>
    </div>
  )
}
