import fs from "node:fs";
import path from "node:path";
import { httpFetch, httpJson, sleep, slugify, writeJson, readJson } from "../lib/util.js";
import { projectFile } from "../lib/store.js";
import type { Asset, City, DocScript, Segment } from "../lib/types.js";

/** Licences acceptées : domaine public, CC0, CC BY, CC BY-SA (réutilisation commerciale + modification autorisées). */
export function isReusableLicense(short: string | undefined): boolean {
  if (!short) return false;
  const s = short.toLowerCase();
  if (/\bnc\b|non-?commercial|\bnd\b|no-?deriv|fair use|copyrighted|all rights/.test(s)) return false;
  return /public domain|^pd\b|pd-|cc0|cc[- ]by(-sa)?[- ]\d|^cc by|attribution|no restrictions/.test(s);
}

interface Candidate {
  title: string;
  url: string; // miniature haute définition
  descriptionUrl: string;
  width: number;
  height: number;
  license: string;
  licenseUrl?: string;
  author: string;
  year?: number;
  mime: string;
}

const strip = (html: string | undefined) => (html || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

function toCandidates(pages: any[]): Candidate[] {
  const out: Candidate[] = [];
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    const m = ii.extmetadata || {};
    const yearMatch = strip(m.DateTimeOriginal?.value).match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
    out.push({
      title: p.title,
      url: ii.thumburl || ii.url,
      descriptionUrl: ii.descriptionurl,
      width: ii.width,
      height: ii.height,
      license: strip(m.LicenseShortName?.value) || "inconnue",
      licenseUrl: strip(m.LicenseUrl?.value) || undefined,
      author: strip(m.Artist?.value).slice(0, 120) || "Auteur inconnu",
      year: yearMatch ? Number(yearMatch[1]) : undefined,
      mime: ii.mime,
    });
  }
  return out;
}

const API = "https://commons.wikimedia.org/w/api.php";
const PROPS = "prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1920&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|DateTimeOriginal";

async function commonsSearch(query: string, limit = 20): Promise<Candidate[]> {
  const url = `${API}?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}&${PROPS}`;
  const d = await httpJson(url);
  const pages = Object.values(d?.query?.pages || {}).sort((a: any, b: any) => (a.index ?? 0) - (b.index ?? 0));
  return toCandidates(pages);
}

/** Métadonnées de fichiers Commons, par lots de 40 (une requête pour tout le scénario). */
async function commonsFiles(titles: string[]): Promise<Map<string, Candidate>> {
  const out = new Map<string, Candidate>();
  const uniq = [...new Set(titles.map((t) => t.replace(/_/g, " ")))];
  for (let i = 0; i < uniq.length; i += 40) {
    const batch = uniq.slice(i, i + 40);
    const url = `${API}?action=query&format=json&titles=${encodeURIComponent(batch.join("|"))}&${PROPS}`;
    const d = await httpJson(url);
    const norm = new Map<string, string>((d?.query?.normalized || []).map((n: any) => [n.to, n.from]));
    const pages = Object.values(d?.query?.pages || {}).filter((p: any) => p.missing === undefined);
    for (const c of toCandidates(pages)) {
      out.set(c.title, c);
      const from = norm.get(c.title);
      if (from) out.set(from, c);
    }
    await sleep(500);
  }
  return out;
}

function acceptable(c: Candidate, historic: boolean) {
  if (!isReusableLicense(c.license)) return false;
  if (!/image\/(jpeg|png|tiff|webp)/.test(c.mime)) return false;
  const minW = historic ? 700 : 1200;
  if (c.width < minW) return false;
  const ratio = c.width / c.height;
  return ratio > 0.45 && ratio < 3.2; // évite bannières et images trop étroites
}

