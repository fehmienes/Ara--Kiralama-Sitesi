-- Adım 5: kullanıcı görünümleri
SET client_encoding = 'UTF8';

CREATE OR REPLACE VIEW v_arac_liste AS
SELECT a.arac_id, a.plaka, mr.ad AS marka, m.ad AS model, a.model_id, m.koltuk_sayisi,
       s.sinif_id, s.ad AS sinif, s.min_yas, s.min_ehliyet_yili,
       a.yil, a.vites, a.yakit, a.km, a.durum, a.gunluk_fiyat, a.sube_id, sb.ad AS sube,
       fn_indirim_tutari(a.arac_id, CURRENT_DATE) AS bugunku_indirim,
       fn_gunluk_km_limiti() AS gunluk_km_limiti
FROM arac a
JOIN model m USING (model_id)
JOIN marka mr USING (marka_id)
JOIN arac_sinifi s USING (sinif_id)
JOIN sube sb ON sb.sube_id = a.sube_id;

CREATE OR REPLACE VIEW v_rezervasyon_detay AS
SELECT r.rezervasyon_id, r.musteri_id, mu.ad || ' ' || mu.soyad AS musteri, mu.telefon,
       r.arac_id, a.plaka, mr.ad || ' ' || m.ad AS arac,
       r.baslangic, r.bitis, fn_gun_sayisi(r.baslangic, r.bitis) AS gun,
       r.alis_sube_id, sa.ad AS alis_sube, r.iade_sube_id, si.ad AS iade_sube,
       r.gunluk_fiyat, r.toplam_indirim, fn_rezervasyon_tutari(r.rezervasyon_id) AS toplam_tutar,
       r.durum, k.teslim_zamani, k.teslim_km, k.iade_zamani, k.iade_km, k.hasar_notu,
       (SELECT string_agg(e.ad, ', ' ORDER BY e.ad)
        FROM rezervasyon_ek_hizmet h JOIN ek_hizmet e USING (hizmet_id)
        WHERE h.rezervasyon_id = r.rezervasyon_id) AS ek_hizmetler,
       fn_km_hakki(r.rezervasyon_id) AS km_hakki
FROM rezervasyon r
JOIN musteri mu USING (musteri_id)
JOIN arac a USING (arac_id)
JOIN model m USING (model_id)
JOIN marka mr USING (marka_id)
JOIN sube sa ON sa.sube_id = r.alis_sube_id
JOIN sube si ON si.sube_id = r.iade_sube_id
LEFT JOIN kiralama k USING (rezervasyon_id);

-- Şifre bilgisini içermeyen müşteri görünümü
CREATE OR REPLACE VIEW v_musteri AS
SELECT mu.musteri_id, mu.ad, mu.soyad, mu.eposta, mu.telefon, mu.dogum_tarihi, mu.ehliyet_no, mu.ehliyet_tarihi,
       (SELECT count(*) FROM rezervasyon r WHERE r.musteri_id = mu.musteri_id) AS rezervasyon_sayisi
FROM musteri mu;

CREATE OR REPLACE VIEW v_aylik_gelir AS
SELECT date_trunc('month', zaman)::DATE AS ay,
       sum(CASE tur WHEN 'KIRA' THEN tutar WHEN 'IADE' THEN -tutar ELSE 0 END) AS net_gelir,
       count(*) FILTER (WHERE tur = 'KIRA') AS odeme_sayisi
FROM odeme WHERE durum = 'BASARILI'
GROUP BY 1;

CREATE OR REPLACE VIEW v_sube_ozet AS
SELECT s.sube_id, s.ad, s.il, s.ilce, s.acik_adres, s.telefon,
       (SELECT count(*) FROM arac a WHERE a.sube_id = s.sube_id) AS arac_sayisi,
       (SELECT count(*) FROM personel p WHERE p.sube_id = s.sube_id) AS personel_sayisi,
       (SELECT count(*) FROM rezervasyon r WHERE r.alis_sube_id = s.sube_id AND r.durum <> 'IPTAL') AS rezervasyon_sayisi
FROM sube s;
