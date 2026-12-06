import React, { useCallback, useEffect, useState } from "react";
import { api, STAGE_LABELS, STATUS_LABELS } from "../api";

const STAGES = ["research", "script", "assets", "voice", "music", "timeline", "preview", "full"];
const ICON: Record<string, string> = { pending: "○", running: "◐", done: "●", error: "✕", skipped: "–", blocked: "🔒" };

export const ProjectPage: React.FC<{ id: string }> = ({ id }) => {
  const [p, setP] = useState<any>(null);
  const [tab, setTab] = useState<"video" | "script" | "assets" | "journal">("video");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<any>(null);

  const load = useCallback(() => api(`/api/projects/${id}`).then(setP).catch((e) => setErr(e.message)), [id]);
  useEffect(() => {
    load();
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => { if (p?.script && !draft) setDraft(structuredClone(p.script)); }, [p, draft]);

  const act = async (fn: () => Promise<any>) => {
    setBusy(true);
    setErr("");
    try { setP(await fn()); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  if (!p) return <p className="muted">{err || "Chargement…"}</p>;
  const files = (f: string) => `/files/${id}/${f}`;
  const stamp = p.updatedAt ? `?v=${encodeURIComponent(p.preview?.renderedAt || "")}` : "";

  return (
    <div>
      <div className="project-head">
        <div>
          <h2><span dir="rtl">{p.cityInfo.nameAr}</span> · {p.cityInfo.nameFr}</h2>
          <span className={`status s-${p.status}`}>{STATUS_LABELS[p.status]}{p.running ? " ⏳" : ""}</span>
          {p.durationSeconds && <span className="muted"> · durée {Math.floor(p.durationSeconds / 60)} min {Math.round(p.durationSeconds % 60)} s</span>}
          {p.voiceUsed && <span className="muted"> · voix : {p.voiceUsed.provider}</span>}
        </div>
      </div>

      <ol className="stepper">
        {STAGES.map((s) => {
          const st = p.stages[s];
          return (
            <li key={s} className={`st-${st.status}`}>
              <span className="ico">{ICON[st.status]}</span>
              <div>
                <b>{STAGE_LABELS[s]}</b>
                {st.message && <small>{st.message}</small>}
                {st.status === "running" && st.progress > 0 && <div className="bar"><i style={{ width: `${Math.round(st.progress * 100)}%` }} /></div>}
              </div>
            </li>
          );
        })}
      </ol>

      {err && <div className="alert error">{err}</div>}
      {p.warnings?.length > 0 && (
        <details className="alert warn">
          <summary>{p.warnings.length} remarque(s)</summary>
          <ul>{p.warnings.map((w: string, i: number) => <li key={i}>{w}</li>)}</ul>
        </details>
      )}

      <div className="tabs">
        {(["video", "script", "assets", "journal"] as const).map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>
            {{ video: "Vidéo", script: "Scénario", assets: "Archives & crédits", journal: "Journal" }[t]}
          </button>
        ))}
      </div>

      {tab === "video" && (
        <div className="panel">
          {p.final && (
            <>
              <h3>🎬 Documentaire complet</h3>
              <video controls playsInline src={files(p.final.file)} className="player">
                <track kind="subtitles" srcLang="ar" label="العربية" src={files("out/full.ar.vtt")} />
              </video>
              <div className="actions">
                <a className="button primary" href={files(p.final.file)} download>Télécharger la vidéo (MP4)</a>
                <a className="button" href={files("out/full.ar.srt")} download>Sous-titres arabes (.srt)</a>
                <a className="button" href={files("CREDITS.txt")} download>Crédits & licences</a>
              </div>
            </>
          )}
          {!p.final && p.preview && (
            <>
              <h3>Extrait de validation — {Math.round(p.preview.seconds)} secondes</h3>
              <video controls playsInline src={files(p.preview.file) + stamp} className="player" />
              {p.status === "awaiting_approval" || p.status === "changes_requested" ? (
                <div className="approval">
                  <p><b>Validation obligatoire.</b> Le documentaire complet ne sera produit qu'après votre accord sur cet extrait.</p>
                  <div className="actions">
                    <button className="primary" disabled={busy} onClick={() => act(() => api(`/api/projects/${id}/approve`, { method: "POST", json: { fingerprint: p.preview.fingerprint } }))}>
                      ✅ Valider et produire les 10 minutes
                    </button>
                  </div>
                  <textarea placeholder="Ou décrivez les modifications souhaitées (voix, rythme, images, texte…)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  <div className="actions">
                    <button disabled={busy || !notes.trim()} onClick={() => act(() => api(`/api/projects/${id}/request-changes`, { method: "POST", json: { notes } }))}>✏️ Demander des modifications</button>
                    <button disabled={busy || p.running} onClick={() => act(() => api(`/api/projects/${id}/rerun`, { method: "POST", json: { from: "assets" } }))}>🔄 Refaire images + voix + extrait</button>
                  </div>
                </div>
              ) : (
                p.status === "rendering_full" && <p className="muted">Extrait validé ✔ — le documentaire complet est en cours de rendu.</p>
              )}
            </>
          )}
          {!p.preview && !p.final && <p className="muted">{p.running ? "Production en cours… l'extrait apparaîtra ici automatiquement." : "Aucun extrait pour le moment."}</p>}
          {p.status === "error" && (
            <div className="actions">
              <button className="primary" disabled={busy} onClick={() => act(() => api(`/api/projects/${id}/rerun`, { method: "POST", json: { from: STAGES.find((s) => p.stages[s].status === "error") || "research" } }))}>Reprendre la production</button>
            </div>
          )}
        </div>
      )}

      {tab === "script" && draft && (
        <div className="panel">
          <p className="muted">
            Origine : {draft.origin === "curated" ? "scénario préparé et vérifié" : draft.origin === "claude" ? "rédigé par Claude" : "brouillon automatique"} · {p.scriptWords} mots (≈ {p.targetWords} visés pour 10 min)
          </p>
          <h3 dir="rtl" className="ar">{draft.title} — {draft.subtitle}</h3>
          {draft.chapters.map((c: any, ci: number) => (
            <div key={c.id} className="chapter">
              <input dir="rtl" className="ar" value={c.title} onChange={(e) => { const d = structuredClone(draft); d.chapters[ci].title = e.target.value; setDraft(d); }} />
              {c.segments.map((s: any, si: number) => (
                <div key={s.id} className="segment">
                  <small className="muted">{s.id} · {s.visual.kind} · {s.visual.caption}</small>
                  <textarea dir="rtl" className="ar" value={s.text} onChange={(e) => { const d = structuredClone(draft); d.chapters[ci].segments[si].text = e.target.value; setDraft(d); }} />
                </div>
              ))}
            </div>
          ))}
          <h4>Vérification des faits</h4>
          <ul className="facts">
            {draft.factCheck.map((f: any, i: number) => <li key={i} className={f.status}>{f.status === "verified" ? "✔" : "?"} {f.claim} <small>{f.source}</small></li>)}
          </ul>
          <div className="actions">
            <button className="primary" disabled={busy || p.running} onClick={() => act(() => api(`/api/projects/${id}/script`, { method: "PUT", json: draft }))}>Enregistrer le scénario</button>
            <button disabled={busy || p.running} onClick={() => act(() => api(`/api/projects/${id}/rerun`, { method: "POST", json: { from: "assets" } }))}>Régénérer l'extrait</button>
          </div>
        </div>
      )}

      {tab === "assets" && (
        <div className="panel">
          <p className="muted">Uniquement des œuvres du domaine public ou sous licences CC0 / CC BY / CC BY-SA. Les crédits sont affichés à l'écran et au générique.</p>
          <div className="gallery">
            {p.assets.map((a: any) => (
              <figure key={a.id}>
                <img src={files(a.file)} loading="lazy" alt={a.title} />
                <figcaption>
                  <b>{a.title.replace(/^File:/, "")}</b>
                  <span>{a.author} · <a href={a.sourceUrl} target="_blank" rel="noreferrer">{a.license}</a>{a.isHistoric ? " · archive" : ""}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}

      {tab === "journal" && (
        <div className="panel">
          <pre className="log">{p.logs.slice().reverse().join("\n")}</pre>
        </div>
      )}
    </div>
  );
};
