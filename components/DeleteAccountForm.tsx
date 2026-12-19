"use client";

import { useActionState } from "react";
import { deleteAccount, type DeleteState } from "@/app/dashboard/actions";

export default function DeleteAccountForm() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccount, {});
  return (
    <section className="mt-8 rounded-2xl border-4 border-red-600 p-4">
      <h2 className="text-xl font-black uppercase text-red-600">Zona de peligro</h2>
      <p className="mb-3 mt-1 text-sm">Elimina tu cuenta y <b>todos</b> tus datos médicos, contactos y fotos de forma permanente. Tus chips quedarán libres. No se puede deshacer.</p>
      <form action={action} className="space-y-3" onSubmit={(e) => { if (!confirm("¿Eliminar tu cuenta y todos tus datos para siempre?")) e.preventDefault(); }}>
        <input name="password" type="password" required autoComplete="current-password" placeholder="Tu contraseña" aria-label="Tu contraseña"
          className="w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600" />
        <input name="confirm" required autoComplete="off" placeholder="Escribe ELIMINAR" aria-label="Escribe ELIMINAR para confirmar"
          className="w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600" />
        {state.error && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-2xl border-4 border-red-600 px-6 py-4 text-lg font-black text-red-600 disabled:opacity-60">{pending ? "Eliminando…" : "Eliminar mi cuenta"}</button>
      </form>
    </section>
  );
}
