#!/usr/bin/env python3
"""Tulis/timpa blok sesi di HANDOFF.md (antara <!--TAG-->). Pakai: python3 tools/hblock.py S29 '<teks>'"""
import re, sys
tag, text = sys.argv[1], sys.argv[2].strip()
s = open('HANDOFF.md').read(); blk = '<!--%s-->\n%s\n<!--/%s-->' % (tag, text, tag)
if '<!--%s-->' % tag in s: s = re.sub(r'<!--%s-->.*?<!--/%s-->' % (tag, tag), lambda m: blk, s, flags=re.S)
else: s = s.replace('# HANDOFF — Apotheosis\n', '# HANDOFF — Apotheosis\n' + blk + '\n\n', 1)
open('HANDOFF.md', 'w').write(s)
