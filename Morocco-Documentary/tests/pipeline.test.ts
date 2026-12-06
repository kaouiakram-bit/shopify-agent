import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "mdoc-test-"));

const { isReusableLicense } = await import("../server/pipeline/assets.ts");
const { splitCues, toSrt, twoLines, clipCues } = await import("../server/pipeline/subtitles.ts");
const { buildTimeline, INTRO_SEC, OUTRO_SEC } = await import("../server/pipeline/timeline.ts");
const { validateScript, countWords, autoDraft } = await import("../server/pipeline/script.ts");
const { assertApprovedForFullRender, approve, productionFingerprint, ApprovalError } = await import("../server/pipeline/approval.ts");
const { createProject, projectFile, getCity, loadProject } = await import("../server/lib/store.ts");
const { readJson, writeJson } = await import("../server/lib/util.ts");

const curated = validateScript(readJson(path.resolve("config/scripts/el-jadida.darija.json")));
const city = getCity("el-jadida");

test("licences : seules les licences libres réutilisables sont acceptées", () => {
  for (const ok of ["Public domain", "CC0", "CC BY 2.0", "CC BY-SA 4.0", "CC BY-SA 3.0"]) assert.ok(isReusableLicense(ok), ok);
  for (const ko of ["CC BY-NC 2.0", "CC BY-ND 4.0", "CC BY-NC-SA 3.0", "Fair use", "", undefined]) assert.ok(!isReusableLicense(ko as string), String(ko));
});

test("sous-titres : découpage arabe, minutage contigu et borné", () => {
  const text = curated.chapters[0].segments[0].text;
  const cues = splitCues(text, 10, 30);
  assert.ok(cues.length >= 3);
  assert.equal(cues[0].start, 10);
  assert.ok(Math.abs(cues[cues.length - 1].end - 40) < 0.1);
  for (let i = 1; i < cues.length; i++) assert.ok(cues[i].start >= cues[i - 1].end);
  for (const c of cues) assert.ok(c.text.length <= 80, `trop long : ${c.text}`);
  assert.equal(cues.map((c) => c.text).join(" ").replace(/\s+/g, " "), text.replace(/\s+/g, " "));
});

test("sous-titres : SRT avec marques RTL et deux lignes maximum", () => {
  const srt = toSrt([{ start: 1.5, end: 4.25, text: "تقف مدينة حملت عبر القرون أسماء كثيرة، سماها الجغرافيون مازيغن" }]);
  assert.match(srt, /^1\n00:00:01,500 --> 00:00:04,250\n/);
  assert.ok(srt.includes("‏"));
  assert.ok(twoLines("كلمة ".repeat(20).trim()).length === 2);
  assert.equal(clipCues([{ start: 58, end: 62, text: "x" }, { start: 63, end: 65, text: "y" }], 60).length, 1);
});

test("scénario Mazagan : valide, sourcé, sans doublon", () => {
  assert.equal(curated.origin, "curated");
  assert.ok(countWords(curated) > 700);
  assert.ok(curated.sources.length >= 3);
  for (const seg of curated.chapters.flatMap((c) => c.segments)) {
    for (const pin of seg.visual.pin || []) assert.match(pin, /^File:/);
  }
  assert.throws(() => validateScript({ ...curated, chapters: [{ ...curated.chapters[0], segments: [curated.chapters[0].segments[0], curated.chapters[0].segments[0]] }] }));
});

test("brouillon automatique sans clé IA : scénario valide", () => {
  const draft = autoDraft(city, { city: "el-jadida", fetchedAt: "", archives: [], stockVideo: [], notes: [], articles: [{ lang: "ar", title: "الجديدة", url: "https://ar.wikipedia.org", extract: "الجديدة مدينة مغربية على ساحل المحيط الأطلسي في جهة الدار البيضاء سطات. ".repeat(80) }] }, 600);
  validateScript(draft);
  assert.equal(draft.origin, "auto-draft");
});

function fakeNarration(seconds = 25) {
  const clips = curated.chapters.flatMap((c) => c.segments).map((s) => ({ segmentId: s.id, file: `audio/${s.id}.mp3`, duration: seconds, textHash: "x" }));
  return { provider: "silent" as const, voice: "none", clips };
}

