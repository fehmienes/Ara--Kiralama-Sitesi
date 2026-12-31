using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;

namespace AracKiralama.Api.Data.Repositories;

// Uygulamanın veritabanından beklediği işlemler. Gövdeleri PostgresRepositories.cs içindedir.

public interface IKullaniciRepository
{
    /// <summary>Önce personel, sonra müşteri tablosunda arar.</summary>
    Task<Kullanici?> EpostaIleGetirAsync(string eposta);
    Task<Kullanici?> GetirAsync(int id, string rol);
    Task SifreGuncelleAsync(int id, string rol, string yeniSifreHash);
}

public interface IMusteriRepository
{
    Task<List<Musteri>> AraAsync(string? arama);
    Task<Musteri?> GetirAsync(int id);
    Task<int> EkleAsync(MusteriBilgisi m, string sifreHash);
    Task<bool> GuncelleAsync(int id, MusteriBilgisi m);
    Task<bool> SilAsync(int id);
}

public interface IPersonelRepository
{
    Task<List<Personel>> AraAsync(string? arama);
    Task<int> EkleAsync(PersonelKaydetIstegi p, string sifreHash);
    /// <summary>sifreHash null ise şifre değişmez.</summary>
    Task<bool> GuncelleAsync(int id, PersonelKaydetIstegi p, string? sifreHash);
    Task<bool> SilAsync(int id);
}

public interface ISubeRepository
{
    Task<List<Sube>> AraAsync(string? arama);
    Task<int> EkleAsync(SubeKaydetIstegi s);
    Task<bool> GuncelleAsync(int id, SubeKaydetIstegi s);
    Task<bool> SilAsync(int id);
}

public interface IAracRepository
{
    /// <summary>Müşterinin araması: yalnızca kiralanabilir araçlar.</summary>
    Task<SayfaliSonuc<Arac>> ListeleAsync(AracFiltresi filtre);
    /// <summary>Yönetim ekranı: tüm araçlar.</summary>
    Task<List<Arac>> AraAsync(string? arama, int? subeId, string? durum);
    /// <summary>Tutar ve indirim verilen tarihlere göre hesaplanır (verilmezse bugün için bir gün).</summary>
    Task<Arac?> GetirAsync(int id, DateTime? baslangic, DateTime? bitis);
    /// <summary>Verilen aralıkta istenen gün sayısı için en uygun tarihler.</summary>
    Task<List<UygunTarih>> EnUygunGunlerAsync(UygunGunFiltresi filtre);
    Task<int> EkleAsync(AracKaydetIstegi a);
    Task<bool> GuncelleAsync(int id, AracKaydetIstegi a);
    Task<bool> SilAsync(int id);
}

public interface ITanimRepository
{
    Task<List<Secenek>> MarkalarAsync();
    Task<List<AracModeli>> ModellerAsync();
    Task<List<AracSinifi>> SiniflarAsync();
    Task<List<EkHizmet>> EkHizmetlerAsync();
    Task MarkaEkleAsync(string ad);
    Task<bool> MarkaSilAsync(int id);
    Task ModelEkleAsync(ModelKaydetIstegi m);
    Task<bool> ModelSilAsync(int id);
    Task<bool> SinifGuncelleAsync(int id, SinifKaydetIstegi s);
    Task EkHizmetEkleAsync(EkHizmetKaydetIstegi e);
    Task<bool> EkHizmetGuncelleAsync(int id, EkHizmetKaydetIstegi e);
    Task<bool> EkHizmetSilAsync(int id);
}

public interface IKampanyaRepository
{
    Task<List<Kampanya>> AraAsync(string? arama);
    Task<KampanyaDetayi?> GetirAsync(int id);
    /// <summary>Tüm araçlar ve varsa kampanyadaki indirim tutarları.</summary>
    Task<List<KampanyaAraci>> AraclarAsync(int? kampanyaId);
    /// <summary>Kampanyayı ve araç tutarlarını tek transaction içinde kaydeder.</summary>
    Task KaydetAsync(int? id, KampanyaKaydetIstegi k);
    Task<bool> SilAsync(int id);
}

public interface IRezervasyonRepository
{
    Task<List<Rezervasyon>> MusteriyeGoreListeleAsync(int musteriId);
    /// <summary>subeId null ise tüm şubeler, değilse alış veya iade şubesi o şube olanlar.</summary>
    Task<List<Rezervasyon>> AraAsync(string? arama, string? durum, int? subeId);
    Task<Rezervasyon?> GetirAsync(int id);
    // Aşağıdakiler veritabanındaki saklı yordamları çağırır
    Task<int> OlusturAsync(int musteriId, RezervasyonOlusturIstegi r);
    Task TahsilEtAsync(int id);
    Task TeslimEtAsync(int id, int personelId);
    Task GeriAlAsync(int id, int personelId, int km, string? hasarNotu);
    /// <summary>musteriId verilirse sahiplik ve 24 saat kuralı da kontrol edilir.</summary>
    Task IptalEtAsync(int id, int? musteriId);
}

public interface IYonetimRepository
{
    Task<YonetimOzeti> OzetGetirAsync();
}
