-- psql ile tek seferde kurulum:  psql -U postgres -d arac_kiralama -f kurulum.sql
\encoding UTF8
\set ON_ERROR_STOP on
\ir 01_tablolar.sql
\ir 02_fonksiyonlar_ve_triggerlar.sql
\ir 03_prosedurler.sql
\ir 04_indeksler.sql
\ir 05_gorunumler.sql
\ir 06_ilk_veriler.sql
\ir 07_guvenlik.sql
\ir 08_ozel_gunler.sql
\echo Kurulum tamamlandi.
