import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('PDF okunamadı.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      if (comma < 0) return reject(new Error('PDF Base64 verisi oluşturulamadı.'));
      resolve(result.slice(comma + 1));
    };
    reader.readAsDataURL(blob);
  });
}

window.CelikTicaretPdf = {
  async save(blob, filename) {
    if (!(blob instanceof Blob) || blob.size < 1000 || blob.type !== 'application/pdf') {
      throw new Error('Geçerli bir PDF dosyası oluşturulamadı.');
    }
    const base64 = await blobToBase64(blob);
    const safeName = String(filename || 'puantaj.pdf').replace(/[\\/:*?"<>|]/g, '-');
    const path = `Çelik Ticaret/Puantaj/${safeName}`;
    const written = await Filesystem.writeFile({
      path,
      data: base64,
      directory: Directory.Documents,
      recursive: true
    });
    const uri = written?.uri || (await Filesystem.getUri({ path, directory: Directory.Documents })).uri;
    if (!uri) throw new Error('Kaydedilen PDF dosyasının adresi alınamadı.');
    return { ...written, uri };
  },
  async share(uri, filename) {
    return Share.share({
      title: 'Çelik Ticaret puantaj raporu',
      text: `${filename} — Çelik Ticaret Alaşehir`,
      url: uri,
      dialogTitle: 'Puantaj PDF dosyasını paylaş veya kaydet'
    });
  }
};
