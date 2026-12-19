"use client";

import { useActionState, useState } from "react";
import { generateBatch, type BatchState } from "@/app/admin/actions";
import QrCode from "@/components/QrCode";

const input = "w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600";

export default function BatchGenerator({ siteUrl }: { siteUrl: string }) {
  const [state, action, pending] = useActionState<BatchState, FormData>(generateBatch, { status: "idle" });
  const [style, setStyle] = useState("random");
  const [sheet, setSheet] = useState(false);

  const download = () => {
    const csv = "folio,url\n" + (state.ids ?? []).map((id) => `${id},${siteUrl}/p/${id}`).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `folios-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <section className="rounded-2xl border-4 border-black p-4">
      <h2 className="mb-3 text-xl font-black uppercase">Generar lote de folios</h2>
      <form action={action} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="mb-1 block font-bold">Cantidad (1-500)</span><input name="count" type="number" min={1} max={500} defaultValue={10} required className={input} /></label>
          <label className="block"><span className="mb-1 block font-bold">Prefijo</span><input name="prefix" defaultValue="ID" maxLength={6} pattern="[A-Za-z]{2,6}" required className={input} /></label>
        </div>
        <label className="block"><span className="mb-1 block font-bold">Etiqueta del lote (opcional)</span><input name="label" maxLength={60} placeholder="lote-1" className={input} /></label>
        <label className="block"><span className="mb-1 block font-bold">Estilo de folio</span>
          <select name="style" value={style} onChange={(e) => setStyle(e.target.value)} className={input}>
            <option value="random">Aleatorio (ID-3F9A1C07BE) — recomendado</option>
            <option value="sequential">Secuencial (ID-1001, ID-1002…)</option>
          </select></label>
        {style === "sequential" && <p role="note" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 text-sm font-bold text-red-700">⚠ Con folios secuenciales cualquiera puede recorrer los números y ver fichas médicas ajenas. Úsalo solo si lo aceptas.</p>}
        {state.status === "error" && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.message}</p>}
        <button disabled={pending} className="w-full rounded-2xl bg-red-600 px-6 py-4 text-xl font-black text-white disabled:opacity-60">{pending ? "Generando…" : "Generar folios"}</button>
      </form>

      {state.status === "ok" && state.ids && (
        <div className="mt-5 space-y-3" role="status">
          <p className="font-black">✅ {state.message} Estado inicial: sin activar.</p>
          <button onClick={download} className="w-full rounded-xl border-4 border-black px-4 py-3 font-black">⬇ Descargar CSV (folio + URL para el chip/QR)</button>
          <button onClick={() => setSheet((v) => !v)} className="w-full rounded-xl border-4 border-black px-4 py-3 font-black">{sheet ? "Ocultar hoja de QR" : "🖨 Hoja de QR para imprimir"}</button>
          {sheet && (
            <>
              <button onClick={() => window.print()} className="w-full rounded-xl bg-black px-4 py-3 font-black text-white">Imprimir / guardar como PDF</button>
              <div id="qr-sheet" className="grid grid-cols-2 gap-4 bg-white p-2 sm:grid-cols-3">
                {state.ids.map((id) => <QrCode key={id} value={`${siteUrl}/p/${id}`} label={id} size={150} downloadable={false} />)}
              </div>
            </>
          )}
          <ul className="max-h-64 overflow-y-auto rounded-xl border-2 border-neutral-300 p-3 font-mono text-sm">
            {state.ids.map((id) => <li key={id}>{siteUrl}/p/{id}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
