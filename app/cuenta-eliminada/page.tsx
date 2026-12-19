import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Cuenta eliminada · Vive Chip", robots: { index: false } };

export default function AccountDeletedPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-black">Cuenta eliminada</h1>
      <p role="status" className="rounded-xl border-2 border-black bg-neutral-100 p-4 text-lg font-bold">
        Tu cuenta y tus datos fueron eliminados. Tu chip quedó libre para activarse de nuevo.
      </p>
      <Link href="/" className="rounded-2xl border-4 border-black px-6 py-3 font-black">
        Volver al inicio
      </Link>
    </main>
  );
}
