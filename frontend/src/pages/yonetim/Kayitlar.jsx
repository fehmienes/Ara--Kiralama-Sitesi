import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../AuthContext';
import KayitEkrani from '../../components/KayitEkrani';
import { Durum } from '../../components/Ortak';
import { ARAC_DURUM, ROL, VITES, YAKIT, aracAdi, para, sayi, tarih } from '../../utils';

const SIFRE = { tur: 'password', autoComplete: 'new-password', minLength: 8 };

function useSubeler() {
  const [subeler, setSubeler] = useState([]);
  useEffect(() => { api.subeler.listele().then((l) => setSubeler(l.map((s) => [s.id, s.ad]))).catch(() => { }); }, []);
  return subeler;
}

export function Araclar() {
  const subeler = useSubeler();
  const [modeller, setModeller] = useState([]);
  useEffect(() => { api.modeller.listele().then((l) => setModeller(l.map((m) => [m.id, `${m.marka} ${m.ad} (${m.sinif})`]))).catch(() => { }); }, []);
  const durumlar = Object.entries(ARAC_DURUM).map(([k, v]) => [k, v.etiket]);

  return (
    <KayitEkrani baslik="Araçlar" tekil="araç" kaynak={api.aracKayit} ipucu="Plaka, marka, model veya sınıf" adi={(a) => a.plaka}
      filtre={{ ad: 'durum', etiket: 'Tüm durumlar', secenekler: durumlar }}
      bos={{ plaka: '', modelId: '', yil: new Date().getFullYear(), subeId: '', vites: 'MANUEL', yakit: 'BENZIN', km: 0, gunlukFiyat: '', durum: 'AKTIF' }}
      sutunlar={[
        ['Plaka', (a) => <strong>{a.plaka}</strong>],
        ['Araç', (a) => <>{aracAdi(a)} {a.yil}<small>{VITES[a.vites]}, {YAKIT[a.yakit]}</small></>],
        ['Sınıf', (a) => a.sinif],
        ['Şube', (a) => a.subeAdi],
        ['Km', (a) => sayi(a.km)],
        ['Günlük fiyat', (a) => <>{para(a.gunlukFiyat)}{a.toplamIndirim > 0 && <small style={{ color: '#166534' }}>−{para(a.toplamIndirim)} indirim</small>}</>],
        ['Durum', (a) => <Durum d={ARAC_DURUM[a.durum]} />],
      ]}
      alanlar={[
        { ad: 'plaka', etiket: 'Plaka', placeholder: '06 ABC 123' },
        { ad: 'modelId', etiket: 'Model', secenekler: modeller, sayi: true },
        { ad: 'yil', etiket: 'Model yılı', tur: 'number', min: 1990, max: 2100 },
        { ad: 'subeId', etiket: 'Şube', secenekler: subeler, sayi: true },
        { ad: 'vites', etiket: 'Vites', secenekler: Object.entries(VITES) },
        { ad: 'yakit', etiket: 'Yakıt', secenekler: Object.entries(YAKIT) },
        { ad: 'km', etiket: 'Kilometre', tur: 'number', min: 0 },
        { ad: 'gunlukFiyat', etiket: 'Günlük fiyat (₺)', tur: 'number', min: 1, step: '0.01' },
        { ad: 'durum', etiket: 'Durum', secenekler: durumlar },
      ]}
      silMetni="Rezervasyonu olan araç silinemez. Artık kiralanmayacaksa durumunu Pasif yapın." />
  );
}

