"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

type Props = { value: string; label?: string; size?: number; downloadable?: boolean };
const btn = "rounded-lg border-2 border-black px-3 py-1 text-sm font-black";

/** Genera el QR en el navegador (el enlace es público: abre /p/<folio>; no contiene datos médicos). */
export default function QrCode({ value, label, size = 224, downloadable = true }: Props) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let alive = true;
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } })
      .then((s) => { if (alive) setSvg(s); });
    return () => { alive = false; };
  }, [value]);

  const save = (href: string, ext: string) => { const a = document.createElement("a"); a.href = href; a.download = `${label ?? "qr"}.${ext}`; a.click(); };
  const downloadSvg = () => { const u = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); save(u, "svg"); URL.revokeObjectURL(u); };
  const downloadPng = async () => save(await QRCode.toDataURL(value, { margin: 2, width: 1024, errorCorrectionLevel: "M" }), "png");

  return (
    <figure className="inline-block text-center">
      <div style={{ width: size, height: size }} role="img" aria-label={`Código QR de ${label ?? value}`}
        className="rounded-xl border-4 border-black bg-white p-1 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      {label && <figcaption className="mt-1 font-mono text-sm font-bold">{label}</figcaption>}
      {downloadable && (
        <div className="mt-2 flex justify-center gap-2 print:hidden">
          <button type="button" onClick={downloadSvg} disabled={!svg} className={btn}>⬇ SVG</button>
          <button type="button" onClick={downloadPng} className={btn}>⬇ PNG</button>
        </div>
      )}
    </figure>
  );
}
