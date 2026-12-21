import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail,updateProfile} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeFirestore,getFirestore,persistentLocalCache,persistentMultipleTabManager,doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,collection,query,where,orderBy,limit,onSnapshot,getDocs,serverTimestamp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getMessaging,getToken,onMessage,isSupported} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";
import {PRE,EPP,ALTO,HERR,HZ,ICONS} from "./data.js";
import {makePDF} from "./pdf.js";
import {PERMISO_INFO,buildFormPermiso,validarPermiso,bloqueos,resumenPermiso,makePDFPermiso} from "./permiso.js";
import {ARNES_INFO,buildFormArnes,validarArnes,resumenArnes,evaluar,makePDFArnes} from "./arnes.js";
const TIPOS={art:"Análisis de riesgos · FORM-SST-321",arnes:"Inspección equipos de alturas · FORM-GR-23"};
const DRAFT_ARNES="art_borrador_arnes_v1",DRAFT_PERMISO="art_borrador_permiso_v1";

/* ---------- Configuración ---------- */
const firebaseConfig={apiKey:"AIzaSyA1qbqvWIS_rbE6zoFEI--2NEnhWhSC_dI",authDomain:"lista-riesgos.firebaseapp.com",projectId:"lista-riesgos",storageBucket:"lista-riesgos.firebasestorage.app",messagingSenderId:"690271905864",appId:"1:690271905864:web:2f3ab27390cf2583a8507d"};
const VAPID="BLpiQ33yLp0A7Pw3a7FPpgcm6r8rLFQszlePRXlz-HL0JQ9rkHB4MfQtFAltmRn2HuOMWDwZyvYDoRmF-Ae0uBY";
const DOMAIN="global.komatsu";
const ROLES={pendiente:"Sin aprobar",tecnico:"Técnico",supervisor:"Supervisor",soma:"SOMA",admin:"Administrador"};
const ESTADOS={pendiente:["Por firmar","warn"],firmada:["Firmada","ok"],devuelta:["Devuelta","bad"],cerrada:["Cerrado","ok"]};
const DRAFT="art_borrador_v1",DRAFT_PREV="art_borrador_prev_v1";

const fbApp=initializeApp(firebaseConfig);
const auth=getAuth(fbApp);
let db;
try{db=initializeFirestore(fbApp,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}catch(e){db=getFirestore(fbApp)}

/* ---------- Utilidades ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const main=$("#main");
const p2=x=>String(x).padStart(2,"0");
function now(){const d=new Date();return `${p2(d.getDate())}/${p2(d.getMonth()+1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`}
function today(){const d=new Date();return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`}
function fFecha(s){if(!s)return"";const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${m[3]}/${m[2]}/${m[1]}`:s}
function tsMs(t){return t&&t.toMillis?t.toMillis():Date.now()}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove("show"),2600)}
function openSheet(html){$("#sheet").innerHTML=html;$("#sheet").classList.add("open");$("#ov").classList.add("open")}
function closeSheet(){$("#sheet").classList.remove("open");$("#ov").classList.remove("open")}
$("#ov").onclick=closeSheet;
function aviso(t,sub){openSheet(`<h3>${esc(t)}</h3><p>${sub||""}</p><button class="big b1" id="okS">Entendido</button>`);$("#okS").onclick=closeSheet}
function confirmar(t,sub,label,fn){openSheet(`<h3>${esc(t)}</h3><p>${sub||""}</p><button class="big b2" id="yS">${label}</button><button class="big bo" id="nS">Cancelar</button>`);$("#yS").onclick=()=>{closeSheet();fn()};$("#nS").onclick=closeSheet}
function errMsg(e){const c=(e&&e.code)||"";const M={"auth/invalid-credential":"Correo o contraseña incorrectos.","auth/wrong-password":"Contraseña incorrecta.","auth/user-not-found":"No existe una cuenta con ese correo.","auth/email-already-in-use":"Ya existe una cuenta con ese correo. Use «Ya tengo cuenta».","auth/weak-password":"La contraseña debe tener al menos 6 caracteres.","auth/invalid-email":"El correo no es válido.","auth/network-request-failed":"Sin conexión a internet.","auth/too-many-requests":"Demasiados intentos. Espere unos minutos.","permission-denied":"No tiene permiso para esta acción."};return M[c]||(e&&e.message)||"Error"}

/* ---------- Escritura sin señal ---------- */
// Firestore guarda el cambio en el celular al instante y lo sube cuando hay internet.
// La promesa solo termina cuando el servidor confirma, así que no la esperamos más de 4 s.
function escribir(p,quePaso){p.catch(e=>aviso("No se pudo "+quePaso,esc(errMsg(e))));return Promise.race([p,new Promise(r=>setTimeout(r,4000))])}
function netBanner(){let b=$("#net");if(!b){b=document.createElement("div");b.id="net";b.style.cssText="background:#b54708;color:#fff;text-align:center;font-size:13px;font-weight:700;padding:6px";document.body.insertBefore(b,$("main"))}
  b.textContent="📴 Sin señal · lo que haga se guarda en el celular y se envía solo al volver la conexión";b.hidden=navigator.onLine}
addEventListener("online",()=>{netBanner();toast("Conexión recuperada · sincronizando ✅")});addEventListener("offline",netBanner);netBanner();

/* ---------- Estado ---------- */
let user=null,profile=null,unsubProfile=null,unsubView=null,unsubBadge=null,pushState="",swReg=null;
const isAdmin=()=>profile&&profile.rol==="admin";
const canSeeAll=()=>profile&&(profile.rol==="soma"||profile.rol==="admin");
const isSup=()=>profile&&(profile.rol==="supervisor"||profile.rol==="admin");
function stopView(){if(unsubView){unsubView();unsubView=null}}

if("serviceWorker" in navigator){
  navigator.serviceWorker.register("./firebase-messaging-sw.js",{updateViaCache:"none"}).then(r=>{swReg=r;r.update().catch(()=>{})}).catch(()=>{});
  // cuando llega una versión nueva de la app, recargar una sola vez
  let recargo=false;navigator.serviceWorker.addEventListener("controllerchange",()=>{if(recargo||!sessionStorage.getItem("art_swok")){sessionStorage.setItem("art_swok","1");return}recargo=true;location.reload()});
  sessionStorage.setItem("art_swok","1");
}

/* ---------- Autenticación ---------- */
async function salir(){try{const t=localStorage.getItem("art_tok");if(t)await deleteDoc(doc(db,"tokens",t))}catch(e){}
  localStorage.removeItem("art_tok");sessionStorage.removeItem("art_unlock");await signOut(auth)}
$("#btnOut").textContent="👤 Cuenta";
$("#btnOut").onclick=()=>{location.hash="#/cuenta"};

function viewLogin(mode="in"){
  stopView();$("#tabs").hidden=true;$("#btnOut").hidden=true;$("#who").textContent="FORM-SST-321 · Piloto";
  const mem=localStorage.getItem("art_email")||"";
  main.innerHTML=`<div class="hero"><img src="icon-192.png" alt=""><h2>Análisis de Riesgos</h2><p>Lista de chequeo FORM-SST-321 · Mantenimiento equipo fijo</p><p>Proyectos Especiales</p><span class="pill">PILOTO</span></div>
   <form class="card login withhero" id="lF" autocomplete="on">
   <p class="muted" style="margin-top:0">${mode==="up"?"Cree su cuenta":"Ingrese"} con su correo <b>@${DOMAIN}</b></p>
   ${mode==="up"?`<label class="f">Nombre completo</label><input type="text" id="lN" name="name" autocomplete="name" placeholder="Ej: Luis Andrés Ospino Cobo">`:""}
   <label class="f">Correo corporativo</label><input type="email" id="lE" name="username" autocomplete="username" placeholder="nombre@${DOMAIN}" value="${esc(mem)}">
   <label class="f">Contraseña</label><div style="position:relative"><input type="password" id="lP" name="password" autocomplete="${mode==="up"?"new-password":"current-password"}" placeholder="${mode==="up"?"Mínimo 6 caracteres":""}" style="padding-right:56px">
   <button type="button" id="lEye" aria-label="Mostrar contraseña" style="position:absolute;right:6px;top:6px;border:none;background:none;font-size:20px;padding:6px">👁</button></div>
   <div class="secnote">🔒 ${mode==="up"?"<b>Cree una contraseña nueva, distinta a la de su correo corporativo.</b> Esta app es un piloto de Proyectos Especiales, no un sistema oficial de la empresa.":"Use la contraseña que creó <b>para esta app</b>, no la de su correo corporativo."}</div>
   <label class="chip on" style="margin-top:12px;display:inline-flex"><input type="checkbox" id="lR" checked>Recordar mi correo en este celular</label>
   <button type="submit" class="big b1" id="lGo">${mode==="up"?"Crear cuenta":"Entrar"}</button>
   <p class="err" id="lErr"></p>
   <button type="button" class="link" id="lSw">${mode==="up"?"Ya tengo cuenta":"Crear cuenta nueva"}</button>
   ${mode==="in"?`<button type="button" class="link" id="lFg">Olvidé mi contraseña</button>`:""}
   <p class="muted" style="font-size:12px">Al entrar, la sesión queda abierta en este celular. Chrome le ofrecerá guardar la contraseña.</p>
  </form>`;
  const err=t=>$("#lErr").textContent=t;
  $("#lEye").onclick=()=>{const p=$("#lP");p.type=p.type==="password"?"text":"password"};
  $("#lR").onchange=e=>e.target.parentNode.classList.toggle("on",e.target.checked);
  $("#lSw").onclick=()=>viewLogin(mode==="up"?"in":"up");
  if($("#lFg"))$("#lFg").onclick=()=>recuperar($("#lE").value.trim());
  $("#lF").onsubmit=async ev=>{
    ev.preventDefault();
    const e=$("#lE").value.trim().toLowerCase(),p=$("#lP").value;err("");
    if(!e.endsWith("@"+DOMAIN)){err("Use su correo corporativo @"+DOMAIN);return}
    if($("#lR").checked)localStorage.setItem("art_email",e);else localStorage.removeItem("art_email");
    $("#lGo").disabled=true;
    try{
      if(mode==="up"){
        const n=$("#lN").value.trim();if(n.length<5){err("Escriba su nombre completo.");$("#lGo").disabled=false;return}
        const c=await createUserWithEmailAndPassword(auth,e,p);
        await updateProfile(c.user,{displayName:n});
        await setDoc(doc(db,"users",c.user.uid),{email:c.user.email,nombre:n,rol:"pendiente",aprobado:false,grupo:"",creado:serverTimestamp()});
      }else await signInWithEmailAndPassword(auth,e,p);
      sessionStorage.setItem("art_unlock","1");
      if(window.PasswordCredential)try{await navigator.credentials.store(new PasswordCredential({id:e,password:p,name:e}))}catch(x){}
    }catch(x){err(errMsg(x));$("#lGo").disabled=false}
  };
}
async function recuperar(e){
  if(!e||!e.includes("@")){aviso("Escriba su correo","Escriba su correo corporativo arriba y toque de nuevo «Olvidé mi contraseña».");return}
  try{await sendPasswordResetEmail(auth,e.toLowerCase());aviso("Correo enviado",`Le enviamos a <b>${esc(e)}</b> un enlace para crear una contraseña nueva. Revise la bandeja de entrada y la carpeta de <b>spam</b> o <b>correo no deseado</b>; puede tardar unos minutos.`)}
  catch(x){aviso("No se pudo enviar",esc(errMsg(x)))}
}

/* ---------- Huella (desbloqueo en este celular) ---------- */
const B64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const UB64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const rnd=()=>crypto.getRandomValues(new Uint8Array(32));
function bioCfg(){try{return JSON.parse(localStorage.getItem("art_bio")||"null")}catch(e){return null}}
async function bioDisponible(){try{return !!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}}
async function bioActivar(){
  const c=await navigator.credentials.create({publicKey:{challenge:rnd(),rp:{name:"Análisis de Riesgos",id:location.hostname},
    user:{id:new TextEncoder().encode(user.uid),name:user.email,displayName:profile.nombre},
    pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
    authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"preferred"},timeout:60000}});
  localStorage.setItem("art_bio",JSON.stringify({uid:user.uid,id:B64(c.rawId)}));
}
async function bioVerificar(cfg){
  await navigator.credentials.get({publicKey:{challenge:rnd(),rpId:location.hostname,allowCredentials:[{type:"public-key",id:UB64(cfg.id)}],userVerification:"required",timeout:60000}});
}
function bioPantalla(u,cfg){
  return new Promise(res=>{
    $("#tabs").hidden=true;$("#btnOut").hidden=true;
    main.innerHTML=`<div class="card login"><img src="icon-192.png" alt=""><h2>Hola de nuevo</h2><p class="muted">${esc(u.email)}</p>
     <button class="big b1" id="bGo" style="font-size:18px">☝️ Entrar con huella</button><p class="err" id="bErr"></p>
     <button class="link" id="bPw">Entrar con contraseña</button></div>`;
    const go=async()=>{$("#bErr").textContent="";try{await bioVerificar(cfg);sessionStorage.setItem("art_unlock","1");res(true)}catch(e){$("#bErr").textContent="No se reconoció. Toque el botón para intentar de nuevo."}};
    $("#bGo").onclick=go;$("#bPw").onclick=async()=>{await salir();res(false)};
    go();
  });
}

