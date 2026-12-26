# Çelik Ticaret V73 — Test Raporu

## Yapılan kaynak düzeltmeleri
- Splash ve uygulama üst başlığındaki bozuk inline WebP logo referansları, `www/icons/icon-512.png` yerel PNG dosyasına bağlandı.
- Android launcher ikonları `generate-android-icons.py` ile yeniden üretildi; legacy density ve adaptive icon kaynakları hazırlandı.
- Yoklama satırında `İşten ayrıldı` durumunun görsel sınıfı eklendi; durum değişiminde önceki durum sınıfları temizleniyor. “Beni hatırla” kutusunda Android WebView tap-highlight odağı da kapatıldı.
- Excel özetindeki sütun genişliği adedi düzeltildi; Android Excel dosya yazma/paylaşma akışı PDF köprüsünden ayrıldı.
- JSON yedeğinde dosya yazımı sonrası gerçek dosya boyutu doğrulanıyor.
- APK indirme, Capacitor 7.1+ için deprecated olan `Filesystem.downloadFile` yerine Capacitor 7 uyumlu `@capacitor/file-transfer` eklentisine taşındı. İndirilen APK dosyası boyut kontrolünden geçmeden kurulum ekranı açılmıyor.
- Sürüm adı, sürüm kodu ve GitHub Release akışı V73 olarak eşitlendi.
- Service worker cache sürümü yenilendi; eski V-serisi cache'leri aktivasyonda temizleniyor.

## Başarılı statik kontroller
- `scripts/verify-release.py` başarılı.
- 10 inline JavaScript bloğu ve 4 native bridge modülünün Node.js sözdizimi kontrolü başarılı.
- GitHub Actions YAML dosyası ayrıştırıldı.
- Android ikon üretim scripti çalıştı; 192x192 ve 512x512 PNG kaynakları doğrulandı.
- Gradle sürüm dönüştürme mantığı örnek proje üzerinde `versionCode=1002073`, `versionName=1.2.73` üretti.
- PDF üretim fonksiyonu kaynak V72 ile byte-byte aynı; `scripts/native-pdf-bridge.js` SHA-256 değeri değişmedi.

## Henüz doğrulanamayanlar
- Android Gradle APK derlemesi ve APK imzası.
- Gerçek Android cihazda launcher ikonunun görünmesi.
- Android'de JSON yedek dosyasının oluşturulup paylaşılması.
- Excel dosyasının gerçek cihazda oluşturulması ve Excel/Sheets uygulamasında açılması.
- Güncelleme APK'sının mevcut kurulumun üzerine yüklenmesi.
- Supabase canlı veri eşitlemesi ve personel kayıtlarının cihazlar arası korunması.

Bu testler için Android SDK/Gradle derleme ortamı, GitHub Actions çalıştırması, kalıcı imza anahtarı ve mevcut telefondaki APK'nın imza sertifikası gerekir. Bu rapor kaynak statik doğrulamasıdır; cihaz kabul testi yerine geçmez.
