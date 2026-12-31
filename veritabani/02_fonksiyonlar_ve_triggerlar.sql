-- Adım 3.2 ve 3.3: türetilen veriler (fonksiyon) ve genel kısıtlar (trigger)
SET client_encoding = 'UTF8';

-- ---------- Fonksiyonlar ----------

-- Başlayan her 24 saat bir gün sayılır
CREATE OR REPLACE FUNCTION fn_gun_sayisi(p_baslangic TIMESTAMP, p_bitis TIMESTAMP) RETURNS INT
LANGUAGE sql IMMUTABLE AS $$
    SELECT ceil(extract(epoch FROM p_bitis - p_baslangic) / 86400)::INT;
$$;

-- Aracın verilen gün geçerli indirimi, yoksa 0
CREATE OR REPLACE FUNCTION fn_indirim_tutari(p_arac_id INT, p_gun DATE) RETURNS NUMERIC
LANGUAGE sql STABLE AS $$
    SELECT coalesce(max(ia.tutar), 0)
    FROM indirim_arac ia JOIN indirim i USING (indirim_id)
    WHERE ia.arac_id = p_arac_id AND p_gun BETWEEN i.baslangic AND i.bitis;
$$;

-- Kiralamanın kampanyaya denk gelen her günü kendi indirimini alır (kural 11).
-- Kampanya başına: günlük tutar x kiralama ile kampanyanın ortak gün sayısı
CREATE OR REPLACE FUNCTION fn_toplam_indirim(p_arac_id INT, p_baslangic TIMESTAMP, p_bitis TIMESTAMP) RETURNS NUMERIC
LANGUAGE sql STABLE AS $$
    SELECT coalesce(sum(ia.tutar * (least(i.bitis, k.son) - greatest(i.baslangic, k.ilk) + 1)), 0)
    FROM (SELECT p_baslangic::DATE AS ilk, p_baslangic::DATE + fn_gun_sayisi(p_baslangic, p_bitis) - 1 AS son) k
    JOIN indirim i ON i.baslangic <= k.son AND i.bitis >= k.ilk
    JOIN indirim_arac ia ON ia.indirim_id = i.indirim_id AND ia.arac_id = p_arac_id;
$$;

-- toplamTutar = günlükFiyat x gün - toplamİndirim + ek hizmetler
CREATE OR REPLACE FUNCTION fn_rezervasyon_tutari(p_rezervasyon_id INT) RETURNS NUMERIC
LANGUAGE sql STABLE AS $$
    SELECT fn_gun_sayisi(r.baslangic, r.bitis) *
           (r.gunluk_fiyat +
            coalesce((SELECT sum(h.adet * h.gunluk_fiyat)
                      FROM rezervasyon_ek_hizmet h
                      WHERE h.rezervasyon_id = r.rezervasyon_id), 0)) - r.toplam_indirim
    FROM rezervasyon r WHERE r.rezervasyon_id = p_rezervasyon_id;
$$;

-- kmHakkı = gün x (günlük km sınırı + ek kilometre hizmetleri) (kural 16)
CREATE OR REPLACE FUNCTION fn_km_hakki(p_rezervasyon_id INT) RETURNS INT
LANGUAGE sql STABLE AS $$
    SELECT (fn_gun_sayisi(r.baslangic, r.bitis) *
            (r.gunluk_km_limiti +
             coalesce((SELECT sum(h.adet * h.ek_km)
                       FROM rezervasyon_ek_hizmet h
                       WHERE h.rezervasyon_id = r.rezervasyon_id), 0)))::INT
    FROM rezervasyon r WHERE r.rezervasyon_id = p_rezervasyon_id;
$$;

-- Aracın verilen anda bulunacağı şube: önceki son rezervasyonun iade şubesi, yoksa şu anki şubesi
CREATE OR REPLACE FUNCTION fn_arac_subesi(p_arac_id INT, p_an TIMESTAMP, p_haric_rezervasyon INT DEFAULT NULL) RETURNS INT
LANGUAGE sql STABLE AS $$
    SELECT coalesce(
        (SELECT r.iade_sube_id FROM rezervasyon r
         WHERE r.arac_id = p_arac_id AND r.durum IN ('BEKLIYOR', 'ONAYLANDI')
           AND r.bitis <= p_an AND r.rezervasyon_id IS DISTINCT FROM p_haric_rezervasyon
         ORDER BY r.bitis DESC LIMIT 1),
        (SELECT a.sube_id FROM arac a WHERE a.arac_id = p_arac_id));
$$;

