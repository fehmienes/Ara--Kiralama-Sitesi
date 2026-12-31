using AracKiralama.Api.Dtos;
using AracKiralama.Api.Models;
using Npgsql;

namespace AracKiralama.Api.Data.Repositories;

// Uygulamadaki bütün SQL sorguları bu dosyadadır.
// Tablo, görünüm, fonksiyon ve saklı yordamların tanımları: /veritabani klasörü

public class PostgresKullaniciRepository(DbBaglantisi db) : IKullaniciRepository
{
    private const string Sorgu = """
        SELECT * FROM (
            SELECT p.personel_id AS id, p.ad, p.soyad, p.eposta, p.sifre_hash, p.rol, p.sube_id, s.ad AS sube
            FROM personel p JOIN sube s USING (sube_id)
            UNION ALL
            SELECT musteri_id, ad, soyad, eposta, sifre_hash, 'MUSTERI', NULL, NULL FROM musteri
        ) k
        """;

    private static Kullanici Esle(NpgsqlDataReader r) => new(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3),
        r.GetString(4), r.GetString(5), r.Bos<int?>(6), r.Bos<string>(7));

    public Task<Kullanici?> EpostaIleGetirAsync(string eposta)
        => db.TekAsync(Sorgu + " WHERE lower(eposta) = lower(@eposta) ORDER BY sube_id NULLS LAST LIMIT 1", Esle, ("eposta", eposta));

    public Task<Kullanici?> GetirAsync(int id, string rol)
        => db.TekAsync(Sorgu + " WHERE id = @id AND rol = @rol", Esle, ("id", id), ("rol", rol));

    public Task SifreGuncelleAsync(int id, string rol, string yeniSifreHash)
        => db.CalistirAsync(rol == Roller.Musteri
                ? "UPDATE musteri SET sifre_hash = @hash WHERE musteri_id = @id"
                : "UPDATE personel SET sifre_hash = @hash WHERE personel_id = @id",
            ("hash", yeniSifreHash), ("id", id));
}

public class PostgresMusteriRepository(DbBaglantisi db) : IMusteriRepository
{
    // v_musteri görünümü şifre bilgisini içermez
    private static Musteri Esle(NpgsqlDataReader r) => new(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3),
        r.GetString(4), r.GetFieldValue<DateOnly>(5), r.GetString(6), r.GetFieldValue<DateOnly>(7), r.GetInt64(8));

    public Task<List<Musteri>> AraAsync(string? arama) => db.ListeAsync("""
        SELECT * FROM v_musteri
        WHERE concat_ws(' ', ad, soyad, eposta, telefon, ehliyet_no) ILIKE '%' || @q || '%'
        ORDER BY ad, soyad
        """, Esle, ("q", arama?.Trim() ?? ""));

    public Task<Musteri?> GetirAsync(int id)
        => db.TekAsync("SELECT * FROM v_musteri WHERE musteri_id = @id", Esle, ("id", id));

    public Task<int> EkleAsync(MusteriBilgisi m, string sifreHash) => db.DegerAsync<int>("""
        INSERT INTO musteri (ad, soyad, eposta, sifre_hash, telefon, dogum_tarihi, ehliyet_no, ehliyet_tarihi)
        VALUES (@ad, @soyad, @eposta, @hash, @telefon, @dogum, @ehliyetNo, @ehliyetTarihi)
        RETURNING musteri_id
        """, [.. Parametreler(m), ("hash", sifreHash)]);

    public async Task<bool> GuncelleAsync(int id, MusteriBilgisi m) => await db.CalistirAsync("""
        UPDATE musteri SET ad = @ad, soyad = @soyad, eposta = @eposta, telefon = @telefon,
               dogum_tarihi = @dogum, ehliyet_no = @ehliyetNo, ehliyet_tarihi = @ehliyetTarihi
        WHERE musteri_id = @id
        """, [.. Parametreler(m), ("id", id)]) > 0;

    public async Task<bool> SilAsync(int id)
        => await db.CalistirAsync("DELETE FROM musteri WHERE musteri_id = @id", ("id", id)) > 0;

    private static (string, object?)[] Parametreler(MusteriBilgisi m) =>
        [("ad", m.Ad.Trim()), ("soyad", m.Soyad.Trim()), ("eposta", m.Eposta.Trim()), ("telefon", m.Telefon.Trim()),
         ("dogum", m.DogumTarihi), ("ehliyetNo", m.EhliyetNo.Trim()), ("ehliyetTarihi", m.EhliyetTarihi)];
}

