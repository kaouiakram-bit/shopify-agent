import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod/v4";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { config } from "../lib/config.js";
import { projectFile } from "../lib/store.js";
import { readJson, writeJson } from "../lib/util.js";
import type { City, DocScript } from "../lib/types.js";
import type { Research } from "./research.js";

const VisualSchema = z.object({
  kind: z.enum(["image", "map", "archive", "video", "title", "quote"]),
  query: z.string().optional(),
  pin: z.array(z.string()).optional(),
  caption: z.string().optional(),
});
const SegmentSchema = z.object({ id: z.string(), text: z.string().min(1), visual: VisualSchema });
const ChapterSchema = z.object({ id: z.string(), title: z.string(), segments: z.array(SegmentSchema).min(1) });
export const ScriptSchema = z.object({
  city: z.string(),
  language: z.literal("ar"),
  dialect: z.enum(["darija", "msa"]).optional(),
  title: z.string(),
  subtitle: z.string(),
  logline: z.string(),
  origin: z.enum(["curated", "claude", "auto-draft"]),
  chapters: z.array(ChapterSchema).min(1),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
  factCheck: z.array(z.object({ claim: z.string(), status: z.enum(["verified", "to_verify"]), source: z.string().optional() })),
});

/** Nombre de mots de narration visés pour la durée cible (≈ 1,9 mot/s en arabe documentaire, hors génériques). */
export function targetWords(targetSeconds: number) {
  return Math.round((targetSeconds - 55) * 1.9);
}

export function countWords(s: DocScript) {
  return s.chapters.flatMap((c) => c.segments).reduce((n, seg) => n + seg.text.split(/\s+/).filter(Boolean).length, 0);
}

export function validateScript(raw: unknown): DocScript {
  const s = ScriptSchema.parse(raw) as DocScript;
  const ids = new Set<string>();
  for (const seg of s.chapters.flatMap((c) => c.segments)) {
    if (ids.has(seg.id)) throw new Error(`Identifiant de segment dupliqué : ${seg.id}`);
    ids.add(seg.id);
  }
  return s;
}

const SYSTEM = `Tu es scénariste de documentaires historiques pour une chaîne marocaine de qualité (style "Al Jazeera Documentary" / "Arte").
Tu écris la narration dans la langue demandée (darija marocaine en écriture arabe, ou arabe standard), claire, élégante et rythmée, destinée à être lue à voix haute.
Règles :
- Exactitude historique absolue : n'utilise que des faits présents dans les sources fournies. Pas d'invention de dates, de chiffres ou de citations.
- Chaque affirmation datée ou chiffrée doit apparaître dans factCheck, avec status "verified" si une source fournie la confirme, sinon "to_verify".
- Phrases courtes (15 à 25 mots), une idée par phrase, pas de listes, pas de parenthèses, chiffres écrits en chiffres arabes occidentaux (1502).
- Structure : accroche forte, 5 à 7 chapitres chronologiques, conclusion qui relie le passé au présent.
- Chaque segment fait 40 à 90 mots et possède un visuel : kind "map" pour une carte ancienne, "archive" pour gravure/photo ancienne, "image" pour une photo actuelle.
- visual.query : 2 à 5 mots-clés en anglais ou en français pour chercher l'image sur Wikimedia Commons (ex. "Mazagan map 1737").
- visual.caption : courte légende arabe (lieu, date) affichée à l'écran.
- Ton respectueux de toutes les mémoires (marocaine, portugaise, juive, coloniale), sans jugement anachronique.`;

