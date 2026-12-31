import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { AracKarti, Hata } from '../components/Ortak';
import UygunGunFormu from '../components/UygunGunFormu';
import { gunEkle, simdi, yarin } from '../utils';

export default function AnaSayfa() {
  const navigate = useNavigate();
  const [subeler, setSubeler] = useState([]);
  const [siniflar, setSiniflar] = useState([]);
  const [populer, setPopuler] = useState([]);
  const [hata, setHata] = useState(null);
  const [uygunGun, setUygunGun] = useState(false); // hangi arama formu açık
  const [form, setForm] = useState({ alisSubeId: '', iadeSubeId: '', baslangic: yarin(), bitis: gunEkle(yarin(), 3), siniflar: '' });

  useEffect(() => {
    api.subeler.listele().then(setSubeler).catch(setHata);
    api.siniflar().then(setSiniflar).catch(() => {});
    api.araclar({ siralama: 'populer', sayfaBoyutu: 4 }).then((s) => setPopuler(s.ogeler)).catch(setHata);
  }, []);

  const degistir = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const ara = (e) => {
    e.preventDefault();
    navigate(`/araclar?${new URLSearchParams(Object.entries(form).filter(([, v]) => v))}`);
  };

  return (
    <>
      <section className="hero">
        <div className="kapsayici hero-ic">
          <div className="hero-metin">
            <p className="ust-baslik">Günlük · Haftalık · Aylık kiralama</p>
            <h1>Yolculuğun için doğru aracı dakikalar içinde kirala.</h1>
            <p className="alt">Tarihleri seç, uygun araçları karşılaştır, rezervasyonunu online tamamla. Aracını seçtiğin şubeden al, istediğin şubeye bırak.</p>
          </div>
          <div className="hero-gorsel" aria-hidden="true">
            <svg width="55%" viewBox="0 0 24 24" fill="none" stroke="#fdba74" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 17h14M3 13l2-6h14l2 6v4H3z" /><circle cx="7.5" cy="17" r="2" /><circle cx="16.5" cy="17" r="2" />
            </svg>
          </div>
        </div>
      </section>

      <section className="kapsayici arama-kutu">
        <div className="arama-sekme" role="tablist" aria-label="Arama türü">
          <button type="button" role="tab" aria-selected={!uygunGun} onClick={() => setUygunGun(false)}>Tarihim belli</button>
          <button type="button" role="tab" aria-selected={uygunGun} onClick={() => setUygunGun(true)}>En uygun günü bul</button>
        </div>
        {uygunGun ? <UygunGunFormu /> : (
          <form className="arama-form" onSubmit={ara}>
            <label className="alan">Alış Şubesi
              <select className="girdi" name="alisSubeId" value={form.alisSubeId} onChange={degistir} required>
                <option value="">Şube seçin</option>
                {subeler.map((s) => <option key={s.id} value={s.id}>{s.ad} ({s.il})</option>)}
              </select>
            </label>
            <label className="alan">İade Şubesi
              <select className="girdi" name="iadeSubeId" value={form.iadeSubeId} onChange={degistir}>
                <option value="">Aynı şube</option>
                {subeler.map((s) => <option key={s.id} value={s.id}>{s.ad} ({s.il})</option>)}
              </select>
            </label>
            <label className="alan">Alış Zamanı
              <input className="girdi" type="datetime-local" name="baslangic" min={simdi()} value={form.baslangic} onChange={degistir} required />
            </label>
            <label className="alan">İade Zamanı
              <input className="girdi" type="datetime-local" name="bitis" min={form.baslangic} value={form.bitis} onChange={degistir} required />
            </label>
            <label className="alan">Araç Sınıfı
              <select className="girdi" name="siniflar" value={form.siniflar} onChange={degistir}>
                <option value="">Tümü</option>
                {siniflar.map((s) => <option key={s.id}>{s.ad}</option>)}
              </select>
            </label>
            <button className="btn btn-birincil" type="submit">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
              Araç Ara
            </button>
          </form>
        )}
      </section>

      <section className="kapsayici bolum">
        <div className="bolum-baslik">
          <div>
            <h2>Popüler araçlar</h2>
            <p>En çok tercih edilen araçlarımız</p>
          </div>
          <Link to="/araclar" style={{ fontWeight: 600, textDecoration: 'none' }}>Tüm araçları gör →</Link>
        </div>
        <Hata hata={hata} />
        <div className="kart-izgara">
          {populer.map((a) => <AracKarti key={a.id} arac={a} hedef={`/araclar/${a.id}`} />)}
        </div>
      </section>

      <section className="kapsayici bolum" id="nasil">
        <h2 style={{ fontSize: 34, marginBottom: 32 }}>Nasıl çalışır?</h2>
        <div className="adimlar">
          {[
            ['Tarih ve şube seç', 'Alış ve iade zamanını, aracı alacağın ve bırakacağın şubeyi belirle.'],
            ['Aracını seç', 'O tarihlerde müsait olan araçları filtrele ve karşılaştır.'],
            ['Rezervasyonu tamamla', 'Rezervasyonunu yap, şubede ödemeni tamamla ve aracını teslim al.'],
          ].map(([baslik, metin], i) => (
            <div key={baslik} className="panel adim">
              <div className="adim-no">{i + 1}</div>
              <h3>{baslik}</h3>
              <p>{metin}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