onAuthStateChanged(auth,async u=>{
  if(unsubProfile){unsubProfile();unsubProfile=null}
  if(unsubBadge){unsubBadge();unsubBadge=null}
  user=u;profile=null;
  if(!u){viewLogin();return}
  if(!String(u.email).toLowerCase().endsWith("@"+DOMAIN)){await signOut(auth);aviso("Correo no permitido","Solo se permiten correos @"+DOMAIN);return}
  const cfg=bioCfg();
  if(cfg&&cfg.uid===u.uid&&!sessionStorage.getItem("art_unlock")){if(!(await bioPantalla(u,cfg)))return}
  main.innerHTML=`<div class="spin">Cargando…</div>`;
  let habia=false;
  unsubProfile=onSnapshot(doc(db,"users",u.uid),async s=>{
    if(!s.exists()){
      if(habia){aviso("Cuenta eliminada","El administrador eliminó esta cuenta.");await salir();return}
      try{await setDoc(doc(db,"users",u.uid),{email:u.email,nombre:u.displayName||u.email.split("@")[0],rol:"pendiente",aprobado:false,grupo:"",creado:serverTimestamp()})}
      catch(e){aviso("Cuenta eliminada","Esta cuenta fue eliminada. Pida al administrador que lo vuelva a aprobar.");await salir()}
      return}
    habia=true;const prev=profile;profile=s.data();
    $("#who").textContent=`${profile.nombre} · ${ROLES[profile.rol]||""}`;$("#btnOut").hidden=false;
    if(!profile.aprobado){viewPending();return}
    if(!prev||!prev.aprobado||prev.rol!==profile.rol){buildTabs();initPush();route()}
  },e=>{main.innerHTML=`<div class="card"><b>No se pudo cargar su perfil.</b><p class="muted">${esc(errMsg(e))}</p></div>`});
});

/* ---------- Mi cuenta ---------- */
async function viewCuenta(){
  const cfg=bioCfg(),on=!!(cfg&&cfg.uid===user.uid),disp=await bioDisponible();
  main.innerHTML=`<h2 class="ttl">Mi cuenta</h2>
  <div class="card"><div class="meta"><span>Nombre</span><b>${esc(profile.nombre)}</b><span>Correo</span><b>${esc(user.email)}</b><span>Rol</span><b>${ROLES[profile.rol]||""}</b><span>Grupo</span><b>${esc(profile.grupo||"—")}</b>
   <span>Notificaciones</span><b>${pushState==="ok"?"🔔 Activas en este celular":"🔕 No activas"}</b></div></div>
  <div class="card"><h3 style="margin:0 0 6px">☝️ Entrar con huella</h3>
   <p class="muted">${disp?(on?"Activado: al abrir la app se pide su huella (o el desbloqueo del celular).":"Use su huella o el desbloqueo del celular en lugar de la contraseña cada vez que abra la app."):"Este celular o navegador no permite usar la huella aquí."}</p>
   ${disp?(on?`<button class="big bo" id="bioOff">Desactivar huella</button>`:`<button class="big b1" id="bioOn">Activar huella</button>`):""}</div>
  <div class="card"><h3 style="margin:0 0 6px">🔑 Contraseña</h3><p class="muted">Le llega un enlace a su correo para crear una contraseña nueva.</p><button class="big bo" id="cPw">Cambiar contraseña</button></div>
  ${pushState!=="ok"?`<div id="pushB">${pushBannerHTML()}</div>`:""}
  ${pushState==="ok"?`<div class="card"><h3 style="margin:0 0 6px">🔔 Probar notificaciones</h3><p class="muted">Le llega una notificación de prueba a este celular en unos segundos. Pruebe también con la app cerrada.</p><button class="big b2" id="tPush">Enviarme una prueba</button></div>`:""}
  <button class="big b4" id="cOut">Cerrar sesión</button>`;
  renderPushBanner();
  if($("#bioOn"))$("#bioOn").onclick=async()=>{try{await bioActivar();sessionStorage.setItem("art_unlock","1");toast("Huella activada ✅");viewCuenta()}catch(e){aviso("No se pudo activar",e.name==="NotAllowedError"?"Se canceló o no se reconoció la huella. Intente de nuevo.":esc(e.message))}};
  if($("#bioOff"))$("#bioOff").onclick=()=>{localStorage.removeItem("art_bio");toast("Huella desactivada");viewCuenta()};
  $("#cPw").onclick=()=>recuperar(user.email);
  if($("#tPush"))$("#tPush").onclick=async()=>{try{await addDoc(collection(db,"pruebas"),{uid:user.uid,creado:serverTimestamp()});toast("Prueba enviada: debe llegar en unos segundos")}catch(e){aviso("No se pudo enviar la prueba",esc(errMsg(e)))}};
  $("#cOut").onclick=()=>confirmar("¿Cerrar sesión?","Dejará de recibir notificaciones en este celular hasta que vuelva a entrar.","Cerrar sesión",salir);
}

