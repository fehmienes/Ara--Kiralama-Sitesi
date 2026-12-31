using System.ComponentModel.DataAnnotations;

namespace AracKiralama.Api.Dtos;

public static class Kural
{
    public const string Zorunlu = "{0} alanı zorunludur.";
    public const string Uzunluk = "{0} en fazla {1} karakter olabilir.";
    public const string Aralik = "{0} {1} ile {2} arasında olmalıdır.";
    public const string Eposta = "Geçerli bir e-posta adresi girin.";
    public const string SifreDeseni = @"^(?=.*[A-Za-zÇĞİÖŞÜçğıöşü])(?=.*\d).{8,72}$";
    public const string SifreMesaji = "Şifre en az 8 karakter olmalı, harf ve rakam içermelidir.";
}

// ---------- Giriş ve hesap ----------
public class GirisIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), EmailAddress(ErrorMessage = Kural.Eposta), Display(Name = "E-posta")] public string Eposta { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), Display(Name = "Şifre")] public string Sifre { get; set; } = "";
}

/// <summary>Müşterinin kişisel bilgileri: kayıtta, profilde ve yönetimde ortak kullanılır.</summary>
public class MusteriBilgisi
{
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk)] public string Ad { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk)] public string Soyad { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), EmailAddress(ErrorMessage = Kural.Eposta), MaxLength(254, ErrorMessage = Kural.Uzunluk), Display(Name = "E-posta")] public string Eposta { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(20, ErrorMessage = Kural.Uzunluk)] public string Telefon { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), Display(Name = "Doğum tarihi")] public DateOnly? DogumTarihi { get; set; }
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(20, ErrorMessage = Kural.Uzunluk), Display(Name = "Ehliyet no")] public string EhliyetNo { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), Display(Name = "Ehliyet tarihi")] public DateOnly? EhliyetTarihi { get; set; }
}

public class KayitIstegi : MusteriBilgisi
{
    [Required(ErrorMessage = Kural.Zorunlu), RegularExpression(Kural.SifreDeseni, ErrorMessage = Kural.SifreMesaji), Display(Name = "Şifre")] public string Sifre { get; set; } = "";
}

public class SifreDegistirIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), Display(Name = "Mevcut şifre")] public string MevcutSifre { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), RegularExpression(Kural.SifreDeseni, ErrorMessage = Kural.SifreMesaji), Display(Name = "Yeni şifre")] public string YeniSifre { get; set; } = "";
}

public record KullaniciDto(int Id, string Ad, string Soyad, string Eposta, string Rol, int? SubeId, string? SubeAdi);
public record GirisYaniti(string Token, KullaniciDto Kullanici);

// ---------- Araç ----------
/// <summary>Müşterinin araması. Şube ve tarihler doluysa yalnızca müsait araçlar döner.</summary>
public class AracFiltresi
{
    public int? AlisSubeId { get; set; }
    public int? IadeSubeId { get; set; }
    public DateTime? Baslangic { get; set; }
    public DateTime? Bitis { get; set; }
    public List<string>? Siniflar { get; set; }
    public string? Vites { get; set; }
    public List<string>? Yakitlar { get; set; }
    public decimal? MaxFiyat { get; set; }
    /// <summary>fiyat_artan | fiyat_azalan | populer</summary>
    public string? Siralama { get; set; }
    public int Sayfa { get; set; } = 1;
    public int SayfaBoyutu { get; set; } = 10;
}

/// <summary>"En uygun günü bul": kaç gün ve hangi tarihler arasında kiralanacağı.</summary>
public class UygunGunFiltresi : IValidatableObject
{
    public const int EnUzunAralik = 92;

    [Range(1, int.MaxValue, ErrorMessage = "Alış şubesi seçin.")] public int AlisSubeId { get; set; }
    public int? IadeSubeId { get; set; }
    [Range(1, 30, ErrorMessage = Kural.Aralik), Display(Name = "Gün sayısı")] public int Gun { get; set; }
    /// <summary>En erken alış günü.</summary>
    public DateOnly Ilk { get; set; }
    /// <summary>En geç iade günü.</summary>
    public DateOnly Son { get; set; }
    public string? Sinif { get; set; }
    /// <summary>indirim | fiyat</summary>
    public string? Siralama { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext _)
    {
        if (Ilk < DateOnly.FromDateTime(DateTime.Now)) yield return new("En erken alış günü geçmişte olamaz.");
        else if (Son < Ilk.AddDays(Gun)) yield return new($"Bu aralığa {Gun} gün sığmıyor, aralığı genişletin.");
        else if (Son > Ilk.AddDays(EnUzunAralik)) yield return new("En fazla 3 aylık bir aralıkta arama yapabilirsiniz.");
    }
}

public record SayfaliSonuc<T>(List<T> Ogeler, long ToplamKayit, int Sayfa, int SayfaBoyutu);

