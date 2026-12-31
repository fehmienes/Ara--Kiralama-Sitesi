import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { aracAdi, para } from '../utils';

export const SITE_ADI = 'Araç Kiralama';

export function AracIkon({ boyut = 32, renk = 'currentColor' }) {
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke={renk} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 17h14M3 13l2-6h14l2 6v4H3z" />
      <circle cx="7.5" cy="17" r="2" />
      <circle cx="16.5" cy="17" r="2" />
    </svg>
  );
}

export function Logo({ renk = '#C2410C', metin = SITE_ADI }) {
  return (
    <Link to="/" className="logo">
      <AracIkon renk={renk} />
      <span>{metin}</span>
    </Link>
  );
}

export function basHarfler(k) {
  return ((k?.ad?.[0] ?? '') + (k?.soyad?.[0] ?? '')).toLocaleUpperCase('tr-TR');
}

export function Header() {
  const { kullanici, musteri, calisan, yonetici } = useAuth();
  return (
    <header className="header">
      <div className="kapsayici header-ic">
        <Logo />
        <nav className="nav" aria-label="Ana menü">
          <NavLink to="/" end>Ana Sayfa</NavLink>
          <NavLink to="/araclar">Araçlar</NavLink>
          <NavLink to="/en-uygun-gun">En Uygun Gün</NavLink>
          {musteri && <NavLink to="/hesabim">Rezervasyonlarım</NavLink>}
          {calisan && <NavLink to="/yonetim">{yonetici ? 'Yönetim' : 'Şube İşlemleri'}</NavLink>}
        </nav>
        <div className="header-sag">
          {kullanici ? (
            <Link to="/hesabim" className="kullanici-link">
              <span className="avatar">{basHarfler(kullanici)}</span>
              {kullanici.ad} {kullanici.soyad}
            </Link>
          ) : (
            <>
              <Link to="/giris" className="btn btn-cerceve">Giriş Yap</Link>
              <Link to="/giris?sekme=kayit" className="btn btn-birincil">Kayıt Ol</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="kapsayici footer-ic">
        <span style={{ fontFamily: 'var(--baslik-font)', fontWeight: 700, fontSize: 18, color: '#fff' }}>{SITE_ADI}</span>
        <span>BMT-311 Veri Tabanı Yönetim Sistemleri dönem projesi</span>
        <span>© {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}

// Sınıfa göre gövde çizgisi. Tanınmayan sınıfta "Orta" kullanılır.
const GOVDE = {
  Ekonomik: 'M22 78 V58 Q23 51 32 50 L54 47 L76 28 Q80 25 86 25 H124 Q134 25 139 34 L147 50 Q152 53 152 60 V78 Z',
  Orta: 'M14 78 V61 Q15 53 24 52 L52 48 L74 31 Q79 27 86 27 H112 Q119 27 125 32 L143 48 L160 51 Q168 53 168 61 V78 Z',
  SUV: 'M16 78 V54 Q17 46 26 45 L50 42 L68 23 Q72 19 79 19 H142 Q150 19 154 27 L161 44 Q165 47 165 54 V78 Z',
  Lüks: 'M8 78 V63 Q9 55 19 54 L54 50 L78 35 Q84 31 92 31 H114 Q122 31 129 36 L148 50 L166 53 Q174 55 174 63 V78 Z',
};
const CAM = {
  Ekonomik: 'M64 47 L81 32 H101 V47 Z M107 47 V32 H122 Q128 32 131 38 L136 47 Z',
  Orta: 'M63 48 L79 35 H96 V48 Z M102 48 V35 H112 Q117 35 121 38 L132 48 Z',
  SUV: 'M59 42 L74 27 H97 V42 Z M103 42 V27 H124 V42 Z M130 42 V27 H142 Q146 27 148 32 L152 42 Z',
  Lüks: 'M67 50 L83 38 H99 V50 Z M105 50 V38 H114 Q120 38 125 42 L135 50 Z',
};
const RENK = { Ekonomik: '#c2410c', Orta: '#1d4e89', SUV: '#3f6b4f', Lüks: '#0b1f3a' };

/** Araç fotoğrafı yerine sınıfını gösteren çizim. */
export function AracGorsel({ sinif, ad, className = '', style }) {
  const s = GOVDE[sinif] ? sinif : 'Orta';
  return (
    <div className={`gorsel ${className}`} style={style} role="img" aria-label={`${ad ?? 'Araç'} (${sinif})`}>
      <svg viewBox="0 0 182 100" width="78%" aria-hidden="true">
        <ellipse cx="91" cy="91" rx="82" ry="3.5" fill="#c9d1dc" />
        <path d={GOVDE[s]} fill={RENK[s]} />
        <path d={CAM[s]} fill="#dbe7f3" />
        <path d="M24 66 H158" stroke="#fff" strokeOpacity="0.25" strokeWidth="1.5" />
        {[45, 135].map((x) => (
          <g key={x}>
            <circle cx={x} cy="78" r="14" fill="#1f2937" />
            <circle cx={x} cy="78" r="7" fill="#d1d5db" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Seçilen tarihlerin toplamı, tarih yoksa bir günün fiyatı. İndirim varsa eski fiyatın üstü çizilir. */
export function Fiyat({ arac: a, buyuk = false }) {
  return (
    <span className="fiyat" style={buyuk ? { fontSize: 32 } : undefined}>
      {a.toplamIndirim > 0 && <s className="eski-fiyat">{para(a.gunlukFiyat * a.gun)}</s>}
      {para(a.toplamTutar)}<small> / {a.gun > 1 ? `${a.gun} gün` : 'gün'}</small>
    </span>
  );
}

export function AracKarti({ arac: a, hedef }) {
  return (
    <article className="panel arac-kart">
      <AracGorsel sinif={a.sinif} ad={aracAdi(a)} />
      <div className="arac-kart-ic">
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="chip chip-vurgu">{a.sinif}</span>
          {a.toplamIndirim > 0 && <span className="chip chip-yesil">{para(a.toplamIndirim)} indirim</span>}
        </div>
        <h3>{aracAdi(a)}</h3>
        <p className="ozellik">{a.subeAdi} · {a.yil} · {a.koltukSayisi} kişi</p>
        <div className="kart-alt">
          <Fiyat arac={a} />
          <Link to={hedef} className="btn btn-koyu">Kirala</Link>
        </div>
      </div>
    </article>
  );
}

export function Durum({ d }) {
  return <span className={`chip ${d?.sinif ?? 'chip-gri'}`}>{d?.etiket ?? '—'}</span>;
}

export function Hata({ hata }) {
  if (!hata) return null;
  return <div className="uyari uyari-hata" role="alert">{hata.message ?? String(hata)}</div>;
}

export function Yukleniyor({ metin = 'Yükleniyor…' }) {
  return <div className="bos" role="status">{metin}</div>;
}

export function Modal({ baslik, kapat, gonder, dugme = 'Kaydet', genis = false, children }) {
  const [hata, setHata] = useState(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  useEffect(() => {
    const tus = (e) => e.key === 'Escape' && kapat();
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [kapat]);

  const kaydet = async (e) => {
    e.preventDefault();
    setHata(null);
    setGonderiliyor(true);
    try {
      await gonder();
    } catch (err) {
      setHata(err);
      setGonderiliyor(false);
    }
  };

  return (
    <div className="modal-arka">
      <form className="modal" style={genis ? { maxWidth: 820 } : undefined} onSubmit={kaydet} role="dialog" aria-modal="true" aria-label={baslik}>
        <h2>{baslik}</h2>
        {children}
        <Hata hata={hata} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-cerceve" onClick={kapat}>Vazgeç</button>
          <button type="submit" className="btn btn-birincil" disabled={gonderiliyor}>{gonderiliyor ? 'Kaydediliyor…' : dugme}</button>
        </div>
      </form>
    </div>
  );
}

export function AramaKutusu({ deger, degistir, ipucu }) {
  return (
    <label className="arama-girdi">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <span className="gizli">Ara</span>
      <input type="search" placeholder={ipucu} value={deger} onChange={(e) => degistir(e.target.value)} />
    </label>
  );
}

/** Giriş gerektiren sayfalar. calisan verilirse yalnızca personel ve yönetici girebilir. */
export function KorumaliRota({ children, calisan: sadeceCalisan = false }) {
  const { kullanici, yukleniyor, calisan } = useAuth();
  const konum = useLocation();
  if (yukleniyor) return <Yukleniyor />;
  if (!kullanici) return <Navigate to={`/giris?donus=${encodeURIComponent(konum.pathname + konum.search)}`} replace />;
  if (sadeceCalisan && !calisan) return <Navigate to="/" replace />;
  return children;
}
