export function sanitizeImeiInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 15);
}

export function isImeiFormatValid(imei: string): boolean {
  return /^\d{15}$/.test(imei);
}

/**
 * Standard Luhn mod-10 checksum verification used on 15-digit IMEI numbers.
 * Passing Luhn only confirms digit consistency — it does NOT verify authenticity
 * or confirm that a device is registered, legal, owned by the seller, or not stolen.
 */
export function passesLuhnCheck(imei: string): boolean {
  if (!isImeiFormatValid(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let digit = Number(imei[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export function maskImei(imei: string): string {
  const clean = sanitizeImeiInput(imei);
  if (clean.length < 6) return 'Not provided';
  return `${clean.slice(0, 4)} •••••• ${clean.slice(-4)}`;
}

/**
 * Uses the standard Android/mobile sms: URI intent to open the default SMS app
 * with recipient 1555 (Communications Authority of Kenya) and the IMEI prefilled.
 * Does NOT send automatically and requires NO SMS permission.
 */
export function buildKenyaCaSmsUri(imei: string): string {
  const clean = sanitizeImeiInput(imei);
  return `sms:1555?body=${encodeURIComponent(clean)}`;
}
