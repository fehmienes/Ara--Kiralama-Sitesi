using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;
using AracKiralama.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AracKiralama.Api.Controllers;

/// <summary>Şube, sınıf ve ek hizmet listeleri herkese açık, değişiklikler yöneticiye özeldir.</summary>
[ApiController]
[Route("api")]
public class TanimController(ISubeRepository subeler, ITanimRepository tanimlar) : ControllerBase
{
    // ---------- Şubeler ----------
    [HttpGet("subeler")]
    public async Task<ActionResult<List<Sube>>> Subeler(string? arama) => await subeler.AraAsync(arama);

    [Authorize(Roles = Roller.Yonetici), HttpPost("subeler")]
    public async Task<IActionResult> SubeEkle(SubeKaydetIstegi i) => Ok(new { id = await subeler.EkleAsync(i) });

    [Authorize(Roles = Roller.Yonetici), HttpPut("subeler/{id:int}")]
    public async Task<IActionResult> SubeGuncelle(int id, SubeKaydetIstegi i) => Sonuc(await subeler.GuncelleAsync(id, i));

    [Authorize(Roles = Roller.Yonetici), HttpDelete("subeler/{id:int}")]
    public async Task<IActionResult> SubeSil(int id) => Sonuc(await subeler.SilAsync(id));

    // ---------- Araç sınıfları ----------
    [HttpGet("siniflar")]
    public async Task<ActionResult<List<AracSinifi>>> Siniflar() => await tanimlar.SiniflarAsync();

    [Authorize(Roles = Roller.Yonetici), HttpPut("siniflar/{id:int}")]
    public async Task<IActionResult> SinifGuncelle(int id, SinifKaydetIstegi i) => Sonuc(await tanimlar.SinifGuncelleAsync(id, i));

    // ---------- Ek hizmetler ----------
    [HttpGet("ek-hizmetler")]
    public async Task<ActionResult<List<EkHizmet>>> EkHizmetler() => await tanimlar.EkHizmetlerAsync();

    [Authorize(Roles = Roller.Yonetici), HttpPost("ek-hizmetler")]
    public async Task<IActionResult> EkHizmetEkle(EkHizmetKaydetIstegi i) { await tanimlar.EkHizmetEkleAsync(i); return NoContent(); }

    [Authorize(Roles = Roller.Yonetici), HttpPut("ek-hizmetler/{id:int}")]
    public async Task<IActionResult> EkHizmetGuncelle(int id, EkHizmetKaydetIstegi i) => Sonuc(await tanimlar.EkHizmetGuncelleAsync(id, i));

    [Authorize(Roles = Roller.Yonetici), HttpDelete("ek-hizmetler/{id:int}")]
    public async Task<IActionResult> EkHizmetSil(int id) => Sonuc(await tanimlar.EkHizmetSilAsync(id));

    // ---------- Marka ve model ----------
    [Authorize(Roles = Roller.Yonetici), HttpGet("markalar")]
    public async Task<ActionResult<List<Secenek>>> Markalar() => await tanimlar.MarkalarAsync();

    [Authorize(Roles = Roller.Yonetici), HttpPost("markalar")]
    public async Task<IActionResult> MarkaEkle(AdIstegi i) { await tanimlar.MarkaEkleAsync(i.Ad); return NoContent(); }

    [Authorize(Roles = Roller.Yonetici), HttpDelete("markalar/{id:int}")]
    public async Task<IActionResult> MarkaSil(int id) => Sonuc(await tanimlar.MarkaSilAsync(id));

    [Authorize(Roles = Roller.Yonetici), HttpGet("modeller")]
    public async Task<ActionResult<List<AracModeli>>> Modeller() => await tanimlar.ModellerAsync();

    [Authorize(Roles = Roller.Yonetici), HttpPost("modeller")]
    public async Task<IActionResult> ModelEkle(ModelKaydetIstegi i) { await tanimlar.ModelEkleAsync(i); return NoContent(); }

    [Authorize(Roles = Roller.Yonetici), HttpDelete("modeller/{id:int}")]
    public async Task<IActionResult> ModelSil(int id) => Sonuc(await tanimlar.ModelSilAsync(id));

    private NoContentResult Sonuc(bool bulundu) => bulundu ? NoContent() : throw new BulunamadiHatasi("Kayıt bulunamadı.");
}

