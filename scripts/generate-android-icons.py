from pathlib import Path
from io import BytesIO
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
SOURCE = ROOT / "assets/launcher/launcher-source.svg"

if not SOURCE.is_file():
    raise SystemExit(f"Launcher source SVG missing: {SOURCE}")

try:
    import cairosvg
except ImportError as exc:
    raise SystemExit("CairoSVG is required to render the exact launcher artwork") from exc

# Render the exact supplied third-reference artwork; do not recolor or redraw it.
png = cairosvg.svg2png(url=str(SOURCE), output_width=1024, output_height=987)
source = Image.open(BytesIO(png)).convert("RGBA")
canvas = Image.new("RGBA", (1024, 1024), (255, 255, 255, 255))
source.thumbnail((960, 960), Image.Resampling.LANCZOS)
canvas.alpha_composite(source, ((1024-source.width)//2, (1024-source.height)//2))
canvas = canvas.convert("RGB")

for density, size in (("mdpi",48),("hdpi",72),("xhdpi",96),
                      ("xxhdpi",144),("xxxhdpi",192)):
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon = canvas.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(folder / "ic_launcher.png", optimize=True)
    icon.save(folder / "ic_launcher_round.png", optimize=True)

# Remove stale adaptive XML so Android cannot select mismatched foreground assets.
adaptive = RES / "mipmap-anydpi-v26"
if adaptive.exists():
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        target = adaptive / name
        if target.exists():
            target.unlink()

print("Exact supplied Çelik Ticaret artwork rendered to all Android launcher densities.")
