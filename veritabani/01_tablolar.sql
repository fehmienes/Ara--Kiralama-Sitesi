-- Adım 3.1 ve 3.3: temel tablolar, anahtarlar ve bildirimsel kısıtlar
SET client_encoding = 'UTF8';

-- Tarih çakışması kısıtında (EXCLUDE) arac_id karşılaştırması için gerekli
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE sube (
    sube_id    INT GENERATED ALWAYS AS IDENTITY,
    ad         VARCHAR(100) NOT NULL,
    il         VARCHAR(50)  NOT NULL,
    ilce       VARCHAR(50)  NOT NULL,
    acik_adres VARCHAR(300) NOT NULL,
    telefon    VARCHAR(20)  NOT NULL,
    CONSTRAINT pk_sube PRIMARY KEY (sube_id),
    CONSTRAINT uq_sube_ad UNIQUE (ad)
);

CREATE TABLE personel (
    personel_id INT GENERATED ALWAYS AS IDENTITY,
    ad          VARCHAR(50)  NOT NULL,
    soyad       VARCHAR(50)  NOT NULL,
    eposta      VARCHAR(254) NOT NULL,
    sifre_hash  VARCHAR(255) NOT NULL,
    telefon     VARCHAR(20)  NOT NULL,
    rol         VARCHAR(10)  NOT NULL DEFAULT 'PERSONEL',
    sube_id     INT          NOT NULL,
    CONSTRAINT pk_personel PRIMARY KEY (personel_id),
    CONSTRAINT ck_personel_rol CHECK (rol IN ('PERSONEL', 'YONETICI')),
    CONSTRAINT ck_personel_eposta CHECK (eposta LIKE '%_@_%._%'),
    CONSTRAINT fk_personel_sube FOREIGN KEY (sube_id) REFERENCES sube (sube_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);
-- Büyük/küçük harf farkı yeni hesap sayılmasın
CREATE UNIQUE INDEX uq_personel_eposta ON personel (lower(eposta));

CREATE TABLE marka (
    marka_id INT GENERATED ALWAYS AS IDENTITY,
    ad       VARCHAR(50) NOT NULL,
    CONSTRAINT pk_marka PRIMARY KEY (marka_id),
    CONSTRAINT uq_marka_ad UNIQUE (ad)
);

CREATE TABLE arac_sinifi (
    sinif_id        INT GENERATED ALWAYS AS IDENTITY,
    ad              VARCHAR(50) NOT NULL,
    min_yas         SMALLINT    NOT NULL,
    min_ehliyet_yili SMALLINT   NOT NULL,
    CONSTRAINT pk_arac_sinifi PRIMARY KEY (sinif_id),
    CONSTRAINT uq_arac_sinifi_ad UNIQUE (ad),
    CONSTRAINT ck_sinif_min_yas CHECK (min_yas >= 18),
    CONSTRAINT ck_sinif_min_ehliyet CHECK (min_ehliyet_yili >= 0)
);

CREATE TABLE model (
    model_id      INT GENERATED ALWAYS AS IDENTITY,
    ad            VARCHAR(50) NOT NULL,
    koltuk_sayisi SMALLINT    NOT NULL,
    marka_id      INT         NOT NULL,
    sinif_id      INT         NOT NULL,
    CONSTRAINT pk_model PRIMARY KEY (model_id),
    CONSTRAINT uq_model_marka_ad UNIQUE (marka_id, ad),
    CONSTRAINT ck_model_koltuk CHECK (koltuk_sayisi BETWEEN 1 AND 20),
    CONSTRAINT fk_model_marka FOREIGN KEY (marka_id) REFERENCES marka (marka_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_model_sinif FOREIGN KEY (sinif_id) REFERENCES arac_sinifi (sinif_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);

CREATE TABLE arac (
    arac_id      INT GENERATED ALWAYS AS IDENTITY,
    plaka        VARCHAR(15)   NOT NULL,
    yil          SMALLINT      NOT NULL,
    vites        VARCHAR(10)   NOT NULL,
    yakit        VARCHAR(10)   NOT NULL,
    km           INT           NOT NULL DEFAULT 0,
    durum        VARCHAR(10)   NOT NULL DEFAULT 'AKTIF',
    gunluk_fiyat NUMERIC(10,2) NOT NULL,
    model_id     INT           NOT NULL,
    sube_id      INT           NOT NULL,
    CONSTRAINT pk_arac PRIMARY KEY (arac_id),
    CONSTRAINT uq_arac_plaka UNIQUE (plaka),
    CONSTRAINT ck_arac_plaka CHECK (plaka ~ '^(0[1-9]|[1-7][0-9]|8[01]) [A-Z]{1,3} [0-9]{2,5}$'),
    CONSTRAINT ck_arac_yil CHECK (yil BETWEEN 1990 AND 2100),
    CONSTRAINT ck_arac_vites CHECK (vites IN ('MANUEL', 'OTOMATIK')),
    CONSTRAINT ck_arac_yakit CHECK (yakit IN ('BENZIN', 'DIZEL', 'HIBRIT', 'ELEKTRIK')),
    CONSTRAINT ck_arac_km CHECK (km >= 0),
    CONSTRAINT ck_arac_durum CHECK (durum IN ('AKTIF', 'BAKIMDA', 'PASIF')),
    CONSTRAINT ck_arac_fiyat CHECK (gunluk_fiyat > 0),
    CONSTRAINT fk_arac_model FOREIGN KEY (model_id) REFERENCES model (model_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_arac_sube FOREIGN KEY (sube_id) REFERENCES sube (sube_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);

CREATE TABLE indirim (
    indirim_id INT GENERATED ALWAYS AS IDENTITY,
    ad         VARCHAR(100) NOT NULL,
    baslangic  DATE         NOT NULL,
    bitis      DATE         NOT NULL,
    CONSTRAINT pk_indirim PRIMARY KEY (indirim_id),
    CONSTRAINT ck_indirim_tarih CHECK (bitis >= baslangic)                      -- kural 9 (tek günlük kampanya olabilir)
);

CREATE TABLE indirim_arac (
    indirim_id INT           NOT NULL,
    arac_id    INT           NOT NULL,
    tutar      NUMERIC(10,2) NOT NULL,
    CONSTRAINT pk_indirim_arac PRIMARY KEY (indirim_id, arac_id),
    CONSTRAINT ck_indirim_arac_tutar CHECK (tutar > 0),                         -- kural 8
    CONSTRAINT fk_indirim_arac_indirim FOREIGN KEY (indirim_id) REFERENCES indirim (indirim_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_indirim_arac_arac FOREIGN KEY (arac_id) REFERENCES arac (arac_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);

CREATE TABLE musteri (
    musteri_id     INT GENERATED ALWAYS AS IDENTITY,
    ad             VARCHAR(50)  NOT NULL,
    soyad          VARCHAR(50)  NOT NULL,
    eposta         VARCHAR(254) NOT NULL,
    sifre_hash     VARCHAR(255) NOT NULL,
    telefon        VARCHAR(20)  NOT NULL,
    dogum_tarihi   DATE         NOT NULL,
    ehliyet_no     VARCHAR(20)  NOT NULL,
    ehliyet_tarihi DATE         NOT NULL,
    CONSTRAINT pk_musteri PRIMARY KEY (musteri_id),
    CONSTRAINT uq_musteri_ehliyet UNIQUE (ehliyet_no),
    CONSTRAINT ck_musteri_eposta CHECK (eposta LIKE '%_@_%._%'),
    CONSTRAINT ck_musteri_ehliyet_tarihi CHECK (ehliyet_tarihi >= dogum_tarihi + INTERVAL '17 years')
);
CREATE UNIQUE INDEX uq_musteri_eposta ON musteri (lower(eposta));

-- kural 16: günlük kilometre sınırı. Değiştirmek için yalnızca buradaki sayı değiştirilir.
CREATE OR REPLACE FUNCTION fn_gunluk_km_limiti() RETURNS INT LANGUAGE sql IMMUTABLE AS 'SELECT 500';

CREATE TABLE rezervasyon (
    rezervasyon_id   INT GENERATED ALWAYS AS IDENTITY,
    baslangic        TIMESTAMP     NOT NULL,
    bitis            TIMESTAMP     NOT NULL,
    gunluk_fiyat     NUMERIC(10,2) NOT NULL,                    -- rezervasyon anındaki fiyat
    toplam_indirim   NUMERIC(10,2) NOT NULL DEFAULT 0,          -- kampanyalı günlerin indirim toplamı
    gunluk_km_limiti INT           NOT NULL DEFAULT fn_gunluk_km_limiti(),  -- rezervasyon anındaki sınır
    durum            VARCHAR(12)   NOT NULL DEFAULT 'BEKLIYOR',
    olusturma_zamani TIMESTAMP     NOT NULL DEFAULT LOCALTIMESTAMP,
    musteri_id       INT           NOT NULL,
    arac_id          INT           NOT NULL,
    alis_sube_id     INT           NOT NULL,
    iade_sube_id     INT           NOT NULL,
    CONSTRAINT pk_rezervasyon PRIMARY KEY (rezervasyon_id),
    CONSTRAINT ck_rezervasyon_tarih CHECK (bitis > baslangic),                  -- kural 4
    CONSTRAINT ck_rezervasyon_fiyat CHECK (toplam_indirim >= 0 AND toplam_indirim <
        gunluk_fiyat * ceil(extract(epoch FROM bitis - baslangic) / 86400)),
    CONSTRAINT ck_rezervasyon_km CHECK (gunluk_km_limiti > 0),
    CONSTRAINT ck_rezervasyon_durum CHECK (durum IN ('BEKLIYOR', 'ONAYLANDI', 'IPTAL', 'TAMAMLANDI')),
    CONSTRAINT fk_rezervasyon_musteri FOREIGN KEY (musteri_id) REFERENCES musteri (musteri_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_rezervasyon_arac FOREIGN KEY (arac_id) REFERENCES arac (arac_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_rezervasyon_alis_sube FOREIGN KEY (alis_sube_id) REFERENCES sube (sube_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_rezervasyon_iade_sube FOREIGN KEY (iade_sube_id) REFERENCES sube (sube_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    -- kural 3: aynı aracın iptal edilmemiş rezervasyonları çakışamaz
    CONSTRAINT ex_rezervasyon_cakisma EXCLUDE USING gist (
        arac_id WITH =, tsrange(baslangic, bitis) WITH &&
    ) WHERE (durum <> 'IPTAL')
);

CREATE TABLE kiralama (
    rezervasyon_id          INT       NOT NULL,                 -- zayıf varlık: anahtar sahibinden gelir
    teslim_zamani           TIMESTAMP NOT NULL DEFAULT LOCALTIMESTAMP,
    teslim_km               INT       NOT NULL,
    iade_zamani             TIMESTAMP,
    iade_km                 INT,
    hasar_notu              TEXT,
    teslim_eden_personel_id INT       NOT NULL,
    teslim_alan_personel_id INT,
    CONSTRAINT pk_kiralama PRIMARY KEY (rezervasyon_id),
    CONSTRAINT ck_kiralama_teslim_km CHECK (teslim_km >= 0),
    CONSTRAINT ck_kiralama_iade CHECK (iade_zamani >= teslim_zamani AND iade_km >= teslim_km),  -- kural 4
    CONSTRAINT ck_kiralama_iade_tam                                                             -- kural 12
        CHECK (num_nonnulls(iade_zamani, iade_km, teslim_alan_personel_id) IN (0, 3)),
    CONSTRAINT fk_kiralama_rezervasyon FOREIGN KEY (rezervasyon_id) REFERENCES rezervasyon (rezervasyon_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_kiralama_teslim_eden FOREIGN KEY (teslim_eden_personel_id) REFERENCES personel (personel_id)
        ON UPDATE CASCADE ON DELETE NO ACTION,
    CONSTRAINT fk_kiralama_teslim_alan FOREIGN KEY (teslim_alan_personel_id) REFERENCES personel (personel_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);

CREATE TABLE odeme (
    odeme_id       INT GENERATED ALWAYS AS IDENTITY,
    tur            VARCHAR(10)   NOT NULL,
    tutar          NUMERIC(10,2) NOT NULL,
    durum          VARCHAR(10)   NOT NULL DEFAULT 'BEKLIYOR',
    zaman          TIMESTAMP     NOT NULL DEFAULT LOCALTIMESTAMP,
    rezervasyon_id INT           NOT NULL,
    CONSTRAINT pk_odeme PRIMARY KEY (odeme_id),
    CONSTRAINT ck_odeme_tur CHECK (tur IN ('KIRA', 'DEPOZITO', 'IADE')),
    CONSTRAINT ck_odeme_tutar CHECK (tutar > 0),
    CONSTRAINT ck_odeme_durum CHECK (durum IN ('BEKLIYOR', 'BASARILI', 'BASARISIZ')),
    CONSTRAINT fk_odeme_rezervasyon FOREIGN KEY (rezervasyon_id) REFERENCES rezervasyon (rezervasyon_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);

CREATE TABLE ek_hizmet (
    hizmet_id    INT GENERATED ALWAYS AS IDENTITY,
    ad           VARCHAR(100)  NOT NULL,
    gunluk_fiyat NUMERIC(10,2) NOT NULL,
    ek_km        INT           NOT NULL DEFAULT 0,              -- günlük sınıra eklediği km
    CONSTRAINT pk_ek_hizmet PRIMARY KEY (hizmet_id),
    CONSTRAINT uq_ek_hizmet_ad UNIQUE (ad),
    CONSTRAINT ck_ek_hizmet_fiyat CHECK (gunluk_fiyat >= 0),
    CONSTRAINT ck_ek_hizmet_km CHECK (ek_km >= 0)
);

CREATE TABLE rezervasyon_ek_hizmet (
    rezervasyon_id INT           NOT NULL,
    hizmet_id      INT           NOT NULL,
    adet           SMALLINT      NOT NULL DEFAULT 1,
    gunluk_fiyat   NUMERIC(10,2) NOT NULL,                      -- rezervasyon anındaki fiyat
    ek_km          INT           NOT NULL DEFAULT 0,            -- rezervasyon anındaki ek km
    CONSTRAINT pk_rezervasyon_ek_hizmet PRIMARY KEY (rezervasyon_id, hizmet_id),
    CONSTRAINT ck_reh_adet CHECK (adet > 0),
    CONSTRAINT ck_reh_fiyat CHECK (gunluk_fiyat >= 0),
    CONSTRAINT ck_reh_km CHECK (ek_km >= 0),
    CONSTRAINT fk_reh_rezervasyon FOREIGN KEY (rezervasyon_id) REFERENCES rezervasyon (rezervasyon_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_reh_hizmet FOREIGN KEY (hizmet_id) REFERENCES ek_hizmet (hizmet_id)
        ON UPDATE CASCADE ON DELETE NO ACTION
);
