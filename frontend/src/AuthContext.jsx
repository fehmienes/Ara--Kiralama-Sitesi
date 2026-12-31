import { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenAl, tokenKaydet } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [kullanici, setKullanici] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(!!tokenAl());

  useEffect(() => {
    if (!tokenAl()) return;
    api.ben()
      .then(setKullanici)
      .catch(() => tokenKaydet(null))
      .finally(() => setYukleniyor(false));
  }, []);

  const oturumAc = ({ token, kullanici }) => {
    tokenKaydet(token);
    setKullanici(kullanici);
  };

  const cikisYap = () => {
    tokenKaydet(null);
    setKullanici(null);
  };

  const rol = kullanici?.rol;
  const yetki = { musteri: rol === 'MUSTERI', calisan: rol === 'PERSONEL' || rol === 'YONETICI', yonetici: rol === 'YONETICI' };

  return (
    <AuthContext.Provider value={{ kullanici, setKullanici, yukleniyor, oturumAc, cikisYap, ...yetki }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
