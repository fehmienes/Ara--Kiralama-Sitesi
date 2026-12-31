import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import MusteriAlanlari from '../components/MusteriAlanlari';
import { AracGorsel, Durum, Hata, Yukleniyor } from '../components/Ortak';
import { kiradaMi, para, sayi, rezDurumu, tarih, tarihSaat } from '../utils';

const aktifMi = (r) => r.durum === 'BEKLIYOR' || r.durum === 'ONAYLANDI';
// Alışa 24 saatten az kaldıysa müşteri iptal edemez (kural veritabanında da denetlenir)
const iptalEdilebilir = (r) => aktifMi(r) && !kiradaMi(r) && new Date(r.baslangic) - Date.now() >= 86400000;

function Rezervasyonlarim() {
  const konum = useLocation();
  const [liste, setListe] = useState(null);
  const [hata, setHata] = useState(null);
  const [mesaj, setMesaj] = useState(konum.state?.mesaj ?? null);
  const [iptalEdilen, setIptalEdilen] = useState(null);

  const yukle = useCallback(() => {
    api.rezervasyonlarim().then(setListe).catch(setHata);
  }, []);
  useEffect(yukle, [yukle]);

  const iptal = async (r) => {
    if (!window.confirm(`${r.id} numaralı rezervasyonu iptal etmek istediğinize emin misiniz?`)) return;
    setIptalEdilen(r.id);
    setHata(null);
    try {
      await api.rezervasyonIptal(r.id);
      setMesaj('Rezervasyon iptal edildi.');
      yukle();
    } catch (e) {
      setHata(e);
    } finally {
      setIptalEdilen(null);
    }
  };

  const aktifler = liste?.filter(aktifMi) ?? [];
  const gecmis = liste?.filter((r) => !aktifMi(r)) ?? [];

  return (
    <>
      <h1 style={{ fontSize: 30 }}>Rezervasyonlarım</h1>
      {mesaj && <div className="uyari uyari-basari" role="status">{mesaj}</div>}
      <Hata hata={hata} />
      {!liste && !hata && <Yukleniyor />}
      {liste?.length === 0 && (
        <div className="panel bos">Henüz rezervasyonunuz yok. <Link to="/araclar">Araçlara göz atın</Link></div>
      )}

      {aktifler.map((r) => (
        <div key={r.id} className="panel" style={{ padding: 22, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
          <AracGorsel sinif={r.sinif} ad={r.aracAdi} style={{ width: 200, aspectRatio: '16 / 10', borderRadius: 12 }} />
          <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Durum d={rezDurumu(r)} />
              <span style={{ fontSize: 13, color: 'var(--soluk)' }}>Rezervasyon No: {r.id}</span>
            </div>
            <h2 style={{ fontSize: 22 }}>{r.aracAdi}</h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--metin)' }}>{r.alisSube}, {tarihSaat(r.baslangic)} → {r.iadeSube}, {tarihSaat(r.bitis)}</p>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--soluk)' }}>Kilometre hakkı: {sayi(r.kmHakki)} km</p>
            {r.ekHizmetler && <p style={{ margin: 0, fontSize: 14, color: 'var(--soluk)' }}>{r.ekHizmetler}</p>}
            <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Toplam: {para(r.toplamTutar)}{r.durum === 'BEKLIYOR' && <span style={{ fontWeight: 400, color: 'var(--soluk)' }}> · Ödeme şubede yapılacak</span>}</p>
          </div>
          {iptalEdilebilir(r) && (
            <button type="button" className="btn btn-tehlike" disabled={iptalEdilen === r.id} onClick={() => iptal(r)}>
              {iptalEdilen === r.id ? 'İptal ediliyor…' : 'İptal Et'}
            </button>
          )}
        </div>
      ))}

      {gecmis.length > 0 && (
        <div className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-baslik"><h2>Geçmiş rezervasyonlar</h2></div>
          <div className="tablo-kutu">
            <table className="t">
              <thead><tr>
                <th scope="col">No</th><th scope="col">Araç</th><th scope="col">Tarihler</th>
                <th scope="col">Şube</th><th scope="col">Tutar</th><th scope="col">Durum</th>
              </tr></thead>
              <tbody>
                {gecmis.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.id}</th>
                    <td>{r.aracAdi}</td>
                    <td>{tarih(r.baslangic)} → {tarih(r.bitis)}</td>
                    <td>{r.alisSube}</td>
                    <td>{para(r.toplamTutar)}</td>
                    <td><Durum d={rezDurumu(r)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

function Profil() {
  const { setKullanici } = useAuth();
  const [form, setForm] = useState(null);
  const [durum, setDurum] = useState({});
  useEffect(() => { api.profil().then(setForm).catch((hata) => setDurum({ hata })); }, []);

  const kaydet = async (e) => {
    e.preventDefault();
    setDurum({ gonderiliyor: true });
    try {
      setKullanici(await api.profilGuncelle(form));
      setDurum({ mesaj: 'Bilgileriniz güncellendi.' });
    } catch (hata) {
      setDurum({ hata });
    }
  };

  return (
    <>
      <h1 style={{ fontSize: 30 }}>Profil Bilgilerim</h1>
      <form className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 640 }} onSubmit={kaydet}>
        {form ? <MusteriAlanlari form={form} degistir={(e) => setForm({ ...form, [e.target.name]: e.target.value })} /> : !durum.hata && <Yukleniyor />}
        {durum.mesaj && <div className="uyari uyari-basari">{durum.mesaj}</div>}
        <Hata hata={durum.hata} />
        <div><button className="btn btn-birincil" type="submit" disabled={!form || durum.gonderiliyor}>Kaydet</button></div>
      </form>
    </>
  );
}

function SifreDegistir() {
  const [form, setForm] = useState({ mevcutSifre: '', yeniSifre: '', tekrar: '' });
  const [durum, setDurum] = useState({});
  const d = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const kaydet = async (e) => {
    e.preventDefault();
    if (form.yeniSifre !== form.tekrar) { setDurum({ hata: new Error('Yeni şifreler eşleşmiyor.') }); return; }
    setDurum({ gonderiliyor: true });
    try {
      await api.sifreDegistir({ mevcutSifre: form.mevcutSifre, yeniSifre: form.yeniSifre });
      setForm({ mevcutSifre: '', yeniSifre: '', tekrar: '' });
      setDurum({ mesaj: 'Şifreniz değiştirildi.' });
    } catch (err) {
      setDurum({ hata: err });
    }
  };

  return (
    <>
      <h1 style={{ fontSize: 30 }}>Şifre Değiştir</h1>
      <form className="panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 480 }} onSubmit={kaydet}>
        <label className="alan">Mevcut şifre<input className="girdi" type="password" name="mevcutSifre" autoComplete="current-password" value={form.mevcutSifre} onChange={d} required /></label>
        <label className="alan">Yeni şifre (en az 8 karakter, harf ve rakam)<input className="girdi" type="password" name="yeniSifre" autoComplete="new-password" minLength={8} value={form.yeniSifre} onChange={d} required /></label>
        <label className="alan">Yeni şifre (tekrar)<input className="girdi" type="password" name="tekrar" autoComplete="new-password" value={form.tekrar} onChange={d} required /></label>
        {durum.mesaj && <div className="uyari uyari-basari">{durum.mesaj}</div>}
        <Hata hata={durum.hata} />
        <div><button className="btn btn-birincil" type="submit" disabled={durum.gonderiliyor}>Şifreyi Değiştir</button></div>
      </form>
    </>
  );
}

export default function Hesabim() {
  const { cikisYap, musteri } = useAuth();
  const [bolum, setBolum] = useState(musteri ? 'rezervasyonlar' : 'sifre');
  const navigate = useNavigate();
  const menu = [...(musteri ? [['rezervasyonlar', 'Rezervasyonlarım'], ['profil', 'Profil Bilgilerim']] : []), ['sifre', 'Şifre Değiştir']];

  return (
    <div className="kapsayici yan-duzen">
      <aside className="panel yan-menu" style={{ padding: 12, gap: 4, flexBasis: 240, maxWidth: 280 }} aria-label="Hesap menüsü">
        {menu.map(([anahtar, etiket]) => (
          <button key={anahtar} type="button" className={`menu-link ${bolum === anahtar ? 'active' : ''}`}
            aria-current={bolum === anahtar ? 'page' : undefined} onClick={() => setBolum(anahtar)}>{etiket}</button>
        ))}
        <button type="button" className="menu-link" onClick={() => { cikisYap(); navigate('/'); }}>Çıkış Yap</button>
      </aside>
      <section className="icerik" style={{ gap: 24 }}>
        {bolum === 'rezervasyonlar' && <Rezervasyonlarim />}
        {bolum === 'profil' && <Profil />}
        {bolum === 'sifre' && <SifreDegistir />}
      </section>
    </div>
  );
}
