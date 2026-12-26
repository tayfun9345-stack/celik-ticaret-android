# Çelik Ticaret Android APK projesi (V64)

Bu paket, mevcut Çelik Ticaret web uygulamasını Capacitor ile Android APK olarak derler.

## GitHub Actions ile APK
1. Bu ZIP'in içindeki tüm dosya ve klasörleri GitHub deposunun kök dizinine yükleyin; mevcut `www/index.html`, `package.json` ve `.github/workflows/build-apk.yml` dosyalarını güncelleyin.
2. GitHub'da Actions sekmesini açın.
3. `Build Çelik Ticaret Android APK` iş akışını seçin ve `Run workflow` ile başlatın.
4. Başarılı çalışmanın en altındaki Artifacts bölümünden `celik-ticaret-android-apk` dosyasını indirin.
5. ZIP içindeki `app-debug.apk` dosyasını Android telefona kurun.

## V59 değişiklikleri
- Kırmızı-mavi uygulama ikonu Capacitor Android projesi oluşturulduktan sonra tüm launcher yoğunluklarına yeniden uygulanır.
- Oturumu kapat düğmesi uygulama ekranının sol altına sabitlenir; oturum kapatma hatasında düğme tekrar kullanılabilir kalır.
- PDF kütüphanesi APK içine yerel olarak eklenir; internet/CDN erişimine bağımlılık azaltılır.
- Android'de PDF dosyası uygulamanın Belgeler alanına kaydedilir ve paylaş/kaydet menüsü açılır. Tarayıcıda PDF indirme bağlantısı oluşturulur.
- Service worker önbellek sürümü V59'a yükseltilir.
- Android içindeki güncelleme düğmesi, özel GitHub deposunda yanlış biçimde “güncel” demek yerine son APK derlemesini kontrol etmek için Actions sayfasını açar. Otomatik arka planda kurulum yapılmaz.
- Supabase adresi, anahtar yapılandırması, kullanıcı rolleri ve bulut veri tabloları değiştirilmemiştir.

## Önemli
GitHub Actions tarafından üretilen APK bir **debug APK**'dır. Google Play yayını ve tutarlı uygulama güncellemeleri için korunan, sabit bir release imza anahtarıyla ayrıca release derlemesi gerekir. Android kurulumunda kullanıcı onayı gerekir. PDF kaydetme ve kurulum son kontrolü gerçek Android cihazda yapılmalıdır.


## V60 — Uygulama içi APK güncelleme
- Android uygulaması güncelleme manifestini HTTPS üzerinden sorgular.
- Yeni sürüm varsa APK'yı uygulama önbelleğine indirir ve Android'in sistem kurulum ekranını açmayı dener. Kullanıcı kurulumu kendisi onaylar; sessiz kurulum yapılmaz.
- `www/index.html` içindeki `manifestUrl` değeri ve `www/version.json` içindeki `apkUrl` değeri gerçek, herkese açık HTTPS adresleriyle değiştirilmelidir. Bu örnek pakette `OWNER/UPDATE-REPO` yer tutucudur; çalışır bir dağıtım adresi değildir.
- APK'nın mevcut uygulamanın üzerine kurulabilmesi için her sürüm aynı kalıcı Android release imza anahtarıyla imzalanmalıdır. Debug imzasıyla üretilen farklı APK'lar birbirinin üzerine güncellenemez.
- GitHub deposu özel ise raw manifest ve release APK adresleri uygulama tarafından oturum açmadan indirilemez. Bu nedenle manifest ve APK, herkese açık bir yayın alanında (ör. ayrı public release deposu/CDN) barındırılmalıdır.
- `REQUEST_INSTALL_PACKAGES` izni eklenir; Android ayrıca kullanıcıdan bu kaynaktan uygulama yükleme izni isteyebilir. Google Play dağıtımı için bu iznin kullanım politikası ayrıca değerlendirilmelidir.


### Güncelleme sunucusunu etkinleştirme (zorunlu)
1. `www/index.html` içindeki `manifestUrl` değerini, herkese açık HTTPS konumundaki `version.json` adresinizle değiştirin.
2. `www/version.json` içindeki `apkUrl` değerini aynı sürümün APK dosyasına giden herkese açık HTTPS adresiyle değiştirin; `version` ve `build` alanlarını her yayınla artırın.
3. Depo özelse bu adresler uygulamadan oturum açmadan okunamaz. Manifest ve APK'yı public release deposu veya CDN üzerinde barındırın.
4. Güncellenen APK, telefondaki mevcut uygulamayla aynı `applicationId` ve aynı kalıcı imza anahtarını kullanmalıdır. Mevcut debug APK farklı GitHub runner anahtarlarıyla imzalandıysa üzerine güncelleme kurulamayabilir; önce kalıcı release keystore yapılandırılmalıdır.
5. Android 8+ cihazlarda kullanıcı, uygulama içinden yükleme iznini ayrıca açabilir ve sistem kurulum ekranında Yükle'ye basar. Sessiz kurulum yapılmaz.

