import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import CookieConsent from './components/CookieConsent.jsx'
import { initPixel } from './lib/pixel.js'
import './theme.css'
import './styles.css'
import './lib/reveal.js'

// UTM'yi yakala, onay varsa pixel'i yükle, sayfa değişimlerinde PageView'ı bağla.
initPixel()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <CookieConsent />
  </React.StrictMode>
)
