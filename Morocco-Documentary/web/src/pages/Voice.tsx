import React, { useEffect, useRef, useState } from "react";
import { api } from "../api";

const SAMPLE_TEXT = "على ساحل دكالة، حيث يلتقي المحيط الأطلسي بسهول خصبة، تقف مدينة حملت عبر القرون أسماء كثيرة. خلف أسوارها الحجرية حكاية خمسة قرون من التاريخ، ومن اللقاء بين الشعوب والثقافات. في كل حجر طبقة من الذاكرة، وفي كل موجة صدى لزمن مضى.";

export const VoicePage: React.FC = () => {
  const [v, setV] = useState<any>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [secs, setSecs] = useState(0);
  const [consent, setConsent] = useState(false);
  const [name, setName] = useState("");
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number>();
  const load = () => api("/api/voice").then(setV).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const send = async (blob: Blob, filename: string) => {
    const fd = new FormData();
    fd.append("audio", blob, filename);
    setMsg("Analyse de l'enregistrement…");
    try {
      setV(await api("/api/voice/sample", { method: "POST", body: fd }));
      setMsg("Enregistrement reçu et nettoyé ✔");
    } catch (e) { setErr((e as Error).message); setMsg(""); }
  };

  const start = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => chunks.current.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); send(new Blob(chunks.current, { type: r.mimeType }), "enregistrement.webm"); };
      r.start();
      setRec(r);
      setSecs(0);
      timer.current = window.setInterval(() => setSecs((s) => s + 1), 1000);
    } catch { setErr("Micro inaccessible : autorisez le micro ou envoyez un fichier audio."); }
  };
  const stop = () => { rec?.stop(); setRec(null); clearInterval(timer.current); };

  const clone = async () => {
    setErr("");
    try { setV(await api("/api/voice/clone", { method: "POST", json: { consent, name } })); setMsg("Votre voix est clonée ✔ Elle sera utilisée pour les prochaines productions."); }
    catch (e) { setErr((e as Error).message); }
  };

  if (!v) return <p className="muted">{err || "Chargement…"}</p>;
  return (
    <div>
      <h2>Ma voix</h2>
      <div className="panel">
        <p>Statut : <b>{v.status === "cloned" ? "voix clonée ✔" : v.status === "sample_ready" ? "enregistrement reçu" : "aucun enregistrement"}</b>
          {" · "}Clé ElevenLabs : <b>{v.elevenlabsKey ? "configurée" : "manquante"}</b></p>
        <p className="muted">Tant que votre voix n'est pas clonée, une voix neuronale arabe gratuite sert à produire les extraits. Rien n'est bloqué.</p>
      </div>
      <div className="panel">
        <h3>1. Enregistrez-vous (1 à 3 minutes)</h3>
        <p className="muted">Lisez ce texte calmement, puis continuez avec n'importe quel texte arabe jusqu'à au moins 1 minute. Pièce silencieuse, téléphone à 20 cm.</p>
        <p dir="rtl" className="ar sample">{SAMPLE_TEXT}</p>
        <div className="actions">
          {!rec ? <button className="primary" onClick={start}>🎙️ Enregistrer</button> : <button className="danger" onClick={stop}>⏹ Arrêter ({secs} s)</button>}
          <label className="button">📁 Envoyer un fichier audio<input type="file" accept="audio/*,video/*" hidden onChange={(e) => e.target.files?.[0] && send(e.target.files[0], e.target.files[0].name)} /></label>
        </div>
        {v.samples.length > 0 && (
          <p>Enregistrements : {v.samples.length} · total {v.quality.totalSeconds} s {v.quality.ok ? "✔ qualité suffisante" : "⚠️"}</p>
        )}
        {v.quality.advice.length > 0 && v.samples.length > 0 && <ul className="muted">{v.quality.advice.map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>}
      </div>
      <div className="panel">
        <h3>2. Consentement et clonage</h3>
        <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> {v.consentStatement}</label>
        <input placeholder="Votre nom" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="actions">
          <button className="primary" disabled={!consent || !name || v.samples.length === 0} onClick={clone}>Cloner ma voix</button>
        </div>
      </div>
      {msg && <div className="alert ok">{msg}</div>}
      {err && <div className="alert error">{err}</div>}
    </div>
  );
};
