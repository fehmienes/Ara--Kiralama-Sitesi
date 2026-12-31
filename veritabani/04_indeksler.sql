-- Adım 4.3: ikincil indeksler
-- PRIMARY KEY, UNIQUE ve EXCLUDE kısıtları kendi indekslerini zaten oluşturur.
SET client_encoding = 'UTF8';

CREATE INDEX ix_arac_model           ON arac (model_id);
CREATE INDEX ix_arac_sube_durum      ON arac (sube_id, durum);
CREATE INDEX ix_rezervasyon_musteri  ON rezervasyon (musteri_id);
CREATE INDEX ix_rezervasyon_baslangic ON rezervasyon (baslangic);
CREATE INDEX ix_odeme_rezervasyon    ON odeme (rezervasyon_id);
CREATE INDEX ix_odeme_zaman          ON odeme (zaman);
CREATE INDEX ix_indirim_arac_arac    ON indirim_arac (arac_id);
