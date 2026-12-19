"use client";

import { useActionState, useState } from "react";
import { activateDevice, type ActivationState } from "@/app/p/[id]/actions";

const initial: ActivationState = { status: "idle" };
const field = "w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600";

export default function ActivationPanel({ id, userEmail }: { id: string; userEmail: string | null }) {
  const [state, action, pending] = useActionState(activateDevice, initial);
  const [mode, setMode] = useState<"signup" | "login">("signup");

  return (
    <main className="mx-auto min-h-dvh max-w-md p-5">
      <header className="mb-6 rounded-2xl bg-black p-5 text-white">
        <p className="text-sm font-bold uppercase tracking-widest text-red-500">Vive Chip</p>
        <h1 className="mt-1 text-3xl font-black">Activa tu dispositivo</h1>
        <p className="mt-2 font-mono text-lg">{id}</p>
      </header>

      <form action={action} className="space-y-4">
        <input type="hidden" name="id" value={id} />

        {userEmail ? (
          <>
            <input type="hidden" name="mode" value="claim" />
            <p className="rounded-xl border-2 border-black p-4 text-lg">Sesión iniciada como <b>{userEmail}</b>. Vincula este chip a tu cuenta.</p>
          </>
        ) : (
          <>
            <input type="hidden" name="mode" value={mode} />
            <div className="grid grid-cols-2 overflow-hidden rounded-xl border-2 border-black text-center font-bold">
              {(["signup", "login"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)}
                  className={`px-3 py-3 ${mode === m ? "bg-black text-white" : "bg-white text-black"}`}>
                  {m === "signup" ? "Crear cuenta" : "Ya tengo cuenta"}
                </button>
              ))}
            </div>
            <label className="block"><span className="mb-1 block font-bold">Correo electrónico</span>
              <input name="email" type="email" required autoComplete="email" className={field} /></label>
            <label className="block"><span className="mb-1 block font-bold">Contraseña</span>
              <input name="password" type="password" required minLength={8} maxLength={72}
                autoComplete={mode === "signup" ? "new-password" : "current-password"} className={field} />
              {mode === "signup" && <span className="mt-1 block text-sm text-neutral-600">Mínimo 8 caracteres.</span>}</label>
          </>
        )}

        {state.status === "error" && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.message}</p>}
        {state.status === "check_email" && <p role="status" className="rounded-xl border-2 border-black bg-neutral-100 p-3 font-bold">{state.message}</p>}

        <button disabled={pending} className="w-full rounded-2xl bg-red-600 px-6 py-5 text-xl font-black text-white disabled:opacity-60">
          {pending ? "Activando…" : userEmail ? "Vincular este chip" : mode === "signup" ? "Crear cuenta y activar" : "Entrar y activar"}
        </button>
        <p className="text-center text-sm text-neutral-600">Al activar, tu ficha médica de emergencia será visible para quien escanee este chip.</p>
      </form>
    </main>
  );
}
