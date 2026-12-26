import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('JSON yedeği okunamadı.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      if (comma < 0) return reject(new Error('JSON yedeği kodlanamadı.'));
      resolve(result.slice(comma + 1));
    };
    reader.readAsDataURL(blob);
  });
}

function safeName(filename) {
  return String(filename || 'celik-ticaret-yedek.json')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '-');
}

window.CelikTicaretBackup = {
  async saveAndShare(blob, filename) {
    if (!(blob instanceof Blob) || blob.size < 20 || blob.type.indexOf('json') < 0) {
      throw new Error('JSON yedeği boş veya geçersiz.');
    }
    const safe = safeName(filename);
    const base64 = await blobToBase64(blob);
    const path = `backups/${Date.now()}-${safe}`;
    const written = await Filesystem.writeFile({
      path,
      data: base64,
      directory: Directory.Cache,
      recursive: true
    });
    const uri = written?.uri || (await Filesystem.getUri({
      path,
      directory: Directory.Cache
    })).uri;
    if (!uri || !String(uri).startsWith('file:')) {
      throw new Error('Yedek dosyası oluşturuldu ancak paylaşım adresi alınamadı.');
    }
    const stat = await Filesystem.stat({ path, directory: Directory.Cache });
    if (!Number.isFinite(Number(stat?.size)) || Number(stat.size) !== blob.size) {
      throw new Error('JSON yedeği diske eksiksiz yazılamadı; paylaşım başlatılmadı.');
    }
    await Share.share({
      title: 'Çelik Ticaret JSON yedeği',
      text: 'Çelik Ticaret Alaşehir personel ve puantaj yedeği',
      url: uri,
      dialogTitle: 'Yedeği kaydet veya paylaş'
    });
    return { uri, filename: safe, size: Number(stat.size) };
  }
};
