import { useCallback, useEffect, useState } from 'react';
import { AramaKutusu, Hata, Modal, Yukleniyor } from './Ortak';

const buyuk = (m) => m.charAt(0).toLocaleUpperCase('tr-TR') + m.slice(1);

/**
 * Listeleme, arama, ekleme, güncelleme ve silme ekranı. Araç, şube, personel ve müşteri bunu kullanır.
 *
 * kaynak   : api.js içindeki { listele, ekle, guncelle, sil }
 * sutunlar : [[başlık, satır => hücre], ...]
 * alanlar  : [{ ad, etiket, tur, secenekler: [[değer, etiket], ...], ...input özellikleri }, ...]
 * bos      : yeni kaydın başlangıç değerleri. Verilmezse "ekle" düğmesi gösterilmez.
 * filtre   : { ad, etiket, secenekler } isteğe bağlı açılır liste
 */
export default function KayitEkrani({ baslik, tekil, kaynak, ipucu, sutunlar, alanlar, bos, adi, filtre, silMetni }) {
  const [arama, setArama] = useState('');
  const [secim, setSecim] = useState('');
  const [liste, setListe] = useState(null);
  const [hata, setHata] = useState(null);
  const [mesaj, setMesaj] = useState(null);
  const [form, setForm] = useState(null); // null: kapalı, id yoksa yeni kayıt

  const yukle = useCallback(() => (
    kaynak.listele({ arama, ...(filtre && { [filtre.ad]: secim }) }).then(setListe).catch(setHata)
  ), [kaynak, arama, secim, filtre?.ad]);

  useEffect(() => {
    const t = setTimeout(yukle, 250); // her tuşta istek atmamak için
    return () => clearTimeout(t);
  }, [yukle]);

  const bitti = (metin) => { setForm(null); setHata(null); setMesaj(metin); yukle(); };

  const kaydet = async () => {
    const veri = Object.fromEntries(alanlar.map((a) => {
      const v = form[a.ad];
      return [a.ad, a.tur === 'number' || a.sayi ? Number(v) : v === '' ? null : v];
    }));
    if (form.id) await kaynak.guncelle(form.id, veri);
    else await kaynak.ekle(veri);
    bitti(buyuk(`${tekil} kaydedildi.`));
  };

  const sil = async (k) => {
    if (!window.confirm(`${adi(k)} silinsin mi?`)) return;
    try {
      await kaynak.sil(k.id);
      bitti(buyuk(`${tekil} silindi.`));
    } catch (e) {
      setMesaj(null);
      setHata(e);
    }
  };

  return (
    <>
      {mesaj && <div className="uyari uyari-basari" role="status">{mesaj}</div>}
      <Hata hata={hata} />
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-baslik">
          <h2>{baslik}{liste && ` (${liste.length})`}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <AramaKutusu deger={arama} degistir={setArama} ipucu={ipucu} />
            {filtre && (
              <select className="girdi" aria-label={filtre.etiket} style={{ height: 44, width: 'auto' }} value={secim} onChange={(e) => setSecim(e.target.value)}>
                <option value="">{filtre.etiket}</option>
                {filtre.secenekler.map(([v, e]) => <option key={v} value={v}>{e}</option>)}
              </select>
            )}
            {bos && <button type="button" className="btn btn-birincil" onClick={() => setForm(bos)}>+ Yeni {tekil}</button>}
          </div>
        </div>
        {!liste && !hata && <Yukleniyor />}
        {liste && (
          <div className="tablo-kutu">
            <table className="t">
              <thead><tr>
                {sutunlar.map(([b]) => <th key={b} scope="col">{b}</th>)}
                <th scope="col" className="sag">İşlem</th>
              </tr></thead>
              <tbody>
                {liste.length === 0 && <tr><td colSpan={sutunlar.length + 1} className="bos">Kayıt bulunamadı.</td></tr>}
                {liste.map((k) => (
                  <tr key={k.id}>
                    {sutunlar.map(([b, hucre]) => <td key={b}>{hucre(k)}</td>)}
                    <td className="islemler">
                      <button type="button" className="btn btn-cerceve btn-kucuk" onClick={() => setForm({ ...k })}>Düzenle</button>
                      <button type="button" className="btn btn-tehlike btn-kucuk" onClick={() => sil(k)}>Sil</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {silMetni && <p style={{ margin: 0, fontSize: 14, color: 'var(--soluk)' }}>{silMetni}</p>}

      {form && (
        <Modal baslik={form.id ? buyuk(`${tekil} düzenle: ${adi(form)}`) : `Yeni ${tekil}`} kapat={() => setForm(null)} gonder={kaydet}>
          <div className="iki-sutun">
            {alanlar.map(({ ad, etiket, tur = 'text', secenekler, sayi: _sayi, yeniZorunlu, ...ek }) => (
              <label key={ad} className="alan">{etiket}
                {secenekler ? (
                  <select className="girdi" name={ad} value={form[ad] ?? ''} onChange={(e) => setForm({ ...form, [ad]: e.target.value })} required>
                    <option value="" disabled>Seçin</option>
                    {secenekler.map(([v, e]) => <option key={v} value={v}>{e}</option>)}
                  </select>
                ) : (
                  <input className="girdi" name={ad} type={tur} value={form[ad] ?? ''} onChange={(e) => setForm({ ...form, [ad]: e.target.value })}
                    required={yeniZorunlu ? !form.id : true} {...ek} />
                )}
              </label>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
