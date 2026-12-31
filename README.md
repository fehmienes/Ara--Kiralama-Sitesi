# Araç Kiralama Sitesi

BMT-311 Veri Tabanı Yönetim Sistemleri dönem projesi.

| Katman | Teknoloji | Klasör |
|---|---|---|
| Veritabanı | PostgreSQL 16 veya üstü (tablolar, trigger'lar, saklı yordamlar, görünümler) | `veritabani` |
| Backend | C#, ASP.NET Core Web API (.NET 9), Npgsql | `backend/AracKiralama.Api` |
| Frontend | React 19, Vite, React Router | `frontend` |

## Kurulum

**1. Veritabanı** (bir kez). Komut penceresini `veritabani` klasöründe açın. `psql` bulunamazsa
PostgreSQL'in `bin` klasöründeki tam yolunu yazın, ör. `"C:\Program Files\PostgreSQL\16\bin\psql"`.

```bash
psql -U postgres -c "CREATE DATABASE arac_kiralama ENCODING 'UTF8' TEMPLATE template0"
psql -U postgres -d arac_kiralama -f kurulum.sql
```

Baştan kurmak için önce `DROP DATABASE arac_kiralama` çalıştırın.

Veritabanını daha önce kurduysanız silmeden son sürüme getirin:

```bash
psql -U postgres -d arac_kiralama -f guncelleme.sql
```

Uygulama `postgres` kullanıcısıyla değil, `07_guvenlik.sql` dosyasının oluşturduğu sınırlı yetkili `arac_uygulama`
kullanıcısıyla bağlanır. Bağlantı ayarı `backend/AracKiralama.Api/appsettings.json` içindedir.

**2. Backend** → http://localhost:5113

```bash
cd backend/AracKiralama.Api
dotnet run --launch-profile http
```

**3. Frontend** → http://localhost:5173

```bash
cd frontend
npm install     # ilk sefer
npm run dev
```

`appsettings.json` ve `07_guvenlik.sql` içindeki şifre ve anahtar yalnızca geliştirme içindir. Site yayımlanacaksa değiştirin.

## Örnek hesaplar

Hepsinin şifresi `Deneme123!`

| Hesap | Tür | Şube |
|---|---|---|
| `yonetici@ornek.com` | Yönetici | Kızılay |
| `kizilay@`, `esenboga@`, `konya@`, `kadikoy@ornek.com` | Personel | Adındaki şube |
| `ayse@`, `mehmet@`, `zeynep@ornek.com` | Müşteri | |
| `emre@ornek.com` | Müşteri, 21 yaşında (yaş kuralını denemek için) | |

## Kullanıcı türleri

| | Müşteri | Personel | Yönetici |
|---|---|---|---|
| Araç arama, rezervasyon, iptal, profil | ✓ | | |
| Ödeme alma, teslim etme, geri alma | | Kendi şubesi | Ödeme ve iptal tüm şubelerde, teslim ve geri alma kendi şubesinde |
| Araç, şube, personel, müşteri, kampanya ve tanımlar | | | ✓ |

Yetki hem menüde hem API'de (`[Authorize(Roles = ...)]`) denetlenir.

## Veritabanı

| Dosya | İçerik |
|---|---|
| `01_tablolar.sql` | 14 tablo, kısıtlar ve günlük km sınırı (`fn_gunluk_km_limiti`) |
| `02_fonksiyonlar_ve_triggerlar.sql` | 8 fonksiyon, 8 trigger |
| `03_prosedurler.sql` | 5 saklı yordam |
| `04_indeksler.sql` | İkincil indeksler |
| `05_gorunumler.sql` | 5 görünüm |
| `06_ilk_veriler.sql` | Örnek veriler |
| `07_guvenlik.sql` | Roller ve yetkiler |
| `08_ozel_gunler.sql` | Yılbaşı, 23 Nisan, 29 Ekim ve 24 Kasım örnek kampanyaları |
| `guncelleme.sql` | Eski kurulumu son sürüme getirir, yeni kurulumda gerekmez |

Saklı yordamlar: `sp_rezervasyon_yap`, `sp_kira_tahsil_et`, `sp_rezervasyon_iptal`, `sp_arac_teslim_et`, `sp_arac_geri_al`

### İş kuralları (veritabanında denetlenir)
- Müşteri alış gününde araç sınıfının en az yaş ve ehliyet yılı koşulunu sağlamalıdır.
- Bir aracın rezervasyonları çakışamaz. Araç, alış gününde alış şubesinde olmalıdır.
- Kiralamanın kampanyaya denk gelen her günü, aracın o kampanyadaki indirimini alır.
- "En uygun günü bul" araması, istenen gün sayısı için kampanyalı günleri içeren tarihleri öne çıkarır (`fn_en_uygun_gunler`).
- Aracı alış şubesinin personeli teslim eder, iade şubesinin personeli geri alır.
- Kira ödenince rezervasyon onaylanır. Yalnızca onaylı rezervasyon teslim edilir.
- Günde 500 km dahildir. Ek kilometre hizmetleri bu sınırı artırır. İadede hakkı aşan kilometre personele gösterilir.
- Müşteri, rezervasyonunu alıştan en az 24 saat önce iptal edebilir. Ödediyse tutar iade edilir.

## Kodda nerede ne var?

| Konu | Dosya |
|---|---|
| Bütün SQL sorguları | `Data/Repositories/PostgresRepositories.cs` |
| Bağlantı ve parametreli sorgu | `Data/DbBaglantisi.cs` |
| Giriş, şifre kontrolü (BCrypt), JWT | `Services/AuthServisi.cs`, `Services/TokenServisi.cs` |
| Trigger mesajlarının kullanıcıya gösterilmesi | `Middleware/HataYakalamaMiddleware.cs` |
| Ortak listeleme, arama, ekleme, güncelleme, silme ekranı | `frontend/src/components/KayitEkrani.jsx` |

## API uç noktaları

| Yöntem | Yol | Yetki |
|---|---|---|
| POST | `/api/auth/kayit`, `/api/auth/giris` | Herkes |
| GET / PUT | `/api/auth/ben`, `/api/auth/sifre` | Giriş |
| GET / PUT | `/api/auth/profil` | Müşteri |
| GET | `/api/araclar`, `/api/araclar/{id}`, `/api/araclar/en-uygun-gunler`, `/api/subeler`, `/api/siniflar`, `/api/ek-hizmetler` | Herkes |
| GET / POST | `/api/rezervasyonlar/benim`, `/api/rezervasyonlar`, `/api/rezervasyonlar/{id}/iptal` | Müşteri |
| GET / POST | `/api/rezervasyonlar`, `/api/rezervasyonlar/{id}/odeme`, `/teslim`, `/iade`, `/sube-iptal` | Personel, yönetici |
| GET / POST / PUT / DELETE | `/api/araclar`, `/api/subeler`, `/api/markalar`, `/api/modeller`, `/api/ek-hizmetler`, `/api/siniflar` | Yönetici |
| GET / POST / PUT / DELETE | `/api/yonetim/ozet`, `/musteriler`, `/personel`, `/kampanyalar` | Yönetici |

OpenAPI şeması (Development): `http://localhost:5113/openapi/v1.json`
