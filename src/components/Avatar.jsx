import { createContext, useContext } from 'react'
import { useGuest } from '../lib/guest.js'

// Profil fotoğrafları: { kullanıcıId: fotoğrafAdresi }
// Taslakta fotoğraf sadece tarayıcıda durur; Supabase gelince sunucuya yüklenecek.
export const PhotoContext = createContext({ photos: {}, setPhoto: () => {} })

export function usePhotos() {
  return useContext(PhotoContext)
}

export default function Avatar({ user, className = '' }) {
  const { photos } = usePhotos()
  const guest = useGuest()
  // Misafir modda katılımcı kimliği gizli: blurlu yuvarlak
  if (guest) return <span className={'avatar blurred ' + className} aria-hidden="true">●</span>
  const src = user && (photos[user.id] || user.photo)
  if (src) {
    return (
      <span className={'avatar has-photo ' + className}>
        <img src={src} alt={user.name} width="80" height="80" loading="lazy" decoding="async" />
      </span>
    )
  }
  return <span className={'avatar ' + className}>{user?.name?.[0] ?? '?'}</span>
}
