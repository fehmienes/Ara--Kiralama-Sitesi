-- Daha önce kurulmuş veritabanını son sürüme getirir. Kayıtlar korunur, birden çok kez çalıştırılabilir.
-- Yeni kurulumda gerekmez, kurulum.sql son sürümü kurar.
-- psql -U postgres -d arac_kiralama -f guncelleme.sql
\encoding UTF8
\set ON_ERROR_STOP on
BEGIN;

-- 1) Günlük kilometre sınırı
CREATE OR REPLACE FUNCTION fn_gunluk_km_limiti() RETURNS INT LANGUAGE sql IMMUTABLE AS 'SELECT 500';

ALTER TABLE rezervasyon ADD COLUMN IF NOT EXISTS gunluk_km_limiti INT NOT NULL DEFAULT fn_gunluk_km_limiti()
    CONSTRAINT ck_rezervasyon_km CHECK (gunluk_km_limiti > 0);
ALTER TABLE ek_hizmet ADD COLUMN IF NOT EXISTS ek_km INT NOT NULL DEFAULT 0
    CONSTRAINT ck_ek_hizmet_km CHECK (ek_km >= 0);
ALTER TABLE rezervasyon_ek_hizmet ADD COLUMN IF NOT EXISTS ek_km INT NOT NULL DEFAULT 0
    CONSTRAINT ck_reh_km CHECK (ek_km >= 0);

INSERT INTO ek_hizmet (ad, gunluk_fiyat, ek_km) VALUES
('Ek 100 km', 150, 100), ('Ek 250 km', 300, 250)
ON CONFLICT (ad) DO NOTHING;

-- 2) Gün bazlı indirim: günlük tutar yerine toplam tutulur, eski rezervasyonların tutarı değişmez
DROP VIEW IF EXISTS v_rezervasyon_detay;
DROP FUNCTION IF EXISTS fn_musait_araclar(INT, INT, TIMESTAMP, TIMESTAMP);
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'rezervasyon' AND column_name = 'gunluk_indirim') THEN
        ALTER TABLE rezervasyon DROP CONSTRAINT ck_rezervasyon_fiyat;
        ALTER TABLE rezervasyon RENAME COLUMN gunluk_indirim TO toplam_indirim;
        UPDATE rezervasyon SET toplam_indirim = toplam_indirim * fn_gun_sayisi(baslangic, bitis);
        ALTER TABLE rezervasyon ADD CONSTRAINT ck_rezervasyon_fiyat CHECK (toplam_indirim >= 0 AND toplam_indirim <
            gunluk_fiyat * ceil(extract(epoch FROM bitis - baslangic) / 86400));
    END IF;
END $$;
ALTER TABLE indirim DROP CONSTRAINT ck_indirim_tarih;
ALTER TABLE indirim ADD CONSTRAINT ck_indirim_tarih CHECK (bitis >= baslangic);

\ir 02_fonksiyonlar_ve_triggerlar.sql
\ir 03_prosedurler.sql
\ir 05_gorunumler.sql
\ir 07_guvenlik.sql
\ir 08_ozel_gunler.sql

COMMIT;
\echo Guncelleme tamamlandi.
