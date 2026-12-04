// Yasal metinler — Türkçe taslak. Veri sorumlusu iletişimi: bireksik.app@gmail.com
// Not: Bunlar genel taslaktır; yayına çıkmadan bir hukukçuya gözden geçirtmen önerilir.
const CONTACT = 'bireksik.app@gmail.com'
const YEAR = new Date().getFullYear()

function Privacy() {
  return (
    <>
      <h1>Gizlilik Politikası</h1>
      <p className="meta">Son güncelleme: {YEAR}</p>
      <p>BirEksik ("uygulama"), kullanıcılarının gizliliğine önem verir. Bu politika, hangi verileri neden topladığımızı ve nasıl koruduğumuzu açıklar.</p>
      <h2>Topladığımız veriler</h2>
      <ul>
        <li>Hesap bilgileri: e-posta adresi (giriş için), ad.</li>
        <li>Profil bilgileri (isteğe bağlı): telefon, Instagram kullanıcı adı, profil fotoğrafı, oynadığın sporlar ve seviyen.</li>
        <li>Kullanım verileri: açtığın/katıldığın maçlar, güven puanı, takdirler, bildirimler.</li>
      </ul>
      <h2>Neden topluyoruz</h2>
      <p>Verileri yalnızca hizmeti sunmak için kullanırız: maç eşleştirmek, bildirim ve hatırlatma göndermek, güven puanı ve takdir sistemini işletmek, kötüye kullanımı önlemek.</p>
      <h2>Hizmet sağlayıcılar</h2>
      <p>Altyapı için güvenilir üçüncü taraf hizmetler kullanırız: barındırma ve veritabanı (Supabase, Cloudflare) ve e-posta gönderimi (Resend). Verilerin bu hizmetlerin sunucularında işlenir; bu sağlayıcılar verileri yalnızca bize hizmet vermek için işler.</p>
      <h2>Çerezler ve yerel depolama</h2>
      <p>Oturumunu açık tutmak için tarayıcının yerel depolaması (localStorage) kullanılır; bu, hizmetin çalışması için gereklidir ve onay gerektirmez.</p>
      <h2>Meta Pixel (pazarlama çerezi)</h2>
      <p>Instagram/Facebook'ta verdiğimiz reklamların işe yarayıp yaramadığını ölçmek için Meta Pixel (Meta Platforms, Inc.) kullanıyoruz. Pixel yalnızca çerez bandında <b>"Kabul et"</b>e basarsan yüklenir; reddedersen hiç yüklenmez ve seçimin tarayıcında saklanır. Pixel'e isim, e-posta veya telefon gibi kişisel bilgi göndermeyiz; yalnızca sayfa görüntüleme, üyelik tamamlama, maç açma ve maça katılma gibi anonim olaylar ile — maç olaylarında — spor adı iletilir. Bu veriler Meta'nın sunucularında işlenir. Dilediğin zaman tarayıcının çerezlerini temizleyerek onayını geri alabilirsin.</p>
      <h2>Saklama ve silme</h2>
      <p>Verilerini hesabın aktif olduğu sürece saklarız. Hesabının ve verilerinin silinmesini istersen <a href={'mailto:' + CONTACT}>{CONTACT}</a> adresinden bize yazman yeterli.</p>
      <h2>Haklarına ilişkin</h2>
      <p>Verilerine erişme, düzeltme ve silme haklarına sahipsin. Talebin için <a href={'mailto:' + CONTACT}>{CONTACT}</a>.</p>
    </>
  )
}

function Kvkk() {
  return (
    <>
      <h1>KVKK Aydınlatma Metni</h1>
      <p className="meta">6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında</p>
      <h2>Veri sorumlusu</h2>
      <p>BirEksik. İletişim: <a href={'mailto:' + CONTACT}>{CONTACT}</a>. (Veri sorumlusu kimlik ve iletişim bilgileri yayın öncesi güncellenecektir.)</p>
      <h2>İşlenen kişisel veriler</h2>
      <p>Kimlik ve iletişim (ad, e-posta, isteğe bağlı telefon ve Instagram), profil bilgileri (fotoğraf, spor/seviye) ve uygulama kullanım verileri (maçlar, katılımlar, güven puanı, takdirler).</p>
      <h2>İşleme amaçları</h2>
      <p>Üyelik ve kimlik doğrulama, maç eşleştirme hizmetinin sunulması, bildirim/hatırlatma gönderimi, hizmet güvenliğinin ve kötüye kullanımın önlenmesi.</p>
      <h2>Hukuki sebep</h2>
      <p>Bir sözleşmenin kurulması/ifası için gerekli olması, meşru menfaat ve açık rızanın gerektiği hâllerde açık rıza (KVKK m.5).</p>
      <h2>Aktarım</h2>
      <p>Veriler, hizmetin sağlanması amacıyla barındırma ve e-posta sağlayıcılarımıza (Supabase, Cloudflare, Resend) aktarılabilir. Pazarlama amacıyla üçüncü taraflarla paylaşılmaz.</p>
      <h2>Haklarınız (KVKK m.11)</h2>
      <p>Kişisel verilerinin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme ve kanunda sayılan diğer haklara sahipsin. Başvurularını <a href={'mailto:' + CONTACT}>{CONTACT}</a> adresine iletebilirsin.</p>
    </>
  )
}

