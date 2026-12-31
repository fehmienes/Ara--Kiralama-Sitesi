import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { AracGorsel, Fiyat, Hata, Yukleniyor } from '../components/Ortak';
import { VITES, YAKIT, aracAdi, gunFarki, para, tarihSaat } from '../utils';

const SAYFA_BOYUTU = 10;

export default function Araclar() {
  const [params, setParams] = useSearchParams();
  const [sonuc, setSonuc] = useState(null);
  const [subeler, setSubeler] = useState([]);
  const [siniflar, setSiniflar] = useState([]);
  const [hata, setHata] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);

  // Filtreler URL'de tutulur, böylece sayfa yenilense de kaybolmaz.
  const filtre = useMemo(() => ({
    alisSubeId: params.get('alisSubeId') ?? '',
    iadeSubeId: params.get('iadeSubeId') ?? '',
    baslangic: params.get('baslangic') ?? '',
    bitis: params.get('bitis') ?? '',
    siniflar: params.getAll('siniflar'),
    vites: params.get('vites') ?? '',
    yakitlar: params.getAll('yakitlar'),
    maxFiyat: params.get('maxFiyat') ?? '',
    siralama: params.get('siralama') ?? 'fiyat_artan',
    sayfa: Number(params.get('sayfa') ?? 1),
  }), [params]);

  useEffect(() => {
    api.subeler.listele().then(setSubeler).catch(() => {});
    api.siniflar().then(setSiniflar).catch(() => {});
  }, []);

  useEffect(() => {
    setYukleniyor(true);
    setHata(null);
    api.araclar({ ...filtre, sayfaBoyutu: SAYFA_BOYUTU })
      .then(setSonuc)
      .catch((e) => { setHata(e); setSonuc(null); })
      .finally(() => setYukleniyor(false));
  }, [filtre]);

  const guncelle = (degisiklik) => {
    const yeni = { ...filtre, sayfa: 1, ...degisiklik };
    const p = new URLSearchParams();
    Object.entries(yeni).forEach(([k, v]) => {
      if (Array.isArray(v)) v.forEach((x) => p.append(k, x));
      else if (v !== '' && v !== null && v !== undefined && !(k === 'sayfa' && v === 1)) p.set(k, v);
    });
    setParams(p);
  };

  const listeDegistir = (alan, deger) => {
    const liste = filtre[alan].includes(deger) ? filtre[alan].filter((x) => x !== deger) : [...filtre[alan], deger];
    guncelle({ [alan]: liste });
  };

  const tarihli = !!(filtre.alisSubeId && filtre.baslangic && filtre.bitis);
  const gun = tarihli ? gunFarki(filtre.baslangic, filtre.bitis) : 0;
  const subeAdi = (id) => subeler.find((s) => String(s.id) === id)?.ad;
  const sayfaSayisi = sonuc ? Math.max(Math.ceil(sonuc.toplamKayit / SAYFA_BOYUTU), 1) : 1;
  const arama = new URLSearchParams(['alisSubeId', 'iadeSubeId', 'baslangic', 'bitis'].filter((k) => filtre[k]).map((k) => [k, filtre[k]]));

  return (
    <>
      <div className="arama-ozet">
        <div className="kapsayici arama-ozet-ic">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C2410C" strokeWidth="2" aria-hidden="true"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
            <strong>{subeAdi(filtre.alisSubeId) ?? 'Tüm şubeler'}{subeAdi(filtre.iadeSubeId) ? ` → ${subeAdi(filtre.iadeSubeId)}` : ''}</strong>
          </span>
          {tarihli
            ? <><span>{tarihSaat(filtre.baslangic)} → {tarihSaat(filtre.bitis)}</span><span style={{ color: 'var(--soluk)' }}>{gun} gün</span></>
            : <span style={{ color: 'var(--soluk)' }}>Müsaitlik için şube ve tarih seçin</span>}
          <Link to="/" style={{ marginLeft: 'auto', fontWeight: 600, textDecoration: 'none' }}>Aramayı değiştir</Link>
        </div>
      </div>

      <div className="kapsayici yan-duzen">
        <aside className="panel yan-menu" aria-label="Filtreler">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 20 }}>Filtreler</h2>
            <button type="button" className="btn-metin" onClick={() => guncelle({ siniflar: [], vites: '', yakitlar: [], maxFiyat: '' })}>Temizle</button>
          </div>
          <fieldset>
            <legend>Araç sınıfı</legend>
            {siniflar.map(({ id, ad }) => (
              <label key={id} className="secim"><input type="checkbox" checked={filtre.siniflar.includes(ad)} onChange={() => listeDegistir('siniflar', ad)} />{ad}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Vites</legend>
            {[['', 'Hepsi'], ...Object.entries(VITES)].map(([k, ad]) => (
              <label key={ad} className="secim"><input type="radio" name="vites" checked={filtre.vites === k} onChange={() => guncelle({ vites: k })} />{ad}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Yakıt</legend>
            {Object.entries(YAKIT).map(([k, ad]) => (
              <label key={k} className="secim"><input type="checkbox" checked={filtre.yakitlar.includes(k)} onChange={() => listeDegistir('yakitlar', k)} />{ad}</label>
            ))}
          </fieldset>
          <label className="alan" style={{ fontSize: 14 }}>Günlük en fazla fiyat (₺)
            <input className="girdi" type="number" min="0" step="50" placeholder="Sınır yok" value={filtre.maxFiyat}
              onChange={(e) => guncelle({ maxFiyat: e.target.value })} />
          </label>
        </aside>

        <section className="icerik">
          <div className="liste-ust">
            <h1>{tarihli ? 'Müsait araçlar' : 'Araçlarımız'} {sonuc && <span>({sonuc.toplamKayit} sonuç)</span>}</h1>
            <label className="alan" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 500 }}>Sırala
              <select className="girdi" style={{ height: 44, width: 'auto' }} value={filtre.siralama} onChange={(e) => guncelle({ siralama: e.target.value })}>
                <option value="fiyat_artan">Fiyat (artan)</option>
                <option value="fiyat_azalan">Fiyat (azalan)</option>
                <option value="populer">En popüler</option>
              </select>
            </label>
          </div>

          <Hata hata={hata} />
          {yukleniyor && <Yukleniyor />}
          {!yukleniyor && sonuc?.ogeler.length === 0 && <div className="panel bos">Bu kriterlere uygun araç bulunamadı.</div>}

          {!yukleniyor && sonuc?.ogeler.map((a) => (
            <article key={a.id} className="panel arac-satir">
              <AracGorsel sinif={a.sinif} ad={aracAdi(a)} />
              <div className="arac-satir-bilgi">
                <div style={{ display: 'flex', gap: 6 }}>
                  <span className="chip chip-vurgu">{a.sinif}</span>
                  {a.toplamIndirim > 0 && <span className="chip chip-yesil">{para(a.toplamIndirim)} indirim</span>}
                </div>
                <h3>{aracAdi(a)}</h3>
                <div className="ozellikler">
                  <span>{a.yil}</span><span>{VITES[a.vites]}</span><span>{YAKIT[a.yakit]}</span><span>{a.koltukSayisi} kişi</span>
                  {!tarihli && <span>{a.subeAdi}</span>}
                </div>
                <p className="ozellik">En az {a.minYas} yaş, {a.minEhliyetYili} yıllık ehliyet</p>
              </div>
              <div className="arac-satir-fiyat">
                <span style={{ textAlign: 'right' }}><Fiyat arac={a} /></span>
                {a.gun > 1 && <span style={{ fontSize: 13, color: 'var(--soluk)' }}>Günlük fiyat: {para(a.gunlukFiyat)}</span>}
                <Link className="btn btn-birincil" to={`/araclar/${a.id}?${arama}`}>Seç</Link>
              </div>
            </article>
          ))}

          {sayfaSayisi > 1 && (
            <nav className="sayfalama" aria-label="Sayfalar">
              {Array.from({ length: sayfaSayisi }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" aria-current={n === filtre.sayfa ? 'page' : undefined} onClick={() => guncelle({ sayfa: n })}>{n}</button>
              ))}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
