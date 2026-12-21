/* FORM-SST-078 · Permiso de trabajo en altura */
import {pdfDoc,wrap,tw,GREEN,RED,GRAY} from "./pdfkit.js";
import {elcSVG} from "./elcdraw.js";
import {ELC_JPG} from "./elcimg.js";

export const PERMISO_INFO={codigo:"FORM-SST-078",version:"05",fecha:"Abril de 2022",titulo:"Permiso de trabajo en altura",corto:"Permiso de trabajo en altura"};
const RIESGO="Este permiso aplica para toda tarea en la que exista el riesgo de caer a 2,0 m o más sobre un nivel inferior, durante trabajos rutinarios u ocasionales en altura. Para Cerrejón aplica desde 1,5 m.";
const MEDIDAS="1 – Autorización y competencias según la actividad en altura que se realiza. 2 – Sistemas de acceso y barandas certificados y en buen estado. 3 – Elementos de protección contra caídas y puntos de anclaje certificados, en buen estado y configurados adecuadamente.";
const ADVERT="Para iniciar la tarea todos los ítems que apliquen deben ser SI, mientras las condiciones físicas deben decir NO. El diligenciamiento debe ser completo, revisado y autorizado por un coordinador de trabajo en altura.";
export const COMP=["¿El trabajador posee certificado vigente como trabajador autorizado para realizar trabajo en alturas?","¿El trabajador está entrenado para operar el equipo de acceso mecánico a usar en este trabajo en alturas?","¿El trabajador posee examen médico vigente con énfasis en alturas?"];
export const FIS=["¿He sufrido traumas / golpes en cara o cráneo con pérdida de conocimiento o intenso aturdimiento en las últimas 72 horas?","¿Ha presentado enfermedad del oído que ameritó tratamiento médico o episodios de vértigo durante el último mes?","¿He ingerido medicamentos que producen sueño durante las últimas 4 horas, antes del inicio de mi jornada laboral?","¿He ingerido bebidas alcohólicas o sustancias alucinógenas las 24 horas previas a la realización del trabajo en altura?"];
export const PLAN=["¿Los ejecutores cuentan con afiliación vigente al sistema de seguridad social?","¿Los riesgos han sido analizados y divulgados a todo el personal previo al inicio de la actividad?","¿El área de trabajo se encuentra libre de obstáculos, señalizada y delimitada tomando en cuenta la línea de fuego de posible caída de objetos?","¿Cuenta con las herramientas a utilizar en la ejecución de la tarea? Consultar el instructivo de la tarea (si aplica)","¿Las herramientas a utilizar fueron debidamente inspeccionadas?","¿Se ha dispuesto de los elementos necesarios para izar y descender las herramientas?","¿Los sistemas de acceso mantienen distancia mínima de separación (para personal no calificado en trabajos eléctricos) de 4 m a líneas eléctricas energizadas? En caso negativo debe coordinar una libranza (aislamiento y bloqueo) con supervisor o responsable eléctrico para realizar el trabajo sin energía. Nota: si el personal es calificado en trabajos eléctricos, tenga en cuenta las distancias establecidas en el RETIE.","¿Se han identificado y controlado las ventanas de caída (incluidos los desplazamientos) con barandas fijas o portátiles, cadenas u otro mecanismo?","¿Todos los ejecutores han verificado que existen puntos de anclajes y adaptadores de anclajes certificados o autorizados y en buen estado?","¿Existen líneas de vida certificadas o autorizadas?","¿Realizó inspección visual de las barandas y verificó que cumplen especificaciones de norma y se encuentran en buen estado sin signos de torcedura, desgaste, grietas y corrosión que puedan afectar su resistencia?","¿Se realizó y documentó inspección preoperacional de la escalera que se va a utilizar (peldaños, barandas, estructuras y ruedas en buen estado sin signos de torcedura, desgaste, grietas)?","¿Se realizó y documentó la inspección preoperacional correspondiente al sistema mecánico que va a utilizar? (si usted no es quien opera el sistema de acceso, verifique que este documento esté diligenciado)","¿Se realizó y documentó la inspección preoperacional del andamio que va a utilizar?","¿Se realizó y documentó el análisis seguro de trabajo (AST / ASST) antes de realizar la actividad?"];
export const EMERG=["¿Se cuenta con plan de respuesta ante emergencias y procedimiento de rescate aprobados y ha sido divulgado al personal?","¿Se cuenta en el área de trabajo con el personal responsable de activar el plan de respuesta a emergencias?","¿Se ha realizado el procedimiento de aislamiento, liberación y bloqueo con candado y tarjeta de todas las energías peligrosas?","¿Verificó y controló los riesgos cruzados de su tarea con otras tareas simultáneas y otros permisos de trabajo?"];
export const ENERG=["Mecánica","Eléctrica","Proceso","Hidráulica","Neumática","Gases"];
export const EPPQ=["¿Se dispone de los EPCC y EPP necesarios para trabajar en altura debidamente inspeccionados antes del uso (libre de quemaduras, manchas de químicos, uniones rotas, desgaste abrasivo, costuras de hilo rotas, corrosión argollas, rasgaduras, absorbedor roto, cortes, guaya deshilachada, gancho sin cierre seguro)?","¿Usa casco con barbuquejo de tres puntos para realizar el trabajo en altura?","¿Identificó si necesita algún otro elemento de protección personal?"];
export const EPPE=[["ar","Arnés"],["re","Retráctil"],["to","Tie Off"],["es","Eslinga"]];
const ESLT=[["R","Restricción"],["Y","En Y"],["A","Absorbedor de choque"],["P","Posicionamiento"]];
export const ESL=1.80,ABS=1.06,FS=0.90;

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $$=(s,r)=>[...r.querySelectorAll(s)];
// ok = valor correcto ("SI" o "NO"); colorea verde lo correcto y rojo lo que impide iniciar
function cls(v,ok){if(!v)return"ans";if(v==="NA")return"ans NA";return"ans "+(v===ok?"SI":"NO")}
function sel(k,v,ok,na){return`<select class="${cls(v,ok)}" data-k="${k}" data-ok="${ok}"><option value="">—</option>${["SI","NO"].concat(na?["NA"]:[]).map(o=>`<option${o===v?" selected":""}>${o}</option>`).join("")}</select>`}
const num=v=>{const n=parseFloat(String(v||"").replace(",","."));return isNaN(n)?null:n};
export function elc(d){const a=num(d.alt_trab);return a==null?null:+(ESL+ABS+a+FS).toFixed(2)}
export function margen(d){const e=elc(d),a=num(d.d_anc);return e==null||a==null?null:+(a-e).toFixed(2)}
const m2=v=>v==null?"—":v.toFixed(2).replace(".",",");
export function activos(d){return[1,2,3].filter(t=>t===1||(d["ej"+t]||"").trim())}

