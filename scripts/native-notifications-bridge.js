import { LocalNotifications } from '@capacitor/local-notifications';
const CHANNEL='celik-ticaret-corporate-v2',REMINDER_IDS=[73124,73125,73126,73127],UPDATE_ID=73128,TEST_ID=73129;
async function ensurePermission(request=false){
 let p=await LocalNotifications.checkPermissions();
 if(p.display!=='granted'&&request)p=await LocalNotifications.requestPermissions();
 if(p.display==='granted'){try{await LocalNotifications.createChannel({id:CHANNEL,name:'Yoklama ve eksik işlem hatırlatmaları',description:'Gün içinde tekrarlanan personel ve kayıt kontrol hatırlatmaları',importance:4,vibration:true,visibility:1,sound:'celik_ticaret_notification'});}catch(e){console.warn('Notification channel',e);}}
 return p.display;
}
async function cancel(){try{await LocalNotifications.cancel({notifications:REMINDER_IDS.map(id=>({id}))});}catch(e){console.warn('Reminder cancellation',e);}}
function nextDailyTime(value){const [hour,minute]=String(value||'').split(':').map(Number);if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(minute)||minute<0||minute>59)throw Error('Hatırlatma saati geçersiz.');const at=new Date();at.setHours(hour,minute,0,0);if(at.getTime()<=Date.now())at.setDate(at.getDate()+1);return at;}
async function scheduleDaily({morningTime='10:00',middayTime='13:00',afternoonTime='16:00',eveningTime='19:00'}){
 await cancel();
 const reminders=[
  {id:REMINDER_IDS[1],time:middayTime,title:'Çelik Ticaret • Gün ortası kontrolü',body:'Küçük bir hatırlatma! Bugünkü yoklamada henüz işlem yapılmamış arkadaşlarımız var. Müsait olduğunuzda yoklamayı tamamlayalım. 😊'},
  {id:REMINDER_IDS[2],time:afternoonTime,title:'Çelik Ticaret • Kayıt kontrolü',body:'Bugünkü yoklamada eksik kalan kayıtları birlikte tamamlayalım. Şimdiden teşekkürler, kolay gelsin. 😊'},
  {id:REMINDER_IDS[3],time:eveningTime,title:'Çelik Ticaret • Gün sonu kontrolü',body:'Gün sonu hatırlatması: Varsa eksik yoklama ve personel kayıtlarını tamamlamayı unutmayalım. Emeğinize sağlık! 👍'}
 ];
 const scheduled=reminders.map(item=>({...item,at:nextDailyTime(item.time)}));
 await LocalNotifications.schedule({notifications:scheduled.map(item=>({id:item.id,title:item.title,body:item.body,channelId:CHANNEL,schedule:{at:item.at,repeats:true,every:'day'},extra:{route:'attendance',kind:'incomplete-work-reminder'}}))});
 return scheduled.map(item=>({id:item.id,at:item.at.toISOString()}));
}
async function testNow(){
 const permission=await ensurePermission(false);
 if(permission!=='granted')return {ok:false,message:'Bildirim izni verilmedi.'};
 await LocalNotifications.schedule({notifications:[{id:TEST_ID,title:'Çelik Ticaret • Test bildirimi',body:'Harika! 🔔 Kurumsal bildirim sesi ve telefon bildirimi kontrol ediliyor.',channelId:CHANNEL,schedule:{at:new Date(Date.now()+1200)},extra:{kind:'developer-notification-test'}}]});
 return {ok:true};
}
async function notifyUpdate(version){
 const permission=await ensurePermission(false);
 if(permission!=='granted')return {ok:false,reason:'Bildirim izni verilmedi.'};
 await LocalNotifications.schedule({notifications:[{
  id:UPDATE_ID,
  title:'🎉 Çelik Ticaret için yeni güncelleme var!',
  body:'Yeni sürüm '+String(version||'')+' hazır. Yenilikleri görmek ve güncellemek için dokunun.',
  channelId:CHANNEL,
  schedule:{at:new Date(Date.now()+1000)},
  extra:{route:'update',kind:'app-update',version:String(version||'')}
 }]});
 return {ok:true};
}
async function addActionListener(callback){return LocalNotifications.addListener('localNotificationActionPerformed',event=>{const route=event?.notification?.extra?.route;if(route==='attendance'||route==='update')callback?.(event);});}
window.CelikTicaretNotifications={ensurePermission,scheduleDaily,cancel,testNow,notifyUpdate,addActionListener};
