import React, { useEffect, useState } from "react";
import { api } from "../api";
import { go } from "../App";

interface CityCard { slug: string; nameAr: string; nameFr: string; historicName?: string; region: string; unesco?: boolean; featured?: boolean; hasCuratedScript: boolean; projects: number }

export const Home: React.FC = () => {
  const [cities, setCities] = useState<CityCard[]>([]);
  const [selected, setSelected] = useState<CityCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { api<CityCard[]>("/api/cities").then(setCities).catch((e) => setErr(e.message)); }, []);

  const launch = async () => {
    if (!selected) return;
    setBusy(true);
    setErr("");
    try {
      const p = await api<{ id: string }>("/api/projects", { method: "POST", json: { city: selected.slug } });
      go(`#/projet/${p.id}`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <section className="hero">
        <h1>Choisissez une ville, lancez la production.</h1>
        <p>Recherche historique, scénario, archives libres de droits, voix, musique, sous-titres arabes et montage : tout est automatique. Un extrait de 60 secondes vous est toujours présenté avant le documentaire complet de 10 minutes.</p>
      </section>
      {err && <div className="alert error">{err}</div>}
      <div className="grid">
        {cities.map((c) => (
          <button key={c.slug} className={`city ${selected?.slug === c.slug ? "selected" : ""} ${c.featured ? "featured" : ""}`} onClick={() => setSelected(c)}>
            <div className="city-ar" dir="rtl">{c.nameAr}</div>
            <div className="city-fr">{c.nameFr}{c.historicName ? ` · ${c.historicName}` : ""}</div>
            <div className="badges">
              {c.hasCuratedScript && <span className="badge gold">Scénario prêt</span>}
              {c.unesco && <span className="badge">UNESCO</span>}
              {c.projects > 0 && <span className="badge">{c.projects} production(s)</span>}
            </div>
          </button>
        ))}
      </div>
      {selected && (
        <div className="launchbar">
          <div>
            <b dir="rtl">{selected.nameAr}</b> — {selected.nameFr}
            <small>{selected.hasCuratedScript ? "Scénario historique vérifié disponible." : "Scénario écrit par IA (ou brouillon automatique sans clé Claude)."}</small>
          </div>
          <button className="primary" disabled={busy} onClick={launch}>{busy ? "Lancement…" : "🎬 Lancer la production"}</button>
        </div>
      )}
    </div>
  );
};
