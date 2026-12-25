from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = Image.open(root / 'www/icons/icon-512.png').convert('RGBA')
res = root / 'android/app/src/main/res'
# Remove stale launcher resources that can shadow the generated PNG/adaptive icon.
for folder in res.glob('mipmap-*'):
    if folder.is_dir():
        for name in ('ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher.webp', 'ic_launcher_round.webp'):
            target = folder / name
            if target.exists():
                target.unlink()
for name in ('ic_launcher_foreground.xml', 'ic_launcher_background.xml', 'ic_launcher_foreground.webp'):
    target = res / 'drawable' / name
    if target.exists():
        target.unlink()

for density, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder = res / f'mipmap-{density}'
    folder.mkdir(parents=True, exist_ok=True)
    icon = source.resize((size,size), Image.Resampling.LANCZOS)
    icon.save(folder/'ic_launcher.png', optimize=True)
    icon.save(folder/'ic_launcher_round.png', optimize=True)
# Adaptive icon resources for Android 8+.
# Android applies a launcher mask and crops the foreground to its safe zone.
# Place the complete square brand mark inside the central 2/3 safe zone so
# the house/cart logo is not cropped into an abstract shape.
fg = res / 'drawable'
fg.mkdir(parents=True, exist_ok=True)
adaptive = Image.new('RGBA', (432, 432), (0, 0, 0, 0))
# Keep the complete supplied app icon centered within Android's adaptive safe zone.
mark = source.resize((288, 288), Image.Resampling.LANCZOS)
adaptive.alpha_composite(mark, ((432 - 288) // 2, (432 - 288) // 2))
adaptive.save(fg/'ic_launcher_foreground.png', optimize=True)
xml_dir = res / 'mipmap-anydpi-v26'
xml_dir.mkdir(parents=True, exist_ok=True)
xml = '''<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@android:color/white" />\n    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n</adaptive-icon>\n'''
(xml_dir/'ic_launcher.xml').write_text(xml, encoding='utf-8')
(xml_dir/'ic_launcher_round.xml').write_text(xml, encoding='utf-8')
print('Android launcher icons generated from www/icons/icon-512.png')

# Permit the Capacitor Share plugin to share the generated PDF from public Documents.
# Keep the plugin's app-private locations available as well.
xml_dir = res / 'xml'
xml_dir.mkdir(parents=True, exist_ok=True)
file_paths = '''<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <cache-path name="cache" path="." />
    <external-cache-path name="external_cache" path="." />
    <files-path name="files" path="." />
    <external-files-path name="external_files" path="." />
    <external-path name="external_documents" path="Documents/" />
</paths>
'''
(xml_dir / 'file_paths.xml').write_text(file_paths, encoding='utf-8')
print('Android PDF sharing paths configured')
