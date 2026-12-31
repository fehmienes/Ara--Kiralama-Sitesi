using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;

namespace AracKiralama.Api.Services;

/// <summary>
/// Rezervasyon işlemleri. Yaş, ehliyet, tarih çakışması, şube ve fiyat kuralları veritabanındaki
/// trigger ve kısıtlarla denetlenir; burada yalnızca istek biçimi ve kullanıcı yetkisi kontrol edilir.
/// </summary>
public class RezervasyonServisi(IRezervasyonRepository rezervasyonlar)
{
    public async Task<Rezervasyon> OlusturAsync(int musteriId, RezervasyonOlusturIstegi istek)
    {
        TarihleriDogrula(istek.Baslangic, istek.Bitis);
        istek.EkHizmetIdleri = [.. istek.EkHizmetIdleri.Distinct()];
        var id = await rezervasyonlar.OlusturAsync(musteriId, istek);
        return (await rezervasyonlar.GetirAsync(id))!;   // trigger'ın yazdığı fiyat ve indirimle birlikte
    }

    /// <summary>Personel yalnızca kendi şubesinin rezervasyonlarında işlem yapabilir.</summary>
    public async Task CalisanIslemiAsync(int id, string rol, int? subeId, Func<Task> islem)
    {
        var r = await rezervasyonlar.GetirAsync(id) ?? throw new BulunamadiHatasi("Rezervasyon bulunamadı.");
        if (rol != Roller.Yonetici && r.AlisSubeId != subeId && r.IadeSubeId != subeId)
            throw new YetkisizIslemHatasi("Bu rezervasyon sizin şubenize ait değil.");
        await islem();
    }

    public static void TarihleriDogrula(DateTime baslangic, DateTime bitis)
    {
        if (baslangic < DateTime.Now) throw new IsKuraliHatasi("Alış zamanı geçmişte olamaz.");
        if (bitis <= baslangic) throw new IsKuraliHatasi("İade zamanı alış zamanından sonra olmalıdır.");
    }
}
