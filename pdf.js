/* Generador de PDF sin librerías */
import {PRE,EPP,ALTO,HERR,HZ,ICONS} from "./data.js";
function now(){const d=new Date(),p=x=>String(x).padStart(2,"0");return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`}
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const ACC={"á":"a","é":"e","í":"i","ó":"o","ú":"u","ñ":"n","Á":"A","É":"E","Í":"I","Ó":"O","Ú":"U","Ñ":"N","ü":"u","¿":"?","¡":"!"};
function cw(ch,b){let c=ch.charCodeAt(0);if(c<32||c>126){const m=ACC[ch];c=m?m.charCodeAt(0):110}return HW[c-32]*(b?1.07:1)}
function tw(s,sz,b){let w=0;for(const ch of String(s))w+=cw(ch,b);return w*sz/1000}
function wrap(s,sz,max,b){const lines=[];String(s||"").split("\n").forEach(par=>{let cur="";par.split(/\s+/).forEach(w=>{const t=cur?cur+" "+w:w;if(tw(t,sz,b)>max&&cur){lines.push(cur);cur=w}else cur=t});lines.push(cur)});return lines.length?lines:[""]}
function pdfStr(s){let o="";for(const ch of String(s)){let c=ch.charCodeAt(0);if(ch==="–")c=0x96;else if(ch==="—")c=0x97;else if(ch==="“"||ch==="”")c=34;else if(c>255)continue;
  if(c===40||c===41||c===92)o+="\\"+String.fromCharCode(c);else if(c<32||c>126)o+="\\"+c.toString(8).padStart(3,"0");else o+=String.fromCharCode(c)}return "("+o+")"}
function b64bytes(u){const b=atob(u.split(",")[1]);const a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function jpgSize(a){let i=2;while(i<a.length-9){if(a[i]!==0xFF){i++;continue}const m=a[i+1];if(m===0xD8||m===0x01||(m>=0xD0&&m<=0xD7)){i+=2;continue}const L=(a[i+2]<<8)|a[i+3];
  if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC)return{h:(a[i+5]<<8)|a[i+6],w:(a[i+7]<<8)|a[i+8],c:a[i+9]};i+=2+L}return{w:1,h:1,c:3}}

export function makePDF(d){const W=612,H=792,M=34,CW=W-2*M;const pages=[];let cs="",y=0;const imgs=[];
  const img=u=>{const by=b64bytes(u);imgs.push(Object.assign({by},jpgSize(by)));return imgs.length-1};
  const newPage=()=>{if(cs)pages.push(cs);cs="";y=H-M};
  const f=v=>(+v).toFixed(1);
  const text=(x,yy,s,sz,font,col)=>{cs+=`BT ${font||"/F1"} ${sz} Tf ${col||"0 0 0"} rg ${f(x)} ${f(yy)} Td ${pdfStr(s)} Tj ET\n`};
  const rect=(x,yy,w,h,fill,stroke)=>{if(fill)cs+=`${fill} rg ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re f\n`;if(stroke)cs+=`${stroke} RG 0.5 w ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re S\n`};
  const image=(i,x,yy,w,h)=>{cs+=`q ${f(w)} 0 0 ${f(h)} ${f(x)} ${f(yy)} cm /Im${i} Do Q\n`};
  const need=h=>{if(y-h<M+18)newPage()};
  const section=t=>{need(40);rect(M,y-15,CW,15,"0.5 0.72 0.82","0 0 0");text(M+(CW-tw(t,9,1)*1)/2,y-11,t,9,"/F2");y-=19};
  const GREEN="0.12 0.6 0.33",RED="0.85 0.19 0.15",GRAY="0.4 0.4 0.4";
  const ansCol=v=>v==="SI"?GREEN:v==="NO"?RED:GRAY;
  const row=(label,val,x,w)=>{text(x,y-10,label,8,"/F2");const lw=tw(label,8,1)+4;const ls=wrap(val||"—",8.5,w-lw-4);ls.forEach((l,k)=>text(x+lw,y-10-k*11,l,8.5));return ls.length*11+4};

  newPage();
  // Encabezado
  rect(M,y-50,CW,50,null,"0 0 0");rect(M+128,y-50,0.01,50,null,"0 0 0");rect(W-M-128,y-50,0.01,50,null,"0 0 0");
  text(M+14,y-32,"KOMATSU",20,"/F2","0.1 0.235 0.56");
  text(M+140,y-20,"LISTA DE CHEQUEO PARA ANÁLISIS DE RIESGOS",9,"/F2");
  text(M+140,y-31,"Y TOMA DE CONTROLES",9,"/F2");text(M+140,y-42,"MANTENIMIENTO EQUIPO FIJO",9,"/F2");
  ["CÓDIGO: FORM-SST-321","VERSIÓN: 02","FECHA: Mayo de 2025"].forEach((t,k)=>text(W-M-122,y-16-k*12,t,7.5,"/F2"));
  y-=58;

  section("1. GENERALIDADES");
  let h1=row("FECHA:",d.fecha,M,CW/3),h2=row("GRUPO:",d.grupo,M+CW/3,CW/3),h3=row("HORA INICIO:",d.hora,M+2*CW/3,CW/3);y-=Math.max(h1,h2,h3);
  h1=row("EQUIPO:",d.equipo,M,CW/2);h2=row("TÉCNICO:",d.tecnico,M+CW/2,CW/2);y-=Math.max(h1,h2);
  y-=row("SUPERVISOR:",d.supervisor,M,CW);y-=row("TAREA A EJECUTAR:",d.tarea,M,CW);
  y-=2;rect(M,y-13,CW,13,"1 0.96 0.9",null);text(M+4,y-9.5,"¡ADVERTENCIA! SI LAS CONDICIONES DEL TRABAJO CAMBIAN, ESTE REGISTRO DEBE SER ACTUALIZADO",7.5,"/F2",RED);y-=17;
  PRE.forEach((t,i)=>{need(12);text(M+4,y-9,(i+1)+". "+t,8);const v=d["pre"+i]||"—";text(W-M-30,y-9,v,8.5,"/F2",ansCol(v));y-=12});
  y-=4;

  section("2. ELEMENTOS Y EQUIPOS DE SEGURIDAD REQUERIDOS");
  const epp=EPP.filter((t,i)=>d["epp"+i]);wrap(epp.length?epp.map(e=>"[X] "+e).join("    "):"Ninguno marcado",8.5,CW-8).forEach(l=>{need(12);text(M+4,y-9,l,8.5);y-=12});y-=4;

  section("3. TAREA DE ALTO RIESGO");
  text(M+4,y-9,ALTO.map((t,i)=>(d["alto"+i]?"[X] ":"[  ] ")+t).join("        "),8.5);y-=16;

  section("4. INSPECCIÓN DE HERRAMIENTAS MANUALES DE CAJA");
  HERR.forEach((t,i)=>{const v=d["herr"+i]||"—";const x=M+4+(i%3)*(CW/3);text(x,y-9,t+": ",8);text(x+tw(t+": ",8)+2,y-9,v,8.5,"/F2",v==="SI"?RED:v==="NO"?GREEN:GRAY);if(i%3===2||i===HERR.length-1)y-=12});
  y-=row("Otros ¿Cuál?:",d.herr_otros,M+4,CW);y-=row("Comentario:",d.herr_coment,M+4,CW);y-=4;

  section("5. ANÁLISIS DE LA TAREA (Entorno, tareas simultáneas y tarea principal)");
  need(14);rect(M,y-12,CW,12,"0.9 0.9 0.9",null);text(M+4,y-9,"ÍTEM",7.5,"/F2");text(M+30,y-9,"CONTROLES QUE DEBO TOMAR",7.5,"/F2");text(W-M-60,y-9,"SI / N/A",7.5,"/F2");y-=14;
  let n=1;
  HZ.forEach((hz,i)=>{if(hz[3])n=hz[3];
    const dl=wrap(hz[1],7.5,CW-205);const hh=Math.max(42,dl.length*9+22);
    const first=wrap(hz[2][0],8,CW-100).length*10+4;need(hh+first);
    rect(M,y-hh,CW,hh,"0.91 0.88 0.29","0 0 0");
    const ic=img(ICONS[i]),I=imgs[ic],sc=Math.min(96/I.w,(hh-6)/I.h);image(ic,M+3+(96-I.w*sc)/2,y-hh+3+((hh-6)-I.h*sc)/2,I.w*sc,I.h*sc);
    text(M+106,y-12,(i+1)+". "+hz[0].toUpperCase(),9,"/F2");
    dl.forEach((l,k)=>text(M+106,y-24-k*9,l,7.5,"/F3"));
    const ap=d["h"+i]||"—";text(W-M-92,y-12,"¿Aplica?",8,"/F2");text(W-M-50,y-12,ap,9,"/F2",ansCol(ap));
    y-=hh;
    hz[2].forEach(t=>{const ls=wrap(t,8,CW-100);const rh=ls.length*10+4;need(rh);
      rect(M,y-rh,CW,rh,null,"0.75 0.75 0.75");text(M+4,y-11,String(n),8,"/F2");
      ls.forEach((l,k)=>text(M+30,y-11-k*10,l,8));const v=d["c"+n]||"—";text(W-M-52,y-11,v,9,"/F2",ansCol(v));y-=rh;n++});
    y-=6});

  need(240);section("6. ANÁLISIS DE CIERRE – Verificación de que ahora es seguro hacer la tarea");
  const cv=d.conciencia||"—";text(M+4,y-10,"¿Este análisis de riesgo lo he hecho a conciencia?",9,"/F2");text(M+260,y-10,cv,10,"/F2",ansCol(cv));
  text(M+330,y-10,"PARE · PIENSE · ACTÚE",9,"/F2",RED);y-=20;
  const bw=(CW-10)/2,bh=140;
  [["FIRMA TÉCNICO","sig1",d.tecnico,d.sig1_ts],["V.B. SUPERVISOR","sig2",d.vb,d.sig2_ts]].forEach(([lab,id,nom,ts],k)=>{
    const x=M+k*(bw+10);rect(x,y-bh,bw,bh,null,"0 0 0");text(x+6,y-12,lab,8.5,"/F2");
    const s=d[id];if(s){const ii=img(s),I=imgs[ii],sc=Math.min((bw-12)/I.w,80/I.h);image(ii,x+(bw-I.w*sc)/2,y-100+(80-I.h*sc)/2,I.w*sc,I.h*sc)}
    else text(x+bw/2-30,y-60,"(sin firma)",9,"/F3",GRAY);
    rect(x+8,y-104,bw-16,0.01,null,"0.5 0.5 0.5");
    text(x+6,y-116,"Nombre: "+(nom||"—"),8.5);
    text(x+6,y-130,ts?"Firmado electrónicamente: "+ts:"Firma pendiente",7.5,"/F3",ts?GREEN:RED)});
  y-=bh+8;
  if(d.sup_obs){y-=row("Observaciones del supervisor:",d.sup_obs,M,CW)}
  pages.push(cs);

  // Ensamblar
  const objs=[];const add=o=>{objs.push(o);return objs.length};
  add("<< /Type /Catalog /Pages 2 0 R >>");add("");
  const fo=b=>add(`<< /Type /Font /Subtype /Type1 /BaseFont /${b} /Encoding /WinAnsiEncoding >>`);
  const F1=fo("Helvetica"),F2=fo("Helvetica-Bold"),F3=fo("Helvetica-Oblique");
  const imIds=imgs.map(im=>add([`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.c===1?"DeviceGray":"DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.by.length} >>\nstream\n`,im.by,"\nendstream"]));
  const res=`<< /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R /F3 ${F3} 0 R >> /XObject << ${imIds.map((id,i)=>`/Im${i} ${id} 0 R`).join(" ")} >> >>`;
  const gen=now(),kids=[];
  pages.forEach((c,pi)=>{c+=`BT /F1 7 Tf 0.4 0.4 0.4 rg ${M} 18 Td ${pdfStr("FORM-SST-321 · Equipo: "+(d.equipo||"—")+" · Generado: "+gen)} Tj ET\nBT /F1 7 Tf 0.4 0.4 0.4 rg ${W-M-60} 18 Td ${pdfStr("Página "+(pi+1)+" de "+pages.length)} Tj ET\n`;
    const cid=add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources ${res} /Contents ${cid} 0 R >>`))});
  objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+" 0 R").join(" ")}] /Count ${kids.length} >>`;
  const parts=[];let off=0;const xr=[];
  const push=p=>{if(typeof p==="string"){const u=new Uint8Array(p.length);for(let i=0;i<p.length;i++)u[i]=p.charCodeAt(i)&255;p=u}parts.push(p);off+=p.length};
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  objs.forEach((o,i)=>{xr.push(off);push(`${i+1} 0 obj\n`);if(Array.isArray(o))o.forEach(push);else push(o);push("\nendobj\n")});
  const xo=off;let x=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;xr.forEach(v=>x+=String(v).padStart(10,"0")+" 00000 n \n");
  push(x+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
  return new Blob(parts,{type:"application/pdf"});
}
export {tw,wrap,pdfStr,b64bytes,jpgSize};
