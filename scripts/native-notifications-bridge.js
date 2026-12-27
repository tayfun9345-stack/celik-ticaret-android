import { LocalNotifications } from '@capacitor/local-notifications';
const CHANNEL='attendance-reminders',ID=73123;
async function ensurePermission(request=false){
 let p=await LocalNotifications.checkPermissions();
 if(p.display!=='granted'&&request)p=await LocalNotifications.requestPermissions();
 if(p.display==='granted'){try{await LocalNotifications.createChannel({id:CHANNEL,name:'Yoklama hatırlatmaları',description:'Eksik günlük yoklama ve personel kayıtları',importance:4,vibration:true,visibility:1});}catch(e){console.warn('Notification channel',e);}}
 return p.display;
}
async function cancel(){try{await LocalNotifications.cancel({notifications:[{id:ID}]});}catch(e){console.warn('Reminder cancellation',e);}}
async function schedule({title,body,time='17:00'}){
 const [hour,minute]=String(time).split(':').map(Number);
 if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(minute)||minute<0||minute>59)throw Error('Hatırlatma saati geçersiz.');
 await cancel();const at=new Date();at.setHours(hour,minute,0,0);if(at.getTime()<=Date.now())at.setDate(at.getDate()+1);
 await LocalNotifications.schedule({notifications:[{id:ID,title:String(title||'Çelik Ticaret • Yoklama hatırlatması'),body:String(body||'Günlük yoklamayı kontrol etmeyi unutma.'),channelId:CHANNEL,schedule:{at,repeats:true,every:'day'},extra:{route:'attendance',kind:'attendance-reminder'}}]});
 return{id:ID,at:at.toISOString()};
}
async function addActionListener(callback){return LocalNotifications.addListener('localNotificationActionPerformed',event=>{if(event?.notification?.extra?.route==='attendance')callback?.(event);});}
window.CelikTicaretNotifications={ensurePermission,schedule,cancel,addActionListener};
