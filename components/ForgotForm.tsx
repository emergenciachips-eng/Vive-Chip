"use client";

import { useActionState } from "react";
import { requestReset, type ForgotState } from "@/app/forgot/actions";

export default function ForgotForm() {
  const [state, action, pending] = useActionState<ForgotState, FormData>(requestReset, { status: "idle" });
  return (
    <main className="mx-auto min-h-dvh max-w-md p-5">
      <header className="mb-6 rounded-2xl bg-black p-5 text-white">
        <p className="text-sm font-bold uppercase tracking-widest text-red-500">Vive Chip</p>
        <h1 className="mt-1 text-3xl font-black">Recuperar contraseña</h1>
      </header>
      <form action={action} className="space-y-4">
        <label className="block"><span className="mb-1 block font-bold">Correo electrónico</span>
          <input name="email" type="email" required autoComplete="email" className="w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600" /></label>
        {state.status === "error" && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.message}</p>}
        {state.status === "sent" && <p role="status" className="rounded-xl border-2 border-black bg-neutral-100 p-3 font-bold">{state.message}</p>}
        <button disabled={pending} className="w-full rounded-2xl bg-red-600 px-6 py-5 text-xl font-black text-white disabled:opacity-60">{pending ? "Enviando…" : "Enviar enlace"}</button>
        <p className="text-center"><a href="/login" className="font-bold underline">Volver a iniciar sesión</a></p>
      </form>
    </main>
  );
}
