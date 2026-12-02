// Tarayıcıda fotoğraf sıkıştırma (~1600px, ~300KB) + SHA-256 hash.
// Telefonda kameradan ve galeriden gelen dosyalarla çalışır.

const MAX_EDGE = 1600
const TARGET_BYTES = 320 * 1024

// Dosyayı <img>'e yükle (EXIF yönünü tarayıcı createImageBitmap ile düzeltir)
async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch (_) {}
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url
    })
    return img
  } finally { /* URL'yi çizimden sonra bırakacağız */ }
}

// Sıkıştırılmış JPEG Blob döndürür
export async function compressImage(file) {
  const bmp = await loadBitmap(file)
  const w0 = bmp.width, h0 = bmp.height
  const scale = Math.min(1, MAX_EDGE / Math.max(w0, h0))
  const w = Math.round(w0 * scale), h = Math.round(h0 * scale)

  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bmp, 0, 0, w, h)
  if (bmp.close) bmp.close()

  const toBlob = (q) => new Promise((res) => canvas.toBlob(res, 'image/jpeg', q))

  let q = 0.82
  let blob = await toBlob(q)
  // hedef boyuta inene kadar kaliteyi kademeli düşür
  while (blob && blob.size > TARGET_BYTES && q > 0.4) {
    q -= 0.12
    blob = await toBlob(q)
  }
  if (!blob) throw new Error('Fotoğraf işlenemedi')
  return blob
}

// Blob'un SHA-256 hash'i (hex)
export async function sha256Hex(blob) {
  const buf = await blob.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buf)
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}
