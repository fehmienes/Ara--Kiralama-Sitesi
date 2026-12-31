-- Özel gün kampanyaları: her birinin sıradaki tarihi, araçların günlük fiyatının %15'i kadar indirimle
SET client_encoding = 'UTF8';

INSERT INTO indirim (ad, baslangic, bitis)
SELECT o.ad, t.ilk, t.ilk + o.ek_gun
FROM (VALUES ('Yılbaşı İndirimi',            12, 31, 1),
             ('23 Nisan İndirimi',            4, 23, 0),
             ('Cumhuriyet Bayramı İndirimi', 10, 29, 0),
             ('Öğretmenler Günü İndirimi',   11, 24, 0)) o (ad, ay, gun, ek_gun)
CROSS JOIN LATERAL (
    SELECT min(d) AS ilk
    FROM (SELECT make_date(extract(year FROM CURRENT_DATE)::INT + y, o.ay, o.gun) AS d FROM generate_series(0, 1) y) a
    WHERE d + o.ek_gun >= CURRENT_DATE) t
WHERE NOT EXISTS (SELECT 1 FROM indirim i WHERE i.ad = o.ad);

-- Aynı tarihte başka kampanyası olan araç atlanır (kural 10)
INSERT INTO indirim_arac (indirim_id, arac_id, tutar)
SELECT i.indirim_id, a.arac_id, a.gunluk_fiyat * 0.15
FROM indirim i CROSS JOIN arac a
WHERE i.ad IN ('Yılbaşı İndirimi', '23 Nisan İndirimi', 'Cumhuriyet Bayramı İndirimi', 'Öğretmenler Günü İndirimi')
  AND a.durum <> 'PASIF'
  AND NOT EXISTS (SELECT 1 FROM indirim_arac x WHERE x.indirim_id = i.indirim_id)
  AND NOT EXISTS (SELECT 1 FROM indirim_arac x JOIN indirim d USING (indirim_id)
                  WHERE x.arac_id = a.arac_id AND d.baslangic <= i.bitis AND d.bitis >= i.baslangic);
