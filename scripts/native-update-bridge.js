import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';

const APK_MIME = 'application/vnd.android.package-archive';
function safeApkName(name) {
  const clean = String(name || 'celik-ticaret-update.apk').replace(/[^a-zA-Z0-9._-]/g, '-');
  return clean.toLowerCase().endsWith('.apk') ? clean : `${clean}.apk`;
}

window.CelikTicaretUpdater = {
  async downloadAndOpen(apkUrl, fileName = 'celik-ticaret-update.apk') {
    if (!window.Capacitor?.isNativePlatform?.() || window.Capacitor.getPlatform() !== 'android') {
      throw new Error('APK kurulumu yalnızca Android uygulamasında kullanılabilir.');
    }
    if (!/^https:\/\//i.test(String(apkUrl || ''))) throw new Error('Güvenli HTTPS APK adresi bulunamadı.');
    const path = `updates/${safeApkName(fileName)}`;
    const result = await Filesystem.downloadFile({
      url: apkUrl,
      path,
      directory: Directory.Cache,
      recursive: true
    });
    const uri = result?.path ? (await Filesystem.getUri({ path, directory: Directory.Cache })).uri : result?.uri;
    if (!uri) throw new Error('İndirilen APK dosyasının yolu alınamadı.');
    await FileOpener.open({ filePath: uri, contentType: APK_MIME, openWithDefault: true });
    return { uri };
  }
};
