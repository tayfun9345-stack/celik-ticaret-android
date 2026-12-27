import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileTransfer } from '@capacitor/file-transfer';
import { FileOpener } from '@capacitor-community/file-opener';

const APK_MIME = 'application/vnd.android.package-archive';
const MIN_APK_BYTES = 250000;

function safeApkName(name) {
  const clean = String(name || 'celik-ticaret-update.apk').replace(/[^a-zA-Z0-9._-]/g, '-');
  return clean.toLowerCase().endsWith('.apk') ? clean : `${clean}.apk`;
}

function uniqueId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

async function removeIfPresent(path) {
  try {
    const info = await Filesystem.stat({ path, directory: Directory.Data });
    if (info?.type === 'directory') {
      await Filesystem.rmdir({ path, directory: Directory.Data, recursive: true });
    } else {
      await Filesystem.deleteFile({ path, directory: Directory.Data });
    }
  } catch (_) {
    // Missing paths are expected for fresh unique names.
  }
}

async function downloadApk(url, path) {
  // FileTransfer requires a full file:// URI. Use the app-private DATA
  // directory (not Cache) and a flat, unique filename so an old "updates"
  // directory can never be mistaken for the destination file.
  const target = await Filesystem.getUri({ path, directory: Directory.Data });
  if (!target?.uri || !String(target.uri).startsWith('file:')) {
    throw new Error('Güvenli APK dosya yolu oluşturulamadı.');
  }

  let transferError;
  try {
    await FileTransfer.downloadFile({ url, path: target.uri, progress: true });
    return { path, uri: target.uri, method: 'FileTransfer' };
  } catch (error) {
    transferError = error;
    // Capacitor Filesystem 7.1.x still exposes downloadFile (deprecated but
    // available). Use it as a fallback for Android FileTransfer destination
    // collisions seen on some devices/plugin builds.
    if (typeof Filesystem.downloadFile !== 'function') {
      throw new Error(`FileTransfer başarısız: ${error?.message || error?.code || 'bilinmeyen hata'}`);
    }
  }

  const fallbackPath = `celik-update-fallback-${uniqueId()}-${safeApkName(path.split('-').slice(3).join('-'))}`;
  await removeIfPresent(fallbackPath);
  try {
    await Filesystem.downloadFile({
      url,
      path: fallbackPath,
      directory: Directory.Data,
      progress: true,
      recursive: true
    });
    const fallbackUri = (await Filesystem.getUri({ path: fallbackPath, directory: Directory.Data }))?.uri;
    if (!fallbackUri || !String(fallbackUri).startsWith('file:')) {
      throw new Error('Yedek indirme yolu doğrulanamadı.');
    }
    return { path: fallbackPath, uri: fallbackUri, method: 'Filesystem.downloadFile' };
  } catch (fallbackError) {
    throw new Error(
      `APK indirme başarısız. FileTransfer: ${transferError?.message || transferError?.code || 'hata'}; yedek yöntem: ${fallbackError?.message || fallbackError?.code || 'hata'}`
    );
  }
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
    const path = `celik-update-${uniqueId()}-${safe}`;
    await removeIfPresent(path);

    let downloaded;
    try {
      downloaded = await downloadApk(parsed.href, path);

      const stat = await Filesystem.stat({ path: downloaded.path, directory: Directory.Data });
      if (stat?.type !== 'file' || !Number.isFinite(Number(stat?.size)) || Number(stat.size) < MIN_APK_BYTES) {
        throw new Error('İndirilen dosya eksik veya geçersiz; APK boyutu doğrulanamadı. Kurulum başlatılmadı.');
      }

      const contents = await Filesystem.readFile({ path: downloaded.path, directory: Directory.Data });
      const signature = atob(String(contents.data || '').slice(0, 12));
      if (!signature.startsWith('PK')) {
        throw new Error('Sunucudan APK yerine farklı bir dosya geldi. Kurulum güvenlik için durduruldu.');
      }

      try {
        await FileOpener.open({
          filePath: downloaded.uri,
          contentType: APK_MIME,
          openWithDefault: true
        });
      } catch (error) {
        throw new Error(`APK indirildi ancak Android kurulum ekranı açılamadı: ${error?.message || error?.code || 'dosya açma hatası'}`);
      }

      return { uri: downloaded.uri, size: Number(stat.size), method: downloaded.method };
    } catch (error) {
      if (downloaded?.path) await removeIfPresent(downloaded.path);
      else await removeIfPresent(path);
      throw error;
    }
  }
};
