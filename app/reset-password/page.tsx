import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ResetForm from "@/components/ResetForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nueva contraseña · Vive Chip", robots: { index: false } };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=callback");     // sin el enlace del correo no hay sesión de recuperación
  return <ResetForm />;
}
