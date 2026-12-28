from pathlib import Path
from collections import deque
import colorsys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RES = ROOT / "android/app/src/main/res"
SOURCE = ROOT / "assets/launcher/launcher-source.png"
if not SOURCE.is_file():
    raise SystemExit(f"Launcher source image missing: {SOURCE}")

source = Image.open(SOURCE).convert("RGBA")
if source.size != (192, 192):
    raise SystemExit(f"Unexpected launcher source dimensions: {source.size}")

# Keep the exact source silhouette. Convert only its purple roof/window pixels
# to the blue used in the supplied reference, preserving antialiasing.
px = source.load()
w, h = source.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if a and b > r * 1.35 and b > g * 1.15 and r < 150:
            hh, ss, vv = colorsys.rgb_to_hsv(r/255, g/255, b/255)
            nr, ng, nb = colorsys.hsv_to_rgb(0.635, ss, vv)
            px[x, y] = (round(nr*255), round(ng*255), round(nb*255), a)

# Remove only the outside white canvas with a border flood-fill. White areas
# enclosed by the logo (the house and fan cut-outs) remain white.
pix = source.load()
seen = bytearray(w*h)
q = deque()
def push(x, y):
    i = y*w+x
    if not seen[i]:
        seen[i] = 1
        r,g,b,a = pix[x,y]
        if a and r > 238 and g > 238 and b > 238:
            q.append((x,y))
for x in range(w):
    push(x,0); push(x,h-1)
for y in range(h):
    push(0,y); push(w-1,y)
while q:
    x,y=q.popleft()
    pix[x,y]=(255,255,255,0)
    for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
        if 0 <= nx < w and 0 <= ny < h:
            i=ny*w+nx
            if not seen[i]:
                seen[i]=1
                r,g,b,a=pix[nx,ny]
                if a and r>238 and g>238 and b>238:
                    q.append((nx,ny))

# Export the same exact mark for splash/header/corporate branding.
brand = source.resize((768,768), Image.Resampling.LANCZOS)
www_brand = ROOT / "www/assets/brand-symbol.png"
www_brand.parent.mkdir(parents=True, exist_ok=True)
brand.save(www_brand, optimize=True)
android_public = ROOT / "android/app/src/main/assets/public/assets"
android_public.mkdir(parents=True, exist_ok=True)
brand.save(android_public / "brand-symbol.png", optimize=True)

# Android launcher density PNGs, with the full symbol safely inset.
for density, size in (("mdpi",48),("hdpi",72),("xhdpi",96),
                      ("xxhdpi",144),("xxxhdpi",192)):
    canvas = Image.new("RGBA", (size,size), (255,255,255,255))
    mark = source.resize((round(size*.90),round(size*.90)), Image.Resampling.LANCZOS)
    canvas.alpha_composite(mark, ((size-mark.width)//2,(size-mark.height)//2))
    folder=RES/f"mipmap-{density}"
    folder.mkdir(parents=True,exist_ok=True)
    canvas.save(folder/"ic_launcher.png", optimize=True)
    canvas.save(folder/"ic_launcher_round.png", optimize=True)

adaptive=RES/"mipmap-anydpi-v26"
if adaptive.exists():
    for name in ("ic_launcher.xml","ic_launcher_round.xml"):
        target=adaptive/name
        if target.exists(): target.unlink()

print("Exact launcher source applied; shared transparent brand symbol generated.")
