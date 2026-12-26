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

function safePdfName(filename) {
  const base = String(filename || 'Celik-Ticaret-Puantaj.pdf')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-');
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

window.CelikTicaretPdf = {
  async saveBase64(base64, filename, mimeType) {
    if (!base64 || typeof base64 !== 'string' || base64.length < 1000) throw new Error('Excel verisi boş veya geçersiz.');
    const safeName = String(filename || 'Celik-Ticaret.xlsx').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '-');
    const path = `exports/${Date.now()}-${safeName}`;
    const written = await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache, recursive: true });
    const uri = written?.uri || (await Filesystem.getUri({ path, directory: Directory.Cache })).uri;
    if (!uri) throw new Error('Dosya geçici alana yazıldı ancak adresi alınamadı.');
    return { uri, path, filename: safeName, mimeType: mimeType || 'application/octet-stream' };
  },
  async save(blob, filename) {
    if (!(blob instanceof Blob) || blob.type !== 'application/pdf' || blob.size < 1000) {
      throw new Error('Oluşturulan PDF geçersiz veya boş.');
    }
    const base64 = await blobToBase64(blob);
    const safeName = safePdfName(filename);
    const path = `puantaj/${Date.now()}-${safeName}`;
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
    if (!uri) throw new Error('PDF geçici dosyası oluşturuldu ancak adresi alınamadı.');
    return { uri, path, filename: safeName, size: blob.size };
  },

  async share(uri, filename) {
    if (!uri || !String(uri).startsWith('file:')) {
      throw new Error('PDF paylaşım adresi geçersiz.');
    }
    return Share.share({
      title: 'Çelik Ticaret puantaj PDF',
      text: `${filename || 'Puantaj.pdf'} — Çelik Ticaret Alaşehir`,
      url: uri,
      dialogTitle: 'PDF dosyasını kaydetmek veya paylaşmak için uygulama seçin'
    });
  }
};