function viewPending(){
  stopView();$("#tabs").hidden=true;
  main.innerHTML=`<div class="card login"><img src="icon-192.png" alt=""><h2>Cuenta en revisión</h2>
  <p class="muted">Hola <b>${esc(profile.nombre)}</b>. Su cuenta (${esc(profile.email)}) fue creada y está esperando que el <b>administrador</b> la apruebe y le asigne su rol y grupo.</p>
  <p class="muted">Esta pantalla se actualiza sola cuando lo aprueben.</p></div>`;
}

/* ---------- Navegación ---------- */
function buildTabs(){
  const t=[["#/nueva","＋","Nueva"],["#/mias","📋","Mis listas"]];
  if(isSup())t.push(["#/firmar","✍️","Por firmar"]);
  if(canSeeAll())t.push(["#/todas","🗂️","Todas"]);
  if(isAdmin())t.push(["#/usuarios","👥","Usuarios"]);
  $("#tabs").innerHTML=t.map(([h,i,l])=>`<a href="${h}" data-h="${h}"><span class="i">${i}</span>${l}${h==="#/firmar"?`<span class="cnt" id="cntF" hidden></span>`:""}</a>`).join("");
  $("#tabs").hidden=false;
  if(isSup()){unsubBadge=onSnapshot(query(collection(db,"listas"),where("supervisorUid","==",user.uid)),s=>{
    const n=s.docs.filter(d=>d.data().estado==="pendiente").length;const c=$("#cntF");if(c){c.textContent=n;c.hidden=!n}},()=>{})}
}
window.addEventListener("hashchange",()=>{if(profile&&profile.aprobado)route()});
function route(){
  closeSheet();stopView();window.scrollTo(0,0);
  const h=location.hash||"#/mias";
  $$("#tabs a").forEach(a=>a.classList.toggle("on",h.startsWith(a.dataset.h)));
  const m=h.match(/^#\/lista\/([\w-]+)/);
  if(m)return viewDetail(m[1]);
  if(h.startsWith("#/cuenta"))return viewCuenta();
  if(h.startsWith("#/nueva/art"))return viewForm(null);
  if(h.startsWith("#/nueva/arnes"))return viewFormArnes(null);
  if(h.startsWith("#/nueva/permiso")&&localStorage.getItem("art_preview_permiso"))return viewFormPermiso(null);
  if(h.startsWith("#/nueva"))return viewNueva();
  if(h.startsWith("#/firmar")&&isSup())return viewList("firmar");
  if(h.startsWith("#/todas")&&canSeeAll())return viewList("todas");
  if(h.startsWith("#/usuarios")&&isAdmin())return viewUsers();
  return viewList("mias");
}

/* ---------- Notificaciones push ---------- */
async function initPush(){
  try{
    if(!("Notification" in window)||!("serviceWorker" in navigator)||!(await isSupported())){
      pushState=esIOS()&&!esPWA()?"ios":(esIOS()?"iosviejo":"no");return}
    if(Notification.permission==="granted"){await registerToken();return}
    pushState=Notification.permission==="denied"?"bloqueado":"pedir";
  }catch(e){pushState="error";window._pushErr=e&&e.message}finally{renderPushBanner();
    if(!window._pidio&&(pushState==="pedir"||pushState==="ios")){window._pidio=1;pushState==="ios"?iosSheet():askPush()}}
}
const esIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const esPWA=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function iosPasos(){return`<ol style="padding-left:20px;margin:8px 0;line-height:1.7;font-size:15px">
  <li>Abra este enlace en <b>Safari</b> (no en Chrome ni dentro de WhatsApp).</li>
  <li>Toque el botón <b>Compartir</b> <span style="font-size:18px">⬆️</span> (el cuadro con la flecha, abajo en el centro).</li>
  <li>Baje y toque <b>«Agregar a inicio»</b> y luego <b>Agregar</b>.</li>
  <li><b>Cierre Safari</b> y abra la app desde el <b>ícono nuevo</b> del escudo en su pantalla de inicio.</li>
  <li>Entre y toque <b>Activar notificaciones → Permitir</b>.</li></ol>
  <p class="muted" style="font-size:13px">Requiere iOS 16.4 o más reciente (Ajustes → General → Información → Versión de iOS).</p>`}
function iosSheet(){openSheet(`<h3>📱 Notificaciones en iPhone</h3><p>En iPhone solo llegan si la app se instala en la pantalla de inicio. Son 5 pasos, una sola vez:</p>${iosPasos()}<button class="big b1" id="iOk">Entendido</button>`);$("#iOk").onclick=closeSheet}
async function registerToken(){
  const reg=swReg||await navigator.serviceWorker.register("./firebase-messaging-sw.js");
  await navigator.serviceWorker.ready;
  const messaging=getMessaging(fbApp);
  let tok;
  try{tok=await getToken(messaging,{vapidKey:VAPID,serviceWorkerRegistration:reg})}
  catch(e){await new Promise(r=>setTimeout(r,1500));tok=await getToken(messaging,{vapidKey:VAPID,serviceWorkerRegistration:reg})}
  if(tok){await setDoc(doc(db,"tokens",tok),{uid:user.uid,ua:navigator.userAgent.slice(0,160),actualizado:serverTimestamp()});localStorage.setItem("art_tok",tok);pushState="ok";
    const plat=esIOS()?"iPhone":/android/i.test(navigator.userAgent)?"Android":"Computador";
    if(!profile.push||profile.pushPlat!==plat)try{await updateDoc(doc(db,"users",user.uid),{push:true,pushPlat:plat,pushTs:serverTimestamp()})}catch(e){}}
  onMessage(messaging,p=>{const n=p.notification||{};toast(`${n.title||""} ${n.body||""}`.trim());
    // iPhone exige mostrar una notificación por cada aviso, aunque la app esté abierta
    try{reg.showNotification(n.title||"Análisis de Riesgos",{body:n.body||"",icon:"icon-192.png",tag:(p.data&&p.data.ruta)||"art",data:{ruta:(p.data&&p.data.ruta)||""}})}catch(e){}});
}
function askPush(){
  openSheet(`<h3>🔔 Active las notificaciones</h3><p>${isSup()?"<b>Como supervisor es indispensable:</b> así le avisa el celular apenas un técnico le envíe una lista para firmar.":"Así se entera al instante cuando le firmen o le devuelvan una lista."}</p>
   <button class="big b1" id="aP">Activar ahora</button><button class="big bo" id="nP">Más tarde</button>`);
  $("#nP").onclick=closeSheet;
  $("#aP").onclick=async()=>{$("#aP").disabled=true;try{const r=await Notification.requestPermission();if(r==="granted"){await registerToken();closeSheet();toast("Notificaciones activadas ✅")}else{pushState="bloqueado";closeSheet()}}
    catch(e){aviso("No se pudieron activar",`Detalle: ${esc(e&&e.message||e)}<br><br>Cierre la app por completo, ábrala de nuevo y vuelva a intentar.`)}renderPushBanner()}}
function pushBannerHTML(){
  if(pushState==="pedir")return`<div class="banner ${isSup()?"alert":"push"}"><b>🔔 Active las notificaciones${isSup()?" · los técnicos esperan su firma":""}</b><br><span class="muted">Para enterarse cuando le lleguen listas para firmar o cuando le firmen las suyas.</span><button class="big b1" id="btnPush">Activar notificaciones</button></div>`;
  if(pushState==="bloqueado")return`<div class="banner alert"><b>🔕 Notificaciones bloqueadas</b><br><span class="muted">Actívelas en el candado de la barra de direcciones → Permisos → Notificaciones → Permitir, y recargue.</span></div>`;
  if(pushState==="ios")return`<div class="banner alert"><b>📱 iPhone: falta instalar la app para recibir notificaciones</b>${iosPasos()}</div>`;
  if(pushState==="iosviejo")return`<div class="banner alert"><b>📱 Este iPhone no permite notificaciones de la app</b><br><span class="muted">Actualice a iOS 16.4 o más reciente (Ajustes → General → Actualización de software) y vuelva a abrir la app desde el ícono de inicio.</span></div>`;
  if(pushState==="error")return`<div class="banner alert"><b>⚠️ No se pudieron activar las notificaciones</b><br><span class="muted">${esc(window._pushErr||"")} · Cierre la app y ábrala de nuevo.</span></div>`;
  return"";
}
function renderPushBanner(){const b=$("#pushB");if(!b)return;b.innerHTML=pushBannerHTML();const btn=$("#btnPush");if(btn)btn.onclick=async()=>{
  btn.disabled=true;try{const r=await Notification.requestPermission();if(r==="granted"){await registerToken();toast("Notificaciones activadas ✅")}else pushState="bloqueado"}catch(e){aviso("No se pudieron activar",esc(errMsg(e)))}renderPushBanner()}
  const t=$("#testP");if(t)t.onclick=()=>toast("Notificaciones activas en este celular ✅")}

/* ---------- Listas ---------- */
function card(L){const [et,cl]=ESTADOS[L.estado]||[L.estado,""];const tp=L.tipo==="arnes"?"🦺 Equipos alturas · FORM-GR-23":L.tipo==="permiso"?"🧗 Permiso alturas · FORM-SST-078":"📋 Riesgos · FORM-SST-321";
  return`<a class="item" href="#/lista/${L.id}"><div class="top"><b>${esc(L.equipo||"(sin equipo)")}</b><span class="badge ${cl}">${et}</span></div>
  <div class="s" style="font-weight:700;color:#1a3c8f">${tp}${L.tipo==="arnes"&&L.apto===false?' · <span style="color:#d93025">⛔ NO APTO</span>':""}</div><div class="s">${fFecha(L.fecha)} · Grupo ${esc(L.grupo||"—")}</div><div class="s">👷 ${esc(L.tecnicoNombre)} → ✍️ ${esc(L.supervisorNombre||"")}</div>
  <div class="s">${esc((L.tarea||"").slice(0,90))}</div>${L._pend?`<div class="s" style="color:#b54708;font-weight:700">⏳ Guardada en el celular · se enviará al tener señal</div>`:""}</a>`}
function viewList(kind){
  const T={mias:"Mis listas",firmar:"Listas por firmar",todas:"Todas las listas"}[kind];
  let q;
  if(kind==="mias")q=query(collection(db,"listas"),where("tecnicoUid","==",user.uid));
  else if(kind==="firmar")q=query(collection(db,"listas"),where("supervisorUid","==",user.uid));
  else q=query(collection(db,"listas"),orderBy("creado","desc"),limit(400));
  main.innerHTML=`<div id="pushB">${pushBannerHTML()}</div><h2 class="ttl">${T}</h2>
   ${kind==="todas"?`<div class="filters"><input type="text" id="fT" placeholder="Buscar técnico, equipo, fecha…"><select id="fE" class="ans"><option value="">Todas</option><option value="firmada">Firmadas</option><option value="pendiente">Por firmar</option><option value="devuelta">Devueltas</option><option value="cerrada">Cerrados</option></select></div>`:""}
   <div id="items"><div class="spin">Cargando…</div></div>`;
  renderPushBanner();
  let rows=[];
  const draw=()=>{let r=rows;
    if(kind==="todas"){const t=($("#fT").value||"").toLowerCase(),e=$("#fE").value;r=r.filter(L=>(!e||L.estado===e)&&(!t||[L.tecnicoNombre,L.supervisorNombre,L.equipo,L.tarea,fFecha(L.fecha),L.grupo].join(" ").toLowerCase().includes(t)))}
    $("#items").innerHTML=r.length?r.map(card).join(""):`<div class="card muted">${kind==="mias"?"Todavía no ha enviado listas. Toque <b>＋ Nueva</b> para llenar una.":kind==="firmar"?"No tiene listas para firmar.":"No hay listas."}</div>`};
  if(kind==="todas"){$("#fT").oninput=draw;$("#fE").onchange=draw}
  unsubView=onSnapshot(q,{includeMetadataChanges:true},s=>{rows=s.docs.map(d=>({id:d.id,_pend:d.metadata.hasPendingWrites,...d.data()}));
    rows.sort((a,b)=>kind==="firmar"&&(a.estado==="pendiente")!==(b.estado==="pendiente")?(a.estado==="pendiente"?-1:1):tsMs(b.creado)-tsMs(a.creado));draw()},
    e=>{$("#items").innerHTML=`<div class="card"><b>No se pudieron cargar las listas.</b><p class="muted">${esc(errMsg(e))}</p></div>`});
}

/* ---------- Formulario ---------- */
function sel(k,opts,v){return`<select class="ans ${v==="N/A"?"NA":v||""}" data-k="${k}"><option value="">—</option>${opts.map(o=>`<option${o===v?" selected":""}>${o}</option>`).join("")}</select>`}
function buildForm(el,d,editable){
  let n=1;
  const hz=HZ.map((h,i)=>{if(h[3])n=h[3];
    const it=h[2].map(t=>{const k="c"+n;const r=`<div class="q"><span class="n">${n}</span><span class="t">${esc(t)}</span>${sel(k,["SI","N/A"],d[k])}</div>`;n++;return r}).join("");
    return`<div class="hz" id="hz${i}"><div class="hz-h"><span class="hz-num">${i+1}</span><img class="hz-ic" src="${ICONS[i]}" alt=""><span class="hz-name">${esc(h[0])}</span><span class="hz-st" id="st${i}"></span></div>
    <div class="hz-b"><img class="hz-big" src="${ICONS[i]}" alt=""><div class="desc"><b>¿QUÉ ME PUEDE PASAR?</b>${esc(h[1])}</div>
    <div class="aplica">¿Aplica este peligro?${sel("h"+i,["SI","N/A"],d["h"+i])}</div>
    ${editable?`<button type="button" class="mini" data-all="${i}" data-v="N/A">Todo N/A</button><button type="button" class="mini" data-all="${i}" data-v="SI">Todo SI</button>`:""}${it}</div></div>`}).join("");
  const chip=(k,t)=>`<label class="chip${d[k]?" on":""}"><input type="checkbox" data-k="${k}"${d[k]?" checked":""}>${esc(t)}</label>`;
  el.innerHTML=`
  <section class="sec"><h2>1. Generalidades</h2><div class="body">
   <div class="row2"><div><label class="f">Fecha</label><input type="date" data-k="fecha" value="${esc(d.fecha||"")}"></div>
   <div><label class="f">Grupo</label><select class="full" data-k="grupo"><option value="">— Escoja —</option>${["1","2","3"].map(g=>`<option${d.grupo===g?" selected":""}>${g}</option>`).join("")}</select></div></div>
   <label class="f">Técnico</label><input type="text" value="${esc(d.tecnico||"")}" disabled>
   <label class="f">Equipo</label><input type="text" data-k="equipo" value="${esc(d.equipo||"")}" placeholder="Ej: PC8000 #12">
   <label class="f">Tarea a ejecutar</label><textarea data-k="tarea">${esc(d.tarea||"")}</textarea>
   <div class="warn">⚠️ ¡ADVERTENCIA! Si las condiciones del trabajo cambian, este registro debe ser actualizado.</div>
   <p class="muted">Si en alguna de las siguientes preguntas su respuesta es NO, consulte con su supervisor.</p>
   ${PRE.map((t,i)=>`<div class="q"><span class="n">${i+1}.</span><span class="t">${esc(t)}</span>${sel("pre"+i,["SI","NO"],d["pre"+i])}</div>`).join("")}
  </div></section>
  <section class="sec"><h2>2. Elementos y equipos de seguridad</h2><div class="body"><div class="chips">${EPP.map((t,i)=>chip("epp"+i,t)).join("")}</div></div></section>
  <section class="sec"><h2>3. Tarea de alto riesgo</h2><div class="body"><p class="muted" style="margin-top:0">Tenga disponibles los formatos de los permisos respectivos.</p><div class="chips">${ALTO.map((t,i)=>chip("alto"+i,t)).join("")}</div></div></section>
  <section class="sec"><h2>4. Herramientas manuales de caja</h2><div class="body"><p class="muted" style="margin-top:0">¿Las herramientas (fuerza, impacto, torsión y corte) presentan alguna de estas condiciones?</p>
   ${HERR.map((t,i)=>`<div class="q"><span class="t">${esc(t)}</span>${sel("herr"+i,["SI","NO"],d["herr"+i])}</div>`).join("")}
   <label class="f">Otros ¿Cuál?</label><input type="text" data-k="herr_otros" value="${esc(d.herr_otros||"")}">
   <label class="f">Comentario (en caso de hallazgo)</label><textarea data-k="herr_coment">${esc(d.herr_coment||"")}</textarea></div></section>
  <section class="sec"><h2>5. Análisis de la tarea</h2><div class="body"><p class="muted" style="margin-top:0">Toque cada peligro para abrirlo. Controles: SI / N/A.</p>
   <button type="button" class="mini" id="opAll">Abrir todos</button><button type="button" class="mini" id="clAll">Cerrar todos</button>${hz}</div></section>
  <section class="sec"><h2>6. Análisis de cierre</h2><div class="body">
   <div class="q"><span class="t"><b>¿Este análisis de riesgo lo he hecho a conciencia?</b></span>${sel("conciencia",["SI","NO"],d.conciencia)}</div>
   <p style="text-align:center;font-weight:800;color:var(--rojo);font-size:13px">🛑 PARE · ❓ PIENSE · ✅ ACTÚE</p>
   <label class="f">Hora de inicio</label><input type="time" data-k="hora" value="${esc(d.hora||"")}">
   <label class="f">Firma del técnico</label>
   ${editable?`<canvas class="sig" id="sigT"></canvas><button type="button" class="mini" id="sigTc">Borrar firma</button>`:(d.sig1?`<img class="sigimg" src="${d.sig1}" alt="Firma técnico"><div class="ts">✔ Firmado electrónicamente el ${esc(d.sig1_ts||"")}</div>`:`<p class="muted">Sin firma</p>`)}
  </div></section>`;
  el.addEventListener("change",e=>{const s=e.target;if(s.tagName==="SELECT"&&s.classList.contains("ans"))s.className="ans "+(s.value==="N/A"?"NA":s.value);
    if(s.type==="checkbox")s.parentNode.classList.toggle("on",s.checked);hzStatus(el)});
  el.addEventListener("click",e=>{const h=e.target.closest(".hz-h");if(h){h.parentNode.classList.toggle("open");return}
    const b=e.target.closest("[data-all]");if(b){$$(`#hz${b.dataset.all} .q select`,el).forEach(s=>{s.value=b.dataset.v;s.className="ans "+(s.value==="N/A"?"NA":s.value)});const a=$(`[data-k=h${b.dataset.all}]`,el);if(a&&!a.value){a.value=b.dataset.v;a.className="ans "+(a.value==="N/A"?"NA":a.value)}hzStatus(el);el.dispatchEvent(new Event("input"))}});
  $("#opAll",el).onclick=()=>$$(".hz",el).forEach(h=>h.classList.add("open"));
  $("#clAll",el).onclick=()=>$$(".hz",el).forEach(h=>h.classList.remove("open"));
  if(!editable)$$("[data-k]",el).forEach(x=>x.disabled=true);
  hzStatus(el);
  return editable?sigPad($("#sigT",el),$("#sigTc",el)):null;
}
function hzStatus(el){HZ.forEach((h,i)=>{const ss=$$(`#hz${i} .q select`,el),dn=ss.filter(s=>s.value).length,st=$("#st"+i,el),ap=$(`[data-k=h${i}]`,el).value;
  if(!st)return;st.textContent=ap==="N/A"&&!dn?"N/A":`${dn}/${ss.length}`;st.className="hz-st"+(dn===ss.length||ap==="N/A"?" done":"")})}
function collectForm(el){const d={};$$("[data-k]",el).forEach(x=>{const v=x.type==="checkbox"?x.checked:x.value;if(v!==""&&v!==false)d[x.dataset.k]=v});return d}

function sigPad(c,clearBtn){
  const ctx=c.getContext("2d");let used=false,dr=false;
  const fit=()=>{const r=c.getBoundingClientRect();c.width=Math.max(1,r.width*2);c.height=Math.max(1,r.height*2);ctx.setTransform(2,0,0,2,0,0);ctx.lineWidth=2.4;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#1a3c8f";used=false};
  fit();
  const pos=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  c.addEventListener("pointerdown",e=>{e.preventDefault();c.setPointerCapture(e.pointerId);dr=true;const[x,y]=pos(e);ctx.beginPath();ctx.moveTo(x,y)});
  c.addEventListener("pointermove",e=>{if(!dr)return;e.preventDefault();const[x,y]=pos(e);ctx.lineTo(x,y);ctx.stroke();used=true});
  const end=()=>{dr=false};c.addEventListener("pointerup",end);c.addEventListener("pointercancel",end);
  if(clearBtn)clearBtn.onclick=()=>{ctx.clearRect(0,0,c.width,c.height);used=false};
  return{get used(){return used},jpeg(){const W=Math.min(700,c.width),H=Math.round(c.height*W/c.width),t=document.createElement("canvas");t.width=W;t.height=H;const x=t.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,H);x.drawImage(c,0,0,W,H);return t.toDataURL("image/jpeg",0.8)}};
}

async function loadSupervisors(selEl,current){
  try{let l=[];
    try{const s=await getDocs(query(collection(db,"users"),where("rol","in",["supervisor","admin"])));
      l=s.docs.map(d=>({uid:d.id,...d.data()})).filter(u=>u.aprobado&&u.uid!==user.uid).sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(u=>({uid:u.uid,nombre:u.nombre,rol:u.rol,push:!!u.push}));
      if(l.length)localStorage.setItem("art_sups",JSON.stringify(l))}catch(e){}
    if(!l.length)try{l=JSON.parse(localStorage.getItem("art_sups")||"[]")}catch(e){}
    selEl.innerHTML=`<option value="">— Escoja —</option>`+l.map(u=>`<option value="${u.uid}" data-push="${u.push?1:0}"${u.uid===current?" selected":""}>${u.push?"🔔":"🔕"} ${esc(u.nombre)}${u.rol==="admin"?" (admin)":""}</option>`).join("");
    selEl.insertAdjacentHTML("afterend",`<p class="muted">🔔 recibe la notificación al instante · 🔕 todavía no activó las notificaciones: avísele por WhatsApp.</p>`);
    if(!l.length)selEl.insertAdjacentHTML("afterend",`<p class="muted">Todavía no hay supervisores aprobados. Pida al administrador asignar el rol de supervisor.</p>`);
  }catch(e){selEl.innerHTML=`<option value="">No se pudo cargar (${esc(errMsg(e))})</option>`}
}

function flat(L){return{...(L.data||{}),sigT:L.firmaTecnico,vbCed:L.vbCedula,tecnico:L.tecnicoNombre,supervisor:L.supervisorNombre,vb:L.vbNombre,sup_obs:L.obsSupervisor,sig1:L.firmaTecnico,sig1_ts:L.firmaTecnicoTs,sig2:L.firmaSupervisor,sig2_ts:L.firmaSupervisorTs}}

function viewForm(L,seguir){
  let draft={},prev=null;
  const lleno=d=>d&&Object.keys(d).some(k=>!["fecha","grupo","tecnico","_sup"].includes(k)&&d[k]!==""&&d[k]!=null);
  if(L)draft=flat(L);else{
    try{
      if(seguir){draft=JSON.parse(localStorage.getItem(DRAFT_PREV)||"{}");localStorage.removeItem(DRAFT_PREV)}
      else{const viejo=JSON.parse(localStorage.getItem(DRAFT)||"{}");if(lleno(viejo))localStorage.setItem(DRAFT_PREV,JSON.stringify(viejo));localStorage.removeItem(DRAFT)}
      prev=JSON.parse(localStorage.getItem(DRAFT_PREV)||"null");if(!lleno(prev))prev=null;
    }catch(e){}
    if(!draft.fecha)draft.fecha=today();if(!draft.grupo)draft.grupo=profile.grupo||""}
  draft.tecnico=profile.nombre;
  main.innerHTML=`<h2 class="ttl">${L?"Corregir y reenviar":"Nueva lista de chequeo"}</h2>
   ${L&&L.obsSupervisor?`<div class="banner alert"><b>↩️ Observación del supervisor:</b><br>${esc(L.obsSupervisor)}</div>`:""}
   ${prev?`<div class="banner push"><b>📝 Tiene una lista sin terminar</b><br><span class="muted">${esc([prev.fecha,prev.equipo].filter(Boolean).join(" · ")||"Sin enviar")}</span><button type="button" class="mini" id="seguir">Continuar esa lista</button></div>`:""}
   <div id="form"></div>
   <section class="sec supbox"><h2>Enviar para firma</h2><div class="body">
    <label class="f">Supervisor que debe firmar</label><select class="full" id="supSel"><option>Cargando…</option></select>
    <button class="big b1" id="send">📨 Enviar al supervisor</button>
    ${L?"":`<button class="big bo" id="clr">🗑 Borrar borrador</button>`}</div></section>`;
  const f=$("#form");const pad=buildForm(f,draft,true);
  loadSupervisors($("#supSel"),L?L.supervisorUid:draft._sup);
  if(prev)$("#seguir").onclick=()=>viewForm(null,true);
  let enviada=false;
  if(!L){const sv=()=>{if(enviada)return;const d=collectForm(f);d._sup=$("#supSel").value;try{localStorage.setItem(DRAFT,JSON.stringify(d))}catch(e){}};f.addEventListener("input",sv);f.addEventListener("change",sv);$("#supSel").onchange=sv;
    $("#clr").onclick=()=>confirmar("¿Borrar el borrador?","Se pierde lo que lleva llenado.","Borrar",()=>{localStorage.removeItem(DRAFT);viewForm(null)})}
  $("#send").onclick=async()=>{
    const d=collectForm(f),sup=$("#supSel"),miss=[];
    if(!d.fecha)miss.push("Fecha");if(!d.grupo)miss.push("Grupo");if(!d.equipo)miss.push("Equipo");if(!d.tarea)miss.push("Tarea a ejecutar");
    PRE.forEach((t,i)=>{if(!d["pre"+i])miss.push("Pregunta previa "+(i+1))});
    let n=1;HZ.forEach((h,i)=>{if(h[3])n=h[3];const pend=[];h[2].forEach(()=>{if(!d["c"+n])pend.push(n);n++});if(d["h"+i]==="SI"&&pend.length)miss.push(`Peligro ${i+1} (${h[0]}): ítems ${pend.join(", ")}`)});
    if(!HZ.some((h,i)=>d["h"+i]==="SI"))miss.push("Marque al menos un peligro que aplique (sección 5)");
    if(!d.conciencia)miss.push("¿Lo he hecho a conciencia?");if(!pad.used)miss.push("Firma del técnico");if(!sup.value)miss.push("Supervisor que debe firmar");
    if(miss.length){aviso("Falta completar",`<ul style="padding-left:18px;margin:6px 0">${miss.slice(0,12).map(m=>`<li>${esc(m)}</li>`).join("")}${miss.length>12?`<li>… y ${miss.length-12} más</li>`:""}</ul>`);return}
    const go=async()=>{
      $("#send").disabled=true;
      const rec={estado:"pendiente",tecnicoUid:user.uid,tecnicoNombre:profile.nombre,tecnicoEmail:user.email,supervisorUid:sup.value,supervisorNombre:sup.options[sup.selectedIndex].text.replace(" (admin)","").replace(/^[🔔🔕]\s*/u,""),
        grupo:d.grupo,equipo:d.equipo,fecha:d.fecha,tarea:d.tarea,data:d,firmaTecnico:pad.jpeg(),firmaTecnicoTs:now(),actualizado:serverTimestamp()};
      try{
        const ref=L?doc(db,"listas",L.id):doc(collection(db,"listas"));const id=ref.id;
        if(!L)rec.creado=serverTimestamp();
        await escribir(L?updateDoc(ref,rec):setDoc(ref,rec),"enviar la lista");
        if(!L){enviada=true;localStorage.removeItem(DRAFT)}
        const conPush=sup.options[sup.selectedIndex].dataset.push==="1";
        location.hash="#/lista/"+id;
        if(conPush)toast(navigator.onLine?"Enviada ✅ Al supervisor le llegó la notificación":"Guardada sin señal: se enviará al recuperar conexión");
        else setTimeout(()=>avisarWA(rec.supervisorNombre,id,d.equipo),400);
      }catch(e){$("#send").disabled=false;aviso("No se pudo enviar",esc(errMsg(e)))}};
    if(d.conciencia==="NO"){aviso("🛑 PARE","Respondió que este análisis de riesgo <b>no</b> lo hizo a conciencia. No inicie la tarea: repita el análisis o consulte con su supervisor. La lista no se puede enviar hasta que responda SI.");return}
    if(PRE.some((t,i)=>d["pre"+i]==="NO"))confirmar("Hay respuestas en NO","Si alguna pregunta previa es NO, consulte con su supervisor antes de iniciar. ¿Enviar de todas formas?","Enviar",go);else go();
  };
}

function avisarWA(nombre,id,equipo){
  const link=location.origin+location.pathname+"#/lista/"+id;
  const txt=`📋 ${nombre}, le envié un formato para su firma (${equipo||""}). Ábralo aquí: ${link}`;
  openSheet(`<h3>🔕 ${esc(nombre)} no tiene notificaciones</h3><p>La lista quedó enviada, pero su celular no le avisa. Mándele el enlace por WhatsApp para que firme ya.</p>
   <a class="big b2" style="text-align:center;text-decoration:none" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">🟢 Avisar por WhatsApp</a><button class="big bo" id="cW">Cerrar</button>`);
  $("#cW").onclick=closeSheet}

/* ---------- Escoger formato ---------- */
function viewNueva(){
  main.innerHTML=`<h2 class="ttl">¿Qué formato va a llenar?</h2>
   <a class="item" href="#/nueva/art"><div class="top"><b>📋 Análisis de riesgos</b><span class="badge ok">FORM-SST-321</span></div><div class="s">Lista de chequeo para análisis de riesgos y toma de controles · 36 peligros</div></a>
   <a class="item" href="#/nueva/arnes"><div class="top"><b>🦺 Inspección de equipos de alturas</b><span class="badge ok">FORM-GR-23</span></div><div class="s">Arnés, eslinga, conectores y puntos de anclaje · inspección preoperacional</div></a>
   <div class="item" style="opacity:.55"><div class="top"><b>🧗 Permiso de trabajo en altura</b><span class="badge warn">En revisión</span></div><div class="s">FORM-SST-078 · se habilita cuando se apruebe el formato digital</div></div>`;
}
function viewFormArnes(L){
  let draft={};
  if(L)draft=flat(L);else{try{draft=JSON.parse(localStorage.getItem(DRAFT_ARNES)||"{}")}catch(e){}if(!draft.fecha)draft.fecha=today();if(!draft.grupo)draft.grupo=profile.grupo||""}
  draft.tecnico=profile.nombre;
  main.innerHTML=`<h2 class="ttl">${L?"Corregir y reenviar":"🦺 Inspección de equipos de alturas"}</h2><p class="muted" style="margin:-6px 2px 10px">${ARNES_INFO.codigo} · Versión ${ARNES_INFO.version}</p>
   ${L&&L.obsSupervisor?`<div class="banner alert"><b>↩️ Observación del supervisor:</b><br>${esc(L.obsSupervisor)}</div>`:""}
   <div id="form"></div>
   <section class="sec supbox"><h2>Persona que supervisa la tarea</h2><div class="body">
    <label class="f">Supervisor que debe firmar</label><select class="full" id="supSel"><option>Cargando…</option></select>
    <button class="big b1" id="send">📨 Enviar al supervisor</button>
    ${L?"":`<button class="big bo" id="clr">🗑 Borrar borrador</button>`}</div></section>`;
  const f=$("#form");const pad=buildFormArnes(f,draft,true,sigPad);
  loadSupervisors($("#supSel"),L?L.supervisorUid:draft._sup);
  let enviada=false;
  if(!L){const sv=()=>{if(enviada)return;const d=collectForm(f);d._sup=$("#supSel").value;try{localStorage.setItem(DRAFT_ARNES,JSON.stringify(d))}catch(e){}};f.addEventListener("input",sv);f.addEventListener("change",sv);$("#supSel").onchange=sv;
    $("#clr").onclick=()=>confirmar("¿Borrar el borrador?","Se pierde lo que lleva llenado.","Borrar",()=>{localStorage.removeItem(DRAFT_ARNES);viewFormArnes(null)})}
  $("#send").onclick=()=>{
    const d=collectForm(f),sup=$("#supSel"),miss=validarArnes(d);
    if(!pad.used)miss.push("Firma de quien inspecciona");if(!sup.value)miss.push("Persona que supervisa la tarea");
    if(miss.length){aviso("Falta completar",`<ul style="padding-left:18px;margin:6px 0">${miss.map(m=>`<li>${esc(m)}</li>`).join("")}</ul>`);return}
    const malos=evaluar(d),r=resumenArnes(d);
    const go=async()=>{
      $("#send").disabled=true;
      const rec={tipo:"arnes",estado:"pendiente",tecnicoUid:user.uid,tecnicoNombre:profile.nombre,tecnicoEmail:user.email,supervisorUid:sup.value,supervisorNombre:sup.options[sup.selectedIndex].text.replace(" (admin)","").replace(/^[🔔🔕]\s*/u,""),
        grupo:d.grupo,equipo:r.equipo,fecha:d.fecha,tarea:r.tarea,apto:!malos.length,data:d,firmaTecnico:pad.jpeg(),firmaTecnicoTs:now(),actualizado:serverTimestamp()};
      try{
        const ref=L?doc(db,"listas",L.id):doc(collection(db,"listas"));const id=ref.id;
        if(!L)rec.creado=serverTimestamp();
        await escribir(L?updateDoc(ref,rec):setDoc(ref,rec),"enviar la inspección");
        if(!L){enviada=true;localStorage.removeItem(DRAFT_ARNES)}
        const conPush=sup.options[sup.selectedIndex].dataset.push==="1";
        location.hash="#/lista/"+id;
        if(conPush)toast(navigator.onLine?"Enviada ✅ Al supervisor le llegó la notificación":"Guardada sin señal: se enviará al recuperar conexión");
        else setTimeout(()=>avisarWA(rec.supervisorNombre,id,r.equipo),400);
      }catch(e){$("#send").disabled=false;aviso("No se pudo enviar",esc(errMsg(e)))}};
    const avisos=[];
    if(malos.length)avisos.push(`<b>⛔ Equipo NO APTO:</b> ${malos.map(esc).join(" · ")}. Ese elemento <b>no se debe usar</b>; repórtelo y cámbielo.`);
    if(d.permiso==="NO")avisos.push("<b>🛑 Sin permiso de trabajo en alturas.</b> No inicie el trabajo en alturas hasta diligenciarlo.");
    if(avisos.length)confirmar("Revise antes de enviar",avisos.join("<br><br>")+"<br><br>¿Enviar la inspección al supervisor de todas formas?","Enviar",go);else go();
  };
}

function viewFormPermiso(L){
  let draft={};
  if(L)draft=flat(L);else{try{draft=JSON.parse(localStorage.getItem(DRAFT_PERMISO)||"{}")}catch(e){}if(!draft.f_ini)draft.f_ini=today();if(!draft.f_fin)draft.f_fin=today();if(!draft.grupo)draft.grupo=profile.grupo||""}
  draft.tecnico=profile.nombre;
  main.innerHTML=`<h2 class="ttl">${L?"Corregir y reenviar":"🧗 Permiso de trabajo en altura"}</h2><p class="muted" style="margin:-6px 2px 10px">${PERMISO_INFO.codigo} · Versión ${PERMISO_INFO.version} · Diligéncielo antes de iniciar la tarea y en el sitio.</p>
   ${L&&L.obsSupervisor?`<div class="banner alert"><b>↩️ Observación del coordinador:</b><br>${esc(L.obsSupervisor)}</div>`:""}
   <div id="form"></div>
   <section class="sec supbox"><h2>Enviar para autorización</h2><div class="body">
    <label class="f">Persona que autoriza (Coordinador TA)</label><select class="full" id="supSel"><option>Cargando…</option></select>
    <button class="big b1" id="send">📨 Enviar para autorización</button>
    ${L?"":`<button class="big bo" id="clr">🗑 Borrar borrador</button>`}</div></section>`;
  const f=$("#form");const pads=buildFormPermiso(f,draft,true,sigPad);
  loadSupervisors($("#supSel"),L?L.supervisorUid:draft._sup);
  let enviada=false;
  if(!L){const sv=()=>{if(enviada)return;const d=collectForm(f);d._sup=$("#supSel").value;try{localStorage.setItem(DRAFT_PERMISO,JSON.stringify(d))}catch(e){}};f.addEventListener("input",sv);f.addEventListener("change",sv);$("#supSel").onchange=sv;
    $("#clr").onclick=()=>confirmar("¿Borrar el borrador?","Se pierde lo que lleva llenado.","Borrar",()=>{localStorage.removeItem(DRAFT_PERMISO);viewFormPermiso(null)})}
  $("#send").onclick=async()=>{
    const d=collectForm(f),sup=$("#supSel"),miss=validarPermiso(d,pads);
    if(!sup.value)miss.push("Persona que autoriza (Coordinador TA)");
    if(miss.length){aviso("Falta completar",`<p>No se aceptan espacios vacíos:</p><ul style="padding-left:18px;margin:6px 0">${miss.slice(0,14).map(m=>`<li>${esc(m)}</li>`).join("")}${miss.length>14?`<li>… y ${miss.length-14} más</li>`:""}</ul>`);return}
    const b=bloqueos(d);
    if(b.length){aviso("🛑 PARE · No puede iniciar la tarea",`Para iniciar, todo lo que aplique debe ser SI y las condiciones físicas deben ser NO. Corrija esto o consulte con el coordinador de trabajo en altura:<ul style="padding-left:18px;margin:6px 0">${b.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`);return}
    $("#send").disabled=true;
    [2,3,4].forEach(t=>{if((d["ej"+t]||"").trim()&&pads["sigE"+t].used)d["sigE"+t]=pads["sigE"+t].jpeg()});
    if((d.ayud||"").trim()&&pads.sigAy.used)d.sigAy=pads.sigAy.jpeg();
    const r=resumenPermiso(d);
    const rec={tipo:"permiso",estado:"pendiente",tecnicoUid:user.uid,tecnicoNombre:profile.nombre,tecnicoEmail:user.email,supervisorUid:sup.value,supervisorNombre:sup.options[sup.selectedIndex].text.replace(" (admin)","").replace(/^[🔔🔕]\s*/u,""),
      grupo:d.grupo,equipo:r.equipo,fecha:r.fecha,tarea:r.tarea,data:d,firmaTecnico:pads.sigT.jpeg(),firmaTecnicoTs:now(),actualizado:serverTimestamp()};
    try{
      const ref=L?doc(db,"listas",L.id):doc(collection(db,"listas"));const id=ref.id;
      if(!L)rec.creado=serverTimestamp();
      await escribir(L?updateDoc(ref,rec):setDoc(ref,rec),"enviar el permiso");
      if(!L){enviada=true;localStorage.removeItem(DRAFT_PERMISO)}
      const conPush=sup.options[sup.selectedIndex].dataset.push==="1";
      location.hash="#/lista/"+id;
      if(conPush)toast(navigator.onLine?"Enviado ✅ Al coordinador le llegó la notificación":"Guardado sin señal: se enviará al recuperar conexión");
      else setTimeout(()=>avisarWA(rec.supervisorNombre,id,r.equipo),400);
    }catch(e){$("#send").disabled=false;aviso("No se pudo enviar",esc(errMsg(e)))}
  };
}
function cierrePermiso(L){
  openSheet(`<h3>🏁 Cierre y entrega del área</h3><p>${esc(L.equipo)} · ${esc(L.tarea||"")}</p>
   <label class="f">Suspensión temporal (si aplica) · Razón</label><input type="text" id="cS" placeholder="Dejar vacío si no hubo">
   <div class="row2"><div><label class="f">Fecha suspensión</label><input type="date" id="cSf"></div><div><label class="f">Hora</label><input type="time" id="cSh"></div></div>
   <div class="row2"><div><label class="f">Reinicio · fecha</label><input type="date" id="cRf"></div><div><label class="f">Hora</label><input type="time" id="cRh"></div></div>
   <label class="f">Extensión de vigencia (si aplica) · Razón</label><input type="text" id="cE" placeholder="Dejar vacío si no hubo">
   <label class="f">Hora solicitada</label><input type="time" id="cEh">
   <label class="f">Nombre de quien recibe el área</label><input type="text" id="cRec">
   <label class="f">Observaciones</label><textarea id="cO"></textarea>
   <label class="f">Firma del ejecutor que entrega</label><canvas class="sig" id="cSig" style="height:130px"></canvas><button type="button" class="mini" id="cSigC">Borrar firma</button>
   <button class="big b2" id="cGo">🏁 Cerrar y entregar</button><button class="big bo" id="cNo">Cancelar</button>`);
  const pad=sigPad($("#cSig"),$("#cSigC"));$("#cNo").onclick=closeSheet;
  $("#cGo").onclick=async()=>{const v=id=>$("#"+id).value.trim();
    if(!v("cRec")){toast("Escriba quién recibe el área");return}if(!pad.used){toast("Falta la firma de entrega");return}
    const cierre={susp_razon:v("cS"),susp_fecha:v("cSf"),susp_hora:v("cSh"),rein_fecha:v("cRf"),rein_hora:v("cRh"),ext_razon:v("cE"),ext_hora:v("cEh"),recibe:v("cRec"),obs:v("cO")};
    $("#cGo").disabled=true;
    try{await escribir(updateDoc(doc(db,"listas",L.id),{estado:"cerrada",cierre,firmaCierre:pad.jpeg(),cierreTs:now(),actualizado:serverTimestamp()}),"cerrar el permiso");closeSheet();toast("Permiso cerrado ✅ Área entregada");viewDetail(L.id)}
    catch(e){$("#cGo").disabled=false;aviso("No se pudo cerrar",esc(errMsg(e)))}};
}

/* ---------- Detalle ---------- */
async function viewDetail(id){
  main.innerHTML=`<div class="spin">Cargando…</div>`;
  let s;try{s=await getDoc(doc(db,"listas",id))}catch(e){main.innerHTML=`<div class="card"><b>No se pudo abrir la lista.</b><p class="muted">${esc(errMsg(e))}</p></div>`;return}
  if(!s.exists()){main.innerHTML=`<div class="card"><b>La lista no existe o no tiene permiso para verla.</b></div>`;return}
  const L={id,...s.data()},[et,cl]=ESTADOS[L.estado]||[L.estado,""];
  const canSign=L.estado==="pendiente"&&L.supervisorUid===user.uid,canFix=L.estado==="devuelta"&&L.tecnicoUid===user.uid;
  main.innerHTML=`<div class="card"><div class="top" style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:18px">${esc(L.equipo)}</h2><span class="badge ${cl}">${et}</span></div>
   <div class="meta" style="margin-top:10px"><span>Fecha</span><b>${fFecha(L.fecha)}</b><span>Grupo</span><b>${esc(L.grupo)}</b><span>Técnico</span><b>${esc(L.tecnicoNombre)}</b><span>Supervisor</span><b>${esc(L.supervisorNombre)}</b>
   <span>Enviada</span><b>${esc(L.firmaTecnicoTs||"")}</b>${L.firmaSupervisorTs?`<span>Firmada</span><b>${esc(L.firmaSupervisorTs)}</b>`:""}</div>
   ${L.obsSupervisor?`<div class="banner ${L.estado==="devuelta"?"alert":"okb"}" style="margin:10px 0 0"><b>Observación del supervisor:</b><br>${esc(L.obsSupervisor)}</div>`:""}
   ${canFix?`<button class="big b1" id="fix">✏️ Corregir y reenviar</button>`:""}
   ${L.tipo==="permiso"&&L.estado==="firmada"&&L.tecnicoUid===user.uid?`<button class="big b1" id="cierre">🏁 Cierre y entrega del área</button>`:""}
   ${L.estado==="cerrada"&&L.cierreTs?`<div class="banner okb" style="margin:10px 0 0"><b>🏁 Área entregada</b> el ${esc(L.cierreTs)} a ${esc((L.cierre||{}).recibe||"")}</div>`:""}
   ${L.estado==="pendiente"&&L.tecnicoUid===user.uid?`<button class="big bo" id="waS">🟢 Recordarle al supervisor por WhatsApp</button>`:""}
   <button class="big b2" id="pdfS">📲 Compartir PDF</button><button class="big bo" id="pdfD">💾 Descargar PDF</button></div>
   ${canSign?`<section class="sec supbox"><h2>✍️ Visto bueno del supervisor</h2><div class="body">
    <p class="muted" style="margin-top:0">Revise la lista (abajo) y firme.</p>
    <label class="f">${L.tipo==="permiso"?"Persona que autoriza (Coordinador TA)":"V.B. Supervisor (nombre)"}</label><input type="text" id="vbN" value="${esc(profile.nombre)}">
    ${L.tipo==="permiso"?`<label class="f">Cédula</label><input type="text" id="vbC" inputmode="numeric"><p class="muted">Antes de autorizar, valide en sitio los controles del permiso.</p>`:""}
    <label class="f">Observaciones</label><textarea id="vbO" placeholder="Opcional al firmar · obligatoria si la devuelve"></textarea>
    <label class="f">Firma del supervisor</label><canvas class="sig" id="sigS"></canvas><button type="button" class="mini" id="sigSc">Borrar firma</button>
    <button class="big b2" id="sign">✅ Firmar</button><button class="big b4" id="back">↩️ Devolver para corregir</button></div></section>`:""}
   ${L.firmaSupervisor?`<section class="sec"><h2>V.B. Supervisor</h2><div class="body"><b>${esc(L.vbNombre||L.supervisorNombre)}</b><img class="sigimg" src="${L.firmaSupervisor}" alt="Firma supervisor" style="margin-top:8px"><div class="ts">✔ Firmado electrónicamente el ${esc(L.firmaSupervisorTs)}</div></div></section>`:""}
   <div id="form"></div>`;
  if(L.tipo==="arnes")buildFormArnes($("#form"),flat(L),false);else if(L.tipo==="permiso")buildFormPermiso($("#form"),flat(L),false);else buildForm($("#form"),flat(L),false);
  if($("#cierre"))$("#cierre").onclick=()=>cierrePermiso(L);
  const pdfName=()=>("ART_"+(L.equipo||"equipo")+"_"+(L.fecha||"")+(L.estado==="firmada"?"_firmado":"")).replace(/[^\w\-]+/g,"_")+".pdf";
  const mk=()=>new File([L.tipo==="arnes"?makePDFArnes(flat(L)):L.tipo==="permiso"?makePDFPermiso(flat(L),L):makePDF(flat(L))],pdfName(),{type:"application/pdf"});
  $("#pdfD").onclick=()=>{try{const f=mk(),a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast("PDF descargado")}catch(e){aviso("No se pudo crear el PDF",esc(e.message))}};
  $("#pdfS").onclick=async()=>{let f;try{f=mk()}catch(e){aviso("No se pudo crear el PDF",esc(e.message));return}
    const txt=`Análisis de riesgos ${L.estado==="firmada"?"firmado":""} – Equipo: ${L.equipo} – Fecha: ${fFecha(L.fecha)} – Técnico: ${L.tecnicoNombre}`;
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:f.name,text:txt});return}}catch(e){if(e.name==="AbortError")return}
    $("#pdfD").click()};
  if(canFix)$("#fix").onclick=()=>L.tipo==="arnes"?viewFormArnes(L):L.tipo==="permiso"?viewFormPermiso(L):viewForm(L);
  if($("#waS"))$("#waS").onclick=()=>avisarWA(L.supervisorNombre,id,L.equipo);
  if(canSign){
    const pad=sigPad($("#sigS"),$("#sigSc"));
    $("#sign").onclick=async()=>{const n=$("#vbN").value.trim();if(!n){aviso("Falta su nombre","Escriba su nombre.");return}if(!pad.used){aviso("Falta su firma","Firme en el recuadro.");return}
      const ced=$("#vbC")?$("#vbC").value.trim():"";if($("#vbC")&&!ced){aviso("Falta su cédula","El permiso exige la cédula de la persona que autoriza.");return}
      const upd={estado:"firmada",vbNombre:n,obsSupervisor:$("#vbO").value.trim(),firmaSupervisor:pad.jpeg(),firmaSupervisorTs:now(),actualizado:serverTimestamp()};if(ced)upd.vbCedula=ced;
      $("#sign").disabled=true;try{await escribir(updateDoc(doc(db,"listas",id),upd),"firmar");
        toast(navigator.onLine?"Firmada ✅ El técnico recibirá la notificación":"Firmada sin señal: se enviará al volver la conexión");viewDetail(id)}catch(e){$("#sign").disabled=false;aviso("No se pudo firmar",esc(errMsg(e)))}};
    $("#back").onclick=()=>{const o=$("#vbO").value.trim();if(!o){aviso("Escriba la observación","Explique en «Observaciones» qué debe corregir el técnico.");$("#vbO").focus();return}
      confirmar("¿Devolver la lista?","El técnico recibirá la notificación para corregirla.","Devolver",async()=>{try{await escribir(updateDoc(doc(db,"listas",id),{estado:"devuelta",obsSupervisor:o,actualizado:serverTimestamp()}),"devolver");toast(navigator.onLine?"Devuelta al técnico":"Devuelta sin señal: se enviará al volver la conexión");viewDetail(id)}catch(e){aviso("No se pudo devolver",esc(errMsg(e)))}})};
  }
}

