import { PushNotifications } from '@capacitor/push-notifications';

let initialized = false;
let tokenHandler = null;
let listeners = [];

async function initialize(onToken) {
  if (!window.Capacitor?.isNativePlatform?.() || window.Capacitor.getPlatform?.() !== 'android') {
    return { ok: false, message: 'Push bildirimleri Android APK içinde kullanılabilir.' };
  }
  if (typeof onToken === 'function') tokenHandler = onToken;
  if (initialized) {
    await PushNotifications.register();
    return { ok: true };
  }
  const permission = await PushNotifications.checkPermissions();
  const granted = permission.receive === 'granted'
    ? permission
    : await PushNotifications.requestPermissions();
  if (granted.receive !== 'granted') {
    return { ok: false, message: 'Telefon bildirim izni verilmedi.' };
  }
  try { await PushNotifications.createChannel({ id: 'celik-ticaret-corporate-v1', name: 'Çelik Ticaret eksik işlem bildirimleri', description: 'Gerçek eksik personel ve yoklama işlemleri', importance: 4, visibility: 1, sound: 'celik_ticaret_notification' }); } catch (error) { console.warn('FCM channel:', error); }
  listeners.push(await PushNotifications.addListener('registration', token => {
    if (token?.value && tokenHandler) Promise.resolve(tokenHandler(token.value)).catch(error => console.error('FCM token kaydı:', error));
  }));
  listeners.push(await PushNotifications.addListener('registrationError', error => {
    console.error('FCM kayıt hatası:', error);
  }));
  listeners.push(await PushNotifications.addListener('pushNotificationReceived', notification => {
    window.dispatchEvent(new CustomEvent('celik-push-received', { detail: notification }));
  }));
  listeners.push(await PushNotifications.addListener('pushNotificationActionPerformed', action => {
    const route = action?.notification?.data?.route;
    if (route === 'attendance') window.goTab?.('attendance');
    else if (route === 'notifications') window.goTab?.('notifications');
    else if (route === 'update') { window.goTab?.('home'); window.checkForUpdates?.({ userInitiated: true }); }
  }));
  initialized = true;
  await PushNotifications.register();
  return { ok: true };
}

window.CelikTicaretPush = { initialize };
