/* FORM-GR-23 · Inspección preoperacional de equipos para trabajos seguros en alturas */
import {tw,wrap,pdfStr,b64bytes,jpgSize} from "./pdf.js";

export const ARNES_INFO={codigo:"FORM-GR-23",version:"03",fecha:"Agosto 2022",titulo:"Inspección preoperacional de equipos para trabajos seguros en alturas",corto:"Inspección equipos de alturas"};
export const EQUIPOS=[["a","Arnés",["Multipropósito","Rescate"]],["c","Conectores",["Restricción / posicionamiento","Con protección"]],["p","Puntos de anclaje",["Fijos","Tie Off"]]];
export const V1=["Testigo de impacto accionado","Quemaduras","Derretimiento","Deterioro por sustancias químicas","Uniones rotas","Desgaste abrasivo","Costuras de hilo rotas","Corrosión argollas","Rasgaduras","Carbonización","Absorbedor roto","Cortes"];
export const V1E=[["a","Arnés"],["c","Conectores"],["p","Anclaje"]];
export const V2=["Limpieza adecuada","Placa de identificación","Inspección trimestral","Seguros adecuados","Mosquetón adecuado"];
export const V2E=[["a","Arnés"],["e","Eslinga"],["c","Conectores"]];

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $$=(s,r)=>[...r.querySelectorAll(s)];
// En la lista 1 lo correcto es NO; en la lista 2 lo correcto es SI
function cls(v,inv){if(!v)return"ans";if(v==="N/A")return"ans NA";const ok=inv?v==="NO":v==="SI";return"ans "+(ok?"SI":"NO")}
function sel(k,v,inv){return`<select class="${cls(v,inv)}" data-k="${k}" data-inv="${inv?1:0}"><option value="">—</option>${["SI","NO","N/A"].map(o=>`<option${o===v?" selected":""}>${o}</option>`).join("")}</select>`}

export function evaluar(d){
  const malos=[];
  V1.forEach((t,i)=>V1E.forEach(([e,n])=>{if(d[`v${i}_${e}`]==="SI")malos.push(`${n}: ${t}`)}));
  V2.forEach((t,i)=>V2E.forEach(([e,n])=>{if(d[`k${i}_${e}`]==="NO")malos.push(`${n}: ${t} (NO)`)}));
  return malos;
}

