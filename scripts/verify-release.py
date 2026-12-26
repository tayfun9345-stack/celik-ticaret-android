from pathlib import Path
import json, re
from PIL import Image

root = Path(__file__).resolve().parents[1]
pkg = json.loads((root / 'package.json').read_text(encoding='utf-8'))
version = json.loads((root / 'www/version.json').read_text(encoding='utf-8'))
update = json.loads((root / 'www/update-config.json').read_text(encoding='utf-8'))
html = (root / 'www/index.html').read_text(encoding='utf-8')
backup = (root / 'scripts/native-backup-bridge.js').read_text(encoding='utf-8')
excel = (root / 'scripts/native-excel-bridge.js').read_text(encoding='utf-8')
updater = (root / 'scripts/native-update-bridge.js').read_text(encoding='utf-8')

assert pkg['version'] == version['version'], 'package.json ve version.json sürümleri farklı'
assert f"const APP_VERSION='{version['version']}';" in html, 'APP_VERSION sürümü version.json ile eşleşmiyor'
assert f"const BUILD_VERSION='{version['build']}';" in html, 'BUILD_VERSION sürümü version.json ile eşleşmiyor'
assert update['manifestUrl'].startswith('https://raw.githubusercontent.com/'), 'Güncelleme manifesti public HTTPS raw URL olmalı'
assert version['apkUrl'].startswith('https://github.com/') and version['apkFileName'].endswith('.apk'), 'APK URL veya dosya adı hatalı'
assert html.count('src="/icons/icon-512.png"') >= 2, 'Splash/header yerel logo kaynağı eksik'
assert 'İşten ayrıldı' in html and "'İ-AY'" in html, 'İşten ayrıldı / İ-AY akışı eksik'
assert '#cloudGate #rememberLogin:active' in html and '-webkit-tap-highlight-color:transparent' in html, 'Hatırla checkbox dokunma odağı stili eksik'
assert 'existing=db.overtimes.find' in html, 'Aynı gün mesai mükerrer kayıt kontrolü bulunamadı'
assert 'CelikTicaretExcel.saveBase64' in html and 'CelikTicaretExcel.share' in html, 'Android Excel köprüsü çağrılmıyor'
assert 'Filesystem.stat' in backup and 'Share.share' in backup, 'JSON yedek dosyası doğrulama/paylaşma adımı eksik'
assert 'FileTransfer.downloadFile' in updater and 'FileOpener.open' in updater, 'Android APK indirme/kurulum köprüsü eksik'
assert '@capacitor/file-transfer' in pkg['dependencies'], 'File Transfer eklentisi package.json içinde yok'
for name, size in [('icon-192.png', 192), ('icon-512.png', 512)]:
    path = root / 'www/icons' / name
    with Image.open(path) as im:
        assert im.format == 'PNG' and im.size == (size, size), f'{name} ölçü/format hatalı: {im.format} {im.size}'
print(f"V{version['build'].lstrip('V')} kaynak doğrulaması başarılı: {version['version']}")
