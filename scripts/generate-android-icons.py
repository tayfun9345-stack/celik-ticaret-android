from pathlib import Path
from io import BytesIO
from PIL import Image
import base64

root = Path(__file__).resolve().parents[1]
res = root / "android/app/src/main/res"
source = root / "assets/launcher/ic_launcher_source.png"
if not source.is_file():
    raise SystemExit("Supplied launcher icon source is missing")
img = Image.open(source).convert("RGBA")

# Use the supplied Mağaza Yönetimi icon artwork as the actual launcher source.
for density, size in [("mdpi",48),("hdpi",72),("xhdpi",96),("xxhdpi",144),("xxxhdpi",192)]:
    folder = res / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon = img.resize((size,size), Image.Resampling.LANCZOS)
    icon.save(folder / "ic_launcher.png", optimize=True)
    icon.save(folder / "ic_launcher_round.png", optimize=True)

# Do not leave stale adaptive XML files that override the supplied PNG resources.
adaptive_dir = res / "mipmap-anydpi-v26"
for name in ("ic_launcher.xml","ic_launcher_round.xml"):
    stale = adaptive_dir / name
    if stale.exists():
        stale.unlink()

# The supplied artwork is a full white squircle icon; use it consistently on all Android densities.
print(f"Supplied launcher icon applied from {source}; source size={img.size}")
