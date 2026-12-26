import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function safeExcelName(filename) {
  const name = String(filename || 'celik-ticaret-puantaj.xlsx')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-');
  return name.toLowerCase().endsWith('.xlsx') ? name : `${name}.xlsx`;
}

window.CelikTicaretExcel = {
  async saveBase64(base64, filename) {
    if (typeof base64 !== 'string' || base64.length < 1000) {
      throw new Error('Excel verisi boş veya geçersiz.');
    }
    const safe = safeExcelName(filename);
    const path = `exports/${Date.now()}-${safe}`;
    const written = await Filesystem.writeFile({
      path,
      data: base64,
      directory: Directory.Cache,
      recursive: true
    });
    const uri = written?.uri || (await Filesystem.getUri({ path, directory: Directory.Cache })).uri;
    if (!uri || !String(uri).startsWith('file:')) {
      throw new Error('Excel dosyası oluşturuldu ancak paylaşım adresi alınamadı.');
    }
    const stat = await Filesystem.stat({ path, directory: Directory.Cache });
    if (!Number.isFinite(Number(stat?.size)) || Number(stat.size) < 1000) {
      throw new Error('Excel dosyası eksik veya boş oluşturuldu.');
    }
    return { uri, path, filename: safe, size: Number(stat.size) };
  },
  async share(uri, filename) {
    if (!uri || !String(uri).startsWith('file:')) {
      throw new Error('Excel paylaşım adresi geçersiz.');
    }
    return Share.share({
      title: 'Çelik Ticaret puantaj Excel',
      text: `${filename || 'Puantaj.xlsx'} — Çelik Ticaret Alaşehir`,
      url: uri,
      dialogTitle: 'Excel dosyasını kaydet veya paylaş'
    });
  }
};
