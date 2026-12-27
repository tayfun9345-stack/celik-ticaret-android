import { LocalNotifications } from '@capacitor/local-notifications';
const CHANNEL='attendance-reminders',MORNING_ID=73124,EVENING_ID=73125;
async function ensurePermission(request=false){
 let p=await LocalNotifications.checkPermissions();
 if(p.display!=='granted'&&request)p=await LocalNotifications.requestPermissions();
 if(p.display==='granted'){try{await LocalNotifications.createChannel({id:CHANNEL,name:'Yoklama ve gün sonu hatırlatmaları',description:'Günlük yoklama ve mesai sonu genel kontroller',importance:4,vibration:true,visibility:1});}catch(e){console.warn('Notification channel',e);}}
 return p.display;
}
async function cancel(){try{await LocalNotifications.cancel({notifications:[{id:MORNING_ID},{id:EVENING_ID}]});}catch(e){console.warn('Reminder cancellation',e);}}
function nextDailyTime(value){const [hour,minute]=String(value||'').split(':').map(Number);if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(minute)||minute<0||minute>59)throw Error('Hatırlatma saati geçersiz.');const at=new Date();at.setHours(hour,minute,0,0);if(at.getTime()<=Date.now())at.setDate(at.getDate()+1);return at;}
async function scheduleDaily({morningTime='10:00',eveningTime='17:00',eveningBody='Gün sonu kontrolü: yoklama, mesai, izin ve bildirimleri gözden geçirin.'}){
 await cancel();
 const morningAt=nextDailyTime(morningTime),eveningAt=nextDailyTime(eveningTime);
 await LocalNotifications.schedule({notifications:[
  {id:MORNING_ID,title:'Çelik Ticaret • Yoklama zamanı',body:'Günaydın! Günlük personel yoklamasını almayı unutmayın. Yoklama ekranını açıp kayıtları tamamlayın.',channelId:CHANNEL,schedule:{at:morningAt,repeats:true,every:'day'},extra:{route:'attendance',kind:'morning-attendance-reminder'}},
  {id:EVENING_ID,title:'Çelik Ticaret • Gün sonu kontrolü',body:String(eveningBody||'Gün sonu yoklama ve personel kayıtlarını kontrol edin.'),channelId:CHANNEL,schedule:{at:eveningAt,repeats:true,every:'day'},extra:{route:'attendance',kind:'evening-summary-reminder'}}
 ]});
 return{morningAt:morningAt.toISOString(),eveningAt:eveningAt.toISOString()};
}
async function addActionListener(callback){return LocalNotifications.addListener('localNotificationActionPerformed',event=>{if(event?.notification?.extra?.route==='attendance')callback?.(event);});}
window.CelikTicaretNotifications={ensurePermission,scheduleDaily,cancel,addActionListener};