public class PostgresPersonelRepository(DbBaglantisi db) : IPersonelRepository
{
    public Task<List<Personel>> AraAsync(string? arama) => db.ListeAsync("""
        SELECT p.personel_id, p.ad, p.soyad, p.eposta, p.telefon, p.rol, p.sube_id, s.ad
        FROM personel p JOIN sube s USING (sube_id)
        WHERE concat_ws(' ', p.ad, p.soyad, p.eposta, s.ad) ILIKE '%' || @q || '%'
        ORDER BY p.ad, p.soyad
        """, r => new Personel(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4),
            r.GetString(5), r.GetInt32(6), r.GetString(7)), ("q", arama?.Trim() ?? ""));

    public Task<int> EkleAsync(PersonelKaydetIstegi p, string sifreHash) => db.DegerAsync<int>("""
        INSERT INTO personel (ad, soyad, eposta, sifre_hash, telefon, rol, sube_id)
        VALUES (@ad, @soyad, @eposta, @hash, @telefon, @rol, @sube)
        RETURNING personel_id
        """, [.. Parametreler(p), ("hash", sifreHash)]);

    public async Task<bool> GuncelleAsync(int id, PersonelKaydetIstegi p, string? sifreHash) => await db.CalistirAsync("""
        UPDATE personel SET ad = @ad, soyad = @soyad, eposta = @eposta, telefon = @telefon, rol = @rol, sube_id = @sube,
               sifre_hash = coalesce(@hash::varchar, sifre_hash)
        WHERE personel_id = @id
        """, [.. Parametreler(p), ("hash", sifreHash), ("id", id)]) > 0;

    public async Task<bool> SilAsync(int id)
        => await db.CalistirAsync("DELETE FROM personel WHERE personel_id = @id", ("id", id)) > 0;

    private static (string, object?)[] Parametreler(PersonelKaydetIstegi p) =>
        [("ad", p.Ad.Trim()), ("soyad", p.Soyad.Trim()), ("eposta", p.Eposta.Trim()), ("telefon", p.Telefon.Trim()),
         ("rol", p.Rol), ("sube", p.SubeId)];
}

public class PostgresSubeRepository(DbBaglantisi db) : ISubeRepository
{
    public Task<List<Sube>> AraAsync(string? arama) => db.ListeAsync("""
        SELECT * FROM v_sube_ozet WHERE concat_ws(' ', ad, il, ilce) ILIKE '%' || @q || '%' ORDER BY ad
        """, Esle, ("q", arama?.Trim() ?? ""));

    internal static Sube Esle(NpgsqlDataReader r) => new(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetString(3),
        r.GetString(4), r.GetString(5), r.GetInt64(6), r.GetInt64(7), r.GetInt64(8));

    public Task<int> EkleAsync(SubeKaydetIstegi s) => db.DegerAsync<int>("""
        INSERT INTO sube (ad, il, ilce, acik_adres, telefon) VALUES (@ad, @il, @ilce, @adres, @telefon) RETURNING sube_id
        """, Parametreler(s));

    public async Task<bool> GuncelleAsync(int id, SubeKaydetIstegi s) => await db.CalistirAsync("""
        UPDATE sube SET ad = @ad, il = @il, ilce = @ilce, acik_adres = @adres, telefon = @telefon WHERE sube_id = @id
        """, [.. Parametreler(s), ("id", id)]) > 0;

