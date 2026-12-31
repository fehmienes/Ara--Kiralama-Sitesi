import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { gunEkle, simdi, yarin } from '../utils';

const gunSonra = (gun, n) => gunEkle(`${gun}T12:00`, n).slice(0, 10);

/** Kaç gün ve hangi tarihler arasında kiralanacağını sorar, sonuç /en-uygun-gun sayfasında gösterilir. */
export default function UygunGunFormu({ ilkDeger }) {
  const navigate = useNavigate();
  const [subeler, setSubeler] = useState([]);
  const [siniflar, setSiniflar] = useState([]);
  const bugun = simdi().slice(0, 10);
  const ilk = yarin().slice(0, 10);
  const [form, setForm] = useState({ alisSubeId: '', iadeSubeId: '', gun: 3, ilk, son: gunSonra(ilk, 30), sinif: '', ...ilkDeger });

  useEffect(() => {
    api.subeler.listele().then(setSubeler).catch(() => {});
    api.siniflar().then(setSiniflar).catch(() => {});
  }, []);

  const degistir = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const bul = (e) => {
    e.preventDefault();
    navigate(`/en-uygun-gun?${new URLSearchParams(Object.entries(form).filter(([, v]) => v))}`);
  };
  const subeSecenekleri = subeler.map((s) => <option key={s.id} value={s.id}>{s.ad} ({s.il})</option>);

  return (
    <form className="arama-form sik" onSubmit={bul}>
      <label className="alan">Alış Şubesi
        <select className="girdi" name="alisSubeId" value={form.alisSubeId} onChange={degistir} required>
          <option value="">Şube seçin</option>
          {subeSecenekleri}
        </select>
      </label>
      <label className="alan">İade Şubesi
        <select className="girdi" name="iadeSubeId" value={form.iadeSubeId} onChange={degistir}>
          <option value="">Aynı şube</option>
          {subeSecenekleri}
        </select>
      </label>
      <label className="alan">Kaç gün?
        <input className="girdi" type="number" name="gun" min="1" max="30" value={form.gun} onChange={degistir} required />
      </label>
      <label className="alan">En erken alış
        <input className="girdi" type="date" name="ilk" min={bugun} value={form.ilk} onChange={degistir} required />
      </label>
      <label className="alan">En geç iade
        <input className="girdi" type="date" name="son" min={form.ilk && gunSonra(form.ilk, Number(form.gun) || 1)} max={form.ilk && gunSonra(form.ilk, 92)}
          value={form.son} onChange={degistir} required />
      </label>
      <label className="alan">Araç Sınıfı
        <select className="girdi" name="sinif" value={form.sinif} onChange={degistir}>
          <option value="">Tümü</option>
          {siniflar.map((s) => <option key={s.id}>{s.ad}</option>)}
        </select>
      </label>
      <button className="btn btn-birincil" type="submit">Günleri Bul</button>
    </form>
  );
}
