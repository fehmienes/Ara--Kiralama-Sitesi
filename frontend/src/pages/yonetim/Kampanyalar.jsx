import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api';
import { AramaKutusu, Hata, Modal, Yukleniyor } from '../../components/Ortak';
import { para, tarih } from '../../utils';

function gecerlilik(k) {
  const bugun = new Date().toLocaleDateString('sv-SE'); // yyyy-MM-dd
  if (bugun < k.baslangic) return ['Başlamadı', 'chip-sari'];
  return bugun <= k.bitis ? ['Devam ediyor', 'chip-yesil'] : ['Bitti', 'chip-gri'];
}

/** Her kampanyada, araca özel günlük indirim tutarı girilir. */
export default function Kampanyalar() {
  const [arama, setArama] = useState('');
  const [liste, setListe] = useState(null);
  const [hata, setHata] = useState(null);
  const [mesaj, setMesaj] = useState(null);
  const [form, setForm] = useState(null);

  const yukle = useCallback(() => api.kampanyalar.listele({ arama }).then(setListe).catch(setHata), [arama]);
  useEffect(() => {
    const t = setTimeout(yukle, 250);
    return () => clearTimeout(t);
  }, [yukle]);

  const ac = async (id) => {
    try {
      setForm(id ? await api.kampanyalar.getir(id) : { ad: '', baslangic: '', bitis: '', araclar: await api.kampanyalar.araclar() });
    } catch (e) {
      setHata(e);
    }
  };
  const bitti = (metin) => { setForm(null); setHata(null); setMesaj(metin); yukle(); };
  const kaydet = async () => {
    const veri = {
      ad: form.ad, baslangic: form.baslangic, bitis: form.bitis,
      araclar: form.araclar.filter((a) => Number(a.tutar) > 0).map((a) => ({ aracId: a.aracId, tutar: Number(a.tutar) })),
    };
    if (form.id) await api.kampanyalar.guncelle(form.id, veri);
    else await api.kampanyalar.ekle(veri);
    bitti('Kampanya kaydedildi.');
  };
  const sil = async (k) => {
    if (!window.confirm(`${k.ad} silinsin mi?`)) return;
    try { await api.kampanyalar.sil(k.id); bitti('Kampanya silindi.'); } catch (e) { setHata(e); }
  };
  const d = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const tutar = (id, deger) => setForm({ ...form, araclar: form.araclar.map((a) => (a.aracId === id ? { ...a, tutar: deger } : a)) });

  return (
    <>
      {mesaj && <div className="uyari uyari-basari" role="status">{mesaj}</div>}
      <Hata hata={hata} />
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-baslik">
          <h2>Kampanyalar{liste && ` (${liste.length})`}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <AramaKutusu deger={arama} degistir={setArama} ipucu="Kampanya adı" />
            <button type="button" className="btn btn-birincil" onClick={() => ac(null)}>+ Yeni kampanya</button>
          </div>
        </div>
        {!liste && !hata && <Yukleniyor />}
        {liste && (
          <div className="tablo-kutu">
            <table className="t">
              <thead><tr><th scope="col">Kampanya</th><th scope="col">Tarihler</th><th scope="col">Araç</th><th scope="col">Durum</th><th scope="col" className="sag">İşlem</th></tr></thead>
              <tbody>
                {liste.length === 0 && <tr><td colSpan={5} className="bos">Kampanya bulunamadı.</td></tr>}
                {liste.map((k) => {
                  const [etiket, sinif] = gecerlilik(k);
                  return (
                    <tr key={k.id}>
                      <th scope="row">{k.ad}</th>
                      <td>{tarih(k.baslangic)} → {tarih(k.bitis)}</td>
                      <td>{k.aracSayisi}</td>
                      <td><span className={`chip ${sinif}`}>{etiket}</span></td>
                      <td className="islemler">
                        <button type="button" className="btn btn-cerceve btn-kucuk" onClick={() => ac(k.id)}>Düzenle</button>
                        <button type="button" className="btn btn-tehlike btn-kucuk" onClick={() => sil(k)}>Sil</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <Modal baslik={form.id ? `Kampanya düzenle: ${form.ad}` : 'Yeni kampanya'} kapat={() => setForm(null)} gonder={kaydet} genis>
          <label className="alan">Kampanya adı<input className="girdi" name="ad" maxLength={100} value={form.ad} onChange={d} required /></label>
          <div className="iki-sutun">
            <label className="alan">Başlangıç<input className="girdi" type="date" name="baslangic" value={form.baslangic} onChange={d} required /></label>
            <label className="alan">Bitiş<input className="girdi" type="date" name="bitis" value={form.bitis} onChange={d} required /></label>
          </div>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--soluk)' }}>İndirim yapılacak araçların günlük indirim tutarını yazın. Boş bırakılan araçlar kampanyaya girmez. Tek günlük kampanyada başlangıç ve bitişe aynı günü yazın.</p>
          <div className="tablo-kutu">
            <table className="t">
              <thead><tr><th scope="col">Araç</th><th scope="col">Günlük fiyat</th><th scope="col">İndirim (₺ / gün)</th></tr></thead>
              <tbody>
                {form.araclar.map((a) => (
                  <tr key={a.aracId}>
                    <td>{a.aracAdi}<small>{a.plaka}</small></td>
                    <td>{para(a.gunlukFiyat)}</td>
                    <td><input className="girdi" style={{ height: 38, maxWidth: 140 }} type="number" min="0" step="0.01" aria-label={`${a.plaka} indirimi`} value={a.tutar ?? ''} onChange={(e) => tutar(a.aracId, e.target.value)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </>
  );
}
