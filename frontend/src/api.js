const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5113';
const TOKEN_KEY = 'arac_kiralama_token';

export const tokenAl = () => localStorage.getItem(TOKEN_KEY);
export const tokenKaydet = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiHatasi extends Error {
  constructor(mesaj, durumKodu) {
    super(mesaj);
    this.durumKodu = durumKodu;
  }
}

async function istek(yol, { method = 'GET', govde, sorgu } = {}) {
  let url = API_URL + yol;
  if (sorgu) {
    const p = new URLSearchParams();
    Object.entries(sorgu).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      if (Array.isArray(v)) v.forEach((x) => p.append(k, x));
      else p.append(k, v);
    });
    const s = p.toString();
    if (s) url += '?' + s;
  }

  const headers = {};
  if (govde !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenAl();
  if (token) headers.Authorization = `Bearer ${token}`;

  let yanit;
  try {
    yanit = await fetch(url, { method, headers, body: govde !== undefined ? JSON.stringify(govde) : undefined });
  } catch {
    throw new ApiHatasi('Sunucuya ulaşılamadı. Backend çalışıyor mu?', 0);
  }

  if (yanit.status === 204) return null;
  const veri = await yanit.json().catch(() => null);
  if (!yanit.ok) {
    if (yanit.status === 401) tokenKaydet(null);
    const mesaj =
      veri?.mesaj ?? (yanit.status === 401 ? 'Oturumunuz sona erdi, lütfen tekrar giriş yapın.' :
                      yanit.status === 403 ? 'Bu işlem için yetkiniz yok.' : `İstek başarısız (${yanit.status}).`);
    throw new ApiHatasi(mesaj, yanit.status);
  }
  return veri;
}

const post = (yol, govde) => istek(yol, { method: 'POST', govde });
const put = (yol, govde) => istek(yol, { method: 'PUT', govde });
const sil = (yol) => istek(yol, { method: 'DELETE' });

/** Listele + ara, ekle, güncelle, sil işlemleri aynı olan kayıtlar için. */
const kayitlar = (yol, listeYolu = yol) => ({
  listele: (sorgu) => istek(listeYolu, { sorgu }),
  ekle: (v) => post(yol, v),
  guncelle: (id, v) => put(`${yol}/${id}`, v),
  sil: (id) => sil(`${yol}/${id}`),
});

export const api = {
  // Giriş ve hesap
  kayit: (v) => post('/api/auth/kayit', v),
  giris: (v) => post('/api/auth/giris', v),
  ben: () => istek('/api/auth/ben'),
  profil: () => istek('/api/auth/profil'),
  profilGuncelle: (v) => put('/api/auth/profil', v),
  sifreDegistir: (v) => put('/api/auth/sifre', v),

  // Müşterinin gördüğü araçlar
  araclar: (filtre) => istek('/api/araclar', { sorgu: filtre }),
  /** tarihler: { baslangic, bitis } verilirse tutar o tarihlere göre hesaplanır */
  arac: (id, tarihler) => istek(`/api/araclar/${id}`, { sorgu: tarihler }),
  enUygunGunler: (sorgu) => istek('/api/araclar/en-uygun-gunler', { sorgu }),
  siniflar: () => istek('/api/siniflar'),
  sinifGuncelle: (id, v) => put(`/api/siniflar/${id}`, v),

  // Rezervasyon
  rezervasyonlarim: () => istek('/api/rezervasyonlar/benim'),
  rezervasyonOlustur: (v) => post('/api/rezervasyonlar', v),
  rezervasyonIptal: (id) => post(`/api/rezervasyonlar/${id}/iptal`),
  rezervasyonlar: (sorgu) => istek('/api/rezervasyonlar', { sorgu }),
  /** islem: odeme | teslim | iade | sube-iptal */
  rezervasyonIslem: (id, islem, govde) => post(`/api/rezervasyonlar/${id}/${islem}`, govde),

  // Yönetim
  ozet: () => istek('/api/yonetim/ozet'),
  aracKayit: kayitlar('/api/araclar', '/api/araclar/yonetim'),
  subeler: kayitlar('/api/subeler'),
  personel: kayitlar('/api/yonetim/personel'),
  musteriler: kayitlar('/api/yonetim/musteriler'),
  markalar: kayitlar('/api/markalar'),
  modeller: kayitlar('/api/modeller'),
  ekHizmetler: kayitlar('/api/ek-hizmetler'),
  kampanyalar: {
    ...kayitlar('/api/yonetim/kampanyalar'),
    getir: (id) => istek(`/api/yonetim/kampanyalar/${id}`),
    araclar: () => istek('/api/yonetim/kampanyalar/araclar'),
  },
};
