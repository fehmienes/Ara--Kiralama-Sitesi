// Veritabanındaki kodların ekrandaki karşılıkları
export const VITES = { MANUEL: 'Manuel', OTOMATIK: 'Otomatik' };
export const YAKIT = { BENZIN: 'Benzin', DIZEL: 'Dizel', HIBRIT: 'Hibrit', ELEKTRIK: 'Elektrik' };
export const ROL = { PERSONEL: 'Personel', YONETICI: 'Yönetici' };

export const ARAC_DURUM = {
  AKTIF: { etiket: 'Aktif', sinif: 'chip-yesil' },
  BAKIMDA: { etiket: 'Bakımda', sinif: 'chip-sari' },
  PASIF: { etiket: 'Pasif', sinif: 'chip-gri' },
};

export const REZ_DURUM = {
  BEKLIYOR: { etiket: 'Bekliyor', sinif: 'chip-sari' },
  ONAYLANDI: { etiket: 'Onaylandı', sinif: 'chip-yesil' },
  IPTAL: { etiket: 'İptal', sinif: 'chip-kirmizi' },
  TAMAMLANDI: { etiket: 'Tamamlandı', sinif: 'chip-gri' },
};

/** Teslim edilmiş ama geri alınmamış rezervasyon kiradadır. */
export const kiradaMi = (r) => !!r.teslimZamani && !r.iadeZamani;
export const rezDurumu = (r) => (kiradaMi(r) ? { etiket: 'Kirada', sinif: 'chip-mavi' } : REZ_DURUM[r.durum]);

const paraFmt = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const para = (n) => (n === undefined || n === null ? '—' : `${paraFmt.format(n)} ₺`);
export const sayi = (n) => (n === undefined || n === null ? '—' : paraFmt.format(n));

export const tarih = (d) => (d ? new Date(d).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const tarihSaat = (d) => (d ? `${tarih(d)} ${new Date(d).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : '—');

/** "22 Kasım 2027 Pazartesi" */
export const tarihGun = (d) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });

/** Yerel saatle yyyy-MM-ddTHH:mm (input[type=datetime-local] için) */
export const isoSaat = (d) => {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};
export const simdi = () => isoSaat(new Date());
/** Verilen zamandan n gün sonrası */
export const gunEkle = (iso, n) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return isoSaat(d);
};
/** Arama formunun varsayılanı: yarın 10:00 */
export const yarin = () => `${gunEkle(simdi(), 1).slice(0, 10)}T10:00`;

/** Veritabanındaki fn_gun_sayisi ile aynı: başlayan her 24 saat bir gündür. */
export const gunFarki = (bas, bit) => {
  const fark = new Date(bit) - new Date(bas);
  return fark > 0 ? Math.ceil(fark / 86400000) : 0;
};

export const aracAdi = (a) => (a ? `${a.marka} ${a.model}` : '');
