import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { AracGorsel, Fiyat, Hata, Yukleniyor } from '../components/Ortak';
import { VITES, YAKIT, aracAdi, gunEkle, gunFarki, para, sayi, simdi, yarin } from '../utils';

export default function AracDetay() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { kullanici, musteri } = useAuth();

  const [arac, setArac] = useState(null);
  const [subeler, setSubeler] = useState([]);
  const [ekHizmetler, setEkHizmetler] = useState([]);
  const [hata, setHata] = useState(null);
  const [gonderimHatasi, setGonderimHatasi] = useState(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const bas0 = params.get('baslangic') || yarin();
  const [form, setForm] = useState({
    alisSubeId: params.get('alisSubeId') ?? '',
    iadeSubeId: params.get('iadeSubeId') ?? '',
    baslangic: bas0,
    bitis: params.get('bitis') || gunEkle(bas0, 3),
    ekHizmetIdleri: [],
  });

  // İndirim kampanyaya denk gelen günlere göre değiştiği için tarihler değişince araç yeniden okunur
  const { baslangic, bitis } = form;
  useEffect(() => {
    let guncel = true;
    api.arac(id, { baslangic, bitis }).then((a) => {
      if (!guncel) return; // bu arada tarih yeniden değişti
      setArac(a);
      setForm((f) => ({ ...f, alisSubeId: f.alisSubeId || String(a.subeId) }));
    }).catch(setHata);
    return () => { guncel = false; };
  }, [id, baslangic, bitis]);
  useEffect(() => {
    api.subeler.listele().then(setSubeler).catch(() => {});
    api.ekHizmetler.listele().then(setEkHizmetler).catch(() => {});
  }, []);

  if (hata) return <div className="kapsayici" style={{ paddingTop: 32 }}><Hata hata={hata} /></div>;
  if (!arac) return <Yukleniyor />;

  const gun = gunFarki(baslangic, bitis);
  const aracUcreti = arac.gunlukFiyat * gun;
  const indirim = gun > 0 ? arac.toplamIndirim : 0;
  const secilenler = ekHizmetler.filter((e) => form.ekHizmetIdleri.includes(e.id));
  const ekUcret = secilenler.reduce((t, e) => t + e.gunlukFiyat, 0) * gun;
  const gunlukKm = arac.gunlukKmLimiti + secilenler.reduce((t, e) => t + e.ekKm, 0);

  const degistir = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const ekDegistir = (eid) => setForm({
    ...form,
    ekHizmetIdleri: form.ekHizmetIdleri.includes(eid) ? form.ekHizmetIdleri.filter((x) => x !== eid) : [...form.ekHizmetIdleri, eid],
  });

  const onayla = async (e) => {
    e.preventDefault();
    if (!kullanici) {
      const { ekHizmetIdleri: _ek, ...arama } = form;
      navigate(`/giris?donus=${encodeURIComponent(`/araclar/${id}?${new URLSearchParams(arama)}`)}`);
      return;
    }
    setGonderimHatasi(null);
    setGonderiliyor(true);
    try {
      const r = await api.rezervasyonOlustur({
        ...form,
        aracId: arac.id,
        alisSubeId: Number(form.alisSubeId),
        iadeSubeId: Number(form.iadeSubeId || form.alisSubeId),
      });
      navigate('/hesabim', { state: { mesaj: `${r.id} numaralı rezervasyonunuz oluşturuldu. Toplam: ${para(r.toplamTutar)}. Ödemenizi şubede yapabilirsiniz.` } });
    } catch (err) {
      setGonderimHatasi(err);
      setGonderiliyor(false);
    }
  };

  return (
    <div className="kapsayici">
      <nav aria-label="Konum" className="yol">
        <Link to="/">Ana Sayfa</Link> / <Link to="/araclar">Araçlar</Link> / {aracAdi(arac)}
      </nav>

      <div className="detay-duzen">
        <section className="detay-sol">
          <div className="panel" style={{ padding: 18 }}>
            <AracGorsel sinif={arac.sinif} ad={aracAdi(arac)} className="ana-gorsel" />
          </div>

          <div className="panel" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <span className="chip chip-vurgu">{arac.sinif}</span>
              <h1 style={{ margin: '12px 0 0', fontSize: 36 }}>{aracAdi(arac)}</h1>
              <p style={{ margin: '6px 0 0', color: 'var(--soluk)', fontSize: 15 }}>Plaka: {arac.plaka} · Model yılı: {arac.yil}</p>
            </div>
            <div className="bilgi-izgara">
              {[
                ['Vites', VITES[arac.vites]],
                ['Yakıt', YAKIT[arac.yakit]],
                ['Koltuk', `${arac.koltukSayisi} kişi`],
                ['Kilometre', `${sayi(arac.km)} km`],
                ['Günlük km sınırı', `${sayi(arac.gunlukKmLimiti)} km`],
                ['En az yaş', arac.minYas],
                ['En az ehliyet', `${arac.minEhliyetYili} yıl`],
              ].map(([k, v]) => <div key={k} className="bilgi-kutu"><div>{k}</div><div>{v}</div></div>)}
            </div>
            <div>
              <h2 style={{ marginBottom: 10, fontSize: 20 }}>Kiralama koşulları</h2>
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--metin)', lineHeight: 1.8, fontSize: 15 }}>
                <li>Sürücü alış gününde en az {arac.minYas} yaşında ve {arac.minEhliyetYili} yıllık ehliyetli olmalıdır.</li>
                <li>Başlayan her 24 saat bir gün sayılır.</li>
                <li>Günde {sayi(arac.gunlukKmLimiti)} km dahildir. Daha fazlası için ek hizmetlerden kilometre ekleyebilirsiniz.</li>
                <li>Alış zamanından 24 saat öncesine kadar iptal edebilirsiniz.</li>
              </ul>
            </div>
          </div>
        </section>

        <form className="panel detay-sag" onSubmit={onayla}>
          <Fiyat arac={arac} buyuk />
          <h2 style={{ fontSize: 20 }}>Rezervasyon</h2>
          {arac.durum !== 'AKTIF' && <div className="uyari uyari-bilgi">Bu araç şu anda kiralanamıyor.</div>}
          <div className="iki-sutun">
            <label className="alan">Alış Şubesi
              <select className="girdi" name="alisSubeId" value={form.alisSubeId} onChange={degistir} required>
                {subeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}
              </select>
            </label>
            <label className="alan">İade Şubesi
              <select className="girdi" name="iadeSubeId" value={form.iadeSubeId} onChange={degistir}>
                <option value="">Aynı şube</option>
                {subeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}
              </select>
            </label>
          </div>
          <label className="alan">Alış Zamanı
            <input className="girdi" type="datetime-local" name="baslangic" min={simdi()} value={form.baslangic} onChange={degistir} required />
          </label>
          <label className="alan">İade Zamanı
            <input className="girdi" type="datetime-local" name="bitis" min={form.baslangic} value={form.bitis} onChange={degistir} required />
          </label>
          <fieldset>
            <legend>Ek hizmetler</legend>
            {ekHizmetler.map((e) => (
              <label key={e.id} className="secim">
                <input type="checkbox" checked={form.ekHizmetIdleri.includes(e.id)} onChange={() => ekDegistir(e.id)} />
                <span style={{ flex: 1 }}>{e.ad}</span>
                <span style={{ color: 'var(--soluk)', fontSize: 14 }}>{para(e.gunlukFiyat)} / gün</span>
              </label>
            ))}
          </fieldset>
          <div className="km-hakki">
            <div>Kilometre hakkınız<strong>{sayi(gunlukKm * gun)} km</strong></div>
            <small>{gun} gün × {sayi(gunlukKm)} km</small>
          </div>
          <div style={{ borderTop: '1px solid var(--cizgi)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="ozet-satir"><span>{para(arac.gunlukFiyat)} × {gun} gün</span><span>{para(aracUcreti)}</span></div>
            {indirim > 0 && <div className="ozet-satir"><span>Kampanya indirimi</span><span style={{ color: '#166534' }}>−{para(indirim)}</span></div>}
            {ekUcret > 0 && <div className="ozet-satir"><span>Ek hizmetler</span><span>{para(ekUcret)}</span></div>}
            <div className="ozet-satir ozet-toplam"><span>Toplam</span><span id="toplam">{para(aracUcreti - indirim + ekUcret)}</span></div>
          </div>
          <Hata hata={gonderimHatasi} />
          {kullanici && !musteri
            ? <div className="uyari uyari-bilgi">Rezervasyon yapmak için müşteri hesabıyla giriş yapın.</div>
            : <button className="btn btn-birincil btn-buyuk" type="submit" disabled={gonderiliyor || gun === 0 || arac.durum !== 'AKTIF'}>
                {gonderiliyor ? 'Gönderiliyor…' : kullanici ? 'Rezervasyonu Onayla' : 'Giriş Yap ve Kirala'}
              </button>}
        </form>
      </div>
    </div>
  );
}