function score(c: Candidate, historic: boolean) {
  let s = 0;
  const ratio = c.width / c.height;
  s += ratio >= 1.2 ? 3 : ratio >= 0.9 ? 1 : 0; // paysage préféré
  s += Math.min(c.width / 2000, 2);
  if (historic && (/public domain|pd/i.test(c.license) || (c.year && c.year < 1950))) s += 3;
  if (!historic && c.year && c.year >= 2005) s += 1;
  return s;
}

export function estimateSeconds(seg: Segment) {
  return seg.text.split(/\s+/).filter(Boolean).length / 1.9 + 0.8;
}

export function shotsNeeded(seg: Segment) {
  return Math.max(1, Math.min(4, Math.round(estimateSeconds(seg) / 8)));
}

async function download(c: Candidate, destDir: string, idx: number): Promise<string> {
  const ext = c.url.match(/\.(jpe?g|png|webp)(\?|$)/i)?.[1]?.toLowerCase().replace("jpeg", "jpg") || "jpg";
  const name = `${String(idx).padStart(3, "0")}-${slugify(c.title.replace(/^File:/, ""))}.${ext}`;
  const file = path.join(destDir, name);
  if (!fs.existsSync(file)) {
    const tryUrl = async (u: string) => {
      try {
        const res = await httpFetch(u, {}, 2);
        if (!res.ok) return false;
        fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
        return true;
      } catch {
        return false;
      }
    };
    let ok = await tryUrl(c.url);
    if (!ok) {
      // Repli : miniature légèrement plus petite (servie par le cache de miniatures, moins sollicité que les originaux)
      const w = Math.min(1600, Math.floor(c.width * 0.9));
      try {
        const d = await httpJson(`${API}?action=query&format=json&titles=${encodeURIComponent(c.title)}&prop=imageinfo&iiprop=url&iiurlwidth=${w}`);
        const alt = (Object.values(d?.query?.pages || {})[0] as any)?.imageinfo?.[0]?.thumburl;
        if (alt && alt !== c.url) ok = await tryUrl(alt);
      } catch {
        /* ignoré : signalé ci-dessous */
      }
    }
    if (!ok) throw new Error(`Téléchargement impossible : ${c.title}`);
    await sleep(250);
  }
  return `assets/${name}`;
}

