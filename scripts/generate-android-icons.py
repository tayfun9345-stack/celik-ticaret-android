from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
S = 1024

# Rebuild the supplied Mağaza Yönetimi artwork natively in the build.
# No external raster source is read, so a damaged/transcoded PNG cannot break APK builds.
canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle((72, 78, 952, 958), radius=205, fill=(15, 30, 55, 45))
canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(24)))
d = ImageDraw.Draw(canvas)
d.rounded_rectangle((62, 54, 940, 932), radius=205, fill=(255, 255, 255, 255), outline=(225, 231, 240, 255), width=9)

navy = (20, 54, 102, 255)
red = (220, 28, 55, 255)
# Storefront / house mark
d.polygon([(258, 420), (512, 195), (766, 420), (704, 475), (512, 305), (320, 475)], fill=navy)
d.rounded_rectangle((326, 410, 698, 660), radius=26, fill=navy)
d.rounded_rectangle((388, 474, 636, 650), radius=12, fill=(255,255,255,255))
d.rectangle((468, 520, 556, 650), fill=navy)
# Red retail swoosh across the storefront
d.arc((330, 340, 720, 735), start=12, end=166, fill=red, width=42)
d.polygon([(660, 382), (760, 365), (706, 452)], fill=red)

font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
try:
    font = ImageFont.truetype(font_path, 74)
except OSError:
    font = ImageFont.load_default()
label = "Magaza Yonetimi"
bbox = d.textbbox((0, 0), label, font=font)
tw = bbox[2] - bbox[0]
d.text(((S-tw)//2, 744), label, font=font, fill=navy, stroke_width=1, stroke_fill=navy)

# Direct raster launcher resources avoid stale adaptive XML overriding PNG icons.
for density, size in [("mdpi",48),("hdpi",72),("xhdpi",96),("xxhdpi",144),("xxxhdpi",192)]:
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon = canvas.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(folder / "ic_launcher.png", optimize=True)
    icon.save(folder / "ic_launcher_round.png", optimize=True)

adaptive = RES / "mipmap-anydpi-v26"
if adaptive.exists():
    for filename in ("ic_launcher.xml", "ic_launcher_round.xml"):
        target = adaptive / filename
        if target.exists():
            target.unlink()

print("Mağaza Yönetimi launcher PNG ikonları üretildi: mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi.")
