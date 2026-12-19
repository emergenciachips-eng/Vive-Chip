export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const PHONE_RE = /^[+0-9 ()-]{6,24}$/;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export interface ProfileInput {
  full_name: string; blood_type: string | null; allergies: string | null; chronic_conditions: string | null; medications: string | null; insurance: string | null;
}
export interface ContactInput { position: 1 | 2 | 3; full_name: string; relationship: string | null; phone: string }
export type ParsedForm =
  | { ok: true; profile: ProfileInput; contacts: ContactInput[]; deletePositions: number[] }
  | { ok: false; errors: string[] };

const clean = (v: FormDataEntryValue | null) => String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

/** Valida la ficha completa en el servidor (nunca se confía en el formulario del navegador). */
export function parseProfileForm(fd: FormData): ParsedForm {
  const errors: string[] = [];
  const text = (key: string, label: string, max: number, required = false): string | null => {
    const v = clean(fd.get(key));
    if (!v) { if (required) errors.push(`${label}: es obligatorio.`); return null; }
    if (v.length > max) errors.push(`${label}: máximo ${max} caracteres.`);
    return v;
  };
  const full_name = text("full_name", "Nombre completo", 120, true) ?? "";
  const blood = clean(fd.get("blood_type"));
  if (blood && !(BLOOD_TYPES as readonly string[]).includes(blood)) errors.push("Tipo de sangre no válido.");
  const profile: ProfileInput = {
    full_name, blood_type: blood || null,
    allergies: text("allergies", "Alergias", 600), chronic_conditions: text("chronic_conditions", "Enfermedades crónicas", 600),
    medications: text("medications", "Medicamentos", 600), insurance: text("insurance", "Seguro médico", 300),
  };

  const contacts: ContactInput[] = []; const deletePositions: number[] = [];
  for (const n of [1, 2, 3] as const) {
    const name = clean(fd.get(`c${n}_name`)), rel = clean(fd.get(`c${n}_relationship`)), phone = clean(fd.get(`c${n}_phone`));
    if (!name && !rel && !phone) { deletePositions.push(n); continue; }          // bloque vacío = quitar contacto
    if (!name) errors.push(`Contacto ${n}: falta el nombre.`);
    else if (name.length > 100) errors.push(`Contacto ${n}: nombre demasiado largo.`);
    if (rel.length > 60) errors.push(`Contacto ${n}: parentesco demasiado largo.`);
    if (!PHONE_RE.test(phone)) errors.push(`Contacto ${n}: teléfono no válido (solo números, +, espacios, paréntesis y guiones; 6-24 caracteres).`);
    contacts.push({ position: n, full_name: name, relationship: rel || null, phone });
  }
  return errors.length ? { ok: false, errors } : { ok: true, profile, contacts, deletePositions };
}

/** Detecta el tipo REAL de la imagen por sus primeros bytes (no por el nombre ni el MIME que declare el navegador). */
export function sniffImage(b: Uint8Array): { ext: "jpg" | "png" | "webp"; mime: string } | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.length > 12 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return { ext: "png", mime: "image/png" };
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}
