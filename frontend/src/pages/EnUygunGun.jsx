import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { AracGorsel, Fiyat, Hata, Yukleniyor } from '../components/Ortak';
import UygunGunFormu from '../components/UygunGunFormu';
import { aracAdi, para, tarihGun } from '../utils';

/** Bir tarih seçeneği: hangi günler, hangi kampanyalar ve o tarihlerdeki en uygun üç araç. */
function TarihSecenegi({ t, alisSubeId, iadeSubeId }) {
  const arama = new URLSearchParams({ alisSubeId, ...(iadeSubeId && { iadeSubeId }), baslangic: t.baslangic.slice(0, 16), bitis: t.bitis.slice(0, 16) });
  return (
    <article className="panel tarih-secenegi">
      <div className="tarih-ust">
        <div>
          <h3>{tarihGun(t.baslangic)} → {tarihGun(t.bitis)}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {t.kampanyalar.map((k) => <span key={k} className="chip chip-yesil">{k}</span>)}
            <span className="chip chip-gri">
              {t.indirimliAracSayisi > 0 ? `${t.aracSayisi} müsait araçtan ${t.indirimliAracSayisi} tanesi indirimli` : `${t.aracSayisi} müsait araç`}
            </span>
          </div>
        </div>
        <Link to={`/araclar?${arama}`} style={{ fontWeight: 600, textDecoration: 'none' }}>Bu tarihlerin tüm araçları →</Link>
      </div>
      <div className="tarih-araclar">
        {t.araclar.map((a) => (
          <Link key={a.id} to={`/araclar/${a.id}?${arama}`} className="tarih-arac">
            <AracGorsel sinif={a.sinif} ad={aracAdi(a)} />
            <span>
              <strong>{aracAdi(a)}</strong>
              <Fiyat arac={a} />
              {a.toplamIndirim > 0 && <small>{para(a.toplamIndirim)} indirim</small>}
            </span>
          </Link>
        ))}
      </div>
    </article>
  );
}

export default function EnUygunGun() {
  const [params, setParams] = useSearchParams();
  const [sonuc, setSonuc] = useState(null);
  const [hata, setHata] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hepsi, setHepsi] = useState(false); // indirimsiz tarihler de gösterilsin mi
  const filtre = useMemo(() => Object.fromEntries(params), [params]);
  const siralama = filtre.siralama ?? 'indirim';

  useEffect(() => {
    if (!filtre.alisSubeId) { setSonuc(null); return undefined; }
    let guncel = true;
    setYukleniyor(true);
    setHata(null);
    setHepsi(false);
    api.enUygunGunler(filtre)
      .then((s) => guncel && setSonuc(s))
      .catch((e) => { if (guncel) { setHata(e); setSonuc(null); } })
      .finally(() => guncel && setYukleniyor(false));
    return () => { guncel = false; };
  }, [filtre]);

  // Kampanyalı tarih varsa indirimsizler istenince gösterilir
  const indirimli = sonuc?.filter((t) => t.indirimliAracSayisi > 0) ?? [];
  const indirimVar = indirimli.length > 0;
  const gosterilen = siralama === 'indirim' && indirimVar && !hepsi ? indirimli : sonuc;

  return (
    <div className="kapsayici" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <h1 style={{ fontSize: 34 }}>En uygun günü bul</h1>
      <p style={{ margin: '8px 0 24px', color: 'var(--soluk)' }}>Kaç gün araç kullanacağınızı ve hangi tarihler arasında esnek olduğunuzu yazın, kampanyalı günleri içeren tarihleri öne çıkaralım.</p>
      <UygunGunFormu ilkDeger={filtre} />

      <div className="icerik" style={{ marginTop: 28 }}>
        <Hata hata={hata} />
        {yukleniyor && <Yukleniyor />}
        {!yukleniyor && sonuc?.length === 0 && <div className="panel bos">Bu aralıkta seçilen şubede {filtre.gun} gün boyunca müsait araç yok. Aralığı veya araç sınıfını değiştirin.</div>}
        {!yukleniyor && sonuc?.length > 0 && (
          <>
            <div className="liste-ust">
              <h2 style={{ fontSize: 24 }}>{filtre.gun} gün için en uygun {gosterilen.length} tarih</h2>
              <label className="alan" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 500 }}>Sırala
                <select className="girdi" style={{ height: 44, width: 'auto' }} value={siralama} onChange={(e) => setParams({ ...filtre, siralama: e.target.value })}>
                  <option value="indirim">En çok indirim</option>
                  <option value="fiyat">En düşük fiyat</option>
                </select>
              </label>
            </div>
            {!indirimVar && <div className="uyari uyari-bilgi">Bu aralıkta seçiminize uygun kampanya yok. Tarihler en düşük fiyata göre sıralandı.</div>}
            {gosterilen.map((t) => <TarihSecenegi key={t.baslangic} t={t} alisSubeId={filtre.alisSubeId} iadeSubeId={filtre.iadeSubeId} />)}
            {gosterilen.length < sonuc.length && (
              <button type="button" className="btn btn-cerceve" onClick={() => setHepsi(true)}>İndirimsiz tarihleri de göster ({sonuc.length - gosterilen.length})</button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
