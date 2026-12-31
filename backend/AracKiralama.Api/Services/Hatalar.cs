namespace AracKiralama.Api.Services;

/// <summary>İş kuralı ihlali: kullanıcıya 400 olarak döner.</summary>
public class IsKuraliHatasi(string mesaj) : Exception(mesaj);

/// <summary>Kayıt bulunamadı: 404 olarak döner.</summary>
public class BulunamadiHatasi(string mesaj) : Exception(mesaj);

/// <summary>Yetkisiz işlem: 403 olarak döner.</summary>
public class YetkisizIslemHatasi(string mesaj) : Exception(mesaj);
