"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ResetState = { error?: string };

export async function updatePassword(_prev: ResetState, fd: FormData): Promise<ResetState> {
  const password = String(fd.get("password") ?? ""), confirm = String(fd.get("confirm") ?? "");
  if (password.length < 8 || password.length > 72) return { error: "La contraseña debe tener entre 8 y 72 caracteres." };
  if (password !== confirm) return { error: "Las contraseñas no coinciden." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "El enlace caducó. Solicita uno nuevo." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "No se pudo cambiar la contraseña. Prueba con otra o solicita un enlace nuevo." };
  redirect("/dashboard");
}
