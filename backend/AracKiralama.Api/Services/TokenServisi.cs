using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AracKiralama.Api.Models;
using Microsoft.IdentityModel.Tokens;

namespace AracKiralama.Api.Services;

public class JwtAyarlari
{
    public string Anahtar { get; set; } = "";
    public string Yayinci { get; set; } = "AracKiralama";
    public string Hedef { get; set; } = "AracKiralamaWeb";
    public int GecerlilikSaat { get; set; } = 24;
}

public class TokenServisi(JwtAyarlari ayarlar)
{
    public string Olustur(Kullanici k)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, k.Id.ToString()),
            new Claim(ClaimTypes.Email, k.Eposta),
            new Claim(ClaimTypes.Name, $"{k.Ad} {k.Soyad}"),
            new Claim(ClaimTypes.Role, k.Rol),
        };
        if (k.SubeId is { } sube) claims.Add(new Claim("sube", sube.ToString()));
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(ayarlar.Anahtar));
        var token = new JwtSecurityToken(
            issuer: ayarlar.Yayinci,
            audience: ayarlar.Hedef,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(ayarlar.GecerlilikSaat),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

public static class ClaimsUzantilari
{
    public static int KullaniciId(this ClaimsPrincipal user)
        => int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)
                     ?? throw new YetkisizIslemHatasi("Oturum bulunamadı."));

    public static string Rol(this ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.Role)!;

    /// <summary>Personelin şubesi, müşteride null.</summary>
    public static int? SubeId(this ClaimsPrincipal user) => int.TryParse(user.FindFirstValue("sube"), out var id) ? id : null;
}
