"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/login/actions";

const field = "w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600";

export default function LoginForm({ next, callbackError }: { next: string; callbackError: boolean }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <main className="mx-auto min-h-dvh max-w-md p-5">
      <header className="mb-6 rounded-2xl bg-black p-5 text-white">
        <p className="text-sm font-bold uppercase tracking-widest text-red-500">Vive Chip</p>
        <h1 className="mt-1 text-3xl font-black">Iniciar sesión</h1>
      </header>
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <label className="block"><span className="mb-1 block font-bold">Correo electrónico</span>
          <input name="email" type="email" required autoComplete="email" className={field} /></label>
        <label className="block"><span className="mb-1 block font-bold">Contraseña</span>
          <input name="password" type="password" required autoComplete="current-password" className={field} /></label>
        {callbackError && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">El enlace de confirmación no es válido o caducó. Inicia sesión.</p>}
        {state.error && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-2xl bg-red-600 px-6 py-5 text-xl font-black text-white disabled:opacity-60">{pending ? "Entrando…" : "Entrar"}</button>
        <p className="text-center"><a href="/forgot" className="font-bold underline">¿Olvidaste tu contraseña?</a></p>
      </form>
    </main>
  );
}
