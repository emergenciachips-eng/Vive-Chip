"use client";

import { useActionState, useState } from "react";
import { updateProfile, type SaveState } from "@/app/dashboard/[id]/actions";
import { BLOOD_TYPES } from "@/lib/validators";

type Profile = { full_name: string; photo_url: string | null; blood_type: string | null; allergies: string | null; chronic_conditions: string | null; medications: string | null; insurance: string | null };
type ContactRow = { position: number; full_name: string; relationship: string | null; phone: string };

const input = "w-full rounded-xl border-2 border-black px-4 py-3 text-lg outline-none focus:border-red-600";
const label = "mb-1 block font-bold";

export default function ProfileForm({ id, profile, contacts }: { id: string; profile: Profile; contacts: ContactRow[] }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(updateProfile, { status: "idle" });
  const [preview, setPreview] = useState<string | null>(null);
  const shownPhoto = preview ?? profile.photo_url;
  const byPos = (n: number) => contacts.find((c) => c.position === n);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={id} />

      <section className="rounded-2xl border-4 border-black p-4">
        <h2 className="mb-3 text-xl font-black uppercase">Identificación</h2>
        <div className="mb-3 flex items-center gap-4">
          {shownPhoto
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={shownPhoto} alt="Foto de perfil" className="h-24 w-24 rounded-2xl border-4 border-black object-cover" />
            : <div className="grid h-24 w-24 place-items-center rounded-2xl border-4 border-dashed border-neutral-400 text-center text-xs font-bold text-neutral-500">Sin foto</div>}
          <div className="min-w-0 flex-1">
            <label htmlFor="photo" className={label}>Foto (JPG, PNG o WebP, máx. 2 MB)</label>
            <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp"
              onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null); }} className="w-full text-sm" />
            {profile.photo_url && <label className="mt-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="remove_photo" className="h-5 w-5 accent-red-600" /> Quitar mi foto actual</label>}
          </div>
        </div>
        <label className="block"><span className={label}>Nombre completo *</span><input name="full_name" defaultValue={profile.full_name} required maxLength={120} autoComplete="name" className={input} /></label>
      </section>

      <section className="rounded-2xl border-4 border-red-600 p-4">
        <h2 className="mb-3 text-xl font-black uppercase">Datos médicos críticos</h2>
        <label className="mb-3 block"><span className={label}>Tipo de sangre</span>
          <select name="blood_type" defaultValue={profile.blood_type ?? ""} className={input}>
            <option value="">No indicado</option>{BLOOD_TYPES.map((b) => <option key={b}>{b}</option>)}
          </select></label>
        {([["allergies", "Alergias", profile.allergies, "penicilina, látex, mariscos…"], ["chronic_conditions", "Enfermedades crónicas", profile.chronic_conditions, "diabetes, asma, epilepsia…"],
           ["medications", "Medicamentos", profile.medications, "insulina, anticoagulantes…"]] as const).map(([name, text, value, ph]) => (
          <label key={name} className="mb-3 block"><span className={label}>{text}</span><textarea name={name} defaultValue={value ?? ""} rows={2} maxLength={600} placeholder={ph} className={input} /></label>
        ))}
        <label className="block"><span className={label}>Seguro médico</span><input name="insurance" defaultValue={profile.insurance ?? ""} maxLength={300} placeholder="Aseguradora y número de póliza" className={input} /></label>
      </section>

      <section className="rounded-2xl border-4 border-black p-4">
        <h2 className="mb-1 text-xl font-black uppercase">Contactos de emergencia</h2>
        <p className="mb-3 text-sm text-neutral-600">Hasta 3. Un bloque vacío se elimina. Incluye el código de país (+58…) para que WhatsApp funcione.</p>
        {[1, 2, 3].map((n) => { const c = byPos(n); return (
          <fieldset key={n} className="mb-4 space-y-3 rounded-xl border-2 border-neutral-300 p-3">
            <legend className="px-2 font-black">Contacto {n}</legend>
            <input name={`c${n}_name`} defaultValue={c?.full_name ?? ""} maxLength={100} placeholder="Nombre" aria-label={`Contacto ${n}: nombre`} className={input} />
            <input name={`c${n}_relationship`} defaultValue={c?.relationship ?? ""} maxLength={60} placeholder="Parentesco (madre, esposo…)" aria-label={`Contacto ${n}: parentesco`} className={input} />
            <input name={`c${n}_phone`} defaultValue={c?.phone ?? ""} type="tel" maxLength={24} placeholder="+58 412 0000000" aria-label={`Contacto ${n}: teléfono o WhatsApp`} className={input} />
          </fieldset>); })}
      </section>

      <div className="sticky bottom-0 -mx-5 space-y-2 border-t-4 border-black bg-white p-4">
        {state.status === "error" && <p role="alert" className="rounded-xl border-2 border-red-600 bg-red-50 p-3 font-bold text-red-700">{state.message}</p>}
        {state.status === "ok" && <p role="status" className="rounded-xl border-2 border-black bg-neutral-100 p-3 font-bold">✅ {state.message}</p>}
        <button disabled={pending} className="w-full rounded-2xl bg-red-600 px-6 py-5 text-xl font-black text-white disabled:opacity-60">{pending ? "Guardando…" : "Guardar ficha"}</button>
      </div>
    </form>
  );
}
