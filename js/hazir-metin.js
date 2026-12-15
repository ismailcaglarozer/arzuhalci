// Hesap sonuçlarından üretilen paylaşılabilir metinler (saf fonksiyonlar)
const tl = (x) => x.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
const saat = (x) => Number(x).toLocaleString('tr-TR');

export function hesapMetni(r) {
  return `Ortak hesap: toplam ${tl(r.toplam)}, kişi başı ${tl(r.pay)}\n${r.odemeler.length
    ? r.odemeler.map((o) => `• ${o.kimden} → ${o.kime}: ${tl(o.tutar)}`).join('\n') : 'Kimsenin borcu yok.'}`;
}

export function ucusMetni(v, r) {
  const OLAY = {
    iptal: `iptal edilmiştir.${v.gunOnce === '' || v.gunOnce === undefined ? ' İptal tarafıma önceden bildirilmemiştir.' : ` İptal, hareket tarihinden ${saat(v.gunOnce)} gün önce bildirilmiştir.`}`,
    gecikme: `gecikmeli gerçekleşmiş, son varış yerine planlanandan ${saat(v.varis)} saat geç ulaştırıldım.`,
    alinmadi: 'onaylı rezervasyonum olmasına rağmen iradem dışında uçağa kabul edilmedim.',
  };
  const madde = { iptal: '6 ncı', gecikme: '7 nci', alinmadi: '5 inci' }[v.olay];
  const basla = v.olay === 'alinmadi' ? 'uçuşuna, ' : 'uçuşu ';
  const sart = r.durum === 'sebebe-bagli' ? 'Gecikmenin sebebinin tarafıma yazılı olarak bildirilmesini; teknik veya operasyonel bir nedenden kaynaklanması hâlinde ' : '';
  return `Sayın Yetkili,

__/__/____ tarihli, ______ sefer sayılı, ________ – ________ ${basla}${OLAY[v.olay]}

Havayolu ile Seyahat Eden Yolcuların Haklarına Dair Yönetmelik'in (SHY-YOLCU) ${madde} ve 8 inci maddeleri uyarınca ${sart}${sart ? '' : 'tarafıma '}${r.tutar} Avro tazminatın, ödeme günündeki Türkiye Cumhuriyet Merkez Bankası döviz satış kuru üzerinden Türk lirası karşılığının aşağıdaki hesaba ödenmesini talep ederim.${v.olay === 'iptal' && v.sebep !== 'havayolu' ? '\n\nİptalin olağanüstü hâlden kaynaklandığı ileri sürülecekse, bu durumun ve alınan tedbirlerin belgeleriyle birlikte bildirilmesini rica ederim.' : ''}

IBAN: TR__ ____ ____ ____ ____ ____ __
Ad soyad: ____________________
Rezervasyon (PNR) no: ______
Tarih: __/__/____`;
}
