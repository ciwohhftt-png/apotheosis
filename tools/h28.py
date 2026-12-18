#!/usr/bin/env python3
"""Tulis/timpa blok 'Sesi #28' di HANDOFF.md (antara <!--S28-->). Pakai: python3 tools/h28.py '<teks>'"""
import re, sys
s = open('HANDOFF.md').read(); blk = '<!--S28-->\n' + sys.argv[1].strip() + '\n<!--/S28-->'
if '<!--S28-->' in s: s = re.sub(r'<!--S28-->.*?<!--/S28-->', lambda m: blk, s, flags=re.S)
else: s = s.replace('# HANDOFF — Apotheosis\n', '# HANDOFF — Apotheosis\n' + blk + '\n\n', 1)
open('HANDOFF.md', 'w').write(s)