    public async Task<bool> SilAsync(int id) => await db.CalistirAsync("DELETE FROM sube WHERE sube_id = @id", ("id", id)) > 0;

    private static (string, object?)[] Parametreler(SubeKaydetIstegi s) =>
        [("ad", s.Ad.Trim()), ("il", s.Il.Trim()), ("ilce", s.Ilce.Trim()), ("adres", s.AcikAdres.Trim()), ("telefon", s.Telefon.Trim())];
}

public class PostgresAracRepository(DbBaglantisi db) : IAracRepository
{
    private const string Sutunlar = """
        v.arac_id, v.plaka, v.model_id, v.marka, v.model, v.koltuk_sayisi, v.sinif, v.min_yas, v.min_ehliyet_yili,
        v.yil, v.vites, v.yakit, v.km, v.durum, v.gunluk_fiyat, v.sube_id, v.sube, v.gunluk_km_limiti
        """;

    private static Arac Esle(NpgsqlDataReader r) => new(r.GetInt32(0), r.GetString(1), r.GetInt32(2), r.GetString(3),
        r.GetString(4), r.GetInt16(5), r.GetString(6), r.GetInt16(7), r.GetInt16(8), r.GetInt16(9), r.GetString(10),
        r.GetString(11), r.GetInt32(12), r.GetString(13), r.GetDecimal(14), r.GetInt32(15), r.GetString(16), r.GetInt32(17),
        r.GetInt32(18), r.GetDecimal(19));

    public async Task<SayfaliSonuc<Arac>> ListeleAsync(AracFiltresi f)
    {
        // Şube ve tarihler seçildiyse müsait araçlar veritabanındaki fonksiyondan gelir
        var tarihli = f is { AlisSubeId: not null, Baslangic: not null, Bitis: not null };
        var kaynak = tarihli
            ? "(SELECT *, fn_gun_sayisi(@bas, @bit) AS gun FROM fn_musait_araclar(@alis, @iade, @bas, @bit)) m JOIN v_arac_liste v USING (arac_id)"
            : "(SELECT arac_id, bugunku_indirim AS toplam_indirim, 1 AS gun FROM v_arac_liste) m JOIN v_arac_liste v USING (arac_id)";
        var sira = f.Siralama switch
        {
            "fiyat_azalan" => "v.gunluk_fiyat * m.gun - m.toplam_indirim DESC",
            "populer" => "(SELECT count(*) FROM rezervasyon r WHERE r.arac_id = v.arac_id AND r.durum <> 'IPTAL') DESC",
            _ => "v.gunluk_fiyat * m.gun - m.toplam_indirim",
        };
        const string kosul = """
             WHERE v.durum = 'AKTIF'
               AND (@alis::int IS NULL OR @bas::timestamp IS NOT NULL OR v.sube_id = @alis)
               AND (@siniflar::text[] IS NULL OR v.sinif = ANY (@siniflar))
               AND (@vites::text IS NULL OR v.vites = @vites)
               AND (@yakitlar::text[] IS NULL OR v.yakit = ANY (@yakitlar))
               AND (@max::numeric IS NULL OR v.gunluk_fiyat * m.gun - m.toplam_indirim <= @max * m.gun)
            """;
        (string, object?)[] p =
        [
            ("alis", f.AlisSubeId), ("iade", f.IadeSubeId ?? f.AlisSubeId), ("bas", tarihli ? f.Baslangic : null), ("bit", f.Bitis),
            ("siniflar", f.Siniflar is { Count: > 0 } s ? s.ToArray() : null), ("vites", string.IsNullOrEmpty(f.Vites) ? null : f.Vites),
            ("yakitlar", f.Yakitlar is { Count: > 0 } y ? y.ToArray() : null), ("max", f.MaxFiyat),
            ("atla", (f.Sayfa - 1) * f.SayfaBoyutu), ("al", f.SayfaBoyutu)
        ];
        var toplam = await db.DegerAsync<long>($"SELECT count(*) FROM {kaynak} {kosul}", p);
        var liste = await db.ListeAsync(
            $"SELECT {Sutunlar}, m.gun, m.toplam_indirim FROM {kaynak} {kosul} ORDER BY {sira}, v.arac_id OFFSET @atla LIMIT @al", Esle, p);
        return new(liste, toplam, f.Sayfa, f.SayfaBoyutu);
    }

