import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import CookieConsent from './components/CookieConsent.jsx'
import AppSplash from './components/AppSplash.jsx'
import { initPixel } from './lib/pixel.js'
import { Capacitor } from '@capacitor/core'
import './theme.css'
import './styles.css'
import './lib/reveal.js'

// UTM'yi yakala, onay varsa pixel'i yükle, sayfa değişimlerinde PageView'ı bağla.
initPixel()

// Uygulama (native) içindeysek body'ye işaret koy; tarayıcıda eklenmez.
if (Capacitor.isNativePlatform()) {
  document.body.classList.add('native', Capacitor.getPlatform()) // 'ios' veya 'android'
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppSplash />
    <App />
    <CookieConsent />
  </React.StrictMode>
)
