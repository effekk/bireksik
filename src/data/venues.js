// İzmir geneli padel ve halı saha mekanları — ilçelere göre.
// Web'den derlendi; liste genişletilebilir. Listede olmayan bir saha,
// yer seçicideki "kendim yazayım" seçeneğiyle elle eklenebilir.
// Kampüse yakın ilçeler üstte.

// Saha adı → ilçe (harita sorgusunu ilçeyle güçlendirmek için). Aşağıda VENUES'tan türetilir.
export function venueIlce(place) {
  return VENUE_ILCE[place] || null
}

export const VENUES = {
  padel: [
    { ilce: 'Konak', items: ['Swiss Padel (Swissôtel, Alsancak)'] },
    { ilce: 'Buca', items: ['Pine Padel Club', 'Campus Padel & Pickleball Club (Tınaztepe Ü.)'] },
    { ilce: 'Bornova', items: ['Parla Padel & Tenis', 'The Rooftop Padel House'] },
    { ilce: 'Bayraklı', items: ['Orange Padel Club – Westpark', 'Mistral Carrera'] },
    { ilce: 'Karşıyaka', items: ['Padel Zone Social Club (Mavişehir)', 'CNC Padel (Mavişehir)'] },
    { ilce: 'Gaziemir', items: ['Altın Raket Padel'] },
    { ilce: 'Çiğli', items: ['Can Padel Kulübü', 'AREA Padel Club'] },
    { ilce: 'Güzelbahçe', items: ['Mavi Ege Tennis & Padel Club', 'Padel Empire'] },
    { ilce: 'Urla', items: ['Orange Padel Club (Göztepe Yelken)', "Url'amor Padel Club", 'Key Urla Padel'] },
    { ilce: 'Çeşme', items: ['Alaçatı Padel Club', 'Prime Padel (Alaçatı)', 'Tiebreakers Tennis & Padel Club (Ilıca)'] },
    { ilce: 'Seferihisar', items: ['Hidden Bay Teos (Sığacık)'] },
    { ilce: 'Kuşadası', city: 'Kuşadası', items: ['Batıhan Vadi'] },
  ],
  halisaha: [
    { ilce: 'Balçova', items: ['Eforyum Halı Saha', 'Martı Halı Saha'] },
    { ilce: 'Karabağlar', items: ['Erkan Özcan Halı Saha (Akevler)', 'İzmir Spor Halı Saha (Bahçelievler)', 'Karabağlar Olimpiyat Halı Saha', 'Osman Kibar Futbol Sahası'] },
    { ilce: 'Buca', items: ['Şahlanlar Sportland Halı Saha', 'Cemil Seboy Halı Saha'] },
    { ilce: 'Bornova', items: ['Buğdaycılar Halı Saha (Kazımdirik)', 'Dr. Cavit Özyeğin Halı Saha', 'Langırt Spor Tesisleri', 'İkra Halı Saha', 'Lider Halı Saha (Pınarbaşı)', '10 Numara Mimar Sinan Halı Saha', 'Mazhar Zorlu Halı Saha Tesisleri', 'Çimentaş Lisesi Spor Tesisleri', 'Karayolları Yol Spor Halı Saha', 'Özkanlar Halı Saha', 'Yeşilova Halı Saha', 'Doku Spor Tesisleri', '909 Nolu Halı Saha (Atatürk Mah.)'] },
    { ilce: 'Bayraklı', items: ['75. Yıl Parkı Belediye Halı Sahası'] },
    { ilce: 'Karşıyaka', items: ['Atakent Halı Saha', 'Karşıyaka Spor Kulübü Halı Saha'] },
    { ilce: 'Çiğli', items: ['Çiğli Arena Halı Saha', 'Evka 5 Halı Saha', 'Organize Spor Tesisleri'] },
    { ilce: 'Gaziemir', items: ['Gaziemirgücü Halı Saha', 'Mustafa Yaman Halı Saha'] },
    { ilce: 'Kuşadası', city: 'Kuşadası', items: ['Davutlar Gençlik Kampı', 'Mutlu Halı Saha', 'Şahin Halı Saha', 'Merkez Halı Saha', 'Kuşadası Halı Sahaları (Şoförler Odası)', 'Akademi Halı Saha', 'Federasyon Sahası'] },
  ],
  tenis: [
    { ilce: 'Bornova', items: ['Parla Padel & Tenis', 'Es Tenis Kulübü', 'Ege Üniversitesi Tenis Kortları'] },
    { ilce: 'Balçova', items: ['Crea Tenis Kulübü', 'İnciraltı Spor Tesisleri Tenis Kortları', 'Balçova Belediyesi Spor Kompleksi Tenis Kortu'] },
    { ilce: 'Konak', items: ['Kültürpark Tenis Kortları', 'Göztepe Sahili Tenis Kortu', 'Küçük Kulüp (Alsancak)', 'İZTİK Tenis İhtisas Kulübü'] },
    { ilce: 'Karşıyaka', items: ['Bostanlı Rekreasyon Alanı Tenis Kortları', 'Karşıyaka Tenis Kulübü', 'Örnekköy Tenis Kompleksi'] },
    { ilce: 'Bayraklı', items: ['Mansuroğlu Tenis Kortu', 'Ekrem Akurgal Yaşam Parkı Tenis Kortu', 'Arda Ergan Tenis Kortu'] },
    { ilce: 'Buca', items: ['Hasanağa Bahçesi Tenis Kortu', 'Buca Tenis Kulübü', 'Bulut Tenis Akademisi'] },
    { ilce: 'Karabağlar', items: ['Basın Sitesi Tenis Kortu'] },
    { ilce: 'Gaziemir', items: ['Altın Raket Tenis Kulübü', 'Gaziemir Tenis Kulübü', 'Sarnıç Tenis Kulübü'] },
    { ilce: 'Çiğli', items: ['Can Tenis Spor Kulübü (Katip Çelebi Ü.)', 'Organize Park Tenis Kulübü', 'Egekent Spor Kulübü Tenis Kortu', 'Ali Kılıç Parkı Tenis Kortu'] },
    { ilce: 'Güzelbahçe', items: ['Mavi Ege Tennis & Padel Club'] },
    { ilce: 'Urla', items: ['Urla Tenis Akademisi (UTA)'] },
    { ilce: 'Çeşme', items: ['Tiebreakers Tennis & Padel Club (Ilıca)', 'Alaçatı Tenis Kulübü', 'Site Spor Kulübü'] },
    { ilce: 'Menemen', items: ['Ahmet Piriştina Parkı Tenis Kortu'] },
    { ilce: 'Foça', items: ['Foça Belediye Tenis Kortu'] },
    { ilce: 'Aliağa', items: ['Aliağa Tenis Kulübü'] },
    { ilce: 'Bergama', items: ['Bergama Tenis Kortları'] },
    { ilce: 'Kuşadası', city: 'Kuşadası', items: ['Kuşadası Tenis Kulübü (Kadınlar Denizi)'] },
  ],
  voleybol: [
    { ilce: 'Konak', items: ['Celal Atik Spor Salonu (Kültürpark)', 'İzmir Atatürk Spor Salonu (Alsancak)', 'Gültepe Atatürk Spor Tesisi'] },
    { ilce: 'Bornova', items: ['Bornova Belediyesi Atatürk Spor Kompleksi', 'Ege Üniversitesi Büyük Spor Salonu'] },
    { ilce: 'Balçova', items: ['İnciraltı Plaj Voleybol Alanı', 'İnciraltı Spor Tesisleri Voleybol Alanı'] },
    { ilce: 'Buca', items: ['Hasanağa Bahçesi Voleybol Alanı', 'Aşık Veysel Rekreasyon Alanı Voleybol Sahası'] },
    { ilce: 'Karşıyaka', items: ['Mustafa Kemal Atatürk Karşıyaka Spor Salonu', 'Bostanlı Rekreasyon Alanı', 'İhsan Alyanak Kapalı Spor Salonu'] },
    { ilce: 'Bayraklı', items: ['Ekrem Akurgal Yaşam Parkı Spor Salonu'] },
    { ilce: 'Gaziemir', items: ['ESBAŞ Spor Salonu', 'Sarnıç Mustafa Kemal Atatürk Kapalı Spor Salonu'] },
  ],
  basket: [
    { ilce: 'Konak', items: ['Celal Atik Spor Salonu (Kültürpark)', 'Halkapınar Spor Kompleksi', 'Göztepe Sahili Basketbol Sahaları'] },
    { ilce: 'Bornova', items: ['Bornova Belediyesi Atatürk Spor Kompleksi', 'Naim Süleymanoğlu Evka-4 Spor Salonu', 'Ege Üniversitesi Öğrenci Köyü Spor Alanı'] },
    { ilce: 'Bayraklı', items: ['Ekrem Akurgal Yaşam Parkı', 'Manavkuyu Basketbol Sahası', 'Mansuroğlu Şehit Hakan Ünal Parkı Spor Alanı', 'Aytaç Sefiloğlu Parkı Spor Alanı'] },
    { ilce: 'Karşıyaka', items: ['Mustafa Kemal Atatürk Karşıyaka Spor Salonu', 'Bostanlı Sahili Basketbol Sahaları'] },
    { ilce: 'Buca', items: ['Hasanağa Bahçesi Basketbol Sahası', 'Aşık Veysel Rekreasyon Alanı Basketbol Sahaları'] },
    { ilce: 'Balçova', items: ['İnciraltı Spor Tesisleri Basketbol Alanı'] },
    { ilce: 'Gaziemir', items: ['Gaziemir İlçe Şehir Stadı Basketbol Sahaları'] },
    { ilce: 'Çiğli', items: ['TEGV Çiğli Eğitim Parkı Basketbol Sahası'] },
    { ilce: 'Urla', items: ['Kemal Reis Mahallesi Açık Basketbol Sahası'] },
    { ilce: 'Kuşadası', city: 'Kuşadası', items: ['Av. Doğa Tokuçoğlu Parkı (sokak basketi)'] },
  ],
}