    public Task<List<Arac>> AraAsync(string? arama, int? subeId, string? durum) => db.ListeAsync($"""
        SELECT {Sutunlar}, 1, v.bugunku_indirim FROM v_arac_liste v
        WHERE concat_ws(' ', v.plaka, replace(v.plaka, ' ', ''), v.marka, v.model, v.sinif) ILIKE '%' || @q || '%'
          AND (@sube::int IS NULL OR v.sube_id = @sube)
          AND (@durum::text IS NULL OR v.durum = @durum)
        ORDER BY v.plaka
        """, Esle, ("q", arama?.Trim() ?? ""), ("sube", subeId), ("durum", string.IsNullOrEmpty(durum) ? null : durum));

    public Task<Arac?> GetirAsync(int id, DateTime? baslangic, DateTime? bitis) => baslangic < bitis
        ? db.TekAsync($"""
            SELECT {Sutunlar}, fn_gun_sayisi(@bas, @bit), fn_toplam_indirim(v.arac_id, @bas, @bit) FROM v_arac_liste v WHERE v.arac_id = @id
            """, Esle, ("id", id), ("bas", baslangic), ("bit", bitis))
        : db.TekAsync($"SELECT {Sutunlar}, 1, v.bugunku_indirim FROM v_arac_liste v WHERE v.arac_id = @id", Esle, ("id", id));

    public async Task<List<UygunTarih>> EnUygunGunlerAsync(UygunGunFiltresi f)
    {
        // Varsayılan sıralama: müsait araçlarda ortalama indirim oranı en yüksek olan tarihler önce
        const string oran = "round(sum(toplam_indirim) / sum(liste), 4) DESC", enUcuz = "min(liste - toplam_indirim)";
        var fiyatOnce = f.Siralama == "fiyat";
        var tarihSirasi = fiyatOnce ? $"{enUcuz}, {oran}" : $"{oran}, {enUcuz}";
        var aracSirasi = fiyatOnce ? "liste - toplam_indirim" : "round(toplam_indirim / liste, 4) DESC, liste - toplam_indirim";

        var satirlar = await db.ListeAsync($"""
            WITH s AS (          -- her tarih seçeneği ve o tarihlerde müsait her araç
                SELECT u.*, v.gunluk_fiyat * @gun AS liste
                FROM fn_en_uygun_gunler(@alis, @iade, @ilk, @son, @gun) u JOIN v_arac_liste v USING (arac_id)
                WHERE @sinif::text IS NULL OR v.sinif = @sinif
            ), t AS (            -- tarihlerin sırası
                SELECT baslangic, count(*) AS arac_sayisi, count(*) FILTER (WHERE toplam_indirim > 0) AS indirimli,
                       row_number() OVER (ORDER BY {tarihSirasi}, baslangic) AS tarih_no
                FROM s GROUP BY baslangic
            ), a AS (            -- her tarihte araçların sırası
                SELECT *, row_number() OVER (PARTITION BY baslangic ORDER BY {aracSirasi}, arac_id) AS arac_no FROM s
            )
            SELECT {Sutunlar}, @gun, a.toplam_indirim, a.baslangic, a.bitis, t.arac_sayisi, t.indirimli,
                   ARRAY(SELECT i.ad FROM indirim i          -- en kısa kampanya (özel gün) başta
                         WHERE i.baslangic < a.bitis::date AND i.bitis >= a.baslangic::date
                           AND EXISTS (SELECT 1 FROM indirim_arac ia JOIN s USING (arac_id)
                                       WHERE ia.indirim_id = i.indirim_id AND s.baslangic = a.baslangic)
                         ORDER BY i.bitis - i.baslangic, i.ad)
            FROM t JOIN a USING (baslangic) JOIN v_arac_liste v ON v.arac_id = a.arac_id
            WHERE t.tarih_no <= 12 AND a.arac_no <= 3
            ORDER BY t.tarih_no, a.arac_no
            """,
            r => (Arac: Esle(r), Baslangic: r.GetDateTime(20), Bitis: r.GetDateTime(21), AracSayisi: r.GetInt64(22),
                  Indirimli: r.GetInt64(23), Kampanyalar: r.GetFieldValue<string[]>(24)),
            ("alis", f.AlisSubeId), ("iade", f.IadeSubeId ?? f.AlisSubeId), ("ilk", f.Ilk), ("son", f.Son), ("gun", f.Gun),
            ("sinif", string.IsNullOrEmpty(f.Sinif) ? null : f.Sinif));

        // Aynı tarihin araç satırları tek seçenekte toplanır, sıra korunur
        return [.. satirlar.GroupBy(x => x.Baslangic).Select(g => new UygunTarih(g.Key, g.First().Bitis, g.First().AracSayisi,
            g.First().Indirimli, g.First().Kampanyalar, [.. g.Select(x => x.Arac)]))];
    }

