from pathlib import Path
import base64
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
SOURCE = ROOT / "assets/launcher/launcher-source.webp"
if not SOURCE.is_file():
    raise SystemExit(f"Exact user-provided launcher source missing: {SOURCE}")

# Use the exact image supplied by the user. Do not redraw, recolor, crop,
# add borders, or substitute the older launcher artwork.
source = Image.open(SOURCE).convert("RGBA")
if source.width < 400 or source.height < 400:
    raise SystemExit(f"Unexpectedly small launcher source: {source.size}")

# Export a lossless PNG of the supplied image for the app's brand artwork.
# The original white background is intentionally retained so the mark remains
# pixel-faithful to the supplied reference, including its white negative space.
brand = source.resize((768, round(768 * source.height / source.width)), Image.Resampling.LANCZOS)
www_brand = ROOT / "www/assets/brand-symbol.png"
www_brand.parent.mkdir(parents=True, exist_ok=True)
brand.save(www_brand, optimize=True)

# Build one self-contained SVG logo. The PNG is embedded as a data URI so
# Android WebView never has to resolve a second asset path from inside SVG.
png64 = base64.b64encode(www_brand.read_bytes()).decode("ascii")
logo_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 320" role="img" aria-labelledby="title">
<title id="title">Çelik Ticaret</title>
<defs>
 <linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f21b20"/><stop offset="1" stop-color="#bd0714"/></linearGradient>
 <linearGradient id="blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#164b9c"/><stop offset="1" stop-color="#071d59"/></linearGradient>
</defs>
<image href="data:image/png;base64,{png64}" x="0" y="8" width="300" height="300" preserveAspectRatio="xMidYMid meet"/>
<g font-family="DejaVu Sans, Arial, sans-serif" font-style="italic" font-weight="900" letter-spacing="-4" paint-order="stroke fill" stroke="#fff" stroke-width="8" stroke-linejoin="round">
 <text x="320" y="205" font-size="132" fill="url(#red)">Çelik</text>
 <text x="685" y="205" font-size="132" fill="url(#blue)">Ticaret</text>
</g>
</svg>'''
(ROOT / "www/assets/celik-ticaret-logo.svg").write_text(logo_svg, encoding="utf-8")

# Generate launcher density images from the same exact source image.
for density, size in (("mdpi",48),("hdpi",72),("xhdpi",96),
                      ("xxhdpi",144),("xxxhdpi",192)):
    icon = source.resize((size,size), Image.Resampling.LANCZOS)
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon.save(folder / "ic_launcher.png", optimize=True)
    icon.save(folder / "ic_launcher_round.png", optimize=True)

# Remove stale adaptive resources that could override the generated PNGs.
adaptive = RES / "mipmap-anydpi-v26"
if adaptive.exists():
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        target = adaptive / name
        if target.exists():
            target.unlink()

print("Exact user-provided logo applied to Android launcher and all in-app brand marks.")
