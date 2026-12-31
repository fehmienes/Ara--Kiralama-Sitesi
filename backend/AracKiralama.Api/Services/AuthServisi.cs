using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;

namespace AracKiralama.Api.Services;

public class AuthServisi(IKullaniciRepository kullanicilar, IMusteriRepository musteriler, TokenServisi tokenServisi)
{
    public static string Hashle(string sifre) => BCrypt.Net.BCrypt.HashPassword(sifre);

    /// <summary>Kayıt formu her zaman müşteri oluşturur. Personeli yönetici ekler.</summary>
    public async Task<GirisYaniti> KayitOlAsync(KayitIstegi istek)
    {
        if (await kullanicilar.EpostaIleGetirAsync(istek.Eposta.Trim()) is not null)
            throw new IsKuraliHatasi("Bu e-posta adresiyle kayıtlı bir hesap zaten var.");
        var id = await musteriler.EkleAsync(istek, Hashle(istek.Sifre));
        return Yanit((await kullanicilar.GetirAsync(id, Roller.Musteri))!);
    }

    public async Task<GirisYaniti> GirisYapAsync(GirisIstegi istek)
    {
        var k = await kullanicilar.EpostaIleGetirAsync(istek.Eposta.Trim());
        // Hangisinin yanlış olduğu güvenlik için söylenmez
        if (k is null || !BCrypt.Net.BCrypt.Verify(istek.Sifre, k.SifreHash))
            throw new IsKuraliHatasi("E-posta veya şifre hatalı.");
        return Yanit(k);
    }

    public async Task<KullaniciDto> GetirAsync(int id, string rol) => Dto(await BulAsync(id, rol));

    public async Task SifreDegistirAsync(int id, string rol, SifreDegistirIstegi istek)
    {
        var k = await BulAsync(id, rol);
        if (!BCrypt.Net.BCrypt.Verify(istek.MevcutSifre, k.SifreHash))
            throw new IsKuraliHatasi("Mevcut şifre hatalı.");
        await kullanicilar.SifreGuncelleAsync(id, rol, Hashle(istek.YeniSifre));
    }

    private async Task<Kullanici> BulAsync(int id, string rol)
        => await kullanicilar.GetirAsync(id, rol) ?? throw new BulunamadiHatasi("Kullanıcı bulunamadı.");

    private GirisYaniti Yanit(Kullanici k) => new(tokenServisi.Olustur(k), Dto(k));

    private static KullaniciDto Dto(Kullanici k) => new(k.Id, k.Ad, k.Soyad, k.Eposta, k.Rol, k.SubeId, k.SubeAdi);
}
