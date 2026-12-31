using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;
using AracKiralama.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AracKiralama.Api.Controllers;

[ApiController]
[Route("api/araclar")]
public class AraclarController(IAracRepository araclar) : ControllerBase
{
    /// <summary>
    /// Örnek: GET /api/araclar?alisSubeId=1&amp;iadeSubeId=2&amp;baslangic=2027-01-10T10:00&amp;bitis=2027-01-13T10:00&amp;siniflar=SUV
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<SayfaliSonuc<Arac>>> Listele([FromQuery] AracFiltresi filtre)
    {
        if (filtre is { Baslangic: { } b, Bitis: { } s }) RezervasyonServisi.TarihleriDogrula(b, s);
        filtre.Sayfa = Math.Max(filtre.Sayfa, 1);
        filtre.SayfaBoyutu = Math.Clamp(filtre.SayfaBoyutu, 1, 100);
        return await araclar.ListeleAsync(filtre);
    }

    /// <summary>
    /// Örnek: GET /api/araclar/en-uygun-gunler?alisSubeId=1&amp;gun=3&amp;ilk=2027-11-01&amp;son=2027-11-30
    /// </summary>
    [HttpGet("en-uygun-gunler")]
    public async Task<ActionResult<List<UygunTarih>>> EnUygunGunler([FromQuery] UygunGunFiltresi filtre)
        => await araclar.EnUygunGunlerAsync(filtre);

    /// <summary>Tarihler verilirse tutar ve indirim o tarihlere göre hesaplanır.</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Arac>> Getir(int id, [FromQuery] DateTime? baslangic, [FromQuery] DateTime? bitis)
        => await araclar.GetirAsync(id, baslangic, bitis) ?? throw new BulunamadiHatasi("Araç bulunamadı.");

    [Authorize(Roles = Roller.Yonetici)]
    [HttpGet("yonetim")]
    public async Task<ActionResult<List<Arac>>> Ara(string? arama, int? subeId, string? durum) => await araclar.AraAsync(arama, subeId, durum);

    [Authorize(Roles = Roller.Yonetici)]
    [HttpPost]
    public async Task<IActionResult> Ekle(AracKaydetIstegi istek)
    {
        var id = await araclar.EkleAsync(istek);
        return CreatedAtAction(nameof(Getir), new { id }, new { id });
    }

    [Authorize(Roles = Roller.Yonetici)]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Guncelle(int id, AracKaydetIstegi istek)
        => await araclar.GuncelleAsync(id, istek) ? NoContent() : throw new BulunamadiHatasi("Araç bulunamadı.");

    [Authorize(Roles = Roller.Yonetici)]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Sil(int id)
        => await araclar.SilAsync(id) ? NoContent() : throw new BulunamadiHatasi("Araç bulunamadı.");
}