// Saha adı → ilçe eşlemesi (tüm sporlardan). Aynı ad birden çok ilçede ise ilk eşleşme.
export const VENUE_ILCE = (() => {
  const m = {}
  for (const list of Object.values(VENUES)) {
    for (const g of list) {
      for (const it of g.items) if (!(it in m)) m[it] = g.ilce
    }
  }
  return m
})()

// Saha adı → şehir (grupta city yoksa varsayılan İzmir). Kuşadası Aydın'dadır.
export const VENUE_CITY = (() => {
  const m = {}
  for (const list of Object.values(VENUES)) {
    for (const g of list) {
      for (const it of g.items) if (!(it in m)) m[it] = g.city || 'İzmir'
    }
  }
  return m
})()
// Şehir: listeden ya da metinde "kuşadası" geçiyorsa Kuşadası, yoksa İzmir.
export function venueCity(place) {
  if (VENUE_CITY[place]) return VENUE_CITY[place]
  return /ku[sş]adas/i.test(place || '') ? 'Kuşadası' : 'İzmir'
}
// Harita/arama için şehrin tam hali (il dahil).
export function venueRegionQuery(place) {
  return venueCity(place) === 'Kuşadası' ? 'Kuşadası, Aydın' : 'İzmir'
}

// Haritada net POI'si olmayan park/sahil/jenerik sahalar için yaklaşık koordinat
// (OpenStreetMap'ten mahalle/park merkezleri). Buradakiler için pin doğrudan koordinata düşer;
// listede olmayanlar saha adı + ilçe ile aranır.
export const VENUE_COORDS = {
  // Sahil / park basket-voleybol
  'Göztepe Sahili Basketbol Sahaları': { lat: 38.3973, lng: 27.0919 },
  'Göztepe Sahili Tenis Kortu': { lat: 38.3973, lng: 27.0919 },
  'Bostanlı Sahili Basketbol Sahaları': { lat: 38.4570, lng: 27.0984 },
  'Bostanlı Rekreasyon Alanı Tenis Kortları': { lat: 38.4570, lng: 27.0984 },
  'Bostanlı Rekreasyon Alanı': { lat: 38.4570, lng: 27.0984 },
  'Manavkuyu Basketbol Sahası': { lat: 38.4623, lng: 27.1909 },
  'İnciraltı Plaj Voleybol Alanı': { lat: 38.4087, lng: 27.0352 },
  'İnciraltı Spor Tesisleri Voleybol Alanı': { lat: 38.4087, lng: 27.0352 },
  'İnciraltı Spor Tesisleri Tenis Kortları': { lat: 38.4087, lng: 27.0352 },
  'İnciraltı Spor Tesisleri Basketbol Alanı': { lat: 38.4087, lng: 27.0352 },
  'Aşık Veysel Rekreasyon Alanı Basketbol Sahaları': { lat: 38.4673, lng: 27.2100 },
  'Aşık Veysel Rekreasyon Alanı Voleybol Sahası': { lat: 38.4673, lng: 27.2100 },
  // Kuşadası (Aydın)
  'Kuşadası Tenis Kulübü (Kadınlar Denizi)': { lat: 37.8475, lng: 27.2444 },
  'Av. Doğa Tokuçoğlu Parkı (sokak basketi)': { lat: 37.8600, lng: 27.2590 },
}
export function venueCoords(place) {
  return VENUE_COORDS[place] || null
}
