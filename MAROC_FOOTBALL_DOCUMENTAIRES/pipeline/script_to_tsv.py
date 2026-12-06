"""Convertit script.md (scènes ## [Sxx] titre | visuel, références {Cxx}) en narration.tsv : scene<TAB>phrase."""
import re, sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf-8").read()
out = []
for blk in re.split(r'^## ', s, flags=re.M)[1:]:
    head, *body = blk.split('\n')
    sid = re.match(r'\[(S\w+)\]', head).group(1)
    for line in body:
        t = re.sub(r'\s*\{C\d+\}', '', line).strip()
        if not t:
            continue
        for sent in re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-Ý«])', t):
            out.append(f"{sid}\t{sent}")
open(dst, 'w', encoding="utf-8").write('\n'.join(out) + '\n')
words = sum(len(l.split('\t')[1].split()) for l in out)
print(f"{len(out)} phrases, {words} mots, ~{words/140:.1f} min à 140 mots/min")
