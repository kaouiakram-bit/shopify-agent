import fs from "node:fs";
import { projectFile } from "../lib/store.js";
import { sha256 } from "../lib/util.js";
import type { Project } from "../lib/types.js";

/** Empreinte de tout ce qui détermine le rendu : toute modification invalide la validation de l'extrait. */
export function productionFingerprint(projectId: string): string {
  const parts = ["script.json", "assets.json", "narration.json", "timeline.json"].map((f) => {
    const p = projectFile(projectId, f);
    return fs.existsSync(p) ? fs.readFileSync(p) : Buffer.from(`missing:${f}`);
  });
  return sha256(...parts);
}

export class ApprovalError extends Error {}

/** Règle obligatoire : aucun rendu complet sans validation de l'extrait de 60 s correspondant exactement à la production actuelle. */
export function assertApprovedForFullRender(p: Project) {
  if (!p.preview) throw new ApprovalError("L'extrait de 60 secondes n'a pas encore été produit.");
  if (!p.approval) throw new ApprovalError("L'extrait de 60 secondes doit être validé avant la production complète.");
  const current = productionFingerprint(p.id);
  if (p.approval.fingerprint !== current || p.preview.fingerprint !== current) {
    throw new ApprovalError("La production a changé depuis la validation : un nouvel extrait doit être produit et validé.");
  }
}

export function approve(p: Project, fingerprint: string, notes?: string) {
  if (!p.preview) throw new ApprovalError("Aucun extrait à valider.");
  if (fingerprint !== p.preview.fingerprint) throw new ApprovalError("Cet extrait n'est plus à jour : rechargez la page.");
  if (productionFingerprint(p.id) !== fingerprint) throw new ApprovalError("La production a changé depuis l'extrait : relancez l'extrait.");
  p.approval = { fingerprint, approvedAt: new Date().toISOString(), notes };
  p.status = "approved";
}
