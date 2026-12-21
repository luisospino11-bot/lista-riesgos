/* Service worker: notificaciones push + funcionamiento sin señal */
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
firebase.initializeApp({apiKey:"AIzaSyA1qbqvWIS_rbE6zoFEI--2NEnhWhSC_dI",authDomain:"lista-riesgos.firebaseapp.com",projectId:"lista-riesgos",storageBucket:"lista-riesgos.firebasestorage.app",messagingSenderId:"690271905864",appId:"1:690271905864:web:2f3ab27390cf2583a8507d"});
firebase.messaging();
const CACHE="art-v10";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);
  if(u.origin!==location.origin&&!(u.host==="www.gstatic.com"&&u.pathname.startsWith("/firebasejs/")))return;
  e.respondWith(fetch(u.origin===location.origin?new Request(r,{cache:"no-cache"}):r).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)));
});
