using System.Text;
using System.Text.Json.Serialization;
using AracKiralama.Api.Data;
using AracKiralama.Api.Data.Repositories;
using AracKiralama.Api.Middleware;
using AracKiralama.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ---------- Ayarlar ----------
var jwt = builder.Configuration.GetSection("Jwt").Get<JwtAyarlari>() ?? new JwtAyarlari();
if (Encoding.UTF8.GetByteCount(jwt.Anahtar) < 32)
    throw new InvalidOperationException("Jwt:Anahtar en az 32 karakter olmalı (appsettings.json).");
builder.Services.AddSingleton(jwt);

// ---------- Veritabanı ----------
builder.Services.AddSingleton<DbBaglantisi>();
builder.Services.AddScoped<IKullaniciRepository, PostgresKullaniciRepository>();
builder.Services.AddScoped<IMusteriRepository, PostgresMusteriRepository>();
builder.Services.AddScoped<IPersonelRepository, PostgresPersonelRepository>();
builder.Services.AddScoped<ISubeRepository, PostgresSubeRepository>();
builder.Services.AddScoped<IAracRepository, PostgresAracRepository>();
builder.Services.AddScoped<ITanimRepository, PostgresTanimRepository>();
builder.Services.AddScoped<IKampanyaRepository, PostgresKampanyaRepository>();
builder.Services.AddScoped<IRezervasyonRepository, PostgresRezervasyonRepository>();
builder.Services.AddScoped<IYonetimRepository, PostgresYonetimRepository>();

// ---------- Servisler ----------
builder.Services.AddSingleton<TokenServisi>();
builder.Services.AddScoped<AuthServisi>();
builder.Services.AddScoped<RezervasyonServisi>();

// ---------- Kimlik doğrulama ----------
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Yayinci,
            ValidateAudience = true,
            ValidAudience = jwt.Hedef,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Anahtar)),
            ClockSkew = TimeSpan.FromMinutes(1),
        };
    });
builder.Services.AddAuthorization();

// ---------- CORS (React geliştirme sunucusu) ----------
var izinliAdresler = builder.Configuration.GetSection("Cors:IzinliAdresler").Get<string[]>()
                     ?? ["http://localhost:5173"];
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(izinliAdresler).AllowAnyHeader().AllowAnyMethod()));

builder.Services
    .AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull);

// Doğrulama hatalarını da { mesaj } biçiminde döndür.
builder.Services.Configure<ApiBehaviorOptions>(o =>
{
    o.InvalidModelStateResponseFactory = ctx =>
    {
        var mesaj = string.Join(" ", ctx.ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));
        return new BadRequestObjectResult(new { mesaj = string.IsNullOrWhiteSpace(mesaj) ? "Geçersiz istek." : mesaj });
    };
});

builder.Services.AddOpenApi();

var app = builder.Build();

app.UseMiddleware<HataYakalamaMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi(); // /openapi/v1.json
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.MapGet("/", () => Results.Ok(new { uygulama = "Araç Kiralama API", durum = "çalışıyor" }));

app.Run();