    public Task<int> EkleAsync(AracKaydetIstegi a) => db.DegerAsync<int>("""
        INSERT INTO arac (plaka, yil, vites, yakit, km, durum, gunluk_fiyat, model_id, sube_id)
        VALUES (@plaka, @yil, @vites, @yakit, @km, @durum, @fiyat, @model, @sube) RETURNING arac_id
        """, Parametreler(a));

    public async Task<bool> GuncelleAsync(int id, AracKaydetIstegi a) => await db.CalistirAsync("""
        UPDATE arac SET plaka = @plaka, yil = @yil, vites = @vites, yakit = @yakit, km = @km, durum = @durum,
               gunluk_fiyat = @fiyat, model_id = @model, sube_id = @sube
        WHERE arac_id = @id
        """, [.. Parametreler(a), ("id", id)]) > 0;

    public async Task<bool> SilAsync(int id) => await db.CalistirAsync("DELETE FROM arac WHERE arac_id = @id", ("id", id)) > 0;

    private static (string, object?)[] Parametreler(AracKaydetIstegi a) =>
        [("plaka", PlakaDuzelt(a.Plaka)), ("yil", a.Yil), ("vites", a.Vites), ("yakit", a.Yakit), ("km", a.Km),
         ("durum", a.Durum), ("fiyat", a.GunlukFiyat), ("model", a.ModelId), ("sube", a.SubeId)];

    /// <summary>"06abc123" yazımını "06 ABC 123" biçimine getirir.</summary>
    private static string PlakaDuzelt(string plaka)
    {
        var p = new string(plaka.Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();
        var harfSonu = 2;
        while (harfSonu < p.Length && char.IsLetter(p[harfSonu])) harfSonu++;
        return $"{p[..2]} {p[2..harfSonu]} {p[harfSonu..]}";
    }
}

public class PostgresTanimRepository(DbBaglantisi db) : ITanimRepository
{
    public Task<List<Secenek>> MarkalarAsync() => db.ListeAsync("SELECT marka_id, ad FROM marka ORDER BY ad",
        r => new Secenek(r.GetInt32(0), r.GetString(1)));

    public Task<List<AracModeli>> ModellerAsync() => db.ListeAsync("""
        SELECT m.model_id, mr.ad, m.ad, m.koltuk_sayisi, s.ad
        FROM model m JOIN marka mr USING (marka_id) JOIN arac_sinifi s USING (sinif_id)
        ORDER BY mr.ad, m.ad
        """, r => new AracModeli(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetInt16(3), r.GetString(4)));

