"""Recherche et téléchargement d'images libres sur Wikimedia Commons, avec registre des droits.

Ne garde que les licences : domaine public, CC0, CC BY, CC BY-SA (attribution obligatoire).
Usage : python commons_fetch.py queries.tsv outdir rights_register.csv
queries.tsv : clé<TAB>requête<TAB>nombre
"""
import urllib.error, csv, json, os, re, sys, time, urllib.parse, urllib.request

API = "https://commons.wikimedia.org/w/api.php"
UA = {"User-Agent": "DocFootMarocPipeline/0.1 (https://github.com/kaouiakram-bit/shopify-agent)"}
OK = re.compile(r"^(public domain|pd|cc0|cc[- ]by(-sa)?[- ]?\d)", re.I)


def get(params):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json"})
    req = urllib.request.Request(url, headers=UA)
    return json.load(urllib.request.urlopen(req, timeout=60))


def fetch(url, tries=6):
    for k in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == tries - 1:
                raise
            time.sleep(5 * (k + 1))


def strip(h):
    return re.sub(r"<[^>]+>", "", h or "").strip()


def main(qfile, outdir, reg):
    os.makedirs(outdir, exist_ok=True)
    rows = []
    seen = set()
    for line in open(qfile, encoding="utf-8"):
        if not line.strip() or line.startswith("#"):
            continue
        key, q, n = line.rstrip("\n").split("\t")
        r = get(dict(action="query", generator="search", gsrsearch=f"{q} filetype:bitmap",
                     gsrnamespace=6, gsrlimit=30, prop="imageinfo",
                     iiprop="url|extmetadata|size|mime", iiurlwidth=1280))
        time.sleep(4)
        pages = sorted(r.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
        got = 0
        for p in pages:
            if got >= int(n):
                break
            ii = p.get("imageinfo", [{}])[0]
            md = ii.get("extmetadata", {})
            lic = strip(md.get("LicenseShortName", {}).get("value"))
            if not OK.match(lic) or ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            if ii.get("width", 0) < 1000 or p["title"] in seen:
                continue
            seen.add(p["title"])
            ext = ".png" if ii["mime"] == "image/png" else ".jpg"
            fn = f"{key}_{got+1}{ext}"
            try:
                data = fetch(ii.get("thumburl") or ii["url"])
            except Exception as e:
                print("échec", p["title"], e, file=sys.stderr); continue
            open(os.path.join(outdir, fn), "wb").write(data)
            rows.append(dict(fichier=fn, cle=key, titre=p["title"],
                             auteur=strip(md.get("Artist", {}).get("value"))[:200],
                             licence=lic, url_licence=md.get("LicenseUrl", {}).get("value", ""),
                             source=ii.get("descriptionurl", ""),
                             description=strip(md.get("ImageDescription", {}).get("value"))[:300],
                             date=strip(md.get("DateTimeOriginal", {}).get("value"))[:40],
                             modifications="recadrage 16:9, mouvement lent (Ken Burns), étalonnage", statut="à valider"))
            got += 1
            time.sleep(3)
        print(key, got, file=sys.stderr)
    with open(reg, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)


if __name__ == "__main__":
    main(*sys.argv[1:4])