test("montage : durée proche de 10 minutes, narration ordonnée, sous-titres alignés", () => {
  const asset = { id: "a1", file: "assets/x.jpg", title: "File:X.jpg", source: "wikimedia" as const, sourceUrl: "", author: "A", license: "CC BY 2.0", width: 2000, height: 1300, type: "image" as const, isHistoric: false, segmentIds: ["c1s1", "c2s1"] };
  const { timeline, warnings } = buildTimeline({ script: curated, narration: fakeNarration(25), assets: [asset], city, fps: 30, width: 1920, height: 1080, targetSeconds: 600, musicSrc: "audio/music.mp3" });
  const secs = timeline.durationInFrames / 30;
  assert.ok(secs >= 580 && secs <= 640, `durée ${secs}`);
  assert.equal(warnings.length, 0);
  for (let i = 1; i < timeline.narration.length; i++) assert.ok(timeline.narration[i].start >= timeline.narration[i - 1].start + timeline.narration[i - 1].duration);
  // Ouverture « cold open » : un premier passage narré, puis le titre.
  assert.equal(timeline.scenes[0].kind, "segment");
  assert.equal(timeline.scenes[0].start, 0);
  assert.equal(timeline.scenes[1].kind, "intro");
  assert.equal(timeline.scenes[1].duration, INTRO_SEC * 30);
  assert.equal(timeline.scenes[2].kind, "chapter");
  assert.equal(timeline.scenes.at(-1)!.kind, "outro");
  assert.equal(timeline.scenes.at(-1)!.duration, OUTRO_SEC * 30);
  assert.ok(timeline.cues[0].start > 0 && timeline.cues[0].start < 1);
  // scènes contiguës
  for (let i = 1; i < timeline.scenes.length; i++) assert.equal(timeline.scenes[i].start, timeline.scenes[i - 1].start + timeline.scenes[i - 1].duration);
});

test("montage : narration trop courte → avertissement", () => {
  const { warnings } = buildTimeline({ script: curated, narration: fakeNarration(5), assets: [], city, fps: 30, width: 1920, height: 1080, targetSeconds: 600 });
  assert.ok(warnings.some((w) => w.includes("inférieure à la cible")));
});

test("validation obligatoire : pas de rendu complet sans extrait validé et à jour", () => {
  const p = createProject("el-jadida");
  for (const f of ["script.json", "assets.json", "narration.json", "timeline.json"]) writeJson(projectFile(p.id, f), { f });
  assert.throws(() => assertApprovedForFullRender(p), ApprovalError); // pas d'extrait
  p.preview = { file: "out/preview.mp4", seconds: 60, fingerprint: productionFingerprint(p.id), renderedAt: "" };
  assert.throws(() => assertApprovedForFullRender(p), ApprovalError); // pas validé
  assert.throws(() => approve(p, "mauvaise-empreinte"), ApprovalError);
  approve(p, p.preview.fingerprint);
  assert.doesNotThrow(() => assertApprovedForFullRender(p));
  writeJson(projectFile(p.id, "script.json"), { modifie: true }); // le scénario change après validation
  assert.throws(() => assertApprovedForFullRender(p), /a changé/);
  assert.ok(loadProject(p.id));
});

test("darija : lecture orale des nombres et des dates", async () => {
  const { darijaNumber, spokenDarija } = await import("../server/pipeline/darija.ts");
  assert.equal(darijaNumber(1502), "ألف وخمس مية وجوج");
  assert.equal(darijaNumber(1514), "ألف وخمس مية وربعطاش");
  assert.equal(darijaNumber(1769), "ألف وسبع مية وتسعة وستين");
  assert.equal(darijaNumber(2004), "ألفين وربعة");
  assert.equal(darijaNumber(96), "ستة وتسعين");
  assert.equal(spokenDarija("فعام 1820 خدات"), "فعام ألف وتمن مية وعشرين خدات");
  assert.equal(curated.dialect, "darija");
});