Bu paket updater kodunu ve Android dosya açma köprüsünü içerir; yukarıdaki herkese açık dağıtım adresleri ve aynı imza anahtarı ayarlanmadan canlı otomatik güncelleme çalışmaz.


## V61 icon correction
- Fixed Android adaptive launcher icon safe-zone sizing so the complete red/blue house-and-cart mark remains visible on Android 8+ launchers.
- Raster launcher densities continue to use the full 512px brand icon.


## V62 — İkon ve PDF kararlılık düzeltmeleri
- Android ikon üretiminden önce bilinen eski mipmap/drawable launcher kaynakları temizlenir.
- Beş yoğunluk için PNG ikonları ve Android 8+ adaptif ikon kaynakları üretildikten sonra dosyaların varlığı doğrulanır.
- Yerel html2pdf motoru ve PDF köprüsü Android'e son Capacitor senkronizasyonundan önce hazırlanır.
- Filesystem/Share eklentilerinin bağımlılıkları ve PDF kaynak dosyaları derleme sırasında doğrulanır.
- Puantaj PDF kaydetme köprüsü, PDF blob'unu ve dönen dosya URI'sini kontrol eder.
- Service worker önbellek anahtarı V62'ye yükseltilir.
- **Uygulama içi otomatik güncelleme adresi ve imzalama sistemi bu sürümde değiştirilmemiştir**, kullanıcı isteği doğrultusunda kapsam dışıdır.

## Doğrulama notu
GitHub Actions derlemesi Android kaynaklarını ve paketleme adımlarını doğrular. PDF'nin gerçek cihazda Belgeler alanına yazılması, paylaşım penceresinin açılması ve launcher ikonunun farklı Android başlatıcılarında görünümü fiziksel cihaz testini gerektirir.


## V63 — Android PDF kaydetme akışı
- PDF, önce uygulamanın geçici Cache alanına yazılır ve gerçek dosya URI'si doğrulanır.
- Ardından Android Share/Files hedef seçicisi açılır; kullanıcı Dosyalar, Drive veya uygun başka bir hedefi seçerek belgeyi kalıcı konuma kaydedebilir.
- Başarı bildirimi, Android paylaşım/kaydetme penceresi çağrıldıktan sonra gösterilir. Kaydetme köprüsü hata verirse sahte 'indirildi' mesajı gösterilmez.
- GitHub Actions, html2pdf ve yerel PDF köprüsünün Android assets/public içine kopyalandığını doğrular.
- Uygulama içi otomatik güncelleme adresi/imza yapılandırması değiştirilmemiştir.


## V64 — Sürüm ve Android ikon bağlantısı düzeltmesi
- Uygulama içindeki başlık ve BUILD_VERSION V64 olarak eşitlendi.
- Service worker önbellek anahtarı V64 olarak yenilendi.
- Android derleme akışı, ikonları ürettikten sonra AndroidManifest.xml içindeki `icon` ve `roundIcon` alanlarını açıkça `@mipmap/ic_launcher` ve `@mipmap/ic_launcher_round` kaynaklarına bağlar ve doğrular.
- Adaptif ikonun ön plan görseli şeffaf tuval üzerinde ortalanır; standart yoğunluk PNG'leri kaynak `www/icons/icon-512.png` dosyasından üretilir.
- PDF akışı V63'teki Capacitor Filesystem Cache + Share hedef seçicisi yaklaşımını korur. Bu Android paylaşım/hedef seçme menüsüdür; doğrudan sistemin Farklı Kaydet penceresi değildir.
- Supabase ayarları, uygulama veri modeli, yerel kayıt anahtarı, personel ve puantaj verileri değiştirilmemiştir.
- Uygulama içi updater adresleri/imza sistemi değiştirilmemiştir.

## Doğrulama sınırı
Bu paket arşiv, kaynak metin, JavaScript sözdizimi ve XML kaynak kontrollerinden geçirilmiştir. GitHub Actions/Gradle derlemesi ve fiziksel Android cihazında PDF/ikon davranışı henüz çalıştırılmamıştır; bu nedenle cihazda çalıştığı iddia edilmez.


