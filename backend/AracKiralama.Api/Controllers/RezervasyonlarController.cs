using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;
using AracKiralama.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AracKiralama.Api.Controllers;

[ApiController]
[Route("api/rezervasyonlar")]
public class RezervasyonlarController(RezervasyonServisi servis, IRezervasyonRepository rezervasyonlar) : ControllerBase
{
    // ---------- Müşteri ----------

    [Authorize(Roles = Roller.Musteri)]
    [HttpGet("benim")]
    public async Task<ActionResult<List<Rezervasyon>>> Benim() => await rezervasyonlar.MusteriyeGoreListeleAsync(User.KullaniciId());

    [Authorize(Roles = Roller.Musteri)]
    [HttpPost]
    public async Task<ActionResult<Rezervasyon>> Olustur(RezervasyonOlusturIstegi istek) => await servis.OlusturAsync(User.KullaniciId(), istek);

    /// <summary>Müşteri numarası da gönderilir, böylece kimse başkasının rezervasyonunu iptal edemez.</summary>
    [Authorize(Roles = Roller.Musteri)]
    [HttpPost("{id:int}/iptal")]
    public async Task<IActionResult> IptalEt(int id)
    {
        await rezervasyonlar.IptalEtAsync(id, User.KullaniciId());
        return NoContent();
    }

    // ---------- Personel ve yönetici ----------

    /// <summary>Personel kendi şubesini, yönetici tüm şubeleri görür.</summary>
    [Authorize(Roles = Roller.Calisan)]
    [HttpGet]
    public async Task<ActionResult<List<Rezervasyon>>> Ara(string? arama, string? durum)
        => await rezervasyonlar.AraAsync(arama, durum, User.IsInRole(Roller.Yonetici) ? null : User.SubeId());

    [Authorize(Roles = Roller.Calisan)]
    [HttpPost("{id:int}/odeme")]
    public Task<IActionResult> OdemeAl(int id) => Isle(id, () => rezervasyonlar.TahsilEtAsync(id));

    [Authorize(Roles = Roller.Calisan)]
    [HttpPost("{id:int}/teslim")]
    public Task<IActionResult> TeslimEt(int id) => Isle(id, () => rezervasyonlar.TeslimEtAsync(id, User.KullaniciId()));

    [Authorize(Roles = Roller.Calisan)]
    [HttpPost("{id:int}/iade")]
    public Task<IActionResult> GeriAl(int id, GeriAlIstegi istek)
        => Isle(id, () => rezervasyonlar.GeriAlAsync(id, User.KullaniciId(), istek.Km, istek.HasarNotu));

    [Authorize(Roles = Roller.Calisan)]
    [HttpPost("{id:int}/sube-iptal")]
    public Task<IActionResult> SubeIptal(int id) => Isle(id, () => rezervasyonlar.IptalEtAsync(id, null));

    private async Task<IActionResult> Isle(int id, Func<Task> islem)
    {
        await servis.CalisanIslemiAsync(id, User.Rol(), User.SubeId(), islem);
        return NoContent();
    }
}
