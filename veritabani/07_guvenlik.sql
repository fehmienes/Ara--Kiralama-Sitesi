-- Adım 6: veritabanı rolleri. Uygulama süper kullanıcı ile değil, sınırlı yetkili rolle bağlanır.
SET client_encoding = 'UTF8';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'arac_uygulama') THEN
        CREATE ROLE arac_uygulama LOGIN PASSWORD 'gelistirme_sifresi';   -- gerçek kullanımda değiştirin
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'arac_rapor') THEN
        CREATE ROLE arac_rapor NOLOGIN;
    END IF;
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE EXECUTE ON ALL ROUTINES IN SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO arac_uygulama, arac_rapor;

-- Uygulama: veri işlemleri yapar, tablo yapısını değiştiremez
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO arac_uygulama;
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA public TO arac_uygulama;

-- Kiralama ve ödeme kayıtları silinemez, rezervasyon silinmez iptal edilir
REVOKE DELETE ON kiralama, odeme, rezervasyon FROM arac_uygulama;

-- Rapor: yalnızca kişisel veri içermeyen görünümleri okur
GRANT SELECT ON v_aylik_gelir, v_sube_ozet TO arac_rapor;