public class AracKaydetIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), RegularExpression(@"^\s*\d{2}\s*[A-Za-z]{1,3}\s*\d{2,5}\s*$", ErrorMessage = "Plakayı 06 ABC 123 biçiminde yazın.")] public string Plaka { get; set; } = "";
    [Range(1, int.MaxValue, ErrorMessage = "Model seçin.")] public int ModelId { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Şube seçin.")] public int SubeId { get; set; }
    [Range(1990, 2100, ErrorMessage = Kural.Aralik), Display(Name = "Model yılı")] public int Yil { get; set; }
    [Required(ErrorMessage = Kural.Zorunlu)] public string Vites { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu)] public string Yakit { get; set; } = "";
    [Range(0, 2_000_000, ErrorMessage = Kural.Aralik), Display(Name = "Kilometre")] public int Km { get; set; }
    [Range(1, 1_000_000, ErrorMessage = Kural.Aralik), Display(Name = "Günlük fiyat")] public decimal GunlukFiyat { get; set; }
    [Required(ErrorMessage = Kural.Zorunlu)] public string Durum { get; set; } = "AKTIF";
}

// ---------- Rezervasyon ----------
public class RezervasyonOlusturIstegi
{
    public int AracId { get; set; }
    public int AlisSubeId { get; set; }
    public int IadeSubeId { get; set; }
    public DateTime Baslangic { get; set; }
    public DateTime Bitis { get; set; }
    public List<int> EkHizmetIdleri { get; set; } = [];
}

public class GeriAlIstegi
{
    [Range(0, 2_000_000, ErrorMessage = Kural.Aralik), Display(Name = "İade kilometresi")] public int Km { get; set; }
    public string? HasarNotu { get; set; }
}

// ---------- Yönetim ----------
public class SubeKaydetIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(100, ErrorMessage = Kural.Uzunluk)] public string Ad { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk), Display(Name = "İl")] public string Il { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk), Display(Name = "İlçe")] public string Ilce { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(300, ErrorMessage = Kural.Uzunluk), Display(Name = "Adres")] public string AcikAdres { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(20, ErrorMessage = Kural.Uzunluk)] public string Telefon { get; set; } = "";
}

public class PersonelKaydetIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk)] public string Ad { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk)] public string Soyad { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), EmailAddress(ErrorMessage = Kural.Eposta), Display(Name = "E-posta")] public string Eposta { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(20, ErrorMessage = Kural.Uzunluk)] public string Telefon { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu)] public string Rol { get; set; } = "PERSONEL";
    [Range(1, int.MaxValue, ErrorMessage = "Şube seçin.")] public int SubeId { get; set; }
    /// <summary>Düzenlemede boş bırakılırsa eski şifre korunur.</summary>
    [RegularExpression(Kural.SifreDeseni, ErrorMessage = Kural.SifreMesaji)] public string? Sifre { get; set; }
}

public class KampanyaKaydetIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(100, ErrorMessage = Kural.Uzunluk)] public string Ad { get; set; } = "";
    [Required(ErrorMessage = Kural.Zorunlu), Display(Name = "Başlangıç")] public DateOnly? Baslangic { get; set; }
    [Required(ErrorMessage = Kural.Zorunlu), Display(Name = "Bitiş")] public DateOnly? Bitis { get; set; }
    public List<KampanyaTutari> Araclar { get; set; } = [];
}

public class KampanyaTutari
{
    public int AracId { get; set; }
    [Range(0.01, 1_000_000, ErrorMessage = "İndirim tutarı 0'dan büyük olmalıdır.")] public decimal Tutar { get; set; }
}

public class AdIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(50, ErrorMessage = Kural.Uzunluk)] public string Ad { get; set; } = "";
}

public class ModelKaydetIstegi : AdIstegi
{
    [Range(1, 20, ErrorMessage = Kural.Aralik), Display(Name = "Koltuk sayısı")] public int KoltukSayisi { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Marka seçin.")] public int MarkaId { get; set; }
    [Range(1, int.MaxValue, ErrorMessage = "Sınıf seçin.")] public int SinifId { get; set; }
}

public class SinifKaydetIstegi
{
    [Range(18, 99, ErrorMessage = Kural.Aralik), Display(Name = "En az yaş")] public int MinYas { get; set; }
    [Range(0, 50, ErrorMessage = Kural.Aralik), Display(Name = "En az ehliyet yılı")] public int MinEhliyetYili { get; set; }
}

public class EkHizmetKaydetIstegi
{
    [Required(ErrorMessage = Kural.Zorunlu), MaxLength(100, ErrorMessage = Kural.Uzunluk)] public string Ad { get; set; } = "";
    [Range(0, 100_000, ErrorMessage = Kural.Aralik), Display(Name = "Günlük fiyat")] public decimal GunlukFiyat { get; set; }
    /// <summary>Günlük km sınırına eklediği kilometre. Kilometreyle ilgisi olmayan hizmette 0.</summary>
    [Range(0, 10_000, ErrorMessage = Kural.Aralik), Display(Name = "Ek km")] public int EkKm { get; set; }
}