export function Subeler() {
  return (
    <KayitEkrani baslik="Şubeler" tekil="şube" kaynak={api.subeler} ipucu="Şube, il veya ilçe" adi={(s) => s.ad}
      bos={{ ad: '', telefon: '', il: '', ilce: '', acikAdres: '' }}
      sutunlar={[
        ['Şube', (s) => <strong>{s.ad}</strong>],
        ['Adres', (s) => <>{s.acikAdres}<small>{s.ilce} / {s.il}</small></>],
        ['Telefon', (s) => s.telefon],
        ['Araç', (s) => s.aracSayisi],
        ['Personel', (s) => s.personelSayisi],
      ]}
      alanlar={[
        { ad: 'ad', etiket: 'Şube adı', maxLength: 100 },
        { ad: 'telefon', etiket: 'Telefon', maxLength: 20 },
        { ad: 'il', etiket: 'İl', maxLength: 50 },
        { ad: 'ilce', etiket: 'İlçe', maxLength: 50 },
        { ad: 'acikAdres', etiket: 'Açık adres', maxLength: 300 },
      ]}
      silMetni="Aracı, personeli veya rezervasyonu olan şube silinemez." />
  );
}

export function Personeller() {
  const subeler = useSubeler();
  const { kullanici } = useAuth();
  return (
    <KayitEkrani baslik="Personel" tekil="personel" kaynak={api.personel} ipucu="Ad, e-posta veya şube" adi={(p) => `${p.ad} ${p.soyad}`}
      bos={{ ad: '', soyad: '', eposta: '', telefon: '', rol: 'PERSONEL', subeId: '', sifre: '' }}
      sutunlar={[
        ['Ad Soyad', (p) => <strong>{p.ad} {p.soyad}{p.id === kullanici.id && ' (siz)'}</strong>],
        ['E-posta', (p) => p.eposta],
        ['Telefon', (p) => p.telefon],
        ['Şube', (p) => p.subeAdi],
        ['Yetki', (p) => <span className={`chip ${p.rol === 'YONETICI' ? 'chip-vurgu' : 'chip-gri'}`}>{ROL[p.rol]}</span>],
      ]}
      alanlar={[
        { ad: 'ad', etiket: 'Ad', maxLength: 50 },
        { ad: 'soyad', etiket: 'Soyad', maxLength: 50 },
        { ad: 'eposta', etiket: 'E-posta', tur: 'email' },
        { ad: 'telefon', etiket: 'Telefon', maxLength: 20 },
        { ad: 'subeId', etiket: 'Şube', secenekler: subeler, sayi: true },
        { ad: 'rol', etiket: 'Yetki', secenekler: Object.entries(ROL) },
        { ad: 'sifre', etiket: 'Şifre (düzenlerken boş bırakılırsa değişmez)', yeniZorunlu: true, ...SIFRE },
      ]}
      silMetni="Araç teslim etmiş veya geri almış personel silinemez." />
  );
}

export function Musteriler() {
  return (
    <KayitEkrani baslik="Müşteriler" tekil="müşteri" kaynak={api.musteriler} ipucu="Ad, e-posta, telefon, ehliyet no" adi={(m) => `${m.ad} ${m.soyad}`}
      sutunlar={[
        ['Ad Soyad', (m) => <strong>{m.ad} {m.soyad}</strong>],
        ['İletişim', (m) => <>{m.eposta}<small>{m.telefon}</small></>],
        ['Doğum tarihi', (m) => tarih(m.dogumTarihi)],
        ['Ehliyet', (m) => <>{m.ehliyetNo}<small>{tarih(m.ehliyetTarihi)}</small></>],
        ['Rezervasyon', (m) => m.rezervasyonSayisi],
      ]}
      alanlar={[
        { ad: 'ad', etiket: 'Ad', maxLength: 50 },
        { ad: 'soyad', etiket: 'Soyad', maxLength: 50 },
        { ad: 'eposta', etiket: 'E-posta', tur: 'email' },
        { ad: 'telefon', etiket: 'Telefon', maxLength: 20 },
        { ad: 'dogumTarihi', etiket: 'Doğum tarihi', tur: 'date' },
        { ad: 'ehliyetNo', etiket: 'Ehliyet no', maxLength: 20 },
        { ad: 'ehliyetTarihi', etiket: 'Ehliyet tarihi', tur: 'date' },
      ]}
      silMetni="Yeni müşteri, kayıt sayfasından kendisi üye olur. Rezervasyonu olan müşteri silinemez." />
  );
}
