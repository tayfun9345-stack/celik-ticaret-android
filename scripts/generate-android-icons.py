from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
SOURCE = ROOT / "assets/launcher/launcher-source.png"

if not SOURCE.is_file():
    raise SystemExit(f"Launcher source image missing: {SOURCE}")

# Use the exact supplied artwork. Do not redraw, recolor, or add text.
source = Image.open(SOURCE).convert("RGBA")
if source.size != (192, 192):
    raise SystemExit(f"Unexpected launcher source dimensions: {source.size}")

for density, size in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96),
                      ("xxhdpi", 144), ("xxxhdpi", 192)):
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon = source.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(folder / "ic_launcher.png", optimize=True)
    icon.save(folder / "ic_launcher_round.png", optimize=True)

# The workflow removes stale adaptive XML and uses these generated PNG resources.
adaptive = RES / "mipmap-anydpi-v26"
if adaptive.exists():
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        target = adaptive / name
        if target.exists():
            target.unlink()

print("Original supplied Çelik Ticaret artwork applied to all Android launcher densities.")

# V143 rebuild: exact source PNG stored in assets/launcher.