    public Task<List<AracSinifi>> SiniflarAsync() => db.ListeAsync(
        "SELECT sinif_id, ad, min_yas, min_ehliyet_yili FROM arac_sinifi ORDER BY min_yas, ad",
        r => new AracSinifi(r.GetInt32(0), r.GetString(1), r.GetInt16(2), r.GetInt16(3)));

    public Task<List<EkHizmet>> EkHizmetlerAsync() => db.ListeAsync(
        "SELECT hizmet_id, ad, gunluk_fiyat, ek_km FROM ek_hizmet ORDER BY ek_km, ad",
        r => new EkHizmet(r.GetInt32(0), r.GetString(1), r.GetDecimal(2), r.GetInt32(3)));

    public Task MarkaEkleAsync(string ad) => db.CalistirAsync("INSERT INTO marka (ad) VALUES (@ad)", ("ad", ad.Trim()));

    public async Task<bool> MarkaSilAsync(int id) => await db.CalistirAsync("DELETE FROM marka WHERE marka_id = @id", ("id", id)) > 0;

    public Task ModelEkleAsync(ModelKaydetIstegi m) => db.CalistirAsync(
        "INSERT INTO model (ad, koltuk_sayisi, marka_id, sinif_id) VALUES (@ad, @koltuk, @marka, @sinif)",
        ("ad", m.Ad.Trim()), ("koltuk", m.KoltukSayisi), ("marka", m.MarkaId), ("sinif", m.SinifId));

    public async Task<bool> ModelSilAsync(int id) => await db.CalistirAsync("DELETE FROM model WHERE model_id = @id", ("id", id)) > 0;

    public async Task<bool> SinifGuncelleAsync(int id, SinifKaydetIstegi s) => await db.CalistirAsync(
        "UPDATE arac_sinifi SET min_yas = @yas, min_ehliyet_yili = @ehliyet WHERE sinif_id = @id",
        ("yas", s.MinYas), ("ehliyet", s.MinEhliyetYili), ("id", id)) > 0;

    public Task EkHizmetEkleAsync(EkHizmetKaydetIstegi e) => db.CalistirAsync(
        "INSERT INTO ek_hizmet (ad, gunluk_fiyat, ek_km) VALUES (@ad, @fiyat, @km)",
        ("ad", e.Ad.Trim()), ("fiyat", e.GunlukFiyat), ("km", e.EkKm));

    public async Task<bool> EkHizmetGuncelleAsync(int id, EkHizmetKaydetIstegi e) => await db.CalistirAsync(
        "UPDATE ek_hizmet SET ad = @ad, gunluk_fiyat = @fiyat, ek_km = @km WHERE hizmet_id = @id",
        ("ad", e.Ad.Trim()), ("fiyat", e.GunlukFiyat), ("km", e.EkKm), ("id", id)) > 0;

    public async Task<bool> EkHizmetSilAsync(int id) => await db.CalistirAsync("DELETE FROM ek_hizmet WHERE hizmet_id = @id", ("id", id)) > 0;
}

public class PostgresKampanyaRepository(DbBaglantisi db) : IKampanyaRepository
{
    public Task<List<Kampanya>> AraAsync(string? arama) => db.ListeAsync("""
        SELECT i.indirim_id, i.ad, i.baslangic, i.bitis, count(ia.arac_id)
        FROM indirim i LEFT JOIN indirim_arac ia USING (indirim_id)
        WHERE i.ad ILIKE '%' || @q || '%'
        GROUP BY i.indirim_id ORDER BY i.baslangic DESC
        """, r => new Kampanya(r.GetInt32(0), r.GetString(1), r.GetFieldValue<DateOnly>(2), r.GetFieldValue<DateOnly>(3), r.GetInt64(4)),
        ("q", arama?.Trim() ?? ""));