/* ---------- Usuarios (admin) ---------- */
function viewUsers(){
  main.innerHTML=`<h2 class="ttl">Usuarios</h2><p class="muted">Apruebe a cada trabajador escogiendo su rol. «Sin aprobar» no puede entrar.</p><div id="items"><div class="spin">Cargando…</div></div>`;
  unsubView=onSnapshot(collection(db,"users"),s=>{
    const us=s.docs.map(d=>({uid:d.id,...d.data()})).sort((a,b)=>(a.aprobado===b.aprobado?a.nombre.localeCompare(b.nombre):a.aprobado?1:-1));
    $("#items").innerHTML=us.map(u=>`<div class="user" data-uid="${u.uid}"><b>${esc(u.nombre)}</b> ${u.push?`<span class="badge ok">🔔 ${esc(u.pushPlat||"Notificaciones")}</span>`:`<span class="badge bad">🔕 Sin notificaciones</span>`}${u.aprobado?"":` <span class="badge warn">Nuevo</span>`}<div class="muted">${esc(u.email)}</div>${u.eliminar?`<p class="err" style="text-align:left">Eliminando…</p>`:""}
     <div class="row2" style="margin-top:8px"><div><label class="f">Rol</label><select data-f="rol">${Object.entries(ROLES).map(([k,v])=>`<option value="${k}"${u.rol===k?" selected":""}>${v}</option>`).join("")}</select></div>
     <div><label class="f">Grupo</label><select data-f="grupo"><option value="">—</option>${["1","2","3"].map(g=>`<option${u.grupo===g?" selected":""}>${g}</option>`).join("")}</select></div></div>
     ${u.uid!==user.uid&&!u.eliminar?`<button class="mini" data-del="${u.uid}" data-n="${esc(u.nombre)}" style="color:var(--rojo);border-color:var(--rojo);margin-top:10px">🗑 Eliminar usuario</button>`:""}</div>`).join("");
  },e=>{$("#items").innerHTML=`<div class="card">${esc(errMsg(e))}</div>`});
  $("#items").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;
    confirmar(`¿Eliminar a ${b.dataset.n}?`,"Se borra su cuenta y ya no podrá entrar. Las listas que llenó o firmó se conservan.","Eliminar",async()=>{
      try{await updateDoc(doc(db,"users",b.dataset.del),{eliminar:true});toast("Eliminando usuario…")}catch(x){aviso("No se pudo eliminar",esc(errMsg(x)))}})});
  $("#items").addEventListener("change",async e=>{const s=e.target,box=s.closest("[data-uid]");if(!box)return;const uid=box.dataset.uid,fld=s.dataset.f,v=s.value;
    const go=async()=>{try{await updateDoc(doc(db,"users",uid),fld==="rol"?{rol:v,aprobado:v!=="pendiente"}:{grupo:v});toast("Guardado ✅")}catch(x){aviso("No se pudo guardar",esc(errMsg(x)))}};
    if(uid===user.uid&&fld==="rol"&&v!=="admin")confirmar("¿Quitarse el rol de administrador?","Perderá acceso a esta pantalla.","Sí, cambiar",go);else go()});
}
