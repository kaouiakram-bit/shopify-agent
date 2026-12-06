export async function api<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data as T;
}

export const STAGE_LABELS: Record<string, string> = {
  research: "Recherche historique",
  script: "Scénario",
  assets: "Archives & photos libres",
  voice: "Voix off",
  music: "Musique",
  timeline: "Montage & sous-titres",
  preview: "Extrait de 60 s",
  full: "Documentaire complet",
};

export const STATUS_LABELS: Record<string, string> = {
  created: "Créé",
  running: "Production en cours",
  awaiting_approval: "Extrait à valider",
  changes_requested: "Modifications demandées",
  approved: "Extrait validé",
  rendering_full: "Rendu du documentaire",
  completed: "Terminé",
  error: "Erreur",
};