    public async Task<KampanyaDetayi?> GetirAsync(int id)
    {
        var araclar = await AraclarAsync(id);
        return await db.TekAsync("SELECT indirim_id, ad, baslangic, bitis FROM indirim WHERE indirim_id = @id",
            r => new KampanyaDetayi(r.GetInt32(0), r.GetString(1), r.GetFieldValue<DateOnly>(2), r.GetFieldValue<DateOnly>(3), araclar), ("id", id));
    }

    public Task<List<KampanyaAraci>> AraclarAsync(int? kampanyaId) => db.ListeAsync("""
        SELECT v.arac_id, v.plaka, v.marka || ' ' || v.model, v.gunluk_fiyat, ia.tutar
        FROM v_arac_liste v LEFT JOIN indirim_arac ia ON ia.arac_id = v.arac_id AND ia.indirim_id = @id::int
        WHERE v.durum <> 'PASIF' OR ia.tutar IS NOT NULL
        ORDER BY v.plaka
        """, r => new KampanyaAraci(r.GetInt32(0), r.GetString(1), r.GetString(2), r.GetDecimal(3), r.Bos<decimal?>(4)), ("id", kampanyaId));

    public Task KaydetAsync(int? id, KampanyaKaydetIstegi k) => db.IslemAsync(async calistir =>
    {
        if (id is null)
            id = (int)(await calistir("INSERT INTO indirim (ad, baslangic, bitis) VALUES (@ad, @bas, @bit) RETURNING indirim_id",
                [("ad", k.Ad.Trim()), ("bas", k.Baslangic), ("bit", k.Bitis)]))!;
        else
        {
            await calistir("DELETE FROM indirim_arac WHERE indirim_id = @id", [("id", id)]);
            await calistir("UPDATE indirim SET ad = @ad, baslangic = @bas, bitis = @bit WHERE indirim_id = @id",
                [("ad", k.Ad.Trim()), ("bas", k.Baslangic), ("bit", k.Bitis), ("id", id)]);
        }
        foreach (var a in k.Araclar)
            await calistir("INSERT INTO indirim_arac (indirim_id, arac_id, tutar) VALUES (@id, @arac, @tutar)",
                [("id", id), ("arac", a.AracId), ("tutar", a.Tutar)]);
    });

    public async Task<bool> SilAsync(int id) => await db.CalistirAsync("DELETE FROM indirim WHERE indirim_id = @id", ("id", id)) > 0;
}

public class PostgresRezervasyonRepository(DbBaglantisi db) : IRezervasyonRepository
{
    private const string Sorgu = """
        SELECT d.rezervasyon_id, d.musteri_id, d.musteri, d.telefon, d.plaka, d.arac, v.sinif, d.baslangic, d.bitis, d.gun,
               d.alis_sube_id, d.alis_sube, d.iade_sube_id, d.iade_sube, d.gunluk_fiyat, d.toplam_indirim, d.toplam_tutar, d.durum,
               d.teslim_zamani, d.teslim_km, d.iade_zamani, d.iade_km, d.hasar_notu, d.ek_hizmetler, d.km_hakki
        FROM v_rezervasyon_detay d JOIN v_arac_liste v USING (arac_id)
        """;

    private static Rezervasyon Esle(NpgsqlDataReader r) => new(r.GetInt32(0), r.GetInt32(1), r.GetString(2), r.GetString(3),
        r.GetString(4), r.GetString(5), r.GetString(6), r.GetDateTime(7), r.GetDateTime(8), r.GetInt32(9), r.GetInt32(10),
        r.GetString(11), r.GetInt32(12), r.GetString(13), r.GetDecimal(14), r.GetDecimal(15), r.GetDecimal(16), r.GetString(17),
        r.Bos<DateTime?>(18), r.Bos<int?>(19), r.Bos<DateTime?>(20), r.Bos<int?>(21), r.Bos<string>(22), r.Bos<string>(23), r.GetInt32(24));

