using AracKiralama.Api.Services;
using Npgsql;

namespace AracKiralama.Api.Middleware;

/// <summary>
/// Hataları tek tip JSON'a çevirir: { "mesaj": "..." }
/// - IsKuraliHatasi              → 400
/// - BulunamadiHatasi            → 404
/// - YetkisizIslemHatasi         → 403
/// - PostgresException P0001     → 400 (trigger ve prosedürlerdeki RAISE EXCEPTION mesajı aynen gösterilir)
/// - PostgresException 23P01     → 409 (aynı araçta tarih çakışması, EXCLUDE kısıtı)
/// - PostgresException 23505     → 409 (unique ihlali)
/// - PostgresException 23503     → 409 (foreign key ihlali)
/// - PostgresException 23514     → 400 (CHECK kısıtı ihlali)
/// </summary>
public class HataYakalamaMiddleware(RequestDelegate next, ILogger<HataYakalamaMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await next(ctx);
        }
        catch (Exception ex) when (!ctx.Response.HasStarted)
        {
            var (kod, mesaj) = ex switch
            {
                IsKuraliHatasi => (400, ex.Message),
                BulunamadiHatasi => (404, ex.Message),
                YetkisizIslemHatasi => (403, ex.Message),
                PostgresException { SqlState: "P0001" } pg => (400, pg.MessageText),
                PostgresException { SqlState: "23P01" } => (409, "Araç bu tarihlerde başka bir müşteri için ayrılmış."),
                PostgresException { SqlState: "23505" } pg => (409, TekrarMesaji(pg.ConstraintName)),
                PostgresException { SqlState: "23503" } => (409, "Bu kayıt başka kayıtlarda kullanıldığı için silinemez."),
                PostgresException { SqlState: "23514" } pg => (400, KisitMesaji(pg.ConstraintName)),
                PostgresException { SqlState: "28P01" or "3D000" or "42P01" } => (503, "Veritabanı hazır değil. README'deki kurulum adımlarını uygulayın."),
                PostgresException => (500, "Veritabanında beklenmeyen bir hata oluştu."),
                NpgsqlException => (503, "Veritabanına bağlanılamadı. Bağlantı ayarlarını kontrol edin."),
                _ => (500, "Beklenmeyen bir hata oluştu."),
            };

            if (kod >= 500) logger.LogError(ex, "İstek işlenirken hata: {Yol}", ctx.Request.Path);
            else logger.LogInformation("İstek reddedildi ({Kod}): {Mesaj}", kod, mesaj);

            ctx.Response.StatusCode = kod;
            await ctx.Response.WriteAsJsonAsync(new { mesaj });
        }
    }

    private static string TekrarMesaji(string? kisit) => kisit switch
    {
        "uq_arac_plaka" => "Bu plaka zaten kayıtlı.",
        "uq_musteri_eposta" or "uq_personel_eposta" => "Bu e-posta zaten kayıtlı.",
        "uq_musteri_ehliyet" => "Bu ehliyet numarası zaten kayıtlı.",
        _ => "Bu kayıt zaten mevcut.",
    };

    private static string KisitMesaji(string? kisit) => kisit switch
    {
        "ck_rezervasyon_tarih" => "İade zamanı alış zamanından sonra olmalıdır.",
        "ck_indirim_tarih" => "Bitiş tarihi başlangıçtan önce olamaz.",
        "ck_musteri_ehliyet_tarihi" => "Ehliyet tarihi doğum tarihiyle uyuşmuyor.",
        "ck_arac_plaka" => "Plakayı 06 ABC 123 biçiminde yazın.",
        _ => "Girilen değer kurallara uymuyor.",
    };
}
