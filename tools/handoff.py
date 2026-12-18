#!/usr/bin/env python3
"""Update HANDOFF.md bagian 'Sesi #26' (antara penanda) + centang item Tahap F. Pakai: python3 tools/handoff.py "<teks sesi>" F1 F2 ..."""
import re, sys
text = sys.argv[1]; done = sys.argv[2:]
p = 'HANDOFF.md'; s = open(p).read()
blk = '<!--S26-->\n' + text.strip() + '\n<!--/S26-->'
if '<!--S26-->' in s: s = re.sub(r'<!--S26-->.*?<!--/S26-->', lambda m: blk, s, flags=re.S)
else: s = s.replace('# HANDOFF — Apotheosis\n', '# HANDOFF — Apotheosis\n' + blk + '\n\n', 1)
for f in done:
    s = re.sub(r'- \[[ ~]\] %s ' % f, '- [x] %s ' % f, s, count=1)
open(p, 'w').write(s)
q = 'docs/RENCANA-UI.md'; r = open(q).read()
for f in done:
    r = re.sub(r'- \[[ ~]\] (\([^)]*\) )?%s ' % f, '- [x] %s ' % f, r, count=1)
open(q, 'w').write(r)