    public Task<List<Rezervasyon>> MusteriyeGoreListeleAsync(int musteriId)
        => db.ListeAsync(Sorgu + " WHERE d.musteri_id = @id ORDER BY d.baslangic DESC", Esle, ("id", musteriId));

    public Task<List<Rezervasyon>> AraAsync(string? arama, string? durum, int? subeId) => db.ListeAsync(Sorgu + """
         WHERE concat_ws(' ', d.rezervasyon_id, d.musteri, d.plaka, d.arac) ILIKE '%' || @q || '%'
           AND (@durum::text IS NULL OR d.durum = @durum)
           AND (@sube::int IS NULL OR d.alis_sube_id = @sube OR d.iade_sube_id = @sube)
         ORDER BY d.baslangic DESC
        """, Esle, ("q", arama?.Trim() ?? ""), ("durum", string.IsNullOrEmpty(durum) ? null : durum), ("sube", subeId));

    public Task<Rezervasyon?> GetirAsync(int id) => db.TekAsync(Sorgu + " WHERE d.rezervasyon_id = @id", Esle, ("id", id));

    public Task<int> OlusturAsync(int musteriId, RezervasyonOlusturIstegi r) => db.DegerAsync<int>(
        "CALL sp_rezervasyon_yap(@musteri, @arac, @alis, @iade, @bas, @bit, @hizmetler, NULL::int)",
        ("musteri", musteriId), ("arac", r.AracId), ("alis", r.AlisSubeId), ("iade", r.IadeSubeId),
        ("bas", r.Baslangic), ("bit", r.Bitis), ("hizmetler", r.EkHizmetIdleri.ToArray()));

    public Task TahsilEtAsync(int id) => db.CalistirAsync("CALL sp_kira_tahsil_et(@id)", ("id", id));

    public Task TeslimEtAsync(int id, int personelId)
        => db.CalistirAsync("CALL sp_arac_teslim_et(@id, @personel)", ("id", id), ("personel", personelId));

    public Task GeriAlAsync(int id, int personelId, int km, string? hasarNotu)
        => db.CalistirAsync("CALL sp_arac_geri_al(@id, @personel, @km, @hasar::text)",
            ("id", id), ("personel", personelId), ("km", km), ("hasar", hasarNotu));

    public Task IptalEtAsync(int id, int? musteriId)
        => db.CalistirAsync("CALL sp_rezervasyon_iptal(@id, @musteri::int)", ("id", id), ("musteri", musteriId));
}

public class PostgresYonetimRepository(DbBaglantisi db) : IYonetimRepository
{
    public async Task<YonetimOzeti> OzetGetirAsync()
    {
        var aylar = await db.ListeAsync("SELECT ay, net_gelir, odeme_sayisi FROM v_aylik_gelir ORDER BY ay DESC LIMIT 12",
            r => new AylikGelir(r.GetFieldValue<DateOnly>(0), r.GetDecimal(1), r.GetInt64(2)));
        var subeler = await db.ListeAsync("SELECT * FROM v_sube_ozet ORDER BY ad", PostgresSubeRepository.Esle);
        return (await db.TekAsync("""
            SELECT (SELECT count(*) FROM arac WHERE durum <> 'PASIF'),
                   (SELECT count(*) FROM kiralama WHERE iade_zamani IS NULL),
                   (SELECT count(*) FROM rezervasyon r WHERE r.durum = 'ONAYLANDI' AND r.baslangic::date = CURRENT_DATE
                       AND NOT EXISTS (SELECT 1 FROM kiralama k WHERE k.rezervasyon_id = r.rezervasyon_id)),
                   coalesce((SELECT net_gelir FROM v_aylik_gelir WHERE ay = date_trunc('month', CURRENT_DATE)), 0)
            """, r => new YonetimOzeti(r.GetInt64(0), r.GetInt64(1), r.GetInt64(2), r.GetDecimal(3), aylar, subeler)))!;
    }
}
