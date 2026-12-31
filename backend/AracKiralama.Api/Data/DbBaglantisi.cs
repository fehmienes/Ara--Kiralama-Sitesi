using Npgsql;

namespace AracKiralama.Api.Data;

/// <summary>
/// PostgreSQL bağlantısı ve SQL çalıştıran yardımcı metotlar. Bağlantı cümlesi appsettings.json
/// içindeki "ConnectionStrings:Postgres" değerinden okunur.
/// Değerler SQL metnine eklenmez, her zaman parametre olarak gönderilir.
/// </summary>
public class DbBaglantisi
{
    private readonly NpgsqlDataSource _dataSource;

    public DbBaglantisi(IConfiguration config)
    {
        var connStr = config.GetConnectionString("Postgres")
            ?? throw new InvalidOperationException("ConnectionStrings:Postgres ayarı bulunamadı.");
        _dataSource = NpgsqlDataSource.Create(connStr);
    }

    /// <summary>Sorgunun her satırını <paramref name="esle"/> ile nesneye çevirir.</summary>
    public async Task<List<T>> ListeAsync<T>(string sql, Func<NpgsqlDataReader, T> esle, params (string Ad, object? Deger)[] p)
    {
        await using var cmd = Komut(sql, p);
        await using var reader = await cmd.ExecuteReaderAsync();
        var sonuc = new List<T>();
        while (await reader.ReadAsync()) sonuc.Add(esle(reader));
        return sonuc;
    }

    public async Task<T?> TekAsync<T>(string sql, Func<NpgsqlDataReader, T> esle, params (string Ad, object? Deger)[] p) where T : class
        => (await ListeAsync(sql, esle, p)).FirstOrDefault();

    /// <summary>INSERT, UPDATE, DELETE veya CALL çalıştırır, etkilenen satır sayısını döndürür.</summary>
    public async Task<int> CalistirAsync(string sql, params (string Ad, object? Deger)[] p)
    {
        await using var cmd = Komut(sql, p);
        return await cmd.ExecuteNonQueryAsync();
    }

    /// <summary>İlk satırın ilk sütununu döndürür (ör. INSERT ... RETURNING).</summary>
    public async Task<T> DegerAsync<T>(string sql, params (string Ad, object? Deger)[] p)
    {
        await using var cmd = Komut(sql, p);
        return (T)(await cmd.ExecuteScalarAsync())!;
    }

    /// <summary>Birden çok komutu tek transaction içinde çalıştırır. Hata olursa hepsi geri alınır.</summary>
    public async Task IslemAsync(Func<Func<string, (string Ad, object? Deger)[], Task<object?>>, Task> islem)
    {
        await using var conn = await _dataSource.OpenConnectionAsync();
        await using var tx = await conn.BeginTransactionAsync();
        await islem(async (sql, p) =>
        {
            await using var cmd = new NpgsqlCommand(sql, conn, tx);
            ParametreEkle(cmd, p);
            return await cmd.ExecuteScalarAsync();
        });
        await tx.CommitAsync();
    }

    private NpgsqlCommand Komut(string sql, (string, object?)[] p)
    {
        var cmd = _dataSource.CreateCommand(sql);
        ParametreEkle(cmd, p);
        return cmd;
    }

    private static void ParametreEkle(NpgsqlCommand cmd, (string Ad, object? Deger)[] p)
    {
        foreach (var (ad, deger) in p) cmd.Parameters.AddWithValue(ad, deger ?? DBNull.Value);
    }
}

public static class OkuyucuUzantilari
{
    /// <summary>NULL olabilen sütunu okur.</summary>
    public static T? Bos<T>(this NpgsqlDataReader r, int i) => r.IsDBNull(i) ? default : r.GetFieldValue<T>(i);
}
