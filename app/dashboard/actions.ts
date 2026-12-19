"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DeleteState = { error?: string };
const BUCKET = "profile-photos";

/** Borra la cuenta y todos los datos del usuario. Exige la contraseña y escribir ELIMINAR. */
export async function deleteAccount(_prev: DeleteState, fd: FormData): Promise<DeleteState> {
  if (String(fd.get("confirm") ?? "").trim() !== "ELIMINAR") return { error: "Escribe ELIMINAR para confirmar." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Tu sesión expiró. Inicia sesión de nuevo." };

  // Reautenticación: un descuido (sesión abierta en un equipo ajeno) no puede borrar la cuenta.
  const { error: authErr } = await supabase.auth.signInWithPassword({ email: user.email, password: String(fd.get("password") ?? "") });
  if (authErr) return { error: "Contraseña incorrecta." };

  // 1) fotos del usuario (carpeta propia)  2) cuenta (fichas y contactos caen en cascada; los chips quedan libres)
  const { data: files } = await supabase.storage.from(BUCKET).list(user.id, { limit: 100 });
  if (files?.length) await supabase.storage.from(BUCKET).remove(files.map((f) => `${user.id}/${f.name}`));
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "No se pudo eliminar la cuenta. Inténtalo de nuevo." };

  await supabase.auth.signOut().catch(() => {});
  redirect("/cuenta-eliminada");
}
