/* Mini generador de PDF reutilizable (carta, Helvetica, imágenes JPEG) */
import {tw,wrap,pdfStr,b64bytes,jpgSize} from "./pdf.js";
export {tw,wrap};
export const GREEN="0.12 0.6 0.33",RED="0.85 0.19 0.15",GRAY="0.4 0.4 0.4",BLUE="0.1 0.235 0.56";
function now(){const d=new Date(),p=x=>String(x).padStart(2,"0");return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`}

export function pdfDoc(info){
  const W=612,H=792,M=34,CW=W-2*M,pages=[],imgs=[];let cs="",y=0;
  const f=v=>(+v).toFixed(1);
  const D={W,H,M,CW,get y(){return y},set y(v){y=v}};
  D.text=(x,yy,s,sz,font,col)=>{cs+=`BT ${font||"/F1"} ${sz} Tf ${col||"0 0 0"} rg ${f(x)} ${f(yy)} Td ${pdfStr(s)} Tj ET\n`};
  D.rect=(x,yy,w,h,fill,stroke)=>{if(fill)cs+=`${fill} rg ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re f\n`;if(stroke)cs+=`${stroke} RG 0.5 w ${f(x)} ${f(yy)} ${f(w)} ${f(h)} re S\n`};
  D.img=u=>{const by=b64bytes(u);imgs.push(Object.assign({by},jpgSize(by)));return imgs.length-1};
  D.imgSize=i=>imgs[i];
  D.image=(i,x,yy,w,h)=>{cs+=`q ${f(w)} 0 0 ${f(h)} ${f(x)} ${f(yy)} cm /Im${i} Do Q\n`};
  D.newPage=()=>{if(cs)pages.push(cs);cs="";y=H-M;D.header()};
  D.need=h=>{if(y-h<M+18)D.newPage()};
  D.header=()=>{
    D.rect(M,y-46,CW,46,null,"0 0 0");D.rect(M+128,y-46,0.01,46,null,"0 0 0");D.rect(W-M-128,y-46,0.01,46,null,"0 0 0");
    D.text(M+14,y-30,"KOMATSU",20,"/F2",BLUE);
    const tl=wrap(info.titulo.toUpperCase(),9,CW-268,true);tl.forEach((l,k)=>D.text(M+140,y-20-k*11+(tl.length===1?-4:0),l,9,"/F2"));
    [`CÓDIGO: ${info.codigo}`,`VERSIÓN: ${info.version}`,`FECHA: ${info.fecha}`].forEach((t,k)=>D.text(W-M-122,y-14-k*12,t,7.5,"/F2"));
    y-=54};
  D.section=t=>{D.need(40);D.rect(M,y-15,CW,15,"0.5 0.72 0.82","0 0 0");D.text(M+5,y-11,t,8.5,"/F2");y-=19};
  D.row=(label,val,x,w)=>{D.text(x,y-10,label,8,"/F2");const lw=tw(label,8,1)+4;const ls=wrap(val||"—",8.5,w-lw-4);ls.forEach((l,k)=>D.text(x+lw,y-10-k*11,l,8.5));return ls.length*11+4};
  D.line=(label,val,col)=>{const h=D.row(label,val,M,CW);y-=h};
  D.para=(s,sz,font,col)=>{wrap(s,sz||8,CW-8,font==="/F2").forEach(l=>{D.need(sz*1.3+2);D.text(M+4,y-sz,l,sz||8,font,col);y-=(sz||8)*1.3})};
  // tabla: cols=[{t,w,al}], rows=[[{v,c,b}...]]
  D.table=(cols,rows,head=true)=>{
    const tot=cols.reduce((a,c)=>a+c.w,0),sc=CW/tot,ws=cols.map(c=>c.w*sc);
    if(head){D.need(16);D.rect(M,y-14,CW,14,"0.9 0.9 0.9",null);let x=M;cols.forEach((c,k)=>{D.text(x+3,y-10,c.t,7,"/F2");x+=ws[k]});y-=14}
    rows.forEach(r=>{const cells=r.map((c,k)=>{c=typeof c==="object"&&c?c:{v:c};return{...c,ls:wrap(c.v??"—",c.sz||7.5,ws[k]-6,!!c.b)}});
      const rh=Math.max(13,Math.max(...cells.map(c=>c.ls.length))*9.2+4);D.need(rh);
      D.rect(M,y-rh,CW,rh,null,"0.75 0.75 0.75");let x=M;
      cells.forEach((c,k)=>{c.ls.forEach((l,j)=>D.text(x+3,y-9.5-j*9.2,l,c.sz||7.5,c.b?"/F2":"/F1",c.c||"0 0 0"));x+=ws[k]});y-=rh});y-=4};
  D.sig=(x,yy,w,h,data)=>{if(!data){D.text(x+w/2-22,yy-h/2,"(sin firma)",8,"/F3",GRAY);return}
    const ii=D.img(data),I=imgs[ii],s=Math.min(w/I.w,h/I.h);D.image(ii,x+(w-I.w*s)/2,yy-h+(h-I.h*s)/2,I.w*s,I.h*s)};
  D.finish=footer=>{
    pages.push(cs);
    const objs=[];const add=o=>{objs.push(o);return objs.length};
    add("<< /Type /Catalog /Pages 2 0 R >>");add("");
    const fo=bn=>add(`<< /Type /Font /Subtype /Type1 /BaseFont /${bn} /Encoding /WinAnsiEncoding >>`);
    const F1=fo("Helvetica"),F2=fo("Helvetica-Bold"),F3=fo("Helvetica-Oblique");
    const imIds=imgs.map(im=>add([`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.c===1?"DeviceGray":"DeviceRGB"} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.by.length} >>\nstream\n`,im.by,"\nendstream"]));
    const res=`<< /Font << /F1 ${F1} 0 R /F2 ${F2} 0 R /F3 ${F3} 0 R >> /XObject << ${imIds.map((id,i)=>`/Im${i} ${id} 0 R`).join(" ")} >> >>`;
    const gen=now(),kids=[];
    pages.forEach((c,pi)=>{c+=`BT /F1 7 Tf 0.4 0.4 0.4 rg ${M} 18 Td ${pdfStr(footer+" · Generado: "+gen)} Tj ET\nBT /F1 7 Tf 0.4 0.4 0.4 rg ${W-M-60} 18 Td ${pdfStr("Página "+(pi+1)+" de "+pages.length)} Tj ET\n`;
      const cid=add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources ${res} /Contents ${cid} 0 R >>`))});
    objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+" 0 R").join(" ")}] /Count ${kids.length} >>`;
    const parts=[];let off=0;const xr=[];
    const push=p=>{if(typeof p==="string"){const u=new Uint8Array(p.length);for(let i=0;i<p.length;i++)u[i]=p.charCodeAt(i)&255;p=u}parts.push(p);off+=p.length};
    push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    objs.forEach((o,i)=>{xr.push(off);push(`${i+1} 0 obj\n`);if(Array.isArray(o))o.forEach(push);else push(o);push("\nendobj\n")});
    const xo=off;let x=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;xr.forEach(v=>x+=String(v).padStart(10,"0")+" 00000 n \n");
    push(x+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF`);
    return new Blob(parts,{type:"application/pdf"});
  };
  D.newPage();
  return D;
}
