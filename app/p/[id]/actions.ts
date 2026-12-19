"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_ID_RE } from "@/lib/types";

export type ActivationState = { status: "idle" | "error" | "check_email"; message?: string };
const fail = (message: string): ActivationState => ({ status: "error", message });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Activa un chip. mode:
 *  - "signup": crea la cuenta y vincula el chip
 *  - "login":  inicia sesión con una cuenta existente y vincula el chip
 *  - "claim":  ya hay sesión iniciada: solo vincula el chip
 * La vinculación real la hace la función SQL claim_device() (atómica: nadie más puede activar el mismo chip).
 */
export async function activateDevice(_prev: ActivationState, formData: FormData): Promise<ActivationState> {
  const id = String(formData.get("id") ?? "").trim().toUpperCase();
  const mode = String(formData.get("mode") ?? "signup");
  if (!DEVICE_ID_RE.test(id)) return fail("Folio no válido.");

  const supabase = await createClient();

  if (mode === "signup" || mode === "login") {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    if (!EMAIL_RE.test(email)) return fail("Escribe un correo electrónico válido.");
    if (password.length < 8 || password.length > 72) return fail("La contraseña debe tener entre 8 y 72 caracteres.");

    if (mode === "signup") {
      const h = await headers();
      const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
      // Si el correo exige confirmación, el enlace del correo devuelve a ESTE chip con la sesión ya iniciada.
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(`/p/${id}`)}` } });
      if (error) return fail(/registered|exists/i.test(error.message) ? "Ese correo ya tiene cuenta. Usa «Ya tengo cuenta»." : "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.");
      // Si el proyecto exige confirmar el correo, aún no hay sesión: hay que confirmar y volver a este enlace.
      if (!data.session) return { status: "check_email", message: "Te enviamos un correo para confirmar tu cuenta. Al confirmarlo volverás a esta página para terminar la activación." };
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return fail("Correo o contraseña incorrectos.");
    }
  } else if (mode !== "claim") {
    return fail("Solicitud no válida.");
  }

  const { data: claimed, error } = await supabase.rpc("claim_device", { p_id: id });
  if (error) return fail("Inicia sesión para activar este chip.");
  if (!claimed) return fail("Este chip ya fue activado.");

  revalidatePath(`/p/${id}`);
  redirect(`/p/${id}?activated=1`);   // redirect() lanza una excepción interna: debe ir fuera de try/catch
}

/**
 * Se llama (sin bloquear) cuando el testigo pulsa «Enviar alerta»: guarda el evento para el dueño del chip
 * y, si hay ALERT_WEBHOOK_URL, avisa a tu automatización. El payload NO lleva datos médicos.
 */
export async function reportEmergency(id: string, lat: number, lng: number, accuracy?: number): Promise<void> {
  if (!DEVICE_ID_RE.test(id) || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
  const supabase = await createClient();
  const { data: logged } = await supabase.rpc("log_emergency_event", { p_id: id, p_lat: lat, p_lng: lng, p_accuracy: accuracy ?? null });
  const hook = process.env.ALERT_WEBHOOK_URL;
  if (logged && hook) {
    try {
      await fetch(hook, {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(4000),
        body: JSON.stringify({ device_id: id, lat, lng, accuracy_m: accuracy ?? null, maps_url: `https://maps.google.com/?q=${lat},${lng}`, at: new Date().toISOString() }),
      });
    } catch { /* un webhook caído nunca debe impedir la alerta por WhatsApp */ }
  }
}
