import { httpJson, sleep, writeJson } from "../lib/util.js";
import { projectFile } from "../lib/store.js";
import { config } from "../lib/config.js";
import type { City } from "../lib/types.js";

export interface WikiArticle { lang: string; title: string; url: string; extract: string; wikidata?: string }
export interface ArchiveItem { identifier: string; title: string; mediatype: string; year?: string; license?: string; url: string; reusable: boolean }
export interface Research {
  city: string;
  fetchedAt: string;
  articles: WikiArticle[];
  wikidata?: { id: string; coordinates?: { lat: number; lon: number }; inception?: string; heritage?: string[] };
  archives: ArchiveItem[];
  stockVideo: { provider: string; url: string; license: string; title: string }[];
  notes: string[];
}

async function wikiArticle(lang: string, title: string): Promise<WikiArticle | null> {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&prop=extracts|pageprops|info&inprop=url&explaintext=1&redirects=1&titles=${encodeURIComponent(title)}`;
  const d = await httpJson(url);
  const page: any = Object.values(d?.query?.pages || {})[0];
  if (!page || page.missing !== undefined || !page.extract) return null;
  return { lang, title: page.title, url: page.fullurl, extract: page.extract as string, wikidata: page.pageprops?.wikibase_item };
}

async function wikidataFacts(id: string) {
  const d = await httpJson(`https://www.wikidata.org/wiki/Special:EntityData/${id}.json`);
  const e = d.entities?.[id];
  const claim = (p: string) => e?.claims?.[p] || [];
  const coord = claim("P625")[0]?.mainsnak?.datavalue?.value;
  const inception = claim("P571")[0]?.mainsnak?.datavalue?.value?.time;
  const heritage = claim("P1435").map((c: any) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
  return { id, coordinates: coord ? { lat: coord.latitude, lon: coord.longitude } : undefined, inception, heritage };
}

const REUSABLE = /publicdomain|creativecommons\.org\/(licenses\/(by|by-sa)\/|publicdomain)/i;

async function internetArchive(query: string): Promise<ArchiveItem[]> {
  const q = `(title:(${query}) OR subject:(${query})) AND mediatype:(texts OR image OR movies)`;
  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=mediatype&fl[]=year&fl[]=licenseurl&rows=40&output=json`;
  const d = await httpJson(url);
  return (d.response?.docs || []).map((x: any) => {
    const year = x.year ? String(x.year) : undefined;
    const old = year ? Number(year) < 1930 : false; // œuvres antérieures à 1930 : en principe domaine public (à vérifier)
    return {
      identifier: x.identifier,
      title: Array.isArray(x.title) ? x.title[0] : x.title,
      mediatype: x.mediatype,
      year,
      license: x.licenseurl,
      url: `https://archive.org/details/${x.identifier}`,
      reusable: (x.licenseurl && REUSABLE.test(x.licenseurl)) || old,
    } as ArchiveItem;
  });
}

async function pexelsVideos(query: string) {
  if (!config.keys.pexels) return [];
  const d = await httpJson(`https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=10&orientation=landscape`, {
    headers: { Authorization: config.keys.pexels },
  });
  return (d.videos || []).map((v: any) => ({ provider: "pexels", url: v.url, license: "Pexels License", title: `${query} — ${v.user?.name}` }));
}

export async function runResearch(projectId: string, city: City, log: (m: string) => void): Promise<Research> {
  const r: Research = { city: city.slug, fetchedAt: new Date().toISOString(), articles: [], archives: [], stockVideo: [], notes: [] };
  const wanted: [string, string][] = [
    ["ar", city.wiki.ar], ["fr", city.wiki.fr], ["en", city.wiki.en],
    ...Object.entries(city.extraWiki || {}).flatMap(([lang, titles]) => (titles || []).map((t) => [lang, t] as [string, string])),
  ];
  for (const [lang, title] of wanted) {
    try {
      const a = await wikiArticle(lang, title);
      if (a) {
        r.articles.push(a);
        log(`Wikipédia (${lang}) : « ${a.title} » — ${a.extract.length} caractères`);
      } else r.notes.push(`Article introuvable : ${lang}:${title}`);
    } catch (e) {
      r.notes.push(`Wikipédia ${lang}:${title} indisponible (${(e as Error).message})`);
    }
    await sleep(300);
  }
  const qid = r.articles.find((a) => a.wikidata)?.wikidata;
  if (qid) {
    try {
      r.wikidata = await wikidataFacts(qid);
      log(`Wikidata ${qid} : coordonnées et statut patrimonial récupérés`);
    } catch (e) {
      r.notes.push(`Wikidata indisponible : ${(e as Error).message}`);
    }
  }
  for (const q of city.archiveQueries) {
    try {
      const items = await internetArchive(q);
      r.archives.push(...items.filter((i) => !r.archives.some((x) => x.identifier === i.identifier)));
    } catch (e) {
      r.notes.push(`Internet Archive indisponible pour « ${q} » : ${(e as Error).message}`);
    }
  }
  log(`Internet Archive : ${r.archives.length} documents (${r.archives.filter((a) => a.reusable).length} réutilisables a priori)`);
  try {
    r.stockVideo = await pexelsVideos(`${city.nameFr} Morocco`);
    if (!config.keys.pexels) r.notes.push("Vidéos modernes Pexels : clé PEXELS_API_KEY absente (optionnel).");
  } catch (e) {
    r.notes.push(`Pexels : ${(e as Error).message}`);
  }
  if (r.articles.length === 0) throw new Error("Aucune source historique n'a pu être récupérée (réseau ?).");
  writeJson(projectFile(projectId, "research.json"), r);
  return r;
}
