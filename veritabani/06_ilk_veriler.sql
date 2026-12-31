-- İlk verilerin yüklenmesi. Kişiler, plakalar ve telefonlar örnektir.
-- Tarihler CURRENT_DATE'e göre hesaplanır, böylece kurulum hangi gün yapılırsa yapılsın veriler güncel kalır.
-- Tüm örnek hesapların şifresi: Deneme123!
SET client_encoding = 'UTF8';
BEGIN;

INSERT INTO sube (ad, il, ilce, acik_adres, telefon) VALUES
('Kızılay',       'Ankara',   'Çankaya',  'Örnek Cad. No: 1',       '0312 000 00 01'),
('Esenboğa',      'Ankara',   'Akyurt',   'Havalimanı Gelen Yolcu', '0312 000 00 02'),
('Konya Merkez',  'Konya',    'Selçuklu', 'Örnek Bulvarı No: 42',   '0332 000 00 03'),
('Kadıköy',       'İstanbul', 'Kadıköy',  'Örnek Sok. No: 34',      '0216 000 00 04');

INSERT INTO personel (ad, soyad, eposta, sifre_hash, telefon, rol, sube_id) VALUES
('Deniz', 'Yönetici', 'yonetici@ornek.com', '$2b$11$JMl8drxMFzKs0gOHRgPtZ.rSwKk5fzHSd6/CqUGWLPqVYdnaMJoHa', '0500 000 00 01', 'YONETICI', 1),
('Can',   'Aydın',    'kizilay@ornek.com',  '$2b$11$mYKU.iFBZL/y4zCHDLnKIOs5tDBKg1oIoJfSLMWdCNYyLqQG9aJ6y', '0500 000 00 02', 'PERSONEL', 1),
('Elif',  'Şahin',    'esenboga@ornek.com', '$2b$11$CpGymPhRwasgenpXhtjTZuemVy1XGNzZ0lnp5E9/wrvSIvBmv10Lu', '0500 000 00 03', 'PERSONEL', 2),
('Mert',  'Koç',      'konya@ornek.com',    '$2b$11$SqY2HgVeGqX.DezGDzg5Jefao.Hzjm7AFY7OJP9CzmPO8d4EgrsRG', '0500 000 00 04', 'PERSONEL', 3),
('Selin', 'Arslan',   'kadikoy@ornek.com',  '$2b$11$zSzSDnI/hbpsF2uR7IJGRu8X2jCg0.BxNkgAwLByZreEUlAEn8D8.', '0500 000 00 05', 'PERSONEL', 4);

INSERT INTO marka (ad) VALUES ('Renault'), ('Fiat'), ('Toyota'), ('Hyundai'), ('Volkswagen'), ('BMW');

INSERT INTO arac_sinifi (ad, min_yas, min_ehliyet_yili) VALUES
('Ekonomik', 21, 1), ('Orta', 23, 2), ('SUV', 25, 3), ('Lüks', 27, 5);

INSERT INTO model (ad, koltuk_sayisi, marka_id, sinif_id) VALUES
('Clio', 5, 1, 1), ('Megane', 5, 1, 2), ('Egea', 5, 2, 1), ('Corolla', 5, 3, 2),
('Tucson', 5, 4, 3), ('i20', 5, 4, 1), ('Tiguan', 5, 5, 3), ('520i', 5, 6, 4);

