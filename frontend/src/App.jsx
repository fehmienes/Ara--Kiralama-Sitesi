import { Outlet, Route, Routes } from 'react-router-dom';
import { Footer, Header, KorumaliRota } from './components/Ortak';
import AnaSayfa from './pages/AnaSayfa';
import Araclar from './pages/Araclar';
import AracDetay from './pages/AracDetay';
import EnUygunGun from './pages/EnUygunGun';
import Giris from './pages/Giris';
import Hesabim from './pages/Hesabim';
import Yonetim from './pages/Yonetim';

function SiteDuzeni() {
  return (
    <div className="uygulama">
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function BulunamadiSayfasi() {
  return (
    <div className="kapsayici bos" style={{ paddingTop: 80 }}>
      <h1 style={{ fontSize: 32, marginBottom: 12 }}>Sayfa bulunamadı</h1>
      <a href="/">Ana sayfaya dön</a>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteDuzeni />}>
        <Route index element={<AnaSayfa />} />
        <Route path="araclar" element={<Araclar />} />
        <Route path="en-uygun-gun" element={<EnUygunGun />} />
        <Route path="araclar/:id" element={<AracDetay />} />
        <Route path="hesabim" element={<KorumaliRota><Hesabim /></KorumaliRota>} />
        <Route path="*" element={<BulunamadiSayfasi />} />
      </Route>
      <Route path="giris" element={<Giris />} />
      <Route path="yonetim" element={<KorumaliRota calisan><Yonetim /></KorumaliRota>} />
    </Routes>
  );
}
