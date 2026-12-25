from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = Image.open(root / 'www/icons/icon-512.png').convert('RGBA')
res = root / 'android/app/src/main/res'
for density, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    folder = res / f'mipmap-{density}'
    folder.mkdir(parents=True, exist_ok=True)
    icon = source.resize((size,size), Image.Resampling.LANCZOS)
    icon.save(folder/'ic_launcher.png', optimize=True)
    icon.save(folder/'ic_launcher_round.png', optimize=True)
# Adaptive icon resources for Android 8+.
fg = res / 'drawable'
fg.mkdir(parents=True, exist_ok=True)
source.resize((432,432), Image.Resampling.LANCZOS).save(fg/'ic_launcher_foreground.png', optimize=True)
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