[ApiController]
[Authorize(Roles = Roller.Yonetici)]
[Route("api/yonetim")]
public class YonetimController(IYonetimRepository yonetim, IMusteriRepository musteriler, IPersonelRepository personeller,
    IKampanyaRepository kampanyalar) : ControllerBase
{
    [HttpGet("ozet")]
    public async Task<ActionResult<YonetimOzeti>> Ozet() => await yonetim.OzetGetirAsync();

    // ---------- Müşteriler (ekleme, kayıt sayfasından yapılır) ----------
    [HttpGet("musteriler")]
    public async Task<ActionResult<List<Musteri>>> Musteriler(string? arama) => await musteriler.AraAsync(arama);

    [HttpPut("musteriler/{id:int}")]
    public async Task<IActionResult> MusteriGuncelle(int id, MusteriBilgisi i) => Sonuc(await musteriler.GuncelleAsync(id, i));

    [HttpDelete("musteriler/{id:int}")]
    public async Task<IActionResult> MusteriSil(int id) => Sonuc(await musteriler.SilAsync(id));

    // ---------- Personel ----------
    [HttpGet("personel")]
    public async Task<ActionResult<List<Personel>>> Personeller(string? arama) => await personeller.AraAsync(arama);

    [HttpPost("personel")]
    public async Task<IActionResult> PersonelEkle(PersonelKaydetIstegi i)
    {
        if (string.IsNullOrEmpty(i.Sifre)) throw new IsKuraliHatasi("Yeni personel için şifre belirleyin.");
        return Ok(new { id = await personeller.EkleAsync(i, AuthServisi.Hashle(i.Sifre)) });
    }

    [HttpPut("personel/{id:int}")]
    public async Task<IActionResult> PersonelGuncelle(int id, PersonelKaydetIstegi i)
    {
        if (id == User.KullaniciId() && i.Rol != Roller.Yonetici)
            throw new IsKuraliHatasi("Kendi yöneticilik yetkinizi kaldıramazsınız.");
        return Sonuc(await personeller.GuncelleAsync(id, i, string.IsNullOrEmpty(i.Sifre) ? null : AuthServisi.Hashle(i.Sifre)));
    }

    [HttpDelete("personel/{id:int}")]
    public async Task<IActionResult> PersonelSil(int id)
    {
        if (id == User.KullaniciId()) throw new IsKuraliHatasi("Kendi hesabınızı silemezsiniz.");
        return Sonuc(await personeller.SilAsync(id));
    }

    // ---------- Kampanyalar ----------
    [HttpGet("kampanyalar")]
    public async Task<ActionResult<List<Kampanya>>> Kampanyalar(string? arama) => await kampanyalar.AraAsync(arama);

    [HttpGet("kampanyalar/{id:int}")]
    public async Task<ActionResult<KampanyaDetayi>> Kampanya(int id)
        => await kampanyalar.GetirAsync(id) ?? throw new BulunamadiHatasi("Kampanya bulunamadı.");

    /// <summary>Yeni kampanya formu için araç listesi.</summary>
    [HttpGet("kampanyalar/araclar")]
    public async Task<ActionResult<List<KampanyaAraci>>> KampanyaAraclari() => await kampanyalar.AraclarAsync(null);

    [HttpPost("kampanyalar")]
    public async Task<IActionResult> KampanyaEkle(KampanyaKaydetIstegi i) { await kampanyalar.KaydetAsync(null, i); return NoContent(); }

    [HttpPut("kampanyalar/{id:int}")]
    public async Task<IActionResult> KampanyaGuncelle(int id, KampanyaKaydetIstegi i)
    {
        if (await kampanyalar.GetirAsync(id) is null) throw new BulunamadiHatasi("Kampanya bulunamadı.");
        await kampanyalar.KaydetAsync(id, i);
        return NoContent();
    }

    [HttpDelete("kampanyalar/{id:int}")]
    public async Task<IActionResult> KampanyaSil(int id) => Sonuc(await kampanyalar.SilAsync(id));

    private NoContentResult Sonuc(bool bulundu) => bulundu ? NoContent() : throw new BulunamadiHatasi("Kayıt bulunamadı.");
}
