import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import MusteriAlanlari, { BOS_MUSTERI } from '../components/MusteriAlanlari';
import { Hata, Logo, SITE_ADI } from '../components/Ortak';

export default function Giris() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { oturumAc } = useAuth();
  const [sekme, setSekme] = useState(params.get('sekme') === 'kayit' ? 'kayit' : 'giris');
  const [hata, setHata] = useState(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [giris, setGiris] = useState({ eposta: '', sifre: '' });
  const [kayit, setKayit] = useState({ ...BOS_MUSTERI, sifre: '', onay: false });

  const donus = params.get('donus');
  const basarili = (yanit) => {
    oturumAc(yanit);
    navigate(donus && /^\/(?!\/)/.test(donus) ? donus : yanit.kullanici.rol === 'MUSTERI' ? '/hesabim' : '/yonetim', { replace: true });
  };

  const gonder = async (e, islem) => {
    e.preventDefault();
    setHata(null);
    setGonderiliyor(true);
    try {
      basarili(await islem());
    } catch (err) {
      setHata(err);
    } finally {
      setGonderiliyor(false);
    }
  };

  const sekmeDegistir = (s) => { setSekme(s); setHata(null); };
  const g = (e) => setGiris({ ...giris, [e.target.name]: e.target.value });
  const k = (e) => setKayit({ ...kayit, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="giris-duzen">
      <section className="giris-sol">
        <Logo renk="#FDBA74" />
        <div>
          <h2>Rezervasyonlarını tek yerden yönet.</h2>
          <p>Hesabınla geçmiş ve aktif kiralamalarını gör, iptal et ya da yeni araç kirala.</p>
        </div>
        <p style={{ margin: 0, color: '#94a3b8', fontSize: 13 }}>© {new Date().getFullYear()} {SITE_ADI}</p>
      </section>

      <section className="giris-sag">
        <div className="giris-kutu">
          <div className="sekmeler" role="tablist" aria-label="Giriş veya kayıt">
            <button type="button" role="tab" aria-selected={sekme === 'giris'} onClick={() => sekmeDegistir('giris')}>Giriş Yap</button>
            <button type="button" role="tab" aria-selected={sekme === 'kayit'} onClick={() => sekmeDegistir('kayit')}>Kayıt Ol</button>
          </div>

          {sekme === 'giris' ? (
            <form className="giris-form" onSubmit={(e) => gonder(e, () => api.giris(giris))}>
              <h1>Tekrar hoş geldin</h1>
              <label className="alan">E-posta
                <input className="girdi" type="email" name="eposta" autoComplete="email" placeholder="ornek@mail.com" value={giris.eposta} onChange={g} required />
              </label>
              <label className="alan">Şifre
                <input className="girdi" type="password" name="sifre" autoComplete="current-password" value={giris.sifre} onChange={g} required />
              </label>
              <Hata hata={hata} />
              <button className="btn btn-birincil btn-buyuk" type="submit" disabled={gonderiliyor}>{gonderiliyor ? 'Giriş yapılıyor…' : 'Giriş Yap'}</button>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--soluk)', textAlign: 'center' }}>
                <Link to="/" style={{ fontWeight: 600, textDecoration: 'none' }}>← Ana sayfaya dön</Link>
              </p>
            </form>
          ) : (
            <form className="giris-form" style={{ gap: 14 }} onSubmit={(e) => gonder(e, () => {
              const { onay: _onay, ...veri } = kayit;
              return api.kayit(veri);
            })}>
              <h1>Hesap oluştur</h1>
              <MusteriAlanlari form={kayit} degistir={k} />
              <label className="alan">Şifre (en az 8 karakter, harf ve rakam)
                <input className="girdi" type="password" name="sifre" autoComplete="new-password" minLength={8} value={kayit.sifre} onChange={k} required />
              </label>
              <label className="secim" style={{ alignItems: 'flex-start', fontSize: 14, color: 'var(--metin)', lineHeight: 1.5 }}>
                <input type="checkbox" name="onay" checked={kayit.onay} onChange={k} required style={{ marginTop: 2 }} />
                Kiralama koşullarını okudum, kabul ediyorum.
              </label>
              <Hata hata={hata} />
              <button className="btn btn-birincil btn-buyuk" type="submit" disabled={gonderiliyor}>{gonderiliyor ? 'Kaydediliyor…' : 'Kayıt Ol'}</button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
