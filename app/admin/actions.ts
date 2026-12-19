"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type BatchState = { status: "idle" | "ok" | "error"; message?: string; ids?: string[] };

export async function generateBatch(_prev: BatchState, fd: FormData): Promise<BatchState> {
  const count = Number.parseInt(String(fd.get("count") ?? ""), 10);
  const prefix = String(fd.get("prefix") ?? "ID").trim().toUpperCase();
  const style = String(fd.get("style") ?? "random");
  const label = String(fd.get("label") ?? "").trim().slice(0, 60) || null;
  if (!Number.isInteger(count) || count < 1 || count > 500) return { status: "error", message: "La cantidad debe estar entre 1 y 500." };
  if (!/^[A-Z]{2,6}$/.test(prefix)) return { status: "error", message: "El prefijo debe tener de 2 a 6 letras." };
  if (style !== "random" && style !== "sequential") return { status: "error", message: "Estilo no válido." };

  const supabase = await createClient();
  // La función SQL comprueba que seas admin; aquí no se confía en nada del navegador.
  const { data, error } = await supabase.rpc("admin_generate_batch", { p_count: count, p_prefix: prefix, p_style: style, p_label: label });
  if (error) return { status: "error", message: error.code === "42501" ? "No tienes permisos de administrador." : "No se pudo generar el lote. Inténtalo de nuevo." };
  revalidatePath("/admin");
  const ids = (data as { device_id: string }[]).map((r) => r.device_id);
  return { status: "ok", ids, message: `${ids.length} folios generados.` };
}
