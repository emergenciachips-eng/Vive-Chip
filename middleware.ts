import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export function middleware(request: NextRequest) { return updateSession(request); }

// La vista pública /p/* se excluye a propósito: no necesita sesión y así carga más rápido.
export const config = { matcher: ["/((?!p/|api/health|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"] };