export function buildFormArnes(el,d,editable,sigPad){
  const grid=(rows,cols,pre,inv)=>rows.map((t,i)=>`<div class="vrow"><div class="vt"><span class="n">${i+1}</span>${esc(t)}</div>
    <div class="vg">${cols.map(([e,n])=>`<label>${n}${sel(`${pre}${i}_${e}`,d[`${pre}${i}_${e}`],inv)}</label>`).join("")}</div>
    <input type="text" class="vobs" data-k="${pre}${i}_obs" value="${esc(d[`${pre}${i}_obs`]||"")}" placeholder="Observación (opcional)"></div>`).join("");
  const quick=(cols,pre,v)=>editable?`<div class="quick">${cols.map(([e,n])=>`<button type="button" class="mini" data-q="${pre}" data-e="${e}" data-v="${v}">${n}: todo ${v}</button><button type="button" class="mini" data-q="${pre}" data-e="${e}" data-v="N/A">${n}: N/A</button>`).join("")}</div>`:"";
  const chip=(k,t)=>`<label class="chip${d[k]?" on":""}"><input type="checkbox" data-k="${k}"${d[k]?" checked":""}>${esc(t)}</label>`;
  el.innerHTML=`
  <section class="sec"><h2>Datos de la inspección</h2><div class="body">
   <div class="row2"><div><label class="f">Fecha</label><input type="date" data-k="fecha" value="${esc(d.fecha||"")}"></div>
   <div><label class="f">Grupo</label><select class="full" data-k="grupo"><option value="">— Escoja —</option>${["1","2","3"].map(g=>`<option${d.grupo===g?" selected":""}>${g}</option>`).join("")}</select></div></div>
   <label class="f">Actividad a realizar</label><textarea data-k="act">${esc(d.act||"")}</textarea>
   <label class="f">Nombre de persona que inspecciona</label><input type="text" value="${esc(d.tecnico||"")}" disabled>
   <div class="q"><span class="t"><b>Permiso de trabajo en alturas diligenciado</b></span><select class="${d.permiso==="SI"?"ans SI":d.permiso==="NO"?"ans NO":"ans"}" data-k="permiso" data-inv="0"><option value="">—</option><option${d.permiso==="SI"?" selected":""}>SI</option><option${d.permiso==="NO"?" selected":""}>NO</option></select></div>
  </div></section>
  <section class="sec"><h2>Equipo a utilizar</h2><div class="body">
   ${EQUIPOS.map(([e,n,ops])=>`<label class="f">${n}</label><div class="chips">${ops.map((o,j)=>chip(`eq_${e}${j}`,o)).join("")}</div>
     <input type="text" data-k="eq_${e}_otro" value="${esc(d[`eq_${e}_otro`]||"")}" placeholder="Otro ¿Cuál?" style="margin-top:8px">`).join("")}
  </div></section>
  <section class="sec"><h2>Lista de chequeo · debe decir NO</h2><div class="body">
   <div class="warn" style="margin-top:0">Todas las condiciones que evidencia en el equipo deben decir <b>NO</b>. Si alguna es <b>SI</b>, el elemento <b>no se debe usar</b>.</div>
   ${quick(V1E,"v","NO")}${grid(V1,V1E,"v",true)}
  </div></section>
  <section class="sec"><h2>Condiciones · deben decir SI</h2><div class="body">
   <div class="warn" style="margin-top:0;border-color:#1f9d55;background:#e7f6ee">Todas las condiciones que apliquen deben decir <b>SI</b>.</div>
   <div class="row3">${V2E.map(([e,n])=>`<div><label class="f">N° serial ${n.toLowerCase()}</label><input type="text" data-k="serial_${e}" value="${esc(d["serial_"+e]||"")}"></div>`).join("")}</div>
   ${quick(V2E,"k","SI")}${grid(V2,V2E,"k",false)}
  </div></section>
  <section class="sec"><h2>Resultado y firma</h2><div class="body">
   <div id="apto"></div>
   <label class="f">Observaciones finales</label><textarea data-k="obs_final">${esc(d.obs_final||"")}</textarea>
   <label class="f">Firma de quien inspecciona</label>
   ${editable?`<canvas class="sig" id="sigT"></canvas><button type="button" class="mini" id="sigTc">Borrar firma</button>`:(d.sig1?`<img class="sigimg" src="${d.sig1}" alt="Firma"><div class="ts">✔ Firmado electrónicamente el ${esc(d.sig1_ts||"")}</div>`:`<p class="muted">Sin firma</p>`)}
  </div></section>`;
  const recolor=s=>{s.className=s.dataset.k==="permiso"?(s.value==="SI"?"ans SI":s.value==="NO"?"ans NO":"ans"):cls(s.value,s.dataset.inv==="1")};
  const res=()=>{const dd={};$$("[data-k]",el).forEach(x=>{dd[x.dataset.k]=x.type==="checkbox"?x.checked:x.value});const m=evaluar(dd);
    el.querySelector("#apto").innerHTML=m.length?`<div class="banner alert" style="border-color:#d93025;background:#fdecea"><b>⛔ EQUIPO NO APTO · no se debe usar</b><ul style="margin:6px 0 0;padding-left:18px">${m.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`
      :`<div class="banner okb"><b>✅ Sin hallazgos</b><br><span class="muted">Ninguna condición marcada impide usar el equipo.</span></div>`};
  el.addEventListener("change",e=>{const s=e.target;if(s.tagName==="SELECT"&&s.classList.contains("ans"))recolor(s);if(s.type==="checkbox")s.parentNode.classList.toggle("on",s.checked);res()});
  el.addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(!b)return;const pre=b.dataset.q,n=pre==="v"?V1.length:V2.length;
    for(let i=0;i<n;i++){const s=el.querySelector(`[data-k="${pre}${i}_${b.dataset.e}"]`);s.value=b.dataset.v;recolor(s)}res();el.dispatchEvent(new Event("input"))});
  if(!editable)$$("[data-k]",el).forEach(x=>x.disabled=true);
  res();
  return editable?sigPad(el.querySelector("#sigT"),el.querySelector("#sigTc")):null;
}

