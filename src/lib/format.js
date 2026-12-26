/**
 * Format angka ke format Rupiah Indonesia.
 */
export function formatRupiah(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return 'Hubungi kami';
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

/**
 * Format angka ke ringkasan juta/miliar untuk tampilan kartu ringkas.
 */
export function formatShortRupiah(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return 'Hubungi kami';
  const num = Number(amount);
  if (num >= 1_000_000_000) {
    const val = (num / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
    return `Rp ${val} M`;
  }
  if (num >= 1_000_000) {
    const val = (num / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `Rp ${val} jt`;
  }
  return formatRupiah(num);
}

/**
 * Bangun tautan WhatsApp dengan nomor bersih & pesan terenkode.
 */
export function buildWaUrl(phone, message) {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  const normalized = digits.startsWith('0') ? '62' + digits.slice(1) : digits;
  if (!normalized) return '#';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${text}`;
}

/**
 * Ganti placeholder {mobil}, {varian}, {sales} pada template pesan WA.
 */
export function fillWaTemplate(template, vars = {}) {
  let out = String(template || 'Halo, saya tertarik konsultasi mobil baru.');
  Object.entries(vars).forEach(([k, v]) => {
    out = out.replaceAll(`{${k}}`, v || '');
  });
  return out;
}
