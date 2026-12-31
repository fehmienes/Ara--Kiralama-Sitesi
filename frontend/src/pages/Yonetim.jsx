import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { Hata, Logo, Yukleniyor } from '../components/Ortak';
import { para } from '../utils';
import Kampanyalar from './yonetim/Kampanyalar';
import { Araclar, Musteriler, Personeller, Subeler } from './yonetim/Kayitlar';
import Rezervasyonlar from './yonetim/Rezervasyonlar';
import Tanimlar from './yonetim/Tanimlar';

const ay = (d) => new Date(d).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });

function GenelBakis() {
  const [ozet, setOzet] = useState(null);
  const [hata, setHata] = useState(null);
  useEffect(() => { api.ozet().then(setOzet).catch(setHata); }, []);
  if (!ozet) return hata ? <Hata hata={hata} /> : <Yukleniyor />;

  return (
    <>
      <div className="istatistikler">
        {[
          ['Toplam araç', ozet.toplamArac],
          ['Şu an kirada', ozet.kiradakiArac],
          ['Bugün teslim edilecek', ozet.bugunTeslim],
          ['Bu ayki net gelir', para(ozet.buAykiGelir)],
        ].map(([etiket, deger]) => <div key={etiket} className="panel istatistik"><div>{etiket}</div><div>{deger}</div></div>)}
      </div>
      <div className="uc-sutun">
        <section className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-baslik"><h2>Aylık net gelir</h2></div>
          <table className="t">
            <thead><tr><th scope="col">Ay</th><th scope="col">Ödeme sayısı</th><th scope="col" className="sag">Net gelir</th></tr></thead>
            <tbody>{ozet.aylar.map((a) => <tr key={a.ay}><td>{ay(a.ay)}</td><td>{a.odemeSayisi}</td><td className="sag">{para(a.net)}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="panel" style={{ overflow: 'hidden' }}>
          <div className="panel-baslik"><h2>Şubeler</h2></div>
          <table className="t">
            <thead><tr><th scope="col">Şube</th><th scope="col">Araç</th><th scope="col">Personel</th><th scope="col">Rezervasyon</th></tr></thead>
            <tbody>{ozet.subeler.map((s) => <tr key={s.id}><td>{s.ad}</td><td>{s.aracSayisi}</td><td>{s.personelSayisi}</td><td>{s.rezervasyonSayisi}</td></tr>)}</tbody>
          </table>
        </section>
      </div>
    </>
  );
}

const BOLUMLER = [
  ['genel', 'Genel Bakış', GenelBakis],
  ['rezervasyonlar', 'Rezervasyonlar', Rezervasyonlar],
  ['araclar', 'Araçlar', Araclar],
  ['kampanyalar', 'Kampanyalar', Kampanyalar],
  ['subeler', 'Şubeler', Subeler],
  ['personel', 'Personel', Personeller],
  ['musteriler', 'Müşteriler', Musteriler],
  ['tanimlar', 'Tanımlar', Tanimlar],
];

export default function Yonetim() {
  const { kullanici, yonetici, cikisYap } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  // Personel yalnızca rezervasyon işlemlerini görür. API de aynı yetkiyi ayrıca denetler.
  const menu = yonetici ? BOLUMLER : BOLUMLER.filter(([k]) => k === 'rezervasyonlar');
  const [bolum, baslik, Bolum] = menu.find(([k]) => k === params.get('bolum')) ?? menu[0];

  return (
    <div className="yonetim-duzen">
      <aside className="yonetim-menu" aria-label="Yönetim menüsü">
        <Logo renk="#FDBA74" metin={yonetici ? 'Yönetim' : 'Şube İşlemleri'} />
        {menu.map(([k, etiket]) => (
          <button key={k} type="button" className={`menu-link ${bolum === k ? 'active' : ''}`} aria-current={bolum === k ? 'page' : undefined} onClick={() => setParams({ bolum: k })}>{etiket}</button>
        ))}
        <button type="button" className="menu-link" onClick={() => navigate('/')}>Siteye Dön</button>
        <button type="button" className="menu-link" style={{ marginTop: 16 }} onClick={() => { cikisYap(); navigate('/giris'); }}>Çıkış Yap</button>
      </aside>

      <main className="yonetim-icerik">
        <div>
          <h1 style={{ fontSize: 30 }}>{baslik}</h1>
          <p style={{ margin: '6px 0 0', color: 'var(--soluk)', fontSize: 15 }}>{kullanici.ad} {kullanici.soyad} · {kullanici.subeAdi} şubesi</p>
        </div>
        <Bolum />
      </main>
    </div>
  );
}
