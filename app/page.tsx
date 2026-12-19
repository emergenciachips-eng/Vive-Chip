import Link from "next/link";
// Página principal 100 % estática: Vercel la sirve desde la CDN, sin ejecutar código ni depender de Supabase.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-black">
        Vive <span className="text-brand">Chip</span>
      </h1>
      <p className="text-lg">Escanea tu chip NFC o código QR para abrir tu perfil de emergencia.</p>
      <Link href="/login" className="rounded-2xl bg-red-600 px-8 py-4 text-lg font-black text-white">
        Iniciar sesión
      </Link>
      <p className="text-sm text-neutral-600">
        Cada chip abre <code className="font-mono">/p/ID-XXXXXXXXXX</code>
      </p>
    </main>
  );
}
