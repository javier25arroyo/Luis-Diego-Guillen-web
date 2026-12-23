"""Genera src/assets/fonts/*.woff2 a partir de Google Fonts (subconjunto "latin").

Solo hay que correrlo si cambian las fuentes o los pesos del sitio:
    pip install fonttools brotli
    python scripts/build-fonts.py

Newsreader pesa casi todo por su eje óptico (opsz 6-72, wght 200-800). El sitio
no usa Newsreader por debajo de 16px, así que se recorta a opsz 18-72 y a los
pesos usados: mismos trazos, la mitad de peso.
"""
import re
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = Path(__file__).parent.parent / "src/assets/fonts"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
FONTS = {
    "newsreader": ("Newsreader:opsz,wght@6..72,400..600", {"opsz": (18, 72), "wght": (400, 600)}),
    "newsreader-italic": ("Newsreader:ital,opsz,wght@1,6..72,400..500", {"opsz": (18, 72), "wght": (400, 500)}),
    "instrument-sans": ("Instrument+Sans:wght@400..600", {"wght": (400, 600)}),
    "jetbrains-mono": ("JetBrains+Mono:wght@400..500", {"wght": (400, 500)}),
}


def get(url: str) -> bytes:
    return urlopen(Request(url, headers={"User-Agent": UA}), timeout=30).read()


OUT.mkdir(parents=True, exist_ok=True)
for name, (family, limits) in FONTS.items():
    css = get(f"https://fonts.googleapis.com/css2?family={family}").decode()
    url = re.search(r"/\* latin \*/[^}]*url\(([^)]+)\)", css).group(1)
    font = instancer.instantiateVariableFont(TTFont(BytesIO(get(url))), limits)
    # Glifos sin variación (.notdef, flechas): el recortador espera su entrada vacía.
    for glyph in font.getGlyphOrder():
        font["gvar"].variations.setdefault(glyph, [])
    options = subset.Options()
    options.hinting = False
    options.layout_features = ["kern", "liga", "ccmp", "locl", "mark", "mkmk", "rvrn"]
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=font.getBestCmap().keys())
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(OUT / f"{name}.woff2")
    print(f"{name}: {(OUT / f'{name}.woff2').stat().st_size / 1024:.1f} KB")
