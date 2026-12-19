"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_ID_RE } from "@/lib/types";
import { MAX_PHOTO_BYTES, parseProfileForm, sniffImage } from "@/lib/validators";

export type SaveState = { status: "idle" | "ok" | "error"; message?: string };
const fail = (message: string): SaveState => ({ status: "error", message });
const BUCKET = "profile-photos";

/** Ruta del archivo dentro del bucket a partir de la URL pública (solo si está en la carpeta del propio usuario). */
function ownPhotoPath(url: string | null, uid: string): string | null {
  const i = url?.indexOf(`/${BUCKET}/`) ?? -1;
  if (!url || i < 0) return null;
  const path = decodeURIComponent(url.slice(i + BUCKET.length + 2).split("?")[0]);
  return path.startsWith(`${uid}/`) && !path.includes("..") ? path : null;
}

export async function updateProfile(_prev: SaveState, fd: FormData): Promise<SaveState> {
  const id = String(fd.get("id") ?? "").trim().toUpperCase();
  if (!DEVICE_ID_RE.test(id)) return fail("Folio no válido.");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Tu sesión expiró. Inicia sesión de nuevo.");

  const parsed = parseProfileForm(fd);
  if (!parsed.ok) return fail(parsed.errors.join(" "));

  // La ficha debe existir y ser tuya (si no, RLS devuelve vacío).
  const { data: current } = await supabase.from("medical_profiles").select("photo_url").eq("device_id", id).eq("owner_id", user.id).maybeSingle();
  if (!current) return fail("No encontramos esta ficha.");

  // ---- Foto ----
  let photo_url: string | null = current.photo_url;
  let oldToRemove: string | null = null;
  const file = fd.get("photo");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PHOTO_BYTES) return fail("La foto no puede superar los 2 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);                                   // se valida el contenido real, no el nombre
    if (!kind) return fail("La foto debe ser JPG, PNG o WebP.");
    const path = `${user.id}/${id}-${Date.now()}.${kind.ext}`;
    const up = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: kind.mime, cacheControl: "3600", upsert: false });
    if (up.error) return fail("No se pudo subir la foto. Inténtalo de nuevo.");
    oldToRemove = ownPhotoPath(current.photo_url, user.id);
    photo_url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  } else if (fd.get("remove_photo") === "on") {
    oldToRemove = ownPhotoPath(current.photo_url, user.id);
    photo_url = null;
  }

  // ---- Ficha ----
  const { error: pErr } = await supabase.from("medical_profiles").update({ ...parsed.profile, photo_url }).eq("device_id", id).eq("owner_id", user.id);
  if (pErr) return fail("No se pudo guardar la ficha. Revisa los datos e inténtalo de nuevo.");

  // ---- Contactos (hasta 3): los bloques vacíos se eliminan ----
  if (parsed.contacts.length) {
    const { error } = await supabase.from("emergency_contacts").upsert(parsed.contacts.map((c) => ({ ...c, device_id: id })), { onConflict: "device_id,position" });
    if (error) return fail("La ficha se guardó, pero no los contactos. Inténtalo de nuevo.");
  }
  if (parsed.deletePositions.length) {
    const { error } = await supabase.from("emergency_contacts").delete().eq("device_id", id).in("position", parsed.deletePositions);
    if (error) return fail("La ficha se guardó, pero no se pudieron quitar los contactos vacíos.");
  }

  if (oldToRemove) await supabase.storage.from(BUCKET).remove([oldToRemove]);   // limpieza (si falla, no importa)
  revalidatePath(`/dashboard/${id}`); revalidatePath(`/p/${id}`);
  return { status: "ok", message: "Ficha guardada. Ya es visible en tu chip." };
}
