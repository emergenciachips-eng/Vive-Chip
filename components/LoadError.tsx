const EMERGENCY = process.env.NEXT_PUBLIC_EMERGENCY_NUMBER ?? "911";

/** Respaldo renderizado en el servidor (HTML puro): si la base de datos falla, quien ayuda aún puede llamar. */
export default function LoadError({ id }: { id: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-black">No pudimos cargar la ficha médica</h1>
      <a href={`tel:${EMERGENCY}`} className="rounded-2xl bg-red-600 px-6 py-5 text-center text-2xl font-black text-white">📞 LLAMAR A EMERGENCIAS ({EMERGENCY})</a>
      <a href={`/p/${id}`} className="rounded-2xl border-4 border-black px-6 py-4 text-center text-xl font-bold">Reintentar</a>
    </main>
  );
}
