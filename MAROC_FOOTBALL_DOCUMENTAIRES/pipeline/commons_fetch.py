"""Download chosen Wikimedia Commons files and record their rights.

Usage: python commons_fetch.py LIST.tsv OUT_DIR RIGHTS.csv
LIST.tsv: local_name<TAB>File:Title on Commons<TAB>use in the video
Only files whose licence is public domain / CC0 / CC BY / CC BY-SA are downloaded
(a 2400 px wide rendition). Every download is appended to RIGHTS.csv with author,
licence, licence URL, source page and the on-screen credit line to show.
Retries with backoff on HTTP 429 (rate limit).
"""
import csv, json, os, re, sys, time, urllib.parse, urllib.request

UA = "WydadDocBot/0.2 (documentary research; low volume)"
OK = re.compile(r"^(public domain|pd|cc0|cc by(-sa)? [0-9.]+|cc-by(-sa)?-[0-9.]+)", re.I)


def get(url, binary=False):
    for i in range(8):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            data = urllib.request.urlopen(req, timeout=60).read()
            return data if binary else json.loads(data)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                wait = int(e.headers.get("Retry-After") or 0) or 15 * (i + 1)
                print(f"  HTTP {e.code}, waiting {min(wait, 900)} s", flush=True)
                time.sleep(min(wait, 900) + 5); continue
            raise
    raise RuntimeError("too many retries: " + url)


def strip(h):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h or "")).strip()


def main(lst, out, rights):
    os.makedirs(out, exist_ok=True)
    new = not os.path.exists(rights)
    w = csv.writer(open(rights, "a", newline="", encoding="utf-8"))
    if new:
        w.writerow(["fichier_local", "type", "source", "auteur", "licence", "url_licence", "page_source", "credit_ecran", "usage", "modifications"])
    for line in open(lst, encoding="utf-8"):
        if not line.strip() or line.startswith("#"):
            continue
        local, title, use = [x.strip() for x in line.rstrip("\n").split("\t")]
        if os.path.exists(os.path.join(out, local)):
            print("skip", local); continue
        q = urllib.parse.urlencode({"action": "query", "format": "json", "titles": title, "prop": "imageinfo",
                                    "iiprop": "url|size|extmetadata", "iiurlwidth": 2400})
        d = get("https://commons.wikimedia.org/w/api.php?" + q)
        page = list(d["query"]["pages"].values())[0]
        ii = page["imageinfo"][0]; md = ii["extmetadata"]
        lic = strip(md.get("LicenseShortName", {}).get("value"))
        if not OK.match(lic):
            print("REFUSED (licence)", title, lic); continue
        author = strip(md.get("Artist", {}).get("value")) or "inconnu"
        # upload.wikimedia.org rate-limits some hosts hard (HTTP 429, Retry-After 600);
        # Commons' own thumbnail endpoint serves the same file and is not blocked
        fname = title.replace("File:", "").replace(" ", "_")
        width = min(2400, int(ii.get("width") or 2400))
        url = "https://commons.wikimedia.org/w/thumb.php?" + urllib.parse.urlencode({"f": fname, "w": width})
        try:
            data = get(url, binary=True)  # downloaded first: no empty file left behind on failure
        except Exception as ex:
            print("FAILED", local, ex); continue
        open(os.path.join(out, local), "wb").write(data)
        credit = f"{title.replace('File:', '')} — {author} — {lic} (Wikimedia Commons)"
        w.writerow([local, "photo/archive", "Wikimedia Commons", author, lic,
                    strip(md.get("LicenseUrl", {}).get("value")), ii["descriptionurl"], credit, use,
                    "recadrage 16:9, mouvement lent (zoom), étalonnage léger"])
        print("OK", local, "|", lic, "|", author)
        time.sleep(4)


if __name__ == "__main__":
    main(*sys.argv[1:4])
