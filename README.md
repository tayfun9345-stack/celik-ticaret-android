# Çelik Ticaret Android APK projesi (V58)

Bu paket, mevcut V58 web uygulamasını Capacitor ile Android APK olarak derlemek için hazırlanmıştır.

## GitHub üzerinden APK oluşturma
1. Bu ZIP'i açıp içindeki tüm dosya ve klasörleri GitHub deposunun kök dizinine yükleyin.
2. Depoda Actions sekmesini açın.
3. `Build Çelik Ticaret Android APK` iş akışını seçin.
4. `Run workflow` ile derlemeyi başlatın.
5. İşlem tamamlandığında çalışmanın altındaki Artifacts bölümünden `celik-ticaret-v57-debug-apk` dosyasını indirin.
6. ZIP içindeki `app-debug.apk` dosyasını Android telefonuna kurun.

Not: Bu debug APK test/kurulum içindir. Play Store yayını için ayrıca imzalı release paketi ve imza anahtarı gerekir. Bu proje Supabase hesaplarını veya veritabanını değiştirmez.

## V58 değişiklikleri
- Yeni kırmızı-mavi uygulama simgesi PWA ikonlarına uygulandı.
- Android APK derlemesinde aynı simge Android launcher kaynaklarına otomatik aktarılır.
- Güncelleme kontrolü yeni sürüm bulunduğunda APK indirme sayfasını açar; Android kurulum onayı kullanıcı tarafından verilir.
- Puantaj PDF motoru yüklenemezse yazdırma/PDF kaydetme alternatifine yönlendirir.

Not: GitHub Actions çıktısı debug APK'dır. Güncelleme kontrolü APK'yı sessizce kurmaz; Android güvenliği gereği indirme ve kurulum kullanıcı onayı ister. Gerçek cihazda PDF ve kurulum testi yapılmalıdır.
