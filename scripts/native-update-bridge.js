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
    // Use a unique file directly in the cache root. Some Android FileTransfer
    // implementations resolve nested cache folders as the destination itself,
    // then fail with ".../cache/updates/ cannot be overwritten".
    // A flat, unique filename avoids directory/file collisions on every retry.
    const downloadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const path = `celik-update-${downloadId}-${safe}`;
    const target = await Filesystem.getUri({ path, directory: Directory.Cache });
    if (!target?.uri || !String(target.uri).startsWith('file:')) {
      throw new Error('APK için güvenli geçici dosya yolu oluşturulamadı.');
    }

    try {
      try {
        await FileTransfer.downloadFile({ url: parsed.href, path: target.uri, progress: true });
      } catch (error) {
        const status = error?.data?.httpStatus ? ` HTTP ${error.data.httpStatus}` : '';
        throw new Error(`APK indirme hatası:${status} ${error?.message || error?.code || 'Ağ bağlantısını kontrol edin.'}`);
      }

      const stat = await Filesystem.stat({ path, directory: Directory.Cache });
      if (!Number.isFinite(Number(stat?.size)) || Number(stat.size) < 250000) {
        throw new Error('İndirilen dosya eksik; APK boyutu doğrulanamadı. Kurulum başlatılmadı.');
      }

      const downloaded = await Filesystem.readFile({ path, directory: Directory.Cache, encoding: 'base64' });
      const signature = atob(String(downloaded.data || '').slice(0, 12));
      if (!signature.startsWith('PK')) {
        throw new Error('Sunucudan APK yerine farklı bir dosya geldi. Kurulum güvenlik için durduruldu.');
      }

      try {
        await FileOpener.open({ filePath: target.uri, contentType: APK_MIME, openWithDefault: true });
      } catch (error) {
        throw new Error(`APK indirildi ancak Android kurulum ekranı açılamadı: ${error?.message || error?.code || 'Dosya açma hatası'}`);
      }
      return { uri: target.uri, size: Number(stat.size) };
    } catch (error) {
      // Remove incomplete/invalid downloads so a retry starts cleanly.
      await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {});
      throw error;
    }
  }
};
