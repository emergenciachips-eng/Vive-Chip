const DEFAULT_CC = process.env.NEXT_PUBLIC_DEFAULT_COUNTRY_CODE ?? "58";

/** Normaliza un teléfono a formato internacional (+58412…). Acepta "0412…", "412…", "+58 412…", "0058…". */
export function toE164(phone: string, cc: string = DEFAULT_CC): string | null {
  const hasPlus = phone.trim().startsWith("+");
  const d = phone.replace(/\D/g, "");
  if (d.length < 6) return null;
  if (hasPlus) return "+" + d;
  if (d.startsWith("00")) return "+" + d.slice(2);
  if (d.startsWith("0")) return "+" + cc + d.slice(1);
  return d.length <= 10 ? "+" + cc + d : "+" + d;
}

export const telHref = (phone: string) => `tel:${toE164(phone) ?? phone.replace(/[^\d+]/g, "")}`;
export const mapsUrl = (lat: number, lng: number) => `https://maps.google.com/?q=${lat},${lng}`;

export function waHref(phone: string, text?: string): string {
  const e = toE164(phone);
  const base = `https://wa.me/${e ? e.slice(1) : ""}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function alertMessage(name: string, loc?: { lat: number; lng: number }): string {
  const who = name ? `${name}` : "una persona";
  return loc
    ? `🚨 EMERGENCIA (Vive Chip)\nEstoy con ${who} y necesita ayuda médica urgente.\n📍 Ubicación exacta: ${mapsUrl(loc.lat, loc.lng)}`
    : `🚨 EMERGENCIA (Vive Chip)\nEstoy con ${who} y necesita ayuda médica urgente. Por favor, llámame.`;
}
