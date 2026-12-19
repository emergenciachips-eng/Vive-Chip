"use client";

import { useCallback, useEffect, useState } from "react";
import type { Contact, PublicProfile } from "@/lib/types";
import { alertMessage, mapsUrl, telHref, waHref } from "@/lib/whatsapp";
import { reportEmergency } from "@/app/p/[id]/actions";

const EMERGENCY = process.env.NEXT_PUBLIC_EMERGENCY_NUMBER ?? "911";
type Geo = { status: "asking" } | { status: "ok"; lat: number; lng: number; accuracy: number } | { status: "denied" } | { status: "unavailable" };
type Props = { id: string; profile: PublicProfile; contacts: Contact[]; justActivated: boolean };

function Info({ label, value, alert }: { label: string; value: string | null; alert?: boolean }) {
  return (
    <section className={`rounded-2xl border-4 p-4 ${alert ? "border-red-600" : "border-black"}`}>
      <h2 className={`text-sm font-black uppercase tracking-widest ${alert ? "text-red-600" : "text-neutral-600"}`}>{alert ? "⚠ " : ""}{label}</h2>
      <p className="mt-1 whitespace-pre-line break-words text-2xl font-bold leading-snug">{value?.trim() || <span className="font-semibold text-neutral-500">No indicado</span>}</p>
    </section>
  );
}

export default function EmergencyView({ id, profile, contacts, justActivated }: Props) {
  const [geo, setGeo] = useState<Geo>({ status: "asking" });
  const [alerted, setAlerted] = useState(false);

  // Pide el GPS apenas carga la vista (el navegador mostrará su propio aviso de permiso).
  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) return setGeo({ status: "unavailable" });
    setGeo({ status: "asking" });
    navigator.geolocation.getCurrentPosition(
      (p) => setGeo({ status: "ok", lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), accuracy: Math.round(p.coords.accuracy) }),
      (e) => setGeo({ status: e.code === e.PERMISSION_DENIED ? "denied" : "unavailable" }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }, []);
  useEffect(() => { locate(); }, [locate]);

  const loc = geo.status === "ok" ? { lat: geo.lat, lng: geo.lng } : undefined;
  const message = alertMessage(profile.full_name, loc);
  const onAlert = () => {                                  // el enlace de WhatsApp se abre por sí solo; esto solo registra el evento
    setAlerted(true);
    if (geo.status === "ok") void reportEmergency(id, geo.lat, geo.lng, geo.accuracy);
  };
  const [main, ...others] = contacts;

  return (
    <main className="mx-auto min-h-dvh max-w-xl bg-white pb-10 text-black">
      <header className="bg-red-600 px-5 py-4 text-white">
        <p className="text-sm font-black uppercase tracking-widest">Vive Chip</p>
        <h1 className="text-3xl font-black leading-none">EMERGENCIA MÉDICA</h1>
      </header>

      {justActivated && (
        <a href={`/dashboard/${id}`} className="block bg-black px-5 py-3 text-center font-bold text-white">✅ Chip activado. Toca aquí para completar tu ficha médica →</a>
      )}

      <div className="space-y-4 p-4">
        <a href={`tel:${EMERGENCY}`} className="block rounded-2xl bg-black px-6 py-4 text-center text-xl font-black text-white">📞 LLAMAR A EMERGENCIAS ({EMERGENCY})</a>

        {/* 1. DATOS CRÍTICOS */}
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {profile.photo_url && <img src={profile.photo_url} alt="" width={96} height={96} className="h-24 w-24 shrink-0 rounded-2xl border-4 border-black object-cover" />}
          <h2 className="break-words text-4xl font-black leading-tight">{profile.full_name || "Nombre no indicado"}</h2>
        </div>

        <section className="rounded-2xl bg-black p-4 text-white">
          <h2 className="text-sm font-black uppercase tracking-widest text-red-500">Tipo de sangre</h2>
          <p className="text-7xl font-black leading-none">{profile.blood_type ?? "—"}</p>
        </section>

        <Info label="Alergias" value={profile.allergies} alert />
        <Info label="Enfermedades crónicas" value={profile.chronic_conditions} alert />
        <Info label="Medicamentos" value={profile.medications} />
        <Info label="Seguro médico" value={profile.insurance} />

        {/* 2. CONTACTOS */}
        <h2 className="pt-2 text-2xl font-black uppercase">Contactos de emergencia</h2>
        {contacts.length === 0 && <p className="text-lg font-semibold">Sin contactos registrados.</p>}
        {contacts.map((c, i) => (
          <section key={i} className="rounded-2xl border-4 border-black p-4">
            <p className="text-2xl font-black">{c.full_name}</p>
            {c.relationship && <p className="text-lg font-semibold text-neutral-700">{c.relationship}</p>}
            <div className="mt-3 grid gap-3">
              <a href={telHref(c.phone)} className="rounded-2xl bg-red-600 px-4 py-5 text-center text-2xl font-black text-white">📞 LLAMAR AHORA</a>
              <a href={waHref(c.phone, message)} target="_blank" rel="noopener noreferrer" className="rounded-2xl bg-black px-4 py-5 text-center text-2xl font-black text-white">💬 ENVIAR WHATSAPP</a>
            </div>
          </section>
        ))}

        {/* 3. UBICACIÓN + ALERTA */}
        <section className="rounded-2xl border-4 border-red-600 p-4">
          <h2 className="text-xl font-black uppercase">📍 Tu ubicación</h2>
          {geo.status === "asking" && <p className="mt-1 text-lg font-semibold">Obteniendo ubicación… acepta el permiso del navegador.</p>}
          {geo.status === "ok" && (
            <p className="mt-1 text-lg font-semibold">Ubicación lista (±{geo.accuracy} m). <a className="underline" href={mapsUrl(geo.lat, geo.lng)} target="_blank" rel="noopener noreferrer">Ver en el mapa</a></p>
          )}
          {(geo.status === "denied" || geo.status === "unavailable") && (
            <div className="mt-1 space-y-2">
              <p className="text-lg font-semibold">{geo.status === "denied" ? "Permiso de ubicación denegado." : "No se pudo obtener la ubicación."}</p>
              <button onClick={locate} className="w-full rounded-xl border-4 border-black px-4 py-3 text-lg font-black">Reintentar ubicación</button>
            </div>
          )}

          {main ? (
            <div className="mt-4 space-y-3">
              <a href={waHref(main.phone, message)} target="_blank" rel="noopener noreferrer" onClick={onAlert}
                className="block rounded-2xl bg-red-600 px-4 py-5 text-center text-xl font-black leading-tight text-white">
                🚨 {geo.status === "ok" ? "ENVIAR ALERTA CON MI UBICACIÓN EXACTA A FAMILIARES" : "ENVIAR ALERTA A FAMILIARES (sin ubicación)"}
              </a>
              {others.map((c, i) => (
                <a key={i} href={waHref(c.phone, message)} target="_blank" rel="noopener noreferrer" onClick={onAlert}
                  className="block rounded-2xl border-4 border-black px-4 py-3 text-center text-lg font-black">Avisar también a {c.full_name}</a>
              ))}
              {alerted && <p role="status" className="text-center font-bold">Alerta preparada en WhatsApp. Toca «Enviar» allí.</p>}
            </div>
          ) : <p className="mt-3 font-semibold">No hay contactos a quienes enviar la alerta.</p>}
        </section>
      </div>
    </main>
  );
}
