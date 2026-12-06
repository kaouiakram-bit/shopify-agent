/**
 * Ligne de commande (même moteur que l'interface) :
 *   npm run doctor
 *   npm run produce -- el-jadida          → production jusqu'à l'extrait de 60 s
 *   npm run approve -- <projectId>        → validation de l'extrait (après visionnage)
 *   npm run full -- <projectId>           → documentaire complet (refusé sans validation)
 */
import { createProject, loadProject, listProjects } from "./lib/store.js";
import { approvePreview, produceFull, produceUntilPreview } from "./pipeline/orchestrator.js";
import { doctor } from "./doctor.js";

const [cmd, arg, ...rest] = process.argv.slice(2);
const flags = new Set(rest);

async function main() {
  if (cmd === "doctor") {
    const d = await doctor();
    for (const c of d.checks) console.log(`${c.ok ? "✅" : c.required ? "❌" : "⚠️ "} ${c.label} — ${c.detail}`);
    if (d.actions.length) console.log("\nÀ faire de votre côté :\n- " + d.actions.join("\n- "));
    process.exit(d.ready ? 0 : 1);
  }
  if (cmd === "produce") {
    const city = arg || "el-jadida";
    const resume = listProjects().find((p) => p.city === city && p.status !== "completed" && flags.has("--resume"));
    const p = resume || createProject(city, flags.has("--silent") ? { voiceProvider: "silent" } : {});
    console.log(`Projet : ${p.id}`);
    await produceUntilPreview(p.id);
    const after = loadProject(p.id);
    console.log(`\nStatut : ${after.status}`);
    if (after.preview) console.log(`Extrait : data/projects/${p.id}/${after.preview.file}`);
    if (after.warnings.length) console.log("Avertissements :\n- " + after.warnings.join("\n- "));
    process.exit(after.status === "awaiting_approval" ? 0 : 1);
  }
  if (cmd === "approve") {
    const p = loadProject(arg);
    approvePreview(arg, p.preview?.fingerprint || "", rest.join(" ") || undefined);
    console.log("Extrait validé.");
    return;
  }
  if (cmd === "full") {
    await produceFull(arg);
    const p = loadProject(arg);
    console.log(`Statut : ${p.status}${p.final ? ` → data/projects/${arg}/${p.final.file}` : ""}`);
    process.exit(p.status === "completed" ? 0 : 1);
  }
  console.log("Commandes : doctor | produce <ville> | approve <projet> | full <projet>");
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});
