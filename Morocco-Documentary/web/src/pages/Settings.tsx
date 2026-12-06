import React, { useEffect, useState } from "react";
import { api } from "../api";

const FIELDS = [
  { key: "ELEVENLABS_API_KEY", label: "Clé ElevenLabs (voix naturelle + clonage)", secret: true },
  { key: "ANTHROPIC_API_KEY", label: "Clé Claude / Anthropic (scénarios des autres villes)", secret: true },
  { key: "PEXELS_API_KEY", label: "Clé Pexels (vidéos modernes, optionnel)", secret: true },
  { key: "EDGE_TTS_VOICE", label: "Voix de prévisualisation (ex. ar-MA-JamalNeural, ar-MA-MounaNeural, ar-SA-HamedNeural)", secret: false },
];

export const SettingsPage: React.FC = () => {
  const [d, setD] = useState<any>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/doctor").then(setD); }, []);
  const save = async () => {
    setErr("");
    const body = Object.fromEntries(Object.entries(vals).filter(([, v]) => v.trim()));
    try { setD(await api("/api/settings", { method: "POST", json: body })); setVals({}); setMsg("Enregistré ✔"); }
    catch (e) { setErr((e as Error).message); }
  };
  return (
    <div>
      <h2>Réglages</h2>
      <div className="panel">
        <h3>État du studio</h3>
        {!d ? <p className="muted">Vérification…</p> : (
          <ul className="checks">
            {d.checks.map((c: any) => <li key={c.id}>{c.ok ? "✅" : c.required ? "❌" : "⚠️"} <b>{c.label}</b> <small>{c.detail}</small></li>)}
          </ul>
        )}
      </div>
      <div className="panel">
        <h3>Clés API</h3>
        <p className="muted">Stockées uniquement sur votre ordinateur (fichier .env). Aucune n'est obligatoire pour produire.</p>
        {FIELDS.map((f) => (
          <label key={f.key} className="field">
            <span>{f.label}</span>
            <input type={f.secret ? "password" : "text"} autoComplete="off" placeholder={f.secret ? "Coller la clé ici" : ""} value={vals[f.key] || ""} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
          </label>
        ))}
        <div className="actions"><button className="primary" onClick={save}>Enregistrer</button></div>
        {msg && <div className="alert ok">{msg}</div>}
        {err && <div className="alert error">{err}</div>}
      </div>
    </div>
  );
};
