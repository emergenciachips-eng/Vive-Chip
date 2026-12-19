import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_ID_RE, type PublicDevice } from "@/lib/types";
import ActivationPanel from "@/components/ActivationPanel";
import EmergencyView from "@/components/EmergencyView";
import LoadError from "@/components/LoadError";

// Datos médicos: jamás se cachean ni se indexan.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Emergencia médica · Vive Chip",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ activated?: string }> };

export default async function DevicePage({ params, searchParams }: Props) {
  const { id: raw } = await params;
  const { activated } = await searchParams;
  const id = decodeURIComponent(raw).trim().toUpperCase();
  if (!DEVICE_ID_RE.test(id)) notFound();

  const supabase = await createClient();

  // Una sola consulta (función SQL con permisos controlados): existe? activo? ficha + contactos.
  const { data, error } = await supabase.rpc("public_device", { p_id: id });
  if (error) return <LoadError id={id} />;   // HTML de respaldo desde el servidor: nunca una pantalla en blanco
  const device = data as PublicDevice | null;
  if (!device) notFound();

  // CHIP ACTIVO → vista pública de emergencia (alto contraste + GPS)
  if (device.is_active) {
    return <EmergencyView id={id} profile={device.profile} contacts={device.contacts} justActivated={activated === "1"} />;
  }

  // CHIP SIN ACTIVAR → formulario de activación (crear cuenta / iniciar sesión / vincular)
  const { data: { user } } = await supabase.auth.getUser();
  return <ActivationPanel id={id} userEmail={user?.email ?? null} />;
}
