import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_ID_RE } from "@/lib/types";
import { mapsUrl } from "@/lib/whatsapp";
import ProfileForm from "@/components/ProfileForm";
import QrCode from "@/components/QrCode";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Editar ficha · Vive Chip", robots: { index: false } };

export default async function EditDevicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw).trim().toUpperCase();
  if (!DEVICE_ID_RE.test(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/dashboard/${id}`)}`);

  // RLS ya garantiza que solo ves lo tuyo; el filtro por owner_id lo hace explícito.
  const { data: profile } = await supabase.from("medical_profiles")
    .select("full_name, photo_url, blood_type, allergies, chronic_conditions, medications, insurance")
    .eq("device_id", id).eq("owner_id", user.id).maybeSingle();
  if (!profile) notFound();

  const [{ data: contacts }, { data: events }] = await Promise.all([
    supabase.from("emergency_contacts").select("position, full_name, relationship, phone").eq("device_id", id).order("position"),
    supabase.from("emergency_events").select("id, lat, lng, accuracy_m, created_at").eq("device_id", id).order("created_at", { ascending: false }).limit(10),
  ]);

  const h = await headers();
  const siteUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <main className="mx-auto min-h-dvh max-w-xl p-5 pb-24">
      <header className="mb-5 rounded-2xl bg-black p-5 text-white">
        <Link href="/dashboard" className="text-sm font-bold text-red-400">← Mis chips</Link>
        <h1 className="mt-1 text-3xl font-black">Mi ficha médica</h1>
        <p className="mt-1 font-mono">{id}</p>
      </header>
      <Link href={`/p/${id}`} className="mb-5 block rounded-xl border-4 border-black px-4 py-3 text-center font-black">Ver cómo la ve un rescatista →</Link>

      <ProfileForm id={id} profile={profile} contacts={contacts ?? []} />

      <section className="mt-8 rounded-2xl border-4 border-black p-4 text-center">
        <h2 className="text-xl font-black uppercase">Mi código QR</h2>
        <p className="mb-3 mt-1 text-sm text-neutral-600">Abre tu ficha de emergencia. Pégalo en el casco, la cartera o la funda del móvil. No contiene datos médicos, solo el enlace.</p>
        <QrCode value={`${siteUrl}/p/${id}`} label={id} />
      </section>

      <section className="mt-8 rounded-2xl border-4 border-black p-4">
        <h2 className="text-xl font-black uppercase">Alertas enviadas desde tu chip</h2>
        {!events?.length ? <p className="mt-2 font-semibold text-neutral-600">Todavía no se ha enviado ninguna alerta.</p> : (
          <ul className="mt-2 space-y-2">
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-300 pb-2">
                <span className="font-semibold">{new Date(e.created_at).toLocaleString("es-VE")}</span>
                <a className="font-black underline" href={mapsUrl(e.lat, e.lng)} target="_blank" rel="noopener noreferrer">📍 Ver ubicación</a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
