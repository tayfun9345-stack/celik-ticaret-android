from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source_path = root / 'www/icons/icon-512.png'
if not source_path.is_file():
    raise SystemExit(f'Icon kaynağı bulunamadı: {source_path}')
source = Image.open(source_path).convert('RGBA')
if source.size != (512, 512):
    source = source.resize((512, 512), Image.Resampling.LANCZOS)

res = root / 'android/app/src/main/res'

# Clear launcher files from all density folders so stale placeholder icons cannot win.
for folder in res.glob('mipmap-*'):
    if folder.is_dir():
        for name in ('ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher.webp', 'ic_launcher_round.webp'):
            target = folder / name
            if target.exists():
                target.unlink()

drawable = res / 'drawable'
drawable.mkdir(parents=True, exist_ok=True)
for name in ('ic_launcher_foreground.png', 'ic_launcher_foreground.webp', 'ic_launcher_foreground.xml', 'ic_launcher_background.xml'):
    target = drawable / name
    if target.exists():
        target.unlink()

# Legacy icons for launchers that do not use adaptive resources.
for density, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder = res / f'mipmap-{density}'
    folder.mkdir(parents=True, exist_ok=True)
    icon = source.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(folder / 'ic_launcher.png', optimize=True)
    icon.save(folder / 'ic_launcher_round.png', optimize=True)

# Adaptive icon for Android 8+: keep the complete mark within the safe region.
foreground = Image.new('RGBA', (432, 432), (0, 0, 0, 0))
mark = source.resize((320, 320), Image.Resampling.LANCZOS)
foreground.alpha_composite(mark, ((432 - 320) // 2, (432 - 320) // 2))
foreground.save(drawable / 'ic_launcher_foreground.png', optimize=True)

adaptive_dir = res / 'mipmap-anydpi-v26'
adaptive_dir.mkdir(parents=True, exist_ok=True)
adaptive = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@android:color/white" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
'''
(adaptive_dir / 'ic_launcher.xml').write_text(adaptive, encoding='utf-8')
(adaptive_dir / 'ic_launcher_round.xml').write_text(adaptive, encoding='utf-8')

print('Çelik Ticaret Android launcher ikonları üretildi.')