export function buildFormPermiso(el,d,editable,sigPad){
  const tn=t=>`Trabaj ${t}`;
  const porTrab=(rows,start,ok)=>rows.map((q,i)=>{const n=start+i;return`<div class="vrow"><div class="vt"><span class="n">${n}</span>${esc(q)}</div>
    <div class="vg">${[1,2,3].map(t=>`<label data-tl="${t}">${esc(tn(t))}${sel(`q${n}_${t}`,d[`q${n}_${t}`],ok,false)}</label>`).join("")}</div></div>`}).join("");
  const simple=(k,n,q,extra)=>`<div class="q" style="align-items:flex-start"><span class="n">${n}</span><span class="t">${esc(q)}${extra||""}</span>${sel(k,d[k],"SI",true)}</div>`;
  const inp=(k,ph,type)=>`<input type="${type||"text"}" data-k="${k}" value="${esc(d[k]||"")}" placeholder="${ph||""}"${type==="number"?' step="0.01" inputmode="decimal"':""}>`;
  const chip=(k,t)=>`<label class="chip${d[k]?" on":""}"><input type="checkbox" data-k="${k}"${d[k]?" checked":""}>${esc(t)}</label>`;
  const firma=(id,lab,nomKey,cedKey,fixed)=>`<div class="vrow"><div class="vt">${lab}: <span data-nm="${nomKey}">${esc(fixed||d[nomKey]||"(escriba el nombre en la sección 1)")}</span></div>
    <label class="f" style="margin-top:0">Cédula</label>${inp(cedKey,"Número de cédula","text")}
    ${editable?`<canvas class="sig" id="${id}" style="height:130px;margin-top:8px"></canvas><button type="button" class="mini" data-clr="${id}">Borrar firma</button>`:(d[id]?`<img class="sigimg" src="${d[id]}" alt="Firma">`:`<p class="muted">Sin firma</p>`)}</div>`;
  el.innerHTML=`
  <section class="sec"><h2>1. Encabezado</h2><div class="body">
   <label class="f">Superintendencia / Área / Proyecto</label>${inp("area","Ej: Mina El Descanso · Proyectos Especiales")}
   <label class="f">Actividad / Tarea</label>${inp("act")}
   <label class="f">Ubicación de la tarea</label>${inp("ubic")}
   <div class="row2"><div><label class="f">Fecha inicio</label><input type="date" data-k="f_ini" value="${esc(d.f_ini||"")}"></div><div><label class="f">Hora inicio</label><input type="time" data-k="h_ini" value="${esc(d.h_ini||"")}"></div></div>
   <div class="row2"><div><label class="f">Fecha fin</label><input type="date" data-k="f_fin" value="${esc(d.f_fin||"")}"></div><div><label class="f">Hora fin</label><input type="time" data-k="h_fin" value="${esc(d.h_fin||"")}"></div></div>
   <div class="row2"><div><label class="f">Vigencia (horas)</label>${inp("vig_h","Ej: 12","number")}</div><div><label class="f">Grupo</label><select class="full" data-k="grupo"><option value="">—</option>${["1","2","3"].map(g=>`<option${d.grupo===g?" selected":""}>${g}</option>`).join("")}</select></div></div>
   <label class="f">Personal que ejecuta</label>
   <input type="text" value="1. ${esc(d.tecnico||"")}" disabled>
   ${[2,3,4].map(t=>`<input type="text" data-k="ej${t}" value="${esc(d["ej"+t]||"")}" placeholder="${t}. Nombre del ejecutor ${t} (si aplica)" style="margin-top:6px">`).join("")}
   <label class="f">Ayudante de seguridad</label>${inp("ayud","Nombre (si aplica)")}
  </div></section>
  <section class="sec"><h2>2. Riesgo y altura</h2><div class="body"><p class="muted" style="margin-top:0">${RIESGO}</p>
   <label class="f">Altura del trabajo (metros)</label>${inp("altura","Ej: 3,5","number")}</div></section>
  <section class="sec"><h2>3. Actividad, acceso y anclaje</h2><div class="body">
   <label class="f" style="margin-top:0">Descripción de la actividad, sistema de acceso a utilizar y de aseguramiento o anclaje (procedimiento)</label><textarea data-k="desc" style="min-height:90px">${esc(d.desc||"")}</textarea></div></section>
  <section class="sec"><h2>4. Medidas preventivas</h2><div class="body">
   <p class="muted" style="margin-top:0">${MEDIDAS}</p><div class="warn">${ADVERT}</div>
   <h3 class="sub">Competencias · deben ser SI</h3>${porTrab(COMP,1,"SI")}
   <h3 class="sub">Condiciones físicas · deben ser NO</h3>${porTrab(FIS,4,"NO")}
   <h3 class="sub">Planeación de la labor</h3>
   ${PLAN.map((q,i)=>{const n=8+i;let x="";
     if(n===18)x=`<div class="chips" style="margin-top:6px">${chip("q18_rem","Barandas removibles")}${chip("q18_fij","Barandas fijas")}</div>`;
     if(n===19)x=`<div class="row3" style="margin-top:6px">${[1,2,3].map(e=>inp("q19_e"+e,"Escalera #"+e)).join("")}</div>`;
     return simple("q"+n,n,q,x)}).join("")}
   <h3 class="sub">Cálculo espacio libre de caída</h3>
   <p class="muted" style="margin-top:0">Aplica sólo cuando utilice una eslinga con absorbedor de choque.</p>
   ${simple("q23",23,"¿La Distancia Anclaje – Obstáculo es mayor o igual al Espacio Libre de Caída? Si la respuesta es SI, su sistema es seguro; de lo contrario, rediseñe el arreglo del sistema de detención de caídas (considere eslingas graduables con absorbedor, eslingas retráctiles, eslingas de posicionamiento o algún otro sistema de detención o restricción).")}
   <div class="elcw">
    <div class="elcd">${elcSVG({hueco:true,elc:d.alt_trab&&elc(d)!=null?m2(elc(d)):""})}<input class="altin" type="number" inputmode="decimal" step="0.01" data-k="alt_trab" value="${esc(d.alt_trab||"")}" placeholder="____" aria-label="Altura del trabajador en metros"></div>
    <div class="elcf"><label><b>Distancia Anclaje – Obstáculo:</b> <span>${inp("d_anc","","number")} (m).</span></label><p>En caso de que no haya obstáculo se considera el nivel del suelo.</p></div>
    <div class="elcf"><label><b>Espacio Libre de Caída:</b> <span><input type="text" data-k="elc" value="${esc(d.alt_trab&&elc(d)!=null?m2(elc(d)):"")}" readonly tabindex="-1"> (m).</span></label><p>Es la distancia vertical requerida para que en caso de una caída se evite el contacto con el obstáculo más cercano.</p></div>
   </div>
   <div id="elcR"></div>
  </div></section>
  <section class="sec"><h2>5. Emergencias, energías y tareas simultáneas</h2><div class="body">
   ${simple("e1",1,EMERG[0])}
   ${simple("e2",2,EMERG[1],`<div class="row2" style="margin-top:6px">${inp("e2_nom","Nombre del responsable")}${inp("e2_ced","Cédula")}</div>`)}
   ${simple("e3",3,EMERG[2],`<div class="chips" style="margin-top:6px">${ENERG.map(e=>chip("en_"+e.toLowerCase(),e)).join("")}</div>${inp("en_otros","Otras energías")}`)}
   ${simple("e4",4,EMERG[3])}
  </div></section>
  <section class="sec"><h2>6. Medidas de protección EPCC y EPP</h2><div class="body">
   ${simple("p1",1,EPPQ[0])}
   <p class="muted">Cada trabajador debe inspeccionar los elementos que requiera utilizar:</p>
   ${EPPE.map(([e,n])=>`<div class="vrow"><div class="vt">${n}</div>${[1,2,3].map(t=>`<div class="eprow" data-tl="${t}"><span class="tn">${esc(tn(t))}</span><select class="${cls(d[`epp_${e}_${t}`],"SI")}" data-k="epp_${e}_${t}" data-ok="SI"><option value="">—</option><option${d[`epp_${e}_${t}`]==="SI"?" selected":""}>SI</option><option${d[`epp_${e}_${t}`]==="NO"?" selected":""}>NO</option></select><input type="text" data-k="id_${e}_${t}" value="${esc(d[`id_${e}_${t}`]||"")}" placeholder="# Ident"></div>`).join("")}
     ${e==="es"?`<div class="row3" style="margin-top:6px">${[1,2,3].map(t=>`<select class="full" data-k="esl_t${t}" style="font-size:14px;padding:8px"><option value="">Tipo ${t}</option>${ESLT.map(([k,v])=>`<option value="${k}"${d["esl_t"+t]===k?" selected":""}>(${k}) ${v}</option>`).join("")}</select>`).join("")}</div>`:""}</div>`).join("")}
   ${simple("p2",2,EPPQ[1])}
   ${simple("p3",3,EPPQ[2],`<div style="margin-top:6px">${inp("p3_cual","¿Cuáles?")}</div>`)}
  </div></section>
  <section class="sec"><h2>7. Autorizaciones</h2><div class="body">
   ${firma("sigT","Ejecutor 1","ej1","ced1",d.tecnico)}
   ${[2,3,4].map(t=>firma("sigE"+t,"Ejecutor "+t,"ej"+t,"ced"+t)).join("")}
   ${firma("sigAy","Ayudante de seguridad","ayud","ced_ay")}
   <div class="banner push" style="margin:0"><b>Persona que autoriza (Coordinador TA)</b><br><span class="muted">Se escoge abajo en «Enviar para autorización»: revisa el permiso, valida en sitio los controles y firma desde su celular.</span></div>
  </div></section>
  <section class="sec"><h2>10. Observaciones de la actividad</h2><div class="body"><textarea data-k="obs">${esc(d.obs||"")}</textarea></div></section>`;
  const recolor=s=>{if(s.dataset.ok)s.className=cls(s.value,s.dataset.ok)};
  const calc=()=>{const g=k=>el.querySelector(`[data-k="${k}"]`).value;const dd={alt_trab:g("alt_trab"),d_anc:g("d_anc")};const e=elc(dd),mg=margen(dd);
    if(editable)el.querySelector('[data-k="elc"]').value=e==null?"":m2(e);const tx=el.querySelector("#elcTxt");if(tx)tx.textContent=e==null?"":m2(e)+" m";
    el.querySelector("#elcR").innerHTML=mg==null?"":`<div class="elcres ${mg>=0?"ok":"no"}">${m2(num(dd.d_anc))} − ${m2(e)} = <b>${m2(mg)} m</b> · ${mg>=0?"SI: su sistema es seguro":"NO: rediseñe el sistema de detención de caídas"}</div>`;
    if(editable&&mg!=null){const s=el.querySelector('[data-k="q23"]');if(s.value!=="NA"){s.value=mg>=0?"SI":"NO";recolor(s)}}};
  const names=()=>{[2,3,4].forEach(t=>{const v=(el.querySelector(`[data-k="ej${t}"]`).value||"").trim();$$(`[data-nm="ej${t}"]`,el).forEach(x=>x.textContent=v||"(escriba el nombre en la sección 1)");
      if(t<4)$$(`[data-tl="${t}"]`,el).forEach(l=>{l.style.opacity=v?1:.45})});
    const ay=(el.querySelector('[data-k="ayud"]').value||"").trim();$$('[data-nm="ayud"]',el).forEach(x=>x.textContent=ay||"(escriba el nombre en la sección 1)")};
  el.addEventListener("change",e=>{const s=e.target;if(s.tagName==="SELECT")recolor(s);if(s.type==="checkbox")s.parentNode.classList.toggle("on",s.checked)});
  el.addEventListener("input",e=>{const k=e.target.dataset.k||"";if(["alt_trab","d_anc"].includes(k))calc();if(/^ej\d|^ayud/.test(k))names()});
  if(!editable)$$("[data-k]",el).forEach(x=>x.disabled=true);
  calc();names();
  if(!editable)return null;
  const pads={};["sigT","sigE2","sigE3","sigE4","sigAy"].forEach(id=>{pads[id]=sigPad(el.querySelector("#"+id),el.querySelector(`[data-clr="${id}"]`))});
  return pads;
}

