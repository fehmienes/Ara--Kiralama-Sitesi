import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api';
import { Hata, Yukleniyor } from '../../components/Ortak';

const hizmet = (f) => ({ ad: f.ad, gunlukFiyat: Number(f.gunlukFiyat), ekKm: Number(f.ekKm) });

function HizmetAlanlari({ h }) {
  return (
    <>
      <label className="alan" style={{ flex: '1 1 220px' }}>Hizmet adı<input className="girdi" style={{ flex: 'none', width: '100%' }} name="ad" defaultValue={h?.ad} maxLength={100} required /></label>
      <label className="alan" style={{ width: 90 }}>₺ / gün<input className="girdi" style={{ flex: 'none' }} name="gunlukFiyat" type="number" min="0" step="0.01" defaultValue={h?.gunlukFiyat} required /></label>
      <label className="alan" style={{ width: 90 }}>Ek km / gün<input className="girdi" style={{ flex: 'none' }} name="ekKm" type="number" min="0" max="10000" defaultValue={h?.ekKm ?? 0} required /></label>
    </>
  );
}

/** Araç sınıfı koşulları, ek hizmetler, markalar ve modeller. */
export default function Tanimlar() {
  const [v, setV] = useState(null);
  const [hata, setHata] = useState(null);
  const [mesaj, setMesaj] = useState(null);

  const yukle = useCallback(async () => {
    try {
      const [siniflar, hizmetler, markalar, modeller] = await Promise.all([api.siniflar(), api.ekHizmetler.listele(), api.markalar.listele(), api.modeller.listele()]);
      setV({ siniflar, hizmetler, markalar, modeller });
    } catch (e) {
      setHata(e);
    }
  }, []);
  useEffect(() => { yukle(); }, [yukle]);

  const yap = async (islem) => {
    setHata(null);
    setMesaj(null);
    try { await islem(); setMesaj('Değişiklik kaydedildi.'); await yukle(); } catch (e) { setHata(e); }
  };
  const gonder = (islem, temizle = true) => (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    yap(async () => { await islem(Object.fromEntries(new FormData(form))); if (temizle) form.reset(); });
  };
  const silDugmesi = (ad, islem) => (
    <button type="button" className="btn btn-tehlike btn-kucuk" aria-label={`${ad} sil`} onClick={() => window.confirm(`${ad} silinsin mi?`) && yap(islem)}>Sil</button>
  );

  if (!v) return hata ? <Hata hata={hata} /> : <Yukleniyor />;
  return (
    <>
      {mesaj && <div className="uyari uyari-basari" role="status">{mesaj}</div>}
      <Hata hata={hata} />
      <div className="uc-sutun">
        <section className="panel">
          <div className="panel-baslik"><h2>Araç sınıfları</h2></div>
          {v.siniflar.map((s) => (
            <form key={s.id} className="satir-form" style={{ alignItems: 'end' }} onSubmit={gonder((f) => api.sinifGuncelle(s.id, { minYas: Number(f.minYas), minEhliyetYili: Number(f.minEhliyetYili) }), false)}>
              <strong style={{ flex: '1 0 80px', alignSelf: 'center' }}>{s.ad}</strong>
              <label className="alan" style={{ width: 80 }}>En az yaş<input className="girdi" style={{ flex: 'none' }} name="minYas" type="number" min="18" max="99" defaultValue={s.minYas} required /></label>
              <label className="alan" style={{ width: 90 }}>Ehliyet yılı<input className="girdi" style={{ flex: 'none' }} name="minEhliyetYili" type="number" min="0" max="50" defaultValue={s.minEhliyetYili} required /></label>
              <button className="btn btn-cerceve">Kaydet</button>
            </form>
          ))}
        </section>

        <section className="panel">
          <div className="panel-baslik"><h2>Markalar</h2></div>
          <table className="t"><tbody>
            {v.markalar.map((m) => <tr key={m.id}><td>{m.ad}</td><td className="sag">{silDugmesi(m.ad, () => api.markalar.sil(m.id))}</td></tr>)}
          </tbody></table>
          <form className="satir-form" onSubmit={gonder((f) => api.markalar.ekle(f))}>
            <input className="girdi" name="ad" placeholder="Marka adı" aria-label="Marka adı" maxLength={50} required />
            <button className="btn btn-koyu">Ekle</button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-baslik"><h2>Modeller</h2></div>
          <table className="t"><tbody>
            {v.modeller.map((m) => <tr key={m.id}><td>{m.marka} {m.ad}<small>{m.sinif}, {m.koltukSayisi} kişi</small></td><td className="sag">{silDugmesi(`${m.marka} ${m.ad}`, () => api.modeller.sil(m.id))}</td></tr>)}
          </tbody></table>
          <form className="satir-form" onSubmit={gonder((f) => api.modeller.ekle({ ad: f.ad, koltukSayisi: Number(f.koltukSayisi), markaId: Number(f.markaId), sinifId: Number(f.sinifId) }))}>
            <select className="girdi" name="markaId" aria-label="Marka" required>{v.markalar.map((m) => <option key={m.id} value={m.id}>{m.ad}</option>)}</select>
            <input className="girdi" name="ad" placeholder="Model adı" aria-label="Model adı" maxLength={50} required />
            <select className="girdi" name="sinifId" aria-label="Sınıf" required>{v.siniflar.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</select>
            <input className="girdi" name="koltukSayisi" type="number" min="1" max="20" defaultValue="5" aria-label="Koltuk sayısı" required />
            <button className="btn btn-koyu">Ekle</button>
          </form>
        </section>

        <section className="panel" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-baslik"><h2>Ek hizmetler</h2></div>
          <p style={{ margin: 0, padding: '14px 16px', fontSize: 14, color: 'var(--soluk)' }}>Ek km, günlük kilometre sınırına eklenir. Kilometreyle ilgisi olmayan hizmette 0 bırakın.</p>
          {v.hizmetler.map((h) => (
            <form key={h.id} className="satir-form hizmet-form" aria-label={h.ad} onSubmit={gonder((f) => api.ekHizmetler.guncelle(h.id, hizmet(f)), false)}>
              <HizmetAlanlari h={h} />
              <button className="btn btn-cerceve">Kaydet</button>
              {silDugmesi(h.ad, () => api.ekHizmetler.sil(h.id))}
            </form>
          ))}
          <form className="satir-form hizmet-form" aria-label="Yeni ek hizmet" onSubmit={gonder((f) => api.ekHizmetler.ekle(hizmet(f)))}>
            <HizmetAlanlari />
            <button className="btn btn-koyu">Ekle</button>
          </form>
        </section>
      </div>
    </>
  );
}