function Terms() {
  return (
    <>
      <h1>Kullanım Koşulları</h1>
      <p className="meta">Son güncelleme: {YEAR}</p>
      <p className="legal-intro">Üye olarak bu Kullanım Koşulları'nı ve Gizlilik Politikası'nı okuduğunu ve kabul ettiğini beyan edersin. Kabul etmiyorsan platformu kullanmamalısın.</p>

      <h2>Hizmet</h2>
      <p>BirEksik, kullanıcıların padel ve halı saha için birbirini bulup maç ayarlamasına yardımcı olan bir eşleştirme platformudur. BirEksik maçların kendisini organize etmez, bir tarafı değildir; yalnızca kullanıcıları bir araya getiren aracı bir platformdur. Sahaların kiralanması, ücretlerin ödenmesi ve maçın oynanması tümüyle kullanıcılar arasındadır.</p>
      <h2>Yaş sınırı</h2>
      <p>Platformu kullanmak ve üye olmak için 18 yaşından büyük olmalısın. Üye olurken bunu beyan edersin. 18 yaşından küçük olduğu tespit edilen hesaplar kapatılabilir.</p>

      <h2>Hesap ve doğruluk</h2>
      <p>Hesabını gerçek bilgilerle oluşturmayı ve bilgilerini güncel tutmayı kabul edersin. Hesabının güvenliğinden sen sorumlusun.</p>
      <h2>Kullanıcı davranışı</h2>
      <ul>
        <li>Diğer kullanıcılara saygılı davranırsın; taciz, nefret söylemi ve sahtekârlık yasaktır.</li>
        <li>Katılacağın maçlara gelmeye özen gösterirsin; son dakika iptalleri ve gelmeme güven puanını etkiler.</li>
        <li>Platformu yalnızca amacına uygun kullanırsın.</li>
      </ul>
      <h2>Katılım kendi sorumluluğundadır</h2>
      <p>Maçlara katılım tamamen kendi iradenle ve kendi sorumluluğundadır. Spor fiziksel bir aktivitedir; sağlık durumunun bu aktiviteye uygun olduğundan emin olmak senin sorumluluğundur. Diğer oyuncuların kimliğini, davranışını veya oyun seviyesini BirEksik doğrulamaz.</p>

      <h2>Sorumluluğun reddi</h2>
      <p>BirEksik ve işletmecisi, kullanıcılar arasındaki maçların bir tarafı değildir ve aşağıdakiler dâhil ancak bunlarla sınırlı olmamak üzere hiçbir durumdan sorumlu tutulamaz:</p>
      <ul>
        <li>Oyun sırasında veya öncesi/sonrasında yaşanan tartışma, gerginlik, sözlü veya fiziksel anlaşmazlık, hakaret ya da kavga;</li>
        <li>Yaralanma, sakatlık, sağlık sorunu veya her türlü bedensel zarar;</li>
        <li>Eşya kaybı, hırsızlık ya da maddi hasar;</li>
        <li>Saha, tesis, ekipman veya üçüncü taraf hizmetlerinden doğan sorunlar;</li>
        <li>Bir kullanıcının maça gelmemesi, geç kalması, ödeme yapmaması veya verdiği sözü tutmaması;</li>
        <li>Kullanıcıların birbirine karşı davranışları ve paylaştıkları bilgiler.</li>
      </ul>
      <p>Bu tür durumlarda tüm sorumluluk, olayın tarafı olan kullanıcılara aittir. BirEksik yalnızca tanıştıran aracı konumundadır.</p>

      <h2>Sorumsuzluk ve tazminat</h2>
      <p>Platformu kullanarak; BirEksik'i ve işletmecisini, platformu kullanımından veya katıldığın maçlardan doğan ya da doğabilecek her türlü talep, zarar, kayıp ve masraftan sorumlu tutmayacağını kabul edersin. Üçüncü bir kişinin senin davranışın nedeniyle BirEksik'e yönelttiği taleplerde doğan zararı karşılamayı (tazmin etmeyi) kabul edersin. Yürürlükteki hukukun izin verdiği azami ölçüde, BirEksik'in toplam sorumluluğu yoktur; hizmet "olduğu gibi" sunulur.</p>
      <h2>Fikri mülkiyet</h2>
      <p>BirEksik adı, logosu ve tasarımı BirEksik'e aittir; izinsiz kullanılamaz.</p>
      <h2>Değişiklik ve fesih</h2>
      <p>Kurallara aykırı kullanımda hesabını askıya alabilir veya kapatabiliriz. Bu koşulları zaman zaman güncelleyebiliriz; güncel sürüm bu sayfada yayımlanır.</p>
      <h2>İletişim</h2>
      <p>Sorularını <a href={'mailto:' + CONTACT}>{CONTACT}</a> adresine iletebilirsin.</p>
    </>
  )
}

export default function Legal({ page }) {
  return (
    <div className="legal">
      <a href="#maclar" className="back">← Ana sayfa</a>
      {page === 'gizlilik' && <Privacy />}
      {page === 'kvkk' && <Kvkk />}
      {page === 'kosullar' && <Terms />}
    </div>
  )
}
