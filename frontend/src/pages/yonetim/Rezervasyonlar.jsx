import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../AuthContext';
import { AramaKutusu, Durum, Hata, Modal, Yukleniyor } from '../../components/Ortak';
import { REZ_DURUM, kiradaMi, para, rezDurumu, sayi, tarihSaat } from '../../utils';

const MESAJ = { odeme: 'Ödeme alındı, rezervasyon onaylandı.', teslim: 'Araç müşteriye teslim edildi.', iade: 'Araç geri alındı.', 'sube-iptal': 'Rezervasyon iptal edildi.' };

/** Ödeme, teslim, geri alma ve iptal. Personel kendi şubesini, yönetici tüm şubeleri görür. */
export default function Rezervasyonlar() {
  const { kullanici, yonetici } = useAuth();
  const [arama, setArama] = useState('');
  const [durum, setDurum] = useState('');
  const [liste, setListe] = useState(null);
  const [hata, setHata] = useState(null);
  const [mesaj, setMesaj] = useState(null);
  const [iade, setIade] = useState(null); // geri alma formu: { r, km, hasarNotu }

  const yukle = useCallback(() => api.rezervasyonlar({ arama, durum }).then(setListe).catch(setHata), [arama, durum]);
  useEffect(() => {
    const t = setTimeout(yukle, 250);
    return () => clearTimeout(t);
  }, [yukle]);

  const tamam = (islem) => { setHata(null); setMesaj(MESAJ[islem]); yukle(); };
  const yap = async (r, islem) => {
    if (islem === 'sube-iptal' && !window.confirm(`${r.id} numaralı rezervasyon iptal edilsin mi?`)) return;
    setMesaj(null);
    try {
      await api.rezervasyonIslem(r.id, islem);
      tamam(islem);
    } catch (e) {
      setHata(e);
    }
  };
  const geriAl = async () => {
    await api.rezervasyonIslem(iade.r.id, 'iade', { km: Number(iade.km), hasarNotu: iade.hasarNotu || null });
    setIade(null);
    tamam('iade');
  };

  const asim = iade ? Number(iade.km) - iade.r.teslimKm - iade.r.kmHakki : 0;

  // Teslim yalnızca alış şubesinde, geri alma yalnızca iade şubesinde yapılabilir (kural 6 ve 13)
  const dugmeler = (r) => {
    if (kiradaMi(r)) {
      return r.iadeSubeId === kullanici.subeId
        ? <button type="button" className="btn btn-birincil btn-kucuk" onClick={() => setIade({ r, km: r.teslimKm, hasarNotu: '' })}>Geri al</button>
        : null;
    }
    const iptal = <button type="button" className="btn btn-tehlike btn-kucuk" onClick={() => yap(r, 'sube-iptal')}>İptal</button>;
    if (r.durum === 'BEKLIYOR') return <><button type="button" className="btn btn-birincil btn-kucuk" onClick={() => yap(r, 'odeme')}>Ödeme al</button>{iptal}</>;
    if (r.durum === 'ONAYLANDI') {
      return <>{r.alisSubeId === kullanici.subeId && <button type="button" className="btn btn-birincil btn-kucuk" onClick={() => yap(r, 'teslim')}>Teslim et</button>}{iptal}</>;
    }
    return null;
  };

  return (
    <>
      {mesaj && <div className="uyari uyari-basari" role="status">{mesaj}</div>}
      <Hata hata={hata} />
      <div className="panel" style={{ overflow: 'hidden' }}>
        <div className="panel-baslik">
          <h2>{yonetici ? 'Tüm şubeler' : `${kullanici.subeAdi} şubesi`}{liste && ` (${liste.length})`}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <AramaKutusu deger={arama} degistir={setArama} ipucu="No, müşteri, plaka veya araç" />
            <select className="girdi" aria-label="Durum" style={{ height: 44, width: 'auto' }} value={durum} onChange={(e) => setDurum(e.target.value)}>
              <option value="">Tüm durumlar</option>
              {Object.entries(REZ_DURUM).map(([k, v]) => <option key={k} value={k}>{v.etiket}</option>)}
            </select>
          </div>
        </div>
        {!liste && !hata && <Yukleniyor />}
        {liste && (
          <div className="tablo-kutu">
            <table className="t">
              <thead><tr>
                <th scope="col">No</th><th scope="col">Müşteri</th><th scope="col">Araç</th><th scope="col">Alış / İade</th>
                <th scope="col">Tutar</th><th scope="col">Durum</th><th scope="col" className="sag">İşlem</th>
              </tr></thead>
              <tbody>
                {liste.length === 0 && <tr><td colSpan={7} className="bos">Rezervasyon bulunamadı.</td></tr>}
                {liste.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.id}</th>
                    <td>{r.musteriAdi}<small>{r.telefon}</small></td>
                    <td>{r.aracAdi}<small>{r.plaka}</small></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{tarihSaat(r.baslangic)} · {r.alisSube}<br />{tarihSaat(r.bitis)} · {r.iadeSube}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{para(r.toplamTutar)}<small>{r.gun} gün{r.toplamIndirim > 0 && ', indirimli'}</small></td>
                    <td><Durum d={rezDurumu(r)} />{r.hasarNotu && <small className="uzun">Hasar: {r.hasarNotu}</small>}{r.kmAsimi > 0 && <small className="asim">Km aşımı: {sayi(r.kmAsimi)} km</small>}</td>
                    <td className="islemler">{dugmeler(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {iade && (
        <Modal baslik={`Aracı geri al: ${iade.r.aracAdi} (${iade.r.plaka})`} dugme="Geri al" kapat={() => setIade(null)} gonder={geriAl}>
          <p style={{ margin: 0, color: 'var(--soluk)' }}>
            Teslim kilometresi: {sayi(iade.r.teslimKm)} · Kilometre hakkı: {sayi(iade.r.kmHakki)} km
          </p>
          <label className="alan">İade kilometresi
            <input className="girdi" name="km" type="number" min="0" value={iade.km} onChange={(e) => setIade({ ...iade, km: e.target.value })} required />
          </label>
          {asim > 0 && <div className="uyari uyari-bilgi" role="status">Müşteri kilometre hakkını {sayi(asim)} km aştı.</div>}
          <label className="alan">Hasar notu (yoksa boş bırakın)
            <input className="girdi" name="hasarNotu" value={iade.hasarNotu} onChange={(e) => setIade({ ...iade, hasarNotu: e.target.value })} />
          </label>
        </Modal>
      )}
    </>
  );
}
