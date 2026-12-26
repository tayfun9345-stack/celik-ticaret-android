from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

root = Path(__file__).resolve().parents[1]
res = root / 'android/app/src/main/res'
S = 1024
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle((42, 42, 982, 982), radius=190, fill=(0, 0, 0, 45))
img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(22)))
d = ImageDraw.Draw(img)
d.rounded_rectangle((30, 24, 970, 964), radius=185, fill=(255, 255, 255, 255), outline=(235, 238, 243, 255), width=8)

navy = (18, 48, 78, 255)
red = (211, 20, 53, 255)
# Store roof / chimney / house windows, matching the supplied Mağaza Yönetimi logo.
d.polygon([(245, 430), (535, 120), (805, 405), (700, 405), (535, 245), (330, 460), (330, 490), (245, 490)], fill=navy)
d.rectangle((350, 235, 408, 315), fill=navy)
d.rectangle((445, 355, 490, 400), fill=navy)
d.rectangle((510, 355, 555, 400), fill=navy)
d.rectangle((445, 420, 490, 465), fill=navy)
d.rectangle((510, 420, 555, 465), fill=navy)
# Red fan/swoosh emblem to the right of the house.
d.polygon([(560, 300), (730, 300), (770, 395), (625, 350)], fill=red)
d.polygon([(610, 365), (780, 425), (755, 520), (625, 410)], fill=red)
d.polygon([(600, 405), (745, 545), (685, 625), (555, 475)], fill=red)
d.polygon([(565, 455), (655, 635), (555, 690), (490, 535)], fill=red)
d.polygon([(520, 485), (560, 690), (430, 680), (430, 560)], fill=red)

font_path = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font1 = ImageFont.truetype(font_path, 128)
font2 = ImageFont.truetype(font_path, 118)
def centered(text, y, font, color):
    box = d.textbbox((0, 0), text, font=font, stroke_width=0)
    d.text(((S - (box[2]-box[0])) // 2, y), text, font=font, fill=color)

centered('Mağaza', 700, font1, red)
centered('Yönetimi', 830, font2, navy)

res.mkdir(parents=True, exist_ok=True)
for folder in res.glob('mipmap-*'):
    if folder.is_dir():
        for name in ('ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher.webp', 'ic_launcher_round.webp'):
            p = folder / name
            if p.exists(): p.unlink()
drawable = res / 'drawable'
drawable.mkdir(parents=True, exist_ok=True)
for name in ('ic_launcher_foreground.png', 'ic_launcher_foreground.webp', 'ic_launcher_foreground.xml', 'ic_launcher_background.xml', 'ic_launcher_monochrome.png'):
    p = drawable / name
    if p.exists(): p.unlink()

for density, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder = res / f'mipmap-{density}'
    folder.mkdir(parents=True, exist_ok=True)
    icon = img.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(folder / 'ic_launcher.png', optimize=True)
    icon.save(folder / 'ic_launcher_round.png', optimize=True)

# Adaptive foreground fills the safe canvas; do not shrink it into a tiny central mark.
foreground = img.resize((432, 432), Image.Resampling.LANCZOS)
foreground.save(drawable / 'ic_launcher_foreground.png', optimize=True)

# Android 13+ themed icon: transparent monochrome silhouette derived from the supplied mark.
mono = Image.new('RGBA', (S, S), (0, 0, 0, 0))
source_pixels = img.convert('RGB').load()
mono_pixels = mono.load()
for yy in range(S):
    for xx in range(S):
        rr, gg, bb = source_pixels[xx, yy]
        if max(rr, gg, bb) < 210 or max(rr, gg, bb) - min(rr, gg, bb) > 45:
            if not (rr > 235 and gg > 235 and bb > 235):
                mono_pixels[xx, yy] = (0, 0, 0, 255)
mono.resize((432, 432), Image.Resampling.LANCZOS).save(drawable / 'ic_launcher_monochrome.png', optimize=True)
adaptive_dir = res / 'mipmap-anydpi-v26'
adaptive_dir.mkdir(parents=True, exist_ok=True)
adaptive = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@android:color/white" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />
</adaptive-icon>
'''
(adaptive_dir / 'ic_launcher.xml').write_text(adaptive, encoding='utf-8')
(adaptive_dir / 'ic_launcher_round.xml').write_text(adaptive, encoding='utf-8')
print('Mağaza Yönetimi launcher ikonları oluşturuldu.')
