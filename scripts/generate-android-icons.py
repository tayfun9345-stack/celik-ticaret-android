from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
S = 1024

# Çelik Ticaret launcher mark: white background, blue roof and four windows,
# red radial shutter. Artwork is generated locally in CI using Pillow only.
img = Image.new("RGBA", (S, S), (255, 255, 255, 255))
d = ImageDraw.Draw(img)
blue = (0, 24, 226, 255)
red = (245, 0, 8, 255)
edge = (78, 78, 78, 255)

# Roof outline and blue roof surface, matching the supplied reference.
d.polygon([(48, 660), (48, 555), (520, 54), (566, 54), (855, 355),
           (760, 355), (520, 125), (82, 620)], fill=edge)
d.polygon([(65, 615), (65, 565), (520, 78), (552, 78),
           (810, 354), (770, 354), (520, 145)], fill=blue)

# Chimney on the left roof slope.
d.rounded_rectangle((165, 265, 288, 326), radius=25, fill=edge)
d.rectangle((192, 300, 260, 425), fill=edge)
d.rounded_rectangle((176, 278, 277, 310), radius=15, fill=blue)
d.rectangle((202, 306, 251, 410), fill=blue)

# Four square blue windows.
for x, y in ((340, 455), (455, 455), (340, 570), (455, 570)):
    d.rectangle((x, y, x + 68, y + 68), fill=blue)

# Red fan/shutter silhouette and its white radial openings.
d.pieslice((88, 355, 1010, 1040), 0, 180, fill=red)
d.polygon([(565, 365), (920, 365), (965, 590), (905, 720),
           (815, 835), (680, 930), (555, 950), (390, 920),
           (245, 865), (105, 735)], fill=red)
d.polygon([(600, 390), (920, 500), (920, 635), (855, 740),
           (795, 650), (810, 550)], fill=(255,255,255,255))
d.polygon([(600, 390), (770, 535), (810, 760), (735, 850),
           (670, 690)], fill=red)
d.polygon([(520, 690), (670, 600), (670, 940), (570, 950),
           (405, 905)], fill=(255,255,255,255))
d.polygon([(520, 690), (600, 640), (600, 950), (500, 950),
           (350, 900)], fill=red)
d.polygon([(100, 720), (590, 720), (390, 920), (245, 865)],
          fill=red)
d.polygon([(245, 860), (545, 745), (390, 930)], fill=(255,255,255,255))

img = img.convert("RGB")
for density, size in (("mdpi",48),("hdpi",72),("xhdpi",96),
                      ("xxhdpi",144),("xxxhdpi",192)):
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    icon = img.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(folder / "ic_launcher.png", optimize=True)
    icon.save(folder / "ic_launcher_round.png", optimize=True)

# PNG resources are authoritative; remove stale adaptive XML references.
adaptive = RES / "mipmap-anydpi-v26"
if adaptive.exists():
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        target = adaptive / name
        if target.exists():
            target.unlink()

print("Çelik Ticaret launcher PNG ikonları tüm Android yoğunlukları için üretildi.")