INSERT INTO arac (plaka, yil, vites, yakit, km, durum, gunluk_fiyat, model_id, sube_id) VALUES
('06 ABC 001', 2024, 'MANUEL',   'BENZIN', 18500, 'AKTIF',   1500, 1, 1),
('06 ABC 002', 2023, 'OTOMATIK', 'BENZIN', 34200, 'AKTIF',   1700, 1, 2),
('06 ABC 003', 2024, 'OTOMATIK', 'DIZEL',  22100, 'AKTIF',   2200, 2, 1),
('06 ABC 004', 2022, 'MANUEL',   'DIZEL',  61000, 'AKTIF',   1300, 3, 1),
('06 ABC 005', 2023, 'MANUEL',   'BENZIN', 41800, 'BAKIMDA', 1350, 3, 2),
('06 ABC 006', 2025, 'OTOMATIK', 'HIBRIT',  9400, 'AKTIF',   2500, 4, 1),
('06 ABC 007', 2024, 'OTOMATIK', 'DIZEL',  27300, 'AKTIF',   3200, 5, 1),
('42 ABC 008', 2023, 'OTOMATIK', 'HIBRIT', 38700, 'AKTIF',   2400, 4, 3),
('42 ABC 009', 2024, 'MANUEL',   'BENZIN', 15600, 'AKTIF',   1450, 6, 3),
('34 ABC 010', 2024, 'OTOMATIK', 'BENZIN', 20900, 'AKTIF',   1600, 6, 4),
('34 ABC 011', 2025, 'OTOMATIK', 'DIZEL',  12200, 'AKTIF',   3800, 7, 4),
('34 ABC 012', 2025, 'OTOMATIK', 'BENZIN',  8100, 'AKTIF',   6500, 8, 4);

INSERT INTO ek_hizmet (ad, gunluk_fiyat, ek_km) VALUES
('Bebek koltuğu', 100, 0), ('Navigasyon', 60, 0), ('Ek sürücü', 150, 0), ('Kış lastiği', 120, 0),
('Ek 100 km', 150, 100), ('Ek 250 km', 300, 250);

INSERT INTO indirim (ad, baslangic, bitis) VALUES
('Kış Kampanyası',   CURRENT_DATE - 10,  CURRENT_DATE + 45),
('Sonbahar Fırsatı', CURRENT_DATE - 100, CURRENT_DATE - 40);

INSERT INTO indirim_arac (indirim_id, arac_id, tutar) VALUES
(1, 1, 250), (1, 6, 400), (1, 7, 600), (1, 11, 500), (2, 3, 300), (2, 8, 350);

INSERT INTO musteri (ad, soyad, eposta, sifre_hash, telefon, dogum_tarihi, ehliyet_no, ehliyet_tarihi) VALUES
('Ayşe',   'Yılmaz', 'ayse@ornek.com',   '$2b$11$t.SbCzFCgIugKSpDNeTKFO//i.xE4r7DdIHWZWzoYaG0ciLGUWNDe', '0500 000 01 01', '1995-04-12', 'ORN100001', '2015-06-01'),
('Mehmet', 'Kaya',   'mehmet@ornek.com', '$2b$11$1842kQjz6GUnIR8TbSOYHuFh8kCD2w00JhGe0zw9DiF14PIzCea2K', '0500 000 01 02', '1988-09-30', 'ORN100002', '2008-02-15'),
('Zeynep', 'Demir',  'zeynep@ornek.com', '$2b$11$J48i3/vQVrIOJF6FlknWNO38OcO3.OeR89SD6oDHLXFzrCirqAdkS', '0500 000 01 03', '1999-01-20', 'ORN100003', '2019-07-10'),
-- Yaş kuralını denemek için: yalnızca Ekonomik sınıfı kiralayabilir
('Emre',   'Çelik',  'emre@ornek.com',   '$2b$11$uT1wtQicSlIVxtiVv3UTYu8p7rh8QO/bJldJO97msEr6KvSIq2Nqy', '0500 000 01 04', (CURRENT_DATE - INTERVAL '21 years 6 months')::DATE,
                                                                     'ORN100004', (CURRENT_DATE - INTERVAL '2 years')::DATE);

