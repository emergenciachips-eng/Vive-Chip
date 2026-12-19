"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type ForgotState = { status: "idle" | "sent" | "error"; message?: string };

export async function requestReset(_prev: ForgotState, fd: FormData): Promise<ForgotState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { status: "error", message: "Escribe un correo electrónico válido." };
  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/reset-password")}` });
  // Siempre la misma respuesta exista o no el correo: no se revela qué correos tienen cuenta.
  return { status: "sent", message: "Si ese correo tiene cuenta, te enviamos un enlace para crear una contraseña nueva. Revisa también el spam." };
}
