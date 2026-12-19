import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";
import DeleteAccountForm from "@/components/DeleteAccountForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mi panel · Vive Chip", robots: { index: false } };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard");

  const [{ data: devices }, { data: isAdmin }] = await Promise.all([
    // .eq("owner_id") explícito: un admin también ve todos los chips por RLS, pero aquí solo queremos los suyos.
    supabase.from("devices").select("id, activated_at").eq("owner_id", user.id).eq("is_active", true).order("activated_at", { ascending: false }),
    supabase.rpc("is_admin"),
  ]);

  return (
    <main className="mx-auto min-h-dvh max-w-xl p-5">
      <header className="mb-6 flex items-start justify-between gap-3 rounded-2xl bg-black p-5 text-white">
        <div><p className="text-sm font-bold uppercase tracking-widest text-red-500">Vive Chip</p>
          <h1 className="mt-1 text-3xl font-black">Mi panel</h1>
          <p className="mt-1 break-all text-sm text-neutral-300">{user.email}</p></div>
        <form action={signOut}><button className="rounded-xl border-2 border-white px-3 py-2 text-sm font-bold">Salir</button></form>
      </header>

      <h2 className="mb-3 text-xl font-black uppercase">Mis chips</h2>
      {!devices?.length && <p className="rounded-2xl border-4 border-black p-4 text-lg font-semibold">Aún no tienes chips activados. Escanea el QR o NFC de tu chip para activarlo.</p>}
      <ul className="space-y-3">
        {devices?.map((d) => (
          <li key={d.id} className="rounded-2xl border-4 border-black p-4">
            <p className="font-mono text-xl font-black">{d.id}</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href={`/dashboard/${d.id}`} className="rounded-xl bg-red-600 px-3 py-3 text-center font-black text-white">Editar ficha</Link>
              <Link href={`/p/${d.id}`} className="rounded-xl border-4 border-black px-3 py-3 text-center font-black">Ver vista pública</Link>
            </div>
          </li>
        ))}
      </ul>
      <DeleteAccountForm />
      {isAdmin === true && <Link href="/admin" className="mt-6 block rounded-2xl bg-black px-4 py-4 text-center text-lg font-black text-white">⚙ Panel de administración</Link>}
    </main>
  );
}