export function validarArnes(d){
  const miss=[];
  if(!d.fecha)miss.push("Fecha");if(!d.grupo)miss.push("Grupo");if(!d.act)miss.push("Actividad a realizar");if(!d.permiso)miss.push("¿Permiso de trabajo en alturas diligenciado?");
  if(!EQUIPOS.some(([e,,ops])=>ops.some((o,j)=>d[`eq_${e}${j}`])||d[`eq_${e}_otro`]))miss.push("Marque el equipo a utilizar");
  const p1=[],p2=[];
  V1.forEach((t,i)=>{if(V1E.some(([e])=>!d[`v${i}_${e}`]))p1.push(i+1)});
  V2.forEach((t,i)=>{if(V2E.some(([e])=>!d[`k${i}_${e}`]))p2.push(i+1)});
  if(p1.length)miss.push(`Lista de chequeo (debe decir NO): filas ${p1.join(", ")}`);
  if(p2.length)miss.push(`Condiciones (deben decir SI): filas ${p2.join(", ")}`);
  return miss;
}

export function resumenArnes(d){
  const ser=d.serial_a?` · Arnés ${d.serial_a}`:"";
  return{equipo:`Equipos de alturas${ser}`,tarea:d.act||""};
}

/* ---------- PDF ---------- */
function now(){const d=new Date(),p=x=>String(x).padStart(2,"0");return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`}
export function makePDFArnes(d){
  const W=612,H=792,M=34,CW=W-2*M,pages=[],imgs=[];let cs="",y=0;
  const f=v=>(+v).toFixed(1);
  const text=(x,yy,s,sz,font,col)=>{cs+=`BT ${font||"/F1"} ${sz} Tf ${col||"0 0 0"} rg ${f(x)} ${f(yy)} Td ${pdfStr(s)} Tj ET\n`};
  const rect=(x,yy,w,h,fill,stroke)=>{if(fill)cs+=`${fill} rg ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re f\n`;if(stroke)cs+=`${stroke} RG 0.5 w ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re S\n`};
  const img=u=>{const by=b64bytes(u);imgs.push(Object.assign({by},jpgSize(by)));return imgs.length-1};
  const image=(i,x,yy,w,h)=>{cs+=`q ${f(w)} 0 0 ${f(h)} ${f(x)} ${f(yy)} cm /Im${i} Do Q\n`};
  const newPage=()=>{if(cs)pages.push(cs);cs="";y=H-M};
  const need=h=>{if(y-h<M+18)newPage()};
  const GREEN="0.12 0.6 0.33",RED="0.85 0.19 0.15",GRAY="0.4 0.4 0.4";
  const section=t=>{need(40);rect(M,y-15,CW,15,"0.5 0.72 0.82","0 0 0");text(M+(CW-tw(t,9,1))/2,y-11,t,9,"/F2");y-=19};
  const row=(label,val,x,w)=>{text(x,y-10,label,8,"/F2");const lw=tw(label,8,1)+4;const ls=wrap(val||"—",8.5,w-lw-4);ls.forEach((l,k)=>text(x+lw,y-10-k*11,l,8.5));return ls.length*11+4};
  newPage();
  rect(M,y-50,CW,50,null,"0 0 0");rect(M+128,y-50,0.01,50,null,"0 0 0");rect(W-M-128,y-50,0.01,50,null,"0 0 0");
  text(M+14,y-32,"KOMATSU",20,"/F2","0.1 0.235 0.56");
  text(M+140,y-22,"INSPECCIÓN PREOPERACIONAL DE EQUIPOS PARA",9,"/F2");text(M+140,y-34,"TRABAJOS SEGUROS EN ALTURAS",9,"/F2");
  ["CÓDIGO: FORM-GR-23","VERSIÓN: 03","FECHA: Agosto 2022"].forEach((t,k)=>text(W-M-122,y-16-k*12,t,7.5,"/F2"));
  y-=58;
  section("DATOS DE LA INSPECCIÓN");
  let a=row("FECHA:",d.fecha,M,CW/2),b=row("GRUPO:",d.grupo,M+CW/2,CW/2);y-=Math.max(a,b);
  y-=row("ACTIVIDAD A REALIZAR:",d.act,M,CW);
  y-=row("PERSONA QUE INSPECCIONA:",d.tecnico,M,CW);y-=row("PERSONA QUE SUPERVISA LA TAREA:",d.supervisor,M,CW);
  const pv=d.permiso||"—";text(M,y-10,"PERMISO DE TRABAJO EN ALTURAS DILIGENCIADO:",8,"/F2");text(M+tw("PERMISO DE TRABAJO EN ALTURAS DILIGENCIADO:",8,1)+6,y-10,pv,9,"/F2",pv==="SI"?GREEN:pv==="NO"?RED:GRAY);y-=18;
  section("EQUIPO A UTILIZAR");
  const cw3=CW/3;let mh=0;
  EQUIPOS.forEach(([e,n,ops],k)=>{const x=M+k*cw3;let yy=y;text(x+4,yy-10,n.toUpperCase(),8.5,"/F2");yy-=13;
    ops.forEach((o,j)=>{text(x+4,yy-9,(d[`eq_${e}${j}`]?"[X] ":"[  ] ")+o,8);yy-=11});
    if(d[`eq_${e}_otro`]){wrap("Otro: "+d[`eq_${e}_otro`],8,cw3-8).forEach(l=>{text(x+4,yy-9,l,8);yy-=11})}mh=Math.max(mh,y-yy)});
  y-=mh+6;
  const tabla=(titulo,nota,rows,cols,pre,inv,ser)=>{
    section(titulo);text(M+4,y-9,nota,7.5,"/F3",inv?RED:GREEN);y-=14;
    const c0=200,cw=58,xo=M+c0+cols.length*cw,ow=CW-c0-cols.length*cw;
    need(16);rect(M,y-14,CW,14,"0.9 0.9 0.9",null);text(M+4,y-10,"VERIFICACIÓN",7.5,"/F2");cols.forEach(([e,n],k)=>text(M+c0+k*cw+4,y-10,n.toUpperCase(),7.5,"/F2"));text(xo+4,y-10,"OBSERVACIONES",7.5,"/F2");y-=14;
    if(ser){need(13);text(M+4,y-9,"N° serial",7.5,"/F3");cols.forEach(([e],k)=>text(M+c0+k*cw+4,y-9,String(d["serial_"+e]||"—").slice(0,11),7.5));y-=13}
    rows.forEach((t,i)=>{const ol=wrap(d[`${pre}${i}_obs`]||"",7.5,ow-8);const rh=Math.max(14,ol.length*9+5);need(rh);
      rect(M,y-rh,CW,rh,null,"0.75 0.75 0.75");text(M+4,y-10,`${i+1}. ${t}`,8);
      cols.forEach(([e],k)=>{const v=d[`${pre}${i}_${e}`]||"—";const bad=inv?v==="SI":v==="NO",good=inv?v==="NO":v==="SI";text(M+c0+k*cw+14,y-10,v,8.5,"/F2",bad?RED:good?GREEN:GRAY)});
      ol.forEach((l,k)=>text(xo+4,y-10-k*9,l,7.5));y-=rh});y-=6};
  tabla("LISTA DE CHEQUEO","Todas las condiciones que evidencia en el equipo deben decir NO (si alguna es SI, el elemento no se debe usar).",V1,V1E,"v",true,false);
  tabla("CONDICIONES","Todas las condiciones que apliquen deben decir SI.",V2,V2E,"k",false,true);
  const m=evaluar(d);need(30+m.length*10);
  if(m.length){rect(M,y-16,CW,16,"0.99 0.93 0.92",null);text(M+6,y-11,"EQUIPO NO APTO – NO SE DEBE USAR: "+m.slice(0,4).join(" · ")+(m.length>4?" …":""),8,"/F2",RED)}
  else{rect(M,y-16,CW,16,"0.91 0.97 0.93",null);text(M+6,y-11,"SIN HALLAZGOS: el equipo inspeccionado puede usarse.",8,"/F2",GREEN)}y-=22;
  if(d.obs_final){y-=row("OBSERVACIONES FINALES:",d.obs_final,M,CW)}
  need(150);const bw=(CW-10)/2,bh=140;
  [["INSPECCIONA","sig1",d.tecnico,d.sig1_ts],["V.B. SUPERVISOR","sig2",d.vb,d.sig2_ts]].forEach(([lab,id,nom,ts],k)=>{
    const x=M+k*(bw+10);rect(x,y-bh,bw,bh,null,"0 0 0");text(x+6,y-12,lab,8.5,"/F2");
    const s=d[id];if(s){const ii=img(s),I=imgs[ii],sc=Math.min((bw-12)/I.w,80/I.h);image(ii,x+(bw-I.w*sc)/2,y-100+(80-I.h*sc)/2,I.w*sc,I.h*sc)}else text(x+bw/2-30,y-60,"(sin firma)",9,"/F3",GRAY);
    rect(x+8,y-104,bw-16,0.01,null,"0.5 0.5 0.5");text(x+6,y-116,"Nombre: "+(nom||"—"),8.5);
    text(x+6,y-130,ts?"Firmado electrónicamente: "+ts:"Firma pendiente",7.5,"/F3",ts?GREEN:RED)});
  y-=bh+8;if(d.sup_obs){y-=row("Observaciones del supervisor:",d.sup_obs,M,CW)}
  pages.push(cs);
  const objs=[];const add=o=>{objs.push(o);return objs.length};
  add("<< /Type /Catalog /Pages 2 0 R >>");add("");
  const fo=bn=>add(`<< /Type /Font /Subtype /Type1 /BaseFont /${bn} /Encoding /WinAnsiEncoding >>`);
  const F1=fo("Helvetica"),F2=fo("Helvetica-Bold"),F3=fo("Helvetica-Oblique");
  const imIds=imgs.map(im=>add([`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.c===1?"DeviceGray":"DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.by.length} >>\nstream\n`,im.by,"\nendstream"]));
  const res=`<< /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R /F3 ${F3} 0 R >> /XObject << ${imIds.map((id,i)=>`/Im${i} ${id} 0 R`).join(" ")} >> >>`;
  const gen=now(),kids=[];
  pages.forEach((c,pi)=>{c+=`BT /F1 7 Tf 0.4 0.4 0.4 rg ${M} 18 Td ${pdfStr("FORM-GR-23 · Inspecciona: "+(d.tecnico||"—")+" · Generado: "+gen)} Tj ET\nBT /F1 7 Tf 0.4 0.4 0.4 rg ${W-M-60} 18 Td ${pdfStr("Página "+(pi+1)+" de "+pages.length)} Tj ET\n`;
    const cid=add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources ${res} /Contents ${cid} 0 R >>`))});
  objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+" 0 R").join(" ")}] /Count ${kids.length} >>`;
  const parts=[];let off=0;const xr=[];
  const push=p=>{if(typeof p==="string"){const u=new Uint8Array(p.length);for(let i=0;i<p.length;i++)u[i]=p.charCodeAt(i)&255;p=u}parts.push(p);off+=p.length};
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  objs.forEach((o,i)=>{xr.push(off);push(`${i+1} 0 obj\n`);if(Array.isArray(o))o.forEach(push);else push(o);push("\nendobj\n")});
  const xo=off;let x=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;xr.forEach(v=>x+=String(v).padStart(10,"0")+" 00000 n \n");
  push(x+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
  return new Blob(parts,{type:"application/pdf"});
}
