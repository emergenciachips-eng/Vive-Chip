import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import BatchGenerator from "@/components/BatchGenerator";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administración · Vive Chip", robots: { index: false } };

type Stat = { batch_label: string; total: number; activated: number; last_created: string };

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fadmin");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) notFound();                         // 404 (no 403): no revela que existe un panel de administración

  const { data: stats } = await supabase.rpc("admin_batch_stats");
  const h = await headers();
  const siteUrl = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  return (
    <main className="mx-auto min-h-dvh max-w-2xl p-5">
      <header className="mb-6 rounded-2xl bg-black p-5 text-white">
        <Link href="/dashboard" className="text-sm font-bold text-red-400">← Mi panel</Link>
        <h1 className="mt-1 text-3xl font-black">Administración</h1>
        <p className="text-sm text-neutral-300">Generación de folios para chips NFC y códigos QR</p>
      </header>

      <BatchGenerator siteUrl={siteUrl} />

      <section className="mt-8">
        <h2 className="mb-3 text-xl font-black uppercase">Lotes</h2>
        {!(stats as Stat[] | null)?.length ? <p className="font-semibold text-neutral-600">Aún no hay folios.</p> : (
          <div className="overflow-x-auto rounded-2xl border-4 border-black">
            <table className="w-full text-left">
              <thead className="bg-black text-white"><tr><th className="p-3">Lote</th><th className="p-3">Folios</th><th className="p-3">Activados</th><th className="p-3">Creado</th></tr></thead>
              <tbody>
                {(stats as Stat[]).map((s) => (
                  <tr key={s.batch_label} className="border-t-2 border-neutral-300">
                    <td className="p-3 font-bold">{s.batch_label}</td><td className="p-3">{s.total}</td>
                    <td className="p-3 font-bold text-red-600">{s.activated}</td><td className="p-3 text-sm">{new Date(s.last_created).toLocaleDateString("es-VE")}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </section>
    </main>
  );
}
