"""Fetch plain-text extract of a Wikipedia article (any language). Usage: wiki_fetch.py LANG "Title" OUT.txt"""
import json, sys, time, urllib.parse, urllib.request
UA = "FootDocResearch/0.1 (non-commercial research script)"
def fetch(lang, title):
    q = urllib.parse.urlencode({"action":"query","prop":"extracts|revisions","rvprop":"ids|timestamp","explaintext":1,"format":"json","redirects":1,"titles":title})
    url = f"https://{lang}.wikipedia.org/w/api.php?{q}"
    for i in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            d = json.load(urllib.request.urlopen(req, timeout=30))
            p = list(d["query"]["pages"].values())[0]
            return p.get("title"), p.get("extract",""), p.get("revisions",[{}])[0]
        except Exception as e:
            print("retry", e, file=sys.stderr); time.sleep(3*(i+1))
    raise SystemExit("failed")
if __name__ == "__main__":
    t, txt, rev = fetch(sys.argv[1], sys.argv[2])
    open(sys.argv[3], "w").write(f"# {t} ({sys.argv[1]}.wikipedia) revid={rev.get('revid')} ts={rev.get('timestamp')}\n\n{txt}")
    print(t, len(txt), rev.get("revid"))