// Lo que falta por llenar
export function validarPermiso(d,pads){
  const m=[],act=activos(d);
  [["area","Superintendencia / Área / Proyecto"],["act","Actividad / Tarea"],["ubic","Ubicación de la tarea"],["f_ini","Fecha inicio"],["h_ini","Hora inicio"],["f_fin","Fecha fin"],["h_fin","Hora fin"],["vig_h","Vigencia (horas)"],["grupo","Grupo"],["altura","Altura del trabajo"],["desc","Descripción de la actividad (sección 3)"]].forEach(([k,n])=>{if(!String(d[k]||"").trim())m.push(n)});
  for(let n=1;n<=7;n++){const f=act.filter(t=>!d[`q${n}_${t}`]);if(f.length)m.push(`Pregunta ${n}: falta trabajador ${f.join(", ")}`)}
  for(let n=8;n<=23;n++)if(!d["q"+n])m.push(`Pregunta ${n}`);
  for(let n=1;n<=4;n++)if(!d["e"+n])m.push(`Sección 5, pregunta ${n}`);
  for(let n=1;n<=3;n++)if(!d["p"+n])m.push(`Sección 6, pregunta ${n}`);
  [[1,"ced1"],[2,"ced2"],[3,"ced3"],[4,"ced4"]].forEach(([t,c])=>{if((t===1||(d["ej"+t]||"").trim())&&!String(d[c]||"").trim())m.push(`Cédula del ejecutor ${t}`)});
  if((d.ayud||"").trim()&&!String(d.ced_ay||"").trim())m.push("Cédula del ayudante de seguridad");
  if(!pads.sigT.used)m.push("Firma del ejecutor 1");
  [2,3,4].forEach(t=>{if((d["ej"+t]||"").trim()&&!pads["sigE"+t].used)m.push(`Firma del ejecutor ${t}`)});
  if((d.ayud||"").trim()&&!pads.sigAy.used)m.push("Firma del ayudante de seguridad");
  return m;
}
// Lo que impide iniciar la tarea (PARE)
export function bloqueos(d){
  const b=[],act=activos(d),nm=t=>t===1?(d.ej1||d.tecnico||"Trabajador 1"):d["ej"+t];
  act.forEach(t=>{COMP.forEach((q,i)=>{if(d[`q${i+1}_${t}`]==="NO")b.push(`${nm(t)}: ${q}`)});FIS.forEach((q,i)=>{if(d[`q${i+4}_${t}`]==="SI")b.push(`${nm(t)}: ${q}`)})});
  PLAN.forEach((q,i)=>{if(d["q"+(8+i)]==="NO")b.push(`${8+i}. ${q}`)});
  if(d.q23==="NO")b.push("23. El espacio libre de caída no alcanza");
  EMERG.forEach((q,i)=>{if(d["e"+(i+1)]==="NO")b.push(`Emergencias ${i+1}. ${q}`)});
  EPPQ.forEach((q,i)=>{if(d["p"+(i+1)]==="NO")b.push(`EPP ${i+1}. ${q}`)});
  act.forEach(t=>EPPE.forEach(([e,n])=>{if(d[`epp_${e}_${t}`]==="NO")b.push(`${nm(t)}: ${n} en mal estado`)}));
  return b;
}
export function resumenPermiso(d){return{equipo:`Permiso de trabajo en altura${d.altura?` · ${String(d.altura).replace(".",",")} m`:""}`,tarea:d.act||"",fecha:d.f_ini||""}}

