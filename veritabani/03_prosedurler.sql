-- Saklı yordamlar: birden çok tabloyu ilgilendiren işlemler tek çağrıda, tek işlem bütünlüğünde yapılır
SET client_encoding = 'UTF8';

CREATE OR REPLACE PROCEDURE sp_rezervasyon_yap(
    p_musteri_id INT, p_arac_id INT, p_alis_sube_id INT, p_iade_sube_id INT,
    p_baslangic TIMESTAMP, p_bitis TIMESTAMP, p_hizmetler INT[],
    INOUT p_rezervasyon_id INT DEFAULT NULL)
LANGUAGE plpgsql AS $$
BEGIN
    IF p_baslangic < LOCALTIMESTAMP THEN
        RAISE EXCEPTION 'Alış zamanı geçmişte olamaz.';
    END IF;
    -- Fiyat ve indirim trg_rezervasyon_kontrol tarafından doldurulur
    INSERT INTO rezervasyon (musteri_id, arac_id, alis_sube_id, iade_sube_id, baslangic, bitis, gunluk_fiyat)
    VALUES (p_musteri_id, p_arac_id, p_alis_sube_id, p_iade_sube_id, p_baslangic, p_bitis, 0)
    RETURNING rezervasyon_id INTO p_rezervasyon_id;

    INSERT INTO rezervasyon_ek_hizmet (rezervasyon_id, hizmet_id, gunluk_fiyat, ek_km)
    SELECT p_rezervasyon_id, e.hizmet_id, e.gunluk_fiyat, e.ek_km
    FROM ek_hizmet e WHERE e.hizmet_id = ANY (p_hizmetler);
END $$;

-- Kalan kira bedelini tahsil eder, trg_odeme_onay rezervasyonu onaylar
CREATE OR REPLACE PROCEDURE sp_kira_tahsil_et(p_rezervasyon_id INT)
LANGUAGE plpgsql AS $$
DECLARE
    v_durum rezervasyon.durum%TYPE;
    v_kalan NUMERIC;
BEGIN
    SELECT durum INTO v_durum FROM rezervasyon WHERE rezervasyon_id = p_rezervasyon_id FOR UPDATE;
    IF v_durum IS DISTINCT FROM 'BEKLIYOR' THEN
        RAISE EXCEPTION 'Yalnızca bekleyen rezervasyonun ödemesi alınabilir.';
    END IF;
    SELECT fn_rezervasyon_tutari(p_rezervasyon_id) - coalesce(sum(tutar), 0) INTO v_kalan
    FROM odeme WHERE rezervasyon_id = p_rezervasyon_id AND tur = 'KIRA' AND durum = 'BASARILI';
    INSERT INTO odeme (rezervasyon_id, tur, tutar, durum) VALUES (p_rezervasyon_id, 'KIRA', v_kalan, 'BASARILI');
END $$;

-- İptal eder, ödeme alındıysa iade kaydı açar. p_musteri_id verilirse sahiplik kontrol edilir.
CREATE OR REPLACE PROCEDURE sp_rezervasyon_iptal(p_rezervasyon_id INT, p_musteri_id INT DEFAULT NULL)
LANGUAGE plpgsql AS $$
DECLARE
    v_odenen NUMERIC;
BEGIN
    IF p_musteri_id IS NOT NULL AND EXISTS (                    -- kural 15
        SELECT 1 FROM rezervasyon
        WHERE rezervasyon_id = p_rezervasyon_id AND musteri_id = p_musteri_id
          AND baslangic < LOCALTIMESTAMP + INTERVAL '24 hours') THEN
        RAISE EXCEPTION 'Rezervasyon alış zamanından en az 24 saat önce iptal edilebilir.';
    END IF;
    UPDATE rezervasyon SET durum = 'IPTAL'
    WHERE rezervasyon_id = p_rezervasyon_id AND durum <> 'IPTAL'
      AND (p_musteri_id IS NULL OR musteri_id = p_musteri_id);
    IF NOT FOUND THEN
        RAISE EXCEPTION 'İptal edilecek rezervasyon bulunamadı.';
    END IF;
    SELECT coalesce(sum(tutar), 0) INTO v_odenen
    FROM odeme WHERE rezervasyon_id = p_rezervasyon_id AND tur = 'KIRA' AND durum = 'BASARILI';
    IF v_odenen > 0 THEN
        INSERT INTO odeme (rezervasyon_id, tur, tutar, durum) VALUES (p_rezervasyon_id, 'IADE', v_odenen, 'BASARILI');
    END IF;
END $$;

CREATE OR REPLACE PROCEDURE sp_arac_teslim_et(p_rezervasyon_id INT, p_personel_id INT)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO kiralama (rezervasyon_id, teslim_km, teslim_eden_personel_id)
    SELECT r.rezervasyon_id, a.km, p_personel_id
    FROM rezervasyon r JOIN arac a USING (arac_id)
    WHERE r.rezervasyon_id = p_rezervasyon_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Rezervasyon bulunamadı.';
    END IF;
END $$;

CREATE OR REPLACE PROCEDURE sp_arac_geri_al(p_rezervasyon_id INT, p_personel_id INT, p_iade_km INT, p_hasar_notu TEXT DEFAULT NULL)
LANGUAGE plpgsql AS $$
DECLARE
    v_teslim_km INT;
BEGIN
    SELECT teslim_km INTO v_teslim_km FROM kiralama
    WHERE rezervasyon_id = p_rezervasyon_id AND iade_zamani IS NULL FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Geri alınacak kiralama bulunamadı.';
    END IF;
    IF p_iade_km < v_teslim_km THEN
        RAISE EXCEPTION 'İade kilometresi teslim kilometresinden (%) küçük olamaz.', v_teslim_km;
    END IF;
    UPDATE kiralama
    SET iade_zamani = LOCALTIMESTAMP, iade_km = p_iade_km,
        hasar_notu = nullif(trim(p_hasar_notu), ''), teslim_alan_personel_id = p_personel_id
    WHERE rezervasyon_id = p_rezervasyon_id;
END $$;
