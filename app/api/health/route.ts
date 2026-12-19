import { hasSupabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

/** Comprobación de despliegue: GET /api/health → {"ok":true,"supabaseConfigured":true}. No expone valores. */
export function GET() {
  return Response.json({ ok: true, supabaseConfigured: hasSupabaseEnv() }, { headers: { "Cache-Control": "no-store" } });
}
