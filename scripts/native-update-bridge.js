import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileTransfer } from '@capacitor/file-transfer';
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
    const parsed = new URL(String(apkUrl || ''));
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') {
      throw new Error('Güncelleme APK adresi güvenilir HTTPS GitHub adresi olmalıdır.');
    }
    const safe = safeApkName(fileName);
    await Filesystem.mkdir({ path: 'updates', directory: Directory.Cache, recursive: true });
    const path = `updates/${safe}`;
    const target = await Filesystem.getUri({ path, directory: Directory.Cache });
    if (!target?.uri || !String(target.uri).startsWith('file:')) {
      throw new Error('APK için güvenli geçici dosya yolu oluşturulamadı.');
    }
    await FileTransfer.downloadFile({ url: parsed.href, path: target.uri, progress: true });
    const stat = await Filesystem.stat({ path, directory: Directory.Cache });
    if (!Number.isFinite(Number(stat?.size)) || Number(stat.size) < 250000) {
      throw new Error('İndirilen APK eksik veya geçersiz görünüyor; kurulum başlatılmadı.');
    }
    await FileOpener.open({ filePath: target.uri, contentType: APK_MIME, openWithDefault: true });
    return { uri: target.uri, size: Number(stat.size) };
  }
};
