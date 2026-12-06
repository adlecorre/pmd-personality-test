#!/usr/bin/env python3
"""Build the web font, public/fonts/pkmn-mystery-dungeon-extended.woff2, from the source OTF.

Changes from the original (PKMN Mystery Dungeon (Extended), © N0tHumqn 2022, Open Font License):
- WOFF2 compression (about 8 KB instead of 40 KB);
- U+00A0 NO-BREAK SPACE mapped to the font's own space glyph: French typography puts one before
  "?", "!" and ":", and without it browsers draw that space from a fallback font, too wide.

Usage: pip install fonttools brotli && python scripts/build_font.py
"""
import os

from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = os.path.join(ROOT, "public", "fonts", "pkmn-mystery-dungeon-extended.otf")
OUT = os.path.join(ROOT, "public", "fonts", "pkmn-mystery-dungeon-extended.woff2")

font = TTFont(SOURCE)
for table in font["cmap"].tables:
    if table.isUnicode() and 0x20 in table.cmap:
        table.cmap.setdefault(0xA0, table.cmap[0x20])
font.flavor = "woff2"
font.save(OUT)
print(f"Wrote {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT)} bytes)")