/* ---------- PDF ---------- */
export function makePDFPermiso(d,L){
  const D=pdfDoc(PERMISO_INFO),M=D.M,CW=D.CW;const act=activos(d);
  const V=(v,ok)=>({v:v||"—",b:1,c:!v?GRAY:v==="NA"?GRAY:v===ok?GREEN:RED});
  const nm=t=>t===1?(d.tecnico||""):(d["ej"+t]||"");
  D.section("1. ENCABEZADO");
  D.line("SUPERINTENDENCIA / ÁREA / PROYECTO:",d.area);D.line("ACTIVIDAD / TAREA:",d.act);D.line("UBICACIÓN DE LA TAREA:",d.ubic);
  let a=D.row("FECHA INICIO:",`${d.f_ini||"—"}  ${d.h_ini||""}`,M,CW/3),b=D.row("FECHA FIN:",`${d.f_fin||"—"}  ${d.h_fin||""}`,M+CW/3,CW/3),c=D.row("VIGENCIA:",d.vig_h?d.vig_h+" hora(s)":"—",M+2*CW/3,CW/3);D.y-=Math.max(a,b,c);
  D.line("EJECUTORES:",[1,2,3,4].map(t=>nm(t)).filter(Boolean).map((n,i)=>`${i+1}. ${n}`).join("   ")+(d.ayud?`   ·   Ayudante de seguridad: ${d.ayud}`:""));
  D.section("2. DESCRIPCIÓN DEL RIESGO POR EL CUAL SE SOLICITA EL PERMISO Y SUS CONSECUENCIAS");D.para(RIESGO,7.5);D.line("ALTURA DEL TRABAJO:",d.altura?String(d.altura).replace(".",",")+" metros":"—");
  D.section("3. DESCRIPCIÓN DE LA ACTIVIDAD, SISTEMA DE ACCESO Y DE ASEGURAMIENTO O ANCLAJE");D.para(d.desc||"—",8);
  D.section("4. MEDIDAS PREVENTIVAS (CONTROLES CRÍTICOS)");D.para(MEDIDAS,7.5);D.para("Advertencias específicas: "+ADVERT,7.5,"/F2");
  const th=[{t:"N°",w:4},{t:"COMPETENCIAS",w:60},...[1,2,3].map(t=>({t:"Trabaj "+t,w:12}))];
  D.table(th,COMP.map((q,i)=>[String(i+1),q,...[1,2,3].map(t=>act.includes(t)?V(d[`q${i+1}_${t}`],"SI"):"")]));
  D.table([{...th[0]},{t:"CONDICIONES FÍSICAS PREVIAS (DEBEN SER NO)",w:60},...th.slice(2)],FIS.map((q,i)=>[String(i+4),q,...[1,2,3].map(t=>act.includes(t)?V(d[`q${i+4}_${t}`],"NO"):"")]));
  D.table([{t:"N°",w:4},{t:"PLANEACIÓN DE LA LABOR",w:84},{t:"SI/NO/NA",w:12}],PLAN.map((q,i)=>{const n=8+i;let x=q;
    if(n===18)x+=`  Tipo de barandas: ${[d.q18_rem?"Removibles":"",d.q18_fij?"Fijas":""].filter(Boolean).join(", ")||"—"}`;
    if(n===19)x+=`  Escaleras: ${[1,2,3].map(e=>d["q19_e"+e]).filter(Boolean).join("; ")||"—"}`;
    return[String(n),x,V(d["q"+n],"SI")]}));
  const e=elc(d),mg=margen(d);
  D.table([{t:"N°",w:4},{t:"CÁLCULO ESPACIO LIBRE DE CAÍDA (Aplica sólo cuando utilice una eslinga con absorbedor de choque)",w:84},{t:"SI/NO/NA",w:12}],[["23","¿La Distancia Anclaje – Obstáculo es mayor o igual al Espacio Libre de Caída? Si la respuesta es SI, su sistema es seguro; de lo contrario, rediseñe el arreglo del sistema de detención de caídas (considere eslingas graduables con absorbedor, eslingas retráctiles, eslingas de posicionamiento o algún otro sistema de detención o restricción).",V(d.q23,"SI")]]);
  {const iw=292,ih=iw*252/374,bh=ih+10;D.need(bh+4);const top=D.y,x0=D.M,sc=iw/374,AZ="0.1 0.235 0.56";
   D.rect(x0,top-bh,D.CW,bh,null,"0 0 0");D.rect(x0+iw+10,top-bh,0.01,bh,null,"0 0 0");
   D.image(D.img(ELC_JPG),x0+5,top-5-ih,iw,ih);
   const val=(t,yy)=>{if(!t)return;const v=t+" m";D.text(x0+5+369*sc-tw(v,8.5,1),top-5-yy*sc,v,8.5,"/F2",AZ)};
   val(d.alt_trab?m2(num(d.alt_trab)):"",140);val(e==null?"":m2(e),221);
   const cx=x0+iw+18,cw=D.W-D.M-cx-6;let yy=top-22;
   const campo=(lbl,v,nota)=>{D.text(cx,yy,lbl,8.5,"/F2");const lw=tw(lbl,8.5,1)+4;D.text(cx+lw,yy,(v||"________")+" (m).",8.5,"/F2",v?AZ:"0 0 0");yy-=12;
     wrap(nota,7.8,cw).forEach(l=>{D.text(cx,yy,l,7.8);yy-=10});yy-=14};
   campo("Distancia Anclaje – Obstáculo:",d.d_anc?m2(num(d.d_anc)):"","En caso de que no haya obstáculo se considera el nivel del suelo.");
   campo("Espacio Libre de Caída:",e==null?"":m2(e),"Es la distancia vertical requerida para que en caso de una caída se evite el contacto con el obstáculo más cercano.");
   if(mg!=null){wrap(`${m2(num(d.d_anc))} - ${m2(e)} = ${m2(mg)} m: ${mg>=0?"SI, su sistema es seguro":"NO, rediseñe el sistema de detención de caídas"}`,8,cw,true).forEach(l=>{D.text(cx,yy,l,8,"/F2",mg>=0?GREEN:RED);yy-=10})}
   D.y=top-bh-6}
  D.section("5. CONTROL DE EMERGENCIAS, FUENTES DE ENERGÍA Y TAREAS SIMULTÁNEAS");
  D.table([{t:"N°",w:4},{t:"PREGUNTA",w:84},{t:"SI/NO/NA",w:12}],EMERG.map((q,i)=>{let x=q;if(i===1)x+=`  Nombre: ${d.e2_nom||"—"} · Cédula: ${d.e2_ced||"—"}`;
    if(i===2)x+=`  Energías: ${ENERG.filter(n=>d["en_"+n.toLowerCase()]).concat(d.en_otros?[d.en_otros]:[]).join(", ")||"—"}`;return[String(i+1),x,V(d["e"+(i+1)],"SI")]}),false);
  D.section("6. MEDIDAS DE PROTECCIÓN EPCC Y EPP");
  D.table([{t:"N°",w:4},{t:"PREGUNTA",w:84},{t:"SI/NO/NA",w:12}],[["1",EPPQ[0],V(d.p1,"SI")]],false);
  D.table([{t:"ELEMENTO",w:16},...[1,2,3].map(t=>({t:"Trabaj "+t,w:28}))],EPPE.map(([k,n])=>[{v:n,b:1},...[1,2,3].map(t=>act.includes(t)?{v:`${d[`epp_${k}_${t}`]||"—"}  # ${d[`id_${k}_${t}`]||"—"}${k==="es"&&d["esl_t"+t]?`  (${d["esl_t"+t]})`:""}`,c:d[`epp_${k}_${t}`]==="NO"?RED:d[`epp_${k}_${t}`]==="SI"?GREEN:GRAY}:"")]));
  D.para("Tipo de eslinga: Restricción (R), en Y (Y), Absorbedor de choque (A), Posicionamiento (P).",7,"/F3",GRAY);
  D.table([{t:"N°",w:4},{t:"PREGUNTA",w:84},{t:"SI/NO/NA",w:12}],[["2",EPPQ[1],V(d.p2,"SI")],["3",EPPQ[2]+(d.p3_cual?`  ¿Cuáles?: ${d.p3_cual}`:""),V(d.p3,"SI")]],false);
  // 7. Autorizaciones
  D.section("7. AUTORIZACIONES");
  const firmas=[[nm(1),d.ced1,d.sigT,"Ejecutor 1"],...[2,3,4].filter(t=>nm(t)).map(t=>[nm(t),d["ced"+t],d["sigE"+t],"Ejecutor "+t])];
  if(d.ayud)firmas.push([d.ayud,d.ced_ay,d.sigAy,"Ayudante de seguridad"]);
  firmas.push([d.vb||(L&&L.supervisorNombre)||"",d.vbCed||"",d.sig2,"Persona que autoriza (Coordinador TA)"]);
  const bw=(CW-10)/2,bh=92;
  for(let i=0;i<firmas.length;i+=2){D.need(bh+6);[0,1].forEach(k=>{const F=firmas[i+k];if(!F)return;const x=M+k*(bw+10),y=D.y;
    D.rect(x,y-bh,bw,bh,null,"0 0 0");D.text(x+5,y-10,F[3].toUpperCase(),7.5,"/F2");D.sig(x+5,y-14,bw-10,48,F[2]);
    D.text(x+5,y-74,"Nombre: "+(F[0]||"—"),7.5);D.text(x+5,y-85,"Cédula: "+(F[1]||"—"),7.5)});D.y-=bh+6}
  if(d.sig2_ts)D.para("Autorizado electrónicamente el "+d.sig2_ts+(d.sup_obs?" · Observación: "+d.sup_obs:""),7.5,"/F3",GREEN);
  // 8-9 cierre
  const C=(L&&L.cierre)||{};
  D.section("8. SUSPENSIÓN TEMPORAL / EXTENSIÓN DE VIGENCIA (SI APLICA)");
  D.line("SUSPENSIÓN – RAZÓN:",C.susp_razon?`${C.susp_razon} (${C.susp_fecha||""} ${C.susp_hora||""}) · Reinicio: ${C.rein_fecha||"—"} ${C.rein_hora||""}`:"No aplica");
  D.line("EXTENSIÓN – RAZÓN:",C.ext_razon?`${C.ext_razon} · Hora solicitada: ${C.ext_hora||"—"}`:"No aplica");
  D.section("9. CIERRE Y ENTREGA DEL ÁREA");
  if(L&&L.estado==="cerrada"){D.need(80);const y=D.y;D.text(M+4,y-10,"Ejecutor que entrega: "+(nm(1)||"—"),8);D.text(M+CW/2,y-10,"Recibe: "+(C.recibe||"—"),8);D.text(M+4,y-22,"Fecha y hora: "+(L.cierreTs||""),8);
    D.sig(M+4,y-26,170,44,L.firmaCierre);D.y-=76}else D.para("Pendiente: el permiso aún no se ha cerrado.",8,"/F3",GRAY);
  D.section("10. OBSERVACIONES DE LA ACTIVIDAD");D.para(d.obs||"—",8);if(C.obs)D.para("Al cierre: "+C.obs,8);
  D.section("11. COMPETENCIAS");
  D.table([{t:"ROL",w:22},{t:"Cap. Trabajador Autorizado",w:20},{t:"Cap. Coordinador TA",w:20},{t:"Aislamiento y bloqueo (Cerrejón)",w:20},{t:"Sistema de permisos (Cerrejón)",w:18}],[["Ejecutor","X","","X","X"],["Persona que autoriza","","X","X","X"]]);
  D.para("Nota: Los ejecutores deben diligenciar este formato antes de iniciar la tarea y en el sitio. No se aceptan enmendaduras, ni tachones, ni espacios vacíos. La persona que autoriza debe revisar el PDT y validar en sitio los controles, antes de aprobar el inicio o reinicio de la actividad. Las firmas certifican la veracidad de las respuestas. Formato tomado de Permiso de Trabajo en Altura FO-SEG-058, versión 9, de Cerrejón.",6.5,"/F3",GRAY);
  return D.finish(`FORM-SST-078 · Ejecutor: ${nm(1)||"—"}`);
}