## V65 — Puantaj PDF/Excel ve resmî tatil iptali
- Resmî tatil personel seçimine sarı renkli `İptal` durumu eklendi; kayıt mevcut holidayUsage tarih/personel alanında tutulur.
- Aylık puantaj ekranına gerçek `.xlsx` Excel dışa aktarma butonu eklendi. CSV seçeneği korundu.
- PDF, yatay kaydırmalı ekran DOM'unu kopyalamak yerine hesaplanmış puantaj satırlarından ayrı bir tablo üretir.
- PDF 5 KB altındaysa boş belge olarak reddedilir.
- SheetJS Android'de çevrimdışı kullanım için yerel vendor dosyası olarak paketlenir.
- Manifest XML yazımlarında android namespace kaydı açıkça yapılır.
- Supabase yapılandırması ve personel/puantaj veri şeması değiştirilmemiştir.

Test sınırı: ZIP ve JavaScript statik kontrolleri yapılır. GitHub Actions/Gradle derlemesi ve gerçek Android cihaz testi bu ortamda yapılmamıştır.


## V66 — Puantaj PDF ve Excel dışa aktarma düzeltmesi

- Puantaj PDF'si artık ekran görüntüsü/HTML canvas yöntemiyle değil, puantaj veri dizisinden doğrudan vektörel PDF olarak oluşturulur. A3 yatay sayfa, Türkçe karakter destekli DejaVu Sans yazı tipi ve satır taşarsa yeni sayfa kullanılır.
- Excel dışa aktarma betiği uygulama ana betiğinden önce yüklenir; önceki sürümde HTML belgesinin kapanışından sonra yer alan XLSX betik etiketi düzeltildi.
- Android'de PDF ve XLSX dosyaları uygulamanın geçici dosya alanına yazılır ve sistem paylaşım/kaydetme ekranı açılır.
- Supabase veri yapısı ve mevcut puantaj kayıtları değiştirilmez.

Not: Bu kaynak pakette JavaScript sözdizimi ve ZIP bütünlüğü kontrol edilmiştir. Gerçek APK derlemesi ve Android cihaz üzerinde dosya kaydetme testi henüz yapılmamıştır; GitHub Actions derlemesi ve cihaz testi gereklidir.


V67: Excel dışa aktarımında hücre kenarlıkları, başlık biçimleri ve durum renkleri için xlsx-js-style kullanılır.


V68: Yoklama seçeneklerine “İşten ayrıldı” eklendi. Puantaj kodu İ-AY olarak gösterilir; PDF ve Excel özetlerine de eklenir.


V69: Android JSON yedekleme, Capacitor Filesystem ile uygulama cache alanına dosya yazar ve Capacitor Share ile yerel kaydet/paylaş menüsünü açar. Web tarayıcı fallback akışı korunmuştur.


V70: Çelik Ticaret açılış animasyonu görünür hâle getirildi; giriş ekranındaki Beni hatırla kutusunun odak dikdörtgeni kaldırıldı; aynı personel/tarih için yinelenen mesai kaydında mevcut kaydı düzenleme onayı eklendi.


V71: Android launcher icon assets are regenerated from the cleaned Çelik Ticaret logo, with explicit legacy density and adaptive icon resources. Update checking now reads www/update-config.json; set manifestUrl to the public raw GitHub URL for the repository's version.json before live update tests.


## V72 – Tek pakette birleştirilmiş güncellemeler

- Günlük yoklamada **İşten ayrıldı** seçeneği ve puantaj / PDF / Excel çıktılarında **İ-AY** kodu.
- Çelik Ticaret logolu açılış animasyonu.
- Giriş ekranındaki “Beni hatırla” kutusunda odak dikdörtgeninin kaldırılması.
- Aynı personele aynı tarihte ikinci mesai girişinde uyarı; onay verilirse yeni kayıt yerine mevcut mesai güncellenir.
- Android JSON yedeği Capacitor Filesystem ile dosyaya yazılır ve sistem paylaş/kaydet menüsü açılır.
- Excel dışa aktarımında tablo kenarlıkları, başlık biçimleri, durum renkleri, filtre ve dondurulmuş satır/sütun.
- Puantaj PDF'si kaynak puantaj verilerinden A3 yatay olarak oluşturulur.
- Android launcher için yoğunluk bazlı PNG ve adaptive icon kaynakları üretilir; Manifest ikon referansları doğrulanır.
- Güncelleme kontrolü gerçek public GitHub manifest adresine bağlanır; APK GitHub Release olarak yayınlanır.

