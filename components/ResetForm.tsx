"use client";

import { useActionState } from "react";
import { updatePassword, type ResetState } from "@/app/reset-password/actions";

const field = "w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600";

export default function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(updatePassword, {});
  return (
    <main className="mx-auto min-h-dvh max-w-md p-5">
      <header className="mb-6 rounded-2xl bg-black p-5 text-white">
        <p className="text-sm font-bold uppercase tracking-widest text-red-500">Vive Chip</p>
        <h1 className="mt-1 text-3xl font-black">Crea tu nueva contraseña</h1>
      </header>
      <form action={action} className="space-y-4">
        <label className="block"><span className="mb-1 block font-bold">Nueva contraseña</span>
          <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={field} /></label>
        <label className="block"><span className="mb-1 block font-bold">Repite la contraseña</span>
          <input name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={field} /></label>
        {state.error && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-2xl bg-red-600 px-6 py-5 text-xl font-black text-white disabled:opacity-60">{pending ? "Guardando…" : "Guardar contraseña"}</button>
      </form>
    </main>
  );
}
