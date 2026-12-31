using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;
using AracKiralama.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AracKiralama.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AuthServisi auth, IMusteriRepository musteriler) : ControllerBase
{
    [HttpPost("kayit")]
    public async Task<ActionResult<GirisYaniti>> Kayit(KayitIstegi istek) => await auth.KayitOlAsync(istek);

    [HttpPost("giris")]
    public async Task<ActionResult<GirisYaniti>> Giris(GirisIstegi istek) => await auth.GirisYapAsync(istek);

    [Authorize]
    [HttpGet("ben")]
    public async Task<ActionResult<KullaniciDto>> Ben() => await auth.GetirAsync(User.KullaniciId(), User.Rol());

    [Authorize]
    [HttpPut("sifre")]
    public async Task<IActionResult> SifreDegistir(SifreDegistirIstegi istek)
    {
        await auth.SifreDegistirAsync(User.KullaniciId(), User.Rol(), istek);
        return NoContent();
    }

    [Authorize(Roles = Roller.Musteri)]
    [HttpGet("profil")]
    public async Task<ActionResult<Musteri>> Profil()
        => await musteriler.GetirAsync(User.KullaniciId()) ?? throw new BulunamadiHatasi("Müşteri bulunamadı.");

    [Authorize(Roles = Roller.Musteri)]
    [HttpPut("profil")]
    public async Task<ActionResult<KullaniciDto>> ProfilGuncelle(MusteriBilgisi istek)
    {
        await musteriler.GuncelleAsync(User.KullaniciId(), istek);
        return await auth.GetirAsync(User.KullaniciId(), User.Rol());
    }
}