export async function runAssets(projectId: string, city: City, script: DocScript, log: (m: string) => void): Promise<{ assets: Asset[]; warnings: string[] }> {
  const manifestFile = projectFile(projectId, "assets.json");
  const destDir = projectFile(projectId, "assets");
  fs.mkdirSync(destDir, { recursive: true });
  const warnings: string[] = [];
  const existing = readJson<Asset[]>(manifestFile, []);
  const used = new Map<string, Asset>(existing.map((a) => [a.title, a]));
  const cache = new Map<string, Candidate[]>();
  const search = async (q: string) => {
    if (!cache.has(q)) {
      try {
        cache.set(q, await commonsSearch(q));
      } catch (e) {
        warnings.push(`Recherche Commons « ${q} » échouée : ${(e as Error).message}`);
        cache.set(q, []);
      }
      await sleep(400);
    }
    return cache.get(q)!;
  };
  const assets: Asset[] = [];
  const add = async (c: Candidate, seg: Segment, historic: boolean) => {
    let a = used.get(c.title);
    if (!a) {
      const file = await download(c, destDir, used.size + 1);
      a = {
        id: `a${used.size + 1}`,
        file,
        title: c.title,
        source: "wikimedia",
        sourceUrl: c.descriptionUrl,
        author: c.author,
        license: c.license,
        licenseUrl: c.licenseUrl,
        width: c.width,
        height: c.height,
        type: "image",
        isHistoric: historic || /public domain/i.test(c.license) || (c.year !== undefined && c.year < 1950),
        segmentIds: [],
      };
      used.set(c.title, a);
    }
    if (!a.segmentIds.includes(seg.id)) a.segmentIds.push(seg.id);
    if (!assets.includes(a)) assets.push(a);
  };

  const segments = script.chapters.flatMap((c) => c.segments);
  let pinned = new Map<string, Candidate>();
  const allPins = segments.flatMap((s) => s.visual.pin || []);
  if (allPins.length) {
    try {
      pinned = await commonsFiles(allPins);
      log(`Archives imposées par le scénario : ${pinned.size ? new Set(pinned.values()).size : 0}/${new Set(allPins).size} trouvées sur Wikimedia Commons`);
    } catch (e) {
      warnings.push(`Métadonnées Commons indisponibles : ${(e as Error).message}`);
    }
  }
  for (const seg of segments) {
    // Archives imposées par le scénario = choix éditorial vérifié : on ne les complète pas par des recherches hasardeuses.
    const need = seg.visual.pin?.length ? Math.min(seg.visual.pin.length, 4) : shotsNeeded(seg);
    const historic = seg.visual.kind === "map" || seg.visual.kind === "archive";
    const picked: Candidate[] = [];
    const taken = (c: Candidate) => picked.some((p) => p.title === c.title);
    const globallyUsed = (c: Candidate) => [...used.values()].some((a) => a.title === c.title && a.segmentIds.length > 0 && !a.segmentIds.includes(seg.id));
    // 1. fichiers imposés par le scénario
    for (const t of seg.visual.pin || []) {
      const c = pinned.get(t.replace(/_/g, " "));
      if (!c) warnings.push(`Fichier imposé introuvable (${seg.id}) : ${t}`);
      else if (!isReusableLicense(c.license)) warnings.push(`Fichier imposé écarté (licence ${c.license}) : ${t}`);
      else if (!taken(c)) picked.push(c);
    }
    // 2. recherche par mots-clés du segment, puis requêtes générales de la ville
    const queries = [seg.visual.query, ...city.commonsQueries].filter(Boolean) as string[];
    for (const q of picked.length >= need ? [] : queries) {
      if (picked.length >= need) break;
      const ranked = (await search(q)).filter((c) => acceptable(c, historic) && !taken(c)).sort((a, b) => score(b, historic) - score(a, historic));
      for (const c of ranked.filter((c) => !globallyUsed(c))) {
        if (picked.length >= need) break;
        picked.push(c);
      }
    }
    // 3. dernier recours : réutiliser une image déjà employée
    if (picked.length === 0 && city.commonsQueries.length) {
      const any = (await search(city.commonsQueries[0])).filter((c) => acceptable(c, false));
      if (any[0]) picked.push(any[0]);
    }
    if (picked.length === 0) {
      warnings.push(`Aucune image libre trouvée pour ${seg.id} — un fond animé sera utilisé.`);
      continue;
    }
    for (const c of picked) {
      try {
        await add(c, seg, historic);
      } catch (e) {
        warnings.push((e as Error).message);
      }
    }
    log(`Médias ${seg.id} : ${picked.map((c) => c.title.replace(/^File:/, "")).join(" · ")}`);
  }
  const all = [...used.values()];
  writeJson(manifestFile, all);
  writeCredits(projectId, all, script);
  log(`${all.length} médias sous licence libre téléchargés, crédits générés.`);
  return { assets: all, warnings };
}

export function writeCredits(projectId: string, assets: Asset[], script: DocScript) {
  const lines = [
    `CRÉDITS — ${script.title} / ${script.subtitle}`,
    "",
    "IMAGES (Wikimedia Commons et autres sources libres) :",
    ...assets.map((a) => `- ${a.title.replace(/^File:/, "")} — ${a.author} — ${a.license}${a.licenseUrl ? ` (${a.licenseUrl})` : ""} — ${a.sourceUrl}`),
    "",
    "SOURCES HISTORIQUES :",
    ...script.sources.map((s) => `- ${s.title} — ${s.url}`),
    "",
    "Les œuvres sous licence CC BY-SA restent sous cette licence ; la vidéo finale doit mentionner ces crédits (générique de fin + description de publication).",
  ];
  fs.writeFileSync(projectFile(projectId, "CREDITS.txt"), lines.join("\n"));
}