### Bir defalık GitHub Actions ayarı – imza anahtarı

Uygulama içi APK güncellemesinin mevcut uygulamanın üzerine kurulabilmesi için aynı imza anahtarı her sürümde kullanılmalıdır. Depoya imza dosyası koymayın. GitHub deposunda **Settings → Secrets and variables → Actions → New repository secret** bölümünden `ANDROID_DEBUG_KEYSTORE_BASE64` adlı gizliyi oluşturun. Bu kaynak ZIP içinde imza anahtarı bulunmaz. Secret değerini yalnızca mevcut telefondaki APK ile aynı sertifikaya sahip olduğu doğrulanmış keystore dosyasının Base64 içeriğinden üretin. Yeni bir keystore oluşturup bu gizliye koymak eski uygulamanın üzerine güncellemeyi bozabilir. Gizli değer yalnızca Actions tarafından okunur.

Önceki APK'ların hangi sertifikayla imzalandığı henüz doğrulanmadı. V73 yüklemeden önce telefondaki mevcut APK dışa aktarılmalı ve sertifika SHA-256 parmak izi yeni APK ile karşılaştırılmalıdır. İmza eşleşmiyorsa uygulamanın üzerine güncelleme kurulamaz. Eski uygulamayı kaldırmak yerel verileri silebileceğinden, kaldırma işlemi ancak JSON yedeği alındıktan ve Supabase eşitlemesi doğrulandıktan sonra değerlendirilmelidir.

### Güncelleme yayını

`www/update-config.json` herkese açık `www/version.json` manifestine bağlanır. APK derlemesi başarılı olduğunda `celik-ticaret-android.apk` adlı GitHub Release dosyası üretilir. `version.json` içindeki `apkUrl` son sürüm indirme adresini gösterir.


## V73 — Görünür marka varlıkları ve Android güncelleme hattı

- Açılış ekranı ve üst başlık, doğrulanmış yerel PNG logo dosyasını kullanır; bozuk/eksik inline WebP gömüsü kaldırılmıştır.
- Android launcher ikonları, derleme sırasında manifest ve adaptive icon kaynaklarıyla doğrulanır.
- İşten ayrıldı durumu yoklama satırında ve yönetici durum seçiminde görsel olarak işaretlenir; durum değişince eski sınıflar temizlenir. “Beni hatırla” kutusunda Android WebView dokunma vurgusu da kapatılır.
- Excel sayfasının sütun genişliği dizisi tüm özet sütunlarını kapsayacak şekilde düzeltilmiştir; Android Excel dışa aktarımı PDF köprüsünden ayrılarak bağımsız dosya/paylaşım köprüsüne alınmıştır.
- APK indirme, Capacitor 7.1+ içinde kullanımdan kaldırılan Filesystem.downloadFile yerine Capacitor File Transfer 7 eklentisine taşınmıştır; indirme tamamlanmadan veya dosya beklenen boyutun altındaysa kurulum açılmaz.
- Sürüm 1.2.73 / V73 olarak eşitlendi; update-config service worker tarafından ağdan öncelikli yenilenir.
- GitHub Actions, başarılı APK derlemesinden sonra APK ve SHA-256 dosyasını sürümlü GitHub Release olarak yayınlayacak şekilde düzenlenmiştir.
- PDF üretim koduna, PDF tasarımına ve PDF köprüsüne dokunulmamıştır.

**Önemli:** Bu kaynak paketi GitHub deposuna gönderilmeden, GitHub Actions çalıştırılmadan ve imza sertifikası doğrulanmadan telefona kurulabilir APK olarak kabul edilmemelidir. Kaynak ZIP içinde imza anahtarı bulunmaz. `ANDROID_DEBUG_KEYSTORE_BASE64` GitHub Secret'ı yalnızca mevcut telefondaki APK ile aynı sertifikaya sahip olduğu doğrulanmış keystore dosyasından oluşturulmalıdır. Yeni bir keystore kullanmak eski uygulamanın üzerine güncellemeyi bozabilir.

**Doğrulama sınırı:** Kaynak ve statik testler yapılabilir; GitHub Actions derlemesi, imza sertifikası eşleşmesi ve gerçek Android cihaz kurulumu bu ZIP tek başına ile doğrulanamaz. Mevcut telefondaki APK'nın imza sertifikasıyla yeni APK'nın sertifikası eşleşmeden uygulama kaldırılmamalıdır.