-- Seçilen şube ve tarihlerde kiralanabilecek araçlar
CREATE OR REPLACE FUNCTION fn_musait_araclar(p_alis_sube INT, p_iade_sube INT, p_baslangic TIMESTAMP, p_bitis TIMESTAMP)
RETURNS TABLE (arac_id INT, toplam_indirim NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT a.arac_id, fn_toplam_indirim(a.arac_id, p_baslangic, p_bitis)
    FROM arac a
    WHERE a.durum = 'AKTIF'
      AND NOT EXISTS (SELECT 1 FROM rezervasyon r
                      WHERE r.arac_id = a.arac_id AND r.durum <> 'IPTAL'
                        AND tsrange(r.baslangic, r.bitis) && tsrange(p_baslangic, p_bitis))
      AND fn_arac_subesi(a.arac_id, p_baslangic) = p_alis_sube
      -- Sonraki rezervasyon varsa araç onun alış şubesine bırakılmalı
      AND coalesce((SELECT r.alis_sube_id FROM rezervasyon r
                    WHERE r.arac_id = a.arac_id AND r.durum IN ('BEKLIYOR', 'ONAYLANDI')
                      AND r.baslangic >= p_bitis
                    ORDER BY r.baslangic LIMIT 1), p_iade_sube) = p_iade_sube;
$$;

-- "En uygun günü bul": verilen aralıkta p_gun günlük her tarih seçeneği için müsait araçlar ve indirimleri.
-- Araç en erken p_ilk günü alınır, en geç p_son günü bırakılır.
CREATE OR REPLACE FUNCTION fn_en_uygun_gunler(p_alis_sube INT, p_iade_sube INT, p_ilk DATE, p_son DATE, p_gun INT)
RETURNS TABLE (baslangic TIMESTAMP, bitis TIMESTAMP, arac_id INT, toplam_indirim NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT t.bas, t.bas + make_interval(days => p_gun), m.arac_id, m.toplam_indirim
    FROM (SELECT p_ilk + g + TIME '10:00' AS bas FROM generate_series(0, p_son - p_ilk - p_gun) g) t
    CROSS JOIN LATERAL fn_musait_araclar(p_alis_sube, p_iade_sube, t.bas, t.bas + make_interval(days => p_gun)) m
    WHERE t.bas > LOCALTIMESTAMP;
$$;

-- ---------- Trigger 1: rezervasyon kontrolü ve fiyatın kopyalanması ----------
CREATE OR REPLACE FUNCTION tf_rezervasyon_kontrol() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_arac    arac%ROWTYPE;
    v_sinif   arac_sinifi%ROWTYPE;
    v_musteri musteri%ROWTYPE;
    v_sonraki INT;
BEGIN
    SELECT * INTO v_arac FROM arac WHERE arac_id = NEW.arac_id;
    SELECT * INTO v_musteri FROM musteri WHERE musteri_id = NEW.musteri_id;
    SELECT s.* INTO v_sinif FROM arac_sinifi s JOIN model m USING (sinif_id) WHERE m.model_id = v_arac.model_id;
    IF v_arac.arac_id IS NULL OR v_musteri.musteri_id IS NULL THEN
        RETURN NEW;                                             -- yabancı anahtar hatası verecek
    END IF;

    IF v_arac.durum <> 'AKTIF' THEN                             -- kural 5
        RAISE EXCEPTION 'Bu araç şu anda kiralanamaz (durumu: %).', v_arac.durum;
    END IF;
    IF v_musteri.dogum_tarihi + make_interval(years => v_sinif.min_yas) > NEW.baslangic THEN          -- kural 1
        RAISE EXCEPTION '% sınıfı için alış tarihinde en az % yaşında olmalısınız.', v_sinif.ad, v_sinif.min_yas;
    END IF;
    IF v_musteri.ehliyet_tarihi + make_interval(years => v_sinif.min_ehliyet_yili) > NEW.baslangic THEN -- kural 2
        RAISE EXCEPTION '% sınıfı için ehliyetiniz alış tarihinde en az % yıllık olmalı.', v_sinif.ad, v_sinif.min_ehliyet_yili;
    END IF;

    IF fn_arac_subesi(NEW.arac_id, NEW.baslangic, NEW.rezervasyon_id) <> NEW.alis_sube_id THEN        -- kural 14
        RAISE EXCEPTION 'Araç alış tarihinde seçilen şubede olmayacak.';
    END IF;
    SELECT r.alis_sube_id INTO v_sonraki FROM rezervasyon r
    WHERE r.arac_id = NEW.arac_id AND r.durum IN ('BEKLIYOR', 'ONAYLANDI')
      AND r.baslangic >= NEW.bitis AND r.rezervasyon_id IS DISTINCT FROM NEW.rezervasyon_id
    ORDER BY r.baslangic LIMIT 1;
    IF v_sonraki <> NEW.iade_sube_id THEN
        RAISE EXCEPTION 'Aracın sonraki rezervasyonu nedeniyle bu şubeye bırakılamaz.';
    END IF;

    IF TG_OP = 'INSERT' OR NEW.arac_id <> OLD.arac_id THEN      -- fiyat istemciden değil araçtan alınır
        NEW.gunluk_fiyat := v_arac.gunluk_fiyat;
    END IF;
    IF TG_OP = 'INSERT' OR (NEW.arac_id, NEW.baslangic, NEW.bitis) <> (OLD.arac_id, OLD.baslangic, OLD.bitis) THEN
        NEW.toplam_indirim := fn_toplam_indirim(NEW.arac_id, NEW.baslangic, NEW.bitis);
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_rezervasyon_kontrol
BEFORE INSERT OR UPDATE OF baslangic, bitis, musteri_id, arac_id, alis_sube_id, iade_sube_id ON rezervasyon
FOR EACH ROW EXECUTE FUNCTION tf_rezervasyon_kontrol();

-- ---------- Trigger 2: rezervasyon durum geçişleri ----------
CREATE OR REPLACE FUNCTION tf_rezervasyon_durum() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.durum = OLD.durum THEN
        RETURN NEW;
    END IF;
    IF OLD.durum IN ('IPTAL', 'TAMAMLANDI') THEN
        RAISE EXCEPTION 'Rezervasyon kapanmış, durumu değiştirilemez.';
    END IF;
    IF NEW.durum = 'IPTAL' AND EXISTS (SELECT 1 FROM kiralama k WHERE k.rezervasyon_id = NEW.rezervasyon_id) THEN
        RAISE EXCEPTION 'Araç teslim edildiği için rezervasyon iptal edilemez.';
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_rezervasyon_durum
BEFORE UPDATE OF durum ON rezervasyon
FOR EACH ROW EXECUTE FUNCTION tf_rezervasyon_durum();

-- ---------- Trigger 3: teslim ve iade kontrolü ----------
CREATE OR REPLACE FUNCTION tf_kiralama_kontrol() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_rez rezervasyon%ROWTYPE;
BEGIN
    SELECT * INTO v_rez FROM rezervasyon WHERE rezervasyon_id = NEW.rezervasyon_id;
    IF TG_OP = 'INSERT' THEN
        IF v_rez.durum <> 'ONAYLANDI' THEN                      -- kural 7
            RAISE EXCEPTION 'Yalnızca onaylanmış rezervasyonun aracı teslim edilebilir (durum: %).', v_rez.durum;
        END IF;
        IF NEW.teslim_zamani::DATE < v_rez.baslangic::DATE THEN
            RAISE EXCEPTION 'Araç rezervasyonun başlangıç gününden önce teslim edilemez.';
        END IF;
        IF EXISTS (SELECT 1 FROM kiralama k JOIN rezervasyon r USING (rezervasyon_id)
                   WHERE r.arac_id = v_rez.arac_id AND k.iade_zamani IS NULL) THEN
            RAISE EXCEPTION 'Araç önceki müşteriden henüz geri alınmadı.';
        END IF;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM personel p                     -- kural 6
                   WHERE p.personel_id = NEW.teslim_eden_personel_id AND p.sube_id = v_rez.alis_sube_id)
       AND (TG_OP = 'INSERT' OR NEW.teslim_eden_personel_id <> OLD.teslim_eden_personel_id) THEN
        RAISE EXCEPTION 'Aracı yalnızca alış şubesinde çalışan personel teslim edebilir.';
    END IF;
    IF NEW.teslim_alan_personel_id IS NOT NULL                  -- kural 13
       AND (TG_OP = 'INSERT' OR NEW.teslim_alan_personel_id IS DISTINCT FROM OLD.teslim_alan_personel_id)
       AND NOT EXISTS (SELECT 1 FROM personel p
                       WHERE p.personel_id = NEW.teslim_alan_personel_id AND p.sube_id = v_rez.iade_sube_id) THEN
        RAISE EXCEPTION 'Aracı yalnızca iade şubesinde çalışan personel geri alabilir.';
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_kiralama_kontrol
BEFORE INSERT OR UPDATE ON kiralama
FOR EACH ROW EXECUTE FUNCTION tf_kiralama_kontrol();

-- ---------- Trigger 4: araç geri alınınca km, şube ve rezervasyon durumu güncellenir ----------
CREATE OR REPLACE FUNCTION tf_kiralama_iade() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    UPDATE arac a SET km = NEW.iade_km, sube_id = r.iade_sube_id
    FROM rezervasyon r
    WHERE r.rezervasyon_id = NEW.rezervasyon_id AND a.arac_id = r.arac_id;
    UPDATE rezervasyon SET durum = 'TAMAMLANDI' WHERE rezervasyon_id = NEW.rezervasyon_id;
    RETURN NULL;
END $$;

CREATE OR REPLACE TRIGGER trg_kiralama_iade
AFTER UPDATE OF iade_zamani ON kiralama
FOR EACH ROW WHEN (OLD.iade_zamani IS NULL AND NEW.iade_zamani IS NOT NULL)
EXECUTE FUNCTION tf_kiralama_iade();

-- ---------- Trigger 5: kira bedeli tamamlanınca rezervasyon onaylanır ----------
CREATE OR REPLACE FUNCTION tf_odeme_onay() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    UPDATE rezervasyon r SET durum = 'ONAYLANDI'
    WHERE r.rezervasyon_id = NEW.rezervasyon_id AND r.durum = 'BEKLIYOR'
      AND (SELECT sum(o.tutar) FROM odeme o
           WHERE o.rezervasyon_id = r.rezervasyon_id AND o.tur = 'KIRA' AND o.durum = 'BASARILI')
          >= fn_rezervasyon_tutari(r.rezervasyon_id);
    RETURN NULL;
END $$;

CREATE OR REPLACE TRIGGER trg_odeme_onay
AFTER INSERT OR UPDATE OF durum ON odeme
FOR EACH ROW WHEN (NEW.tur = 'KIRA' AND NEW.durum = 'BASARILI')
EXECUTE FUNCTION tf_odeme_onay();

-- ---------- Trigger 6: indirim tutarı ve tarih çakışması ----------
CREATE OR REPLACE FUNCTION tf_indirim_arac_kontrol() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
    v_arac    arac%ROWTYPE;
    v_indirim indirim%ROWTYPE;
BEGIN
    -- Satır kilidi, aynı araca eş zamanlı iki indirim eklenmesini önler
    SELECT * INTO v_arac FROM arac WHERE arac_id = NEW.arac_id FOR UPDATE;
    SELECT * INTO v_indirim FROM indirim WHERE indirim_id = NEW.indirim_id;
    IF NEW.tutar >= v_arac.gunluk_fiyat THEN                    -- kural 8
        RAISE EXCEPTION '% plakalı araçta indirim, günlük fiyattan (% TL) küçük olmalı.', v_arac.plaka, v_arac.gunluk_fiyat;
    END IF;
    IF EXISTS (SELECT 1 FROM indirim_arac ia JOIN indirim i USING (indirim_id)   -- kural 10
               WHERE ia.arac_id = NEW.arac_id AND ia.indirim_id <> NEW.indirim_id
                 AND daterange(i.baslangic, i.bitis, '[]') && daterange(v_indirim.baslangic, v_indirim.bitis, '[]')) THEN
        RAISE EXCEPTION '% plakalı araçta bu tarihlerde başka bir indirim var.', v_arac.plaka;
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_indirim_arac_kontrol
BEFORE INSERT OR UPDATE ON indirim_arac
FOR EACH ROW EXECUTE FUNCTION tf_indirim_arac_kontrol();

-- Kampanyanın tarihi değişirse aynı kontrol araç satırlarında yeniden çalışır
CREATE OR REPLACE FUNCTION tf_indirim_tarih() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    UPDATE indirim_arac SET tutar = tutar WHERE indirim_id = NEW.indirim_id;
    RETURN NULL;
END $$;

CREATE OR REPLACE TRIGGER trg_indirim_tarih
AFTER UPDATE OF baslangic, bitis ON indirim
FOR EACH ROW EXECUTE FUNCTION tf_indirim_tarih();

-- ---------- Trigger 7: fiyat, süren indirimin altına düşürülemez (kural 8) ----------
CREATE OR REPLACE FUNCTION tf_arac_fiyat() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM indirim_arac ia JOIN indirim i USING (indirim_id)
               WHERE ia.arac_id = NEW.arac_id AND i.bitis >= CURRENT_DATE AND ia.tutar >= NEW.gunluk_fiyat) THEN
        RAISE EXCEPTION 'Günlük fiyat, aracın geçerli indirim tutarından büyük olmalı.';
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER trg_arac_fiyat
BEFORE UPDATE OF gunluk_fiyat ON arac
FOR EACH ROW EXECUTE FUNCTION tf_arac_fiyat();
