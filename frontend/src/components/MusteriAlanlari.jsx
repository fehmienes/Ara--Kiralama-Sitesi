/** Kayıt, profil ve yönetim formlarında ortak kullanılan müşteri bilgileri. */
export const BOS_MUSTERI = { ad: '', soyad: '', eposta: '', telefon: '', dogumTarihi: '', ehliyetNo: '', ehliyetTarihi: '' };

export default function MusteriAlanlari({ form, degistir }) {
  const alan = (ad, etiket, ek) => (
    <label className="alan">{etiket}
      <input className="girdi" name={ad} value={form[ad]} onChange={degistir} required {...ek} />
    </label>
  );
  return (
    <>
      <div className="iki-sutun">
        {alan('ad', 'Ad', { autoComplete: 'given-name', maxLength: 50 })}
        {alan('soyad', 'Soyad', { autoComplete: 'family-name', maxLength: 50 })}
      </div>
      {alan('eposta', 'E-posta', { type: 'email', autoComplete: 'email' })}
      <div className="iki-sutun">
        {alan('telefon', 'Telefon', { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
        {alan('dogumTarihi', 'Doğum Tarihi', { type: 'date' })}
        {alan('ehliyetNo', 'Ehliyet No', { maxLength: 20 })}
        {alan('ehliyetTarihi', 'Ehliyet Tarihi', { type: 'date' })}
      </div>
    </>
  );
}
