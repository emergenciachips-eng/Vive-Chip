"use client";

const EMERGENCY = process.env.NEXT_PUBLIC_EMERGENCY_NUMBER ?? "911";

// Si la base de datos falla, la persona que ayuda aún puede llamar a emergencias.
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-black">No pudimos cargar la ficha</h1>
      <a href={`tel:${EMERGENCY}`} className="rounded-2xl bg-red-600 px-6 py-5 text-center text-2xl font-black text-white">📞 LLAMAR A EMERGENCIAS ({EMERGENCY})</a>
      <button onClick={reset} className="rounded-2xl border-4 border-black px-6 py-4 text-xl font-bold">Reintentar</button>
    </main>
  );
}