async function generateWithClaude(city: City, research: Research, targetSeconds: number, dialect: "darija" | "msa"): Promise<DocScript> {
  const client = new Anthropic();
  const sources = research.articles
    .map((a) => `### ${a.lang}:${a.title} (${a.url})\n${a.extract.slice(0, 40_000)}`)
    .join("\n\n");
  const words = targetWords(targetSeconds);
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 32000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "high", format: zodOutputFormat(ScriptSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Ville : ${city.nameFr} (${city.nameAr})${city.historicName ? `, nom historique ${city.historicName}` : ""}, région ${city.region}.
Langue de narration : ${dialect === "darija" ? "DARIJA MAROCAINE authentique (écrite en lettres arabes, comme on la parle à Casablanca ou El Jadida : كاين، ديال، بزاف، فين، دابا…), ton de conteur chaleureux et premium, sans tomber dans le familier vulgaire" : "arabe standard moderne (فصحى)"}.
Écris le scénario complet d'un documentaire de ${Math.round(targetSeconds / 60)} minutes : environ ${words} mots de narration au total.
city = "${city.slug}", language = "ar", dialect = "${dialect}", origin = "claude". Les identifiants de segments sont uniques (c1s1, c1s2...).
Les sources ci-dessous sont les SEULES autorisées ; reporte leurs URL dans "sources".

${sources}`,
      },
    ],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude a refusé la demande.");
  const parsed = response.parsed_output;
  if (!parsed) throw new Error("Réponse de Claude non conforme au schéma.");
  return validateScript({ ...parsed, dialect, origin: "claude" });
}

/** Brouillon automatique sans IA : découpe l'article arabe en segments. À relire avant production. */
export function autoDraft(city: City, research: Research, targetSeconds: number): DocScript {
  const ar = research.articles.find((a) => a.lang === "ar");
  const base = ar?.extract || research.articles[0].extract;
  const sentences = base
    .replace(/==+[^=]+==+/g, "\n")
    .split(/(?<=[.!؟?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25 && s.length < 400 && !/^[\s\p{P}\d]*$/u.test(s));
  const budget = targetWords(targetSeconds);
  const segments: { text: string }[] = [];
  let cur = "";
  let total = 0;
  for (const s of sentences) {
    if (total >= budget) break;
    cur = cur ? `${cur} ${s}` : s;
    const w = cur.split(/\s+/).length;
    if (w >= 55) {
      segments.push({ text: cur });
      total += w;
      cur = "";
    }
  }
  if (cur && total < budget) segments.push({ text: cur });
  const perChapter = Math.max(2, Math.ceil(segments.length / 5));
  const chapters = [];
  for (let i = 0; i < segments.length; i += perChapter) {
    const n: number = chapters.length + 1;
    chapters.push({
      id: `c${n}`,
      title: `الجزء ${n}`,
      segments: segments.slice(i, i + perChapter).map((s, j) => ({
        id: `c${n}s${j + 1}`,
        text: s.text,
        visual: { kind: "image" as const, query: city.commonsQueries[(i + j) % city.commonsQueries.length] },
      })),
    });
  }
  return {
    city: city.slug,
    language: "ar",
    title: city.nameAr,
    subtitle: city.historicName ? `${city.historicName} — ${city.nameFr}` : city.nameFr,
    logline: `رحلة في تاريخ مدينة ${city.nameAr}`,
    origin: "auto-draft",
    chapters,
    sources: research.articles.map((a) => ({ title: `Wikipedia (${a.lang}) — ${a.title}`, url: a.url })),
    factCheck: [{ claim: "Brouillon automatique : l'ensemble du texte doit être relu.", status: "to_verify" }],
  };
}

export async function runScript(
  projectId: string,
  city: City,
  opts: { targetSeconds: number; useClaude: boolean; dialect?: "darija" | "msa" },
  log: (m: string) => void,
): Promise<{ script: DocScript; warnings: string[] }> {
  const warnings: string[] = [];
  const existing = projectFile(projectId, "script.json");
  if (fs.existsSync(existing)) {
    const s = validateScript(readJson(existing));
    log(`Scénario existant conservé (${countWords(s)} mots, origine : ${s.origin})`);
    return { script: s, warnings };
  }
  let script: DocScript | null = null;
  const dialect = opts.dialect || "darija";
  const curated = [`${city.slug}.${dialect === "msa" ? "fusha" : "darija"}.json`, `${city.slug}.json`]
    .map((f) => path.join(config.root, "config", "scripts", f))
    .find((f) => fs.existsSync(f));
  if (curated) {
    script = validateScript(readJson(curated));
    log(`Scénario préparé chargé : « ${script.title} »`);
  } else if (opts.useClaude && config.keys.anthropic) {
    const research = readJson<Research>(projectFile(projectId, "research.json"));
    log("Rédaction du scénario par Claude à partir des sources…");
    script = await generateWithClaude(city, research, opts.targetSeconds, dialect);
    log(`Scénario rédigé par Claude : ${countWords(script)} mots`);
  } else {
    const research = readJson<Research>(projectFile(projectId, "research.json"));
    script = autoDraft(city, research, opts.targetSeconds);
    warnings.push("Scénario = brouillon automatique (clé ANTHROPIC_API_KEY absente). Relisez-le avant de valider.");
    log("Clé Claude absente : brouillon automatique généré depuis Wikipédia.");
  }
  const toVerify = script.factCheck.filter((f) => f.status === "to_verify").length;
  if (toVerify) warnings.push(`${toVerify} affirmation(s) marquée(s) « à vérifier » dans le scénario.`);
  const words = countWords(script);
  const target = targetWords(opts.targetSeconds);
  if (words < target * 0.75) warnings.push(`Narration courte (${words} mots pour ~${target} visés) : des pauses seront ajoutées.`);
  writeJson(existing, script);
  return { script, warnings };
}
