import { api } from './api';

function decodeBase64Url(value:string){const padding='='.repeat((4-value.length%4)%4);const binary=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(binary,(character)=>character.charCodeAt(0));}

export async function registerSafetyNotifications(){
  const config=await api.notifications.config();
  if(!config.configured||!config.vapidPublicKey)return 'not_configured' as const;
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window))return 'unsupported' as const;
  const permission=await Notification.requestPermission();if(permission!=='granted')return 'denied' as const;
  const registration=await navigator.serviceWorker.ready;
  const existing=await registration.pushManager.getSubscription();
  const subscription=existing||await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeBase64Url(config.vapidPublicKey)});
  await api.notifications.subscribe(subscription.toJSON());return 'registered' as const;
}
