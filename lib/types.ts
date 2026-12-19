export const DEVICE_ID_RE = /^[A-Z]{2,6}-[A-Z0-9]{3,16}$/;

export interface Contact { full_name: string; relationship: string | null; phone: string }
export interface PublicProfile {
  full_name: string; photo_url: string | null; blood_type: string | null; allergies: string | null;
  chronic_conditions: string | null; medications: string | null; insurance: string | null;
}
// Lo que devuelve la función SQL public_device(): null = no existe
export type PublicDevice = { is_active: false } | { is_active: true; profile: PublicProfile; contacts: Contact[] };