-- Geçmiş ve güncel rezervasyonları ekleyen geçici yardımcı
CREATE FUNCTION pg_temp.ornek(p_musteri INT, p_arac INT, p_alis INT, p_iade INT, p_gun INT, p_sure INT,
                              p_hizmet INT[], p_asama TEXT, p_km INT DEFAULT 0, p_hasar TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_id  INT;
    v_bas TIMESTAMP := CURRENT_DATE + p_gun + TIME '10:00';
BEGIN
    INSERT INTO rezervasyon (musteri_id, arac_id, alis_sube_id, iade_sube_id, baslangic, bitis, gunluk_fiyat, olusturma_zamani)
    VALUES (p_musteri, p_arac, p_alis, p_iade, v_bas, v_bas + make_interval(days => p_sure), 0,
            least(v_bas - INTERVAL '3 days', LOCALTIMESTAMP)) RETURNING rezervasyon_id INTO v_id;
    INSERT INTO rezervasyon_ek_hizmet (rezervasyon_id, hizmet_id, gunluk_fiyat, ek_km)
    SELECT v_id, hizmet_id, gunluk_fiyat, ek_km FROM ek_hizmet WHERE hizmet_id = ANY (p_hizmet);
    IF p_asama = 'BEKLIYOR' THEN RETURN; END IF;
    IF p_asama = 'IPTAL' THEN CALL sp_rezervasyon_iptal(v_id); RETURN; END IF;

    INSERT INTO odeme (rezervasyon_id, tur, tutar, durum, zaman)
    VALUES (v_id, 'KIRA', fn_rezervasyon_tutari(v_id), 'BASARILI', least(v_bas - INTERVAL '2 days', LOCALTIMESTAMP));
    IF p_asama = 'ONAYLANDI' THEN RETURN; END IF;

    INSERT INTO kiralama (rezervasyon_id, teslim_zamani, teslim_km, teslim_eden_personel_id)
    SELECT v_id, v_bas, a.km, (SELECT min(personel_id) FROM personel WHERE sube_id = p_alis AND rol = 'PERSONEL')
    FROM arac a WHERE a.arac_id = p_arac;
    IF p_asama = 'TESLIM' THEN RETURN; END IF;

    UPDATE kiralama SET iade_zamani = v_bas + make_interval(days => p_sure), iade_km = teslim_km + p_km, hasar_notu = p_hasar,
        teslim_alan_personel_id = (SELECT min(personel_id) FROM personel WHERE sube_id = p_iade AND rol = 'PERSONEL')
    WHERE rezervasyon_id = v_id;
END $$;

--                 müşteri araç alış iade gün süre ek hizmet     aşama         km    hasar
SELECT pg_temp.ornek(1,  3,   1,  1, -75, 4, ARRAY[1,2],      'TAMAMLANDI',  620);
SELECT pg_temp.ornek(2,  8,   3,  3, -60, 3, '{}'::INT[],     'TAMAMLANDI',  410);
SELECT pg_temp.ornek(2,  7,   1,  2, -45, 5, ARRAY[3],        'TAMAMLANDI', 1250, 'Sağ arka kapıda çizik');
SELECT pg_temp.ornek(3,  1,   1,  1, -38, 2, '{}'::INT[],     'TAMAMLANDI',  180);
SELECT pg_temp.ornek(1, 11,   4,  4, -25, 6, ARRAY[2,3],      'TAMAMLANDI',  980);
SELECT pg_temp.ornek(3,  9,   3,  3, -14, 3, '{}'::INT[],     'TAMAMLANDI',  300);
SELECT pg_temp.ornek(2,  7,   2,  1,  -9, 3, ARRAY[4],        'TAMAMLANDI',  540);
SELECT pg_temp.ornek(1,  6,   1,  1,  -2, 5, ARRAY[1],        'TESLIM');
SELECT pg_temp.ornek(3,  4,   1,  1,   0, 3, '{}'::INT[],     'ONAYLANDI');
SELECT pg_temp.ornek(2, 12,   4,  4,   5, 2, ARRAY[3],        'ONAYLANDI');
SELECT pg_temp.ornek(1,  1,   1,  2,   7, 4, ARRAY[2,4],      'BEKLIYOR');
SELECT pg_temp.ornek(3, 10,   4,  4,   3, 2, '{}'::INT[],     'IPTAL');

COMMIT;
