import { useEffect, useState } from 'react'
import { myTickets, myPoints, loadLeaderboard } from '../lib/api.js'

function fmtDate(d) {
  if (!d) return ''
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
}

// Aralık Raket Çekilişi — herkese açık sayfa: hakkın, kırılım, liderlik, kurallar.
export default function RafflePage({ guest = false, onAuth }) {
  const [tickets, setTickets] = useState(null)
  const [points, setPoints] = useState([])
  const [board, setBoard] = useState([])

  useEffect(() => {
    loadLeaderboard().then(setBoard).catch(() => {})
    if (!guest) {
      myTickets().then(setTickets).catch(() => setTickets(0))
      myPoints().then(setPoints).catch(() => {})
    }
  }, [guest])

  return (
    <div className="raffle-page">
      <a href="#maclar" className="back">← Maçlar</a>
      <h1>Aralık Raket Çekilişi 🎾</h1>
      <p className="meta">Aralık boyunca sahaya çık, her geçerli maç sana bir çekiliş hakkı kazandırsın. Ne kadar çok oynarsan kazanma şansın o kadar yüksek. 2 Ocak'ta çekiyoruz — Ödül: Bir Padel Raketi Senin Olabilir!</p>

      {guest ? (
        <section className="panel rp-join">
          <h2>Çekilişe katıl</h2>
          <p>Hak kazanmak için BirEksik'e ücretsiz üye ol. Aralık boyunca oynadığın her geçerli maç sana çekiliş hakkı kazandırır.</p>
          <button type="button" className="btn primary big" onClick={() => onAuth?.('signup')}>BirEksik'e ücretsiz üye ol</button>
        </section>
      ) : (
        <section className="panel rp-mine">
          <div className="rp-big">
            <span className="rp-num">{tickets ?? '—'}</span>
            <span className="rp-lbl">çekiliş hakkın</span>
          </div>
          {points.length > 0 ? (
            <ul className="rp-breakdown">
              {points.map((p, i) => (
                <li key={p.matchId + p.kind + i}>
                  <span>{fmtDate(p.startsAt)} · {p.place}</span>
                  <b>+{p.pts} {p.kind === 'host' ? '(maç açtın)' : ''}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="meta small">Daha hakkın yok — ilk maçını oyna, fotoğrafı ekle, kadron onaylasın, hak cebe! Geçerli maç: en az 3 kişi + fotoğraf + en az 2 onay.</p>
          )}
        </section>
      )}

      <section className="panel">
        <h2>Liderlik tablosu</h2>
        {board.length === 0 ? (
          <p className="meta small">Henüz hak toplayan yok.</p>
        ) : (
          <ol className="rp-board">
            {board.map((r, i) => (
              <li key={i}><span className="rp-rank">{i + 1}</span><span className="rp-name">{r.name}</span><b>{r.tickets}</b></li>
            ))}
          </ol>
        )}
      </section>

      <section className="panel rules">
        <h2>Çekiliş kuralları</h2>

        <h3>Ne kazanıyorsun?</h3>
        <p>Bir padel raketi. Ödül tek, kazanan da tek kişi.</p>

        <h3>Ne zaman?</h3>
        <p>Hak toplama 7 Aralık 2026 00:00'da başlıyor, 31 Aralık 2026 23:59'da bitiyor. Çekilişi 2 Ocak 2027'de @bireksikcom Instagram hesabından açıklıyoruz.</p>

        <h3>Kimler katılabilir?</h3>
        <p>BirEksik'e üye olan, 18 yaşını doldurmuş ve Instagram'da @bireksikcom'u takip eden herkes. Instagram kullanıcı adını BirEksik profiline eklemeyi unutma, kazanırsan takibini oradan kontrol ediyoruz. Katılım ücretsiz, bir şey satın alman gerekmiyor.</p>

        <h3>Nasıl hak kazanırsın?</h3>
        <p>Puanın kadar çekiliş hakkın oluyor. 1 puan = 1 hak.</p>
        <ul>
          <li>Geçerli bir maçta oynarsan: 3 puan</li>
          <li>Geçerli bir maçı sen açtıysan: 5 puan (hem açıp hem oynarsan toplam 8)</li>
          <li>Maç açma puanı haftada en fazla 2 maç için veriliyor. Oynadığın maç sayısında sınır yok.</li>
        </ul>
        <p>Puanlar sadece 7–31 Aralık arasında oynanan maçlardan geliyor. Bütün sporlar dahil.</p>

        <h3>Maç ne zaman "geçerli" sayılıyor?</h3>
        <p>Şunların hepsi olmalı:</p>
        <ol>
          <li>Maçta en az 3 farklı hesap olacak.</li>
          <li>Maç bittikten sonraki 12 saat içinde maçtaki oyunculardan biri maç fotoğrafını yükleyecek.</li>
          <li>Fotoğrafı yükleyen dışında en az 2 oyuncu, rozet verirken "bu maç oynandı" diye onaylayacak.</li>
        </ol>
        <p>Aynı fotoğraf birden fazla maç için kullanılamaz.</p>

        <h3>Hakkımı nereden görürüm?</h3>
        <p>Profilinde "Çekiliş hakkın" kısmında. Hangi maçtan kaç puan geldiğini de orada görebilirsin. En çok hakkı olan ilk 10 kişi liderlik tablosunda.</p>

        <h3>Çekiliş nasıl yapılıyor?</h3>
        <p>Bütün katılımcılar hak sayılarıyla birlikte listeye giriyor. Kimin hakkı fazlaysa şansı da o kadar fazla. 1 asil, 2 yedek kazanan çekiliyor. Sonuç kaydediliyor, tekrar çekilmiyor.</p>

        <h3>Kazanırsan ne oluyor?</h3>
        <p>Çekilişten sonra profilindeki Instagram hesabının @bireksikcom'u takip edip etmediğine bakıyoruz. Takip etmiyorsa ya da profilinde Instagram kullanıcı adı yoksa ödül sıradaki yedeğe geçiyor. Takip ediyorsan seninle BirEksik'e kayıtlı e-posta adresinden ve Instagram'dan iletişime geçiyoruz. 7 gün içinde dönüş yapmazsan ödül sırayla yedeklere geçiyor.</p>
        <p>Raketi İzmir ve Kuşadası'nda elden teslim ediyoruz. Gelemiyorsan kargolarız, kargo ücretini biz öderiz. Ödül nakde çevrilemez, başka bir ürünle değiştirilemez, başkasına devredilemez.</p>

        <h3>Hile</h3>
        <p>Sahte hesap açmak, oynanmamış maçı oynanmış göstermek, başkasının fotoğrafını kullanmak gibi durumlarda o maçın puanlarını sileriz. Gerekirse hesabı çekilişten çıkarırız. Bu kararı BirEksik ekibi verir. Kazanan ilan edilmeden önce ilk sıradakilerin maçlarını tek tek kontrol ediyoruz.</p>

        <h3>Fotoğraflar</h3>
        <p>Maç fotoğrafını yüklerken "Instagram'da paylaşılabilir" kutucuğunu işaretlersen fotoğrafı hesabımızda paylaşabiliriz. İşaretlemezsen fotoğraf sadece maçın oynandığını doğrulamak için kullanılır ve hiçbir yerde paylaşılmaz. Bu kutucuk çekiliş hakkını etkilemez.</p>

        <h3>Kişisel veriler</h3>
        <p>Çekiliş için sadece BirEksik hesabındaki bilgileri (kullanıcı adı, e-posta, maç kayıtları) kullanıyoruz. Bu bilgileri üçüncü kişilerle paylaşmıyoruz. Kazananın kullanıcı adını Instagram'da duyuruyoruz.</p>

        <h3>Son notlar</h3>
        <ul>
          <li>Bu çekilişin Instagram veya Meta ile bir bağlantısı yok.</li>
          <li>Zorunlu bir durum olursa (teknik sorun vb.) tarihleri değiştirebiliriz. Değişiklik olursa sitede ve Instagram'da duyururuz.</li>
          <li>Sorun olursa @bireksikcom'a DM at.</li>
        </ul>
      </section>
    </div>
  )
}
