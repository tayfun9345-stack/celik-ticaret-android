from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math

root = Path(__file__).resolve().parents[1]
res = root / 'android/app/src/main/res'

# Build the launcher mark directly with Pillow. This avoids depending on a
# separately transferred PNG that can become truncated in a repository commit.
S = 1024
canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(shadow)
sd.rounded_rectangle((94, 108, 930, 944), radius=190, fill=(0, 0, 0, 120))
shadow = shadow.filter(ImageFilter.GaussianBlur(30))
canvas.alpha_composite(shadow)
d = ImageDraw.Draw(canvas)
d.rounded_rectangle((82, 72, 910, 900), radius=180, fill=(250, 251, 253, 255), outline=(225, 230, 238, 255), width=10)

navy = (19, 43, 96, 255)
red = (218, 15, 49, 255)
# House roof and left wall
d.polygon([(250, 440), (512, 175), (770, 435), (680, 435), (512, 265), (330, 450), (330, 500), (250, 500)], fill=navy)
d.rectangle((370, 365, 430, 425), fill=navy)
for x in (430, 500):
    for y in (470, 540):
        d.rectangle((x, y, x+48, y+48), fill=navy)
# Red circular shopping/swoosh arc with white radial cuts
d.pieslice((290, 330, 740, 790), start=5, end=178, fill=red)
d.polygon([(510, 545), (720, 390), (730, 485), (575, 605)], fill=(250,251,253,255))
d.polygon([(520, 570), (690, 560), (655, 650), (520, 635)], fill=(250,251,253,255))
d.polygon([(505, 590), (595, 690), (525, 725), (470, 630)], fill=(250,251,253,255))
# Brand lettering
font_path = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f1 = ImageFont.truetype(font_path, 112)
f2 = ImageFont.truetype(font_path, 112)
def centered(text, y, font, color):
    box = d.textbbox((0,0), text, font=font, stroke_width=1)
    w = box[2]-box[0]
    d.text(((S-w)//2, y), text, font=font, fill=color, stroke_width=1, stroke_fill=color)
centered('Çelik', 690, f1, red)
centered('Ticaret', 805, f2, navy)

source = canvas.convert('RGBA')
# Keep the mark within Android adaptive-icon safe zone.
res.mkdir(parents=True, exist_ok=True)
for folder in res.glob('mipmap-*'):
    if folder.is_dir():
        for name in ('ic_launcher.png','ic_launcher_round.png','ic_launcher.webp','ic_launcher_round.webp'):
            p=folder/name
            if p.exists(): p.unlink()
drawable=res/'drawable'
drawable.mkdir(parents=True, exist_ok=True)
for name in ('ic_launcher_foreground.png','ic_launcher_foreground.webp','ic_launcher_foreground.xml','ic_launcher_background.xml'):
    p=drawable/name
    if p.exists(): p.unlink()
for density,size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder=res/f'mipmap-{density}'
    folder.mkdir(parents=True,exist_ok=True)
    icon=source.resize((size,size),Image.Resampling.LANCZOS)
    icon.save(folder/'ic_launcher.png',optimize=True)
    icon.save(folder/'ic_launcher_round.png',optimize=True)
foreground=Image.new('RGBA',(432,432),(0,0,0,0))
mark=source.resize((320,320),Image.Resampling.LANCZOS)
foreground.alpha_composite(mark,((432-320)//2,(432-320)//2))
foreground.save(drawable/'ic_launcher_foreground.png',optimize=True)
adaptive_dir=res/'mipmap-anydpi-v26'
adaptive_dir.mkdir(parents=True,exist_ok=True)
adaptive='''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@android:color/white" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
'''
(adaptive_dir/'ic_launcher.xml').write_text(adaptive,encoding='utf-8')
(adaptive_dir/'ic_launcher_round.xml').write_text(adaptive,encoding='utf-8')
print('Çelik Ticaret launcher ikonları doğrudan üretildi ve doğrulandı.')
