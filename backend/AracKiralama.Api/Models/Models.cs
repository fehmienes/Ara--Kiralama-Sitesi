namespace AracKiralama.Api.Models;

// Veritabanından okunan kayıtlar. Durum, vites, yakıt ve rol değerleri
// veritabanındaki kodlarla aynıdır (AKTIF, OTOMATIK, YONETICI ...);
// Türkçe karşılıkları frontend'de src/utils.js içinde tanımlıdır.

public static class Roller
{
    public const string Musteri = "MUSTERI";
    public const string Personel = "PERSONEL";
    public const string Yonetici = "YONETICI";
    /// <summary>[Authorize(Roles = ...)] için: personel veya yönetici.</summary>
    public const string Calisan = Personel + "," + Yonetici;
}

/// <summary>Giriş yapan kişi: musteri veya personel tablosundan gelir.</summary>
public record Kullanici(int Id, string Ad, string Soyad, string Eposta, string SifreHash, string Rol, int? SubeId, string? SubeAdi);

public record Secenek(int Id, string Ad);

public record Sube(int Id, string Ad, string Il, string Ilce, string AcikAdres, string Telefon,
    long AracSayisi, long PersonelSayisi, long RezervasyonSayisi);

public record Personel(int Id, string Ad, string Soyad, string Eposta, string Telefon, string Rol, int SubeId, string SubeAdi);

public record Musteri(int Id, string Ad, string Soyad, string Eposta, string Telefon, DateOnly DogumTarihi,
    string EhliyetNo, DateOnly EhliyetTarihi, long RezervasyonSayisi);

public record AracSinifi(int Id, string Ad, int MinYas, int MinEhliyetYili);

public record AracModeli(int Id, string Marka, string Ad, int KoltukSayisi, string Sinif);

public record EkHizmet(int Id, string Ad, decimal GunlukFiyat, int EkKm);

/// <summary>
/// Gun ve ToplamIndirim aranan tarihlere göredir. Tarih seçilmediyse bugün için bir günlük değerlerdir.
/// </summary>
public record Arac(int Id, string Plaka, int ModelId, string Marka, string Model, int KoltukSayisi, string Sinif,
    int MinYas, int MinEhliyetYili, int Yil, string Vites, string Yakit, int Km, string Durum,
    decimal GunlukFiyat, int SubeId, string SubeAdi, int GunlukKmLimiti, int Gun, decimal ToplamIndirim)
{
    public decimal ToplamTutar => GunlukFiyat * Gun - ToplamIndirim;
}

/// <summary>"En uygun günü bul" sonucundaki bir tarih seçeneği ve o tarihlerdeki en uygun araçlar.</summary>
public record UygunTarih(DateTime Baslangic, DateTime Bitis, long AracSayisi, long IndirimliAracSayisi,
    string[] Kampanyalar, List<Arac> Araclar);

public record Kampanya(int Id, string Ad, DateOnly Baslangic, DateOnly Bitis, long AracSayisi);

/// <summary>Kampanya formundaki satır. Tutar boşsa araç kampanyada değildir.</summary>
public record KampanyaAraci(int AracId, string Plaka, string AracAdi, decimal GunlukFiyat, decimal? Tutar);

public record KampanyaDetayi(int Id, string Ad, DateOnly Baslangic, DateOnly Bitis, List<KampanyaAraci> Araclar);

public record Rezervasyon(int Id, int MusteriId, string MusteriAdi, string Telefon, string Plaka, string AracAdi, string Sinif,
    DateTime Baslangic, DateTime Bitis, int Gun, int AlisSubeId, string AlisSube, int IadeSubeId, string IadeSube,
    decimal GunlukFiyat, decimal ToplamIndirim, decimal ToplamTutar, string Durum,
    DateTime? TeslimZamani, int? TeslimKm, DateTime? IadeZamani, int? IadeKm, string? HasarNotu, string? EkHizmetler, int KmHakki)
{
    /// <summary>İadede km hakkının üzerinde kullanılan kilometre, yoksa 0.</summary>
    public int KmAsimi => IadeKm is { } iade && TeslimKm is { } teslim ? Math.Max(iade - teslim - KmHakki, 0) : 0;
}

public record AylikGelir(DateOnly Ay, decimal Net, long OdemeSayisi);

public record YonetimOzeti(long ToplamArac, long KiradakiArac, long BugunTeslim, decimal BuAykiGelir, List<AylikGelir> Aylar, List<Sube> Subeler);
