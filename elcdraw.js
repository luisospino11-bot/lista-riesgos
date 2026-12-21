/* Dibujo del cálculo de espacio libre de caída (igual al del FORM-SST-078) */
// alt / elc: texto ya formateado ("1,70") o "" para dejar la raya en blanco
// hueco: true deja libre el sitio de la altura para poner encima una casilla
export function elcSVG({alt="",elc="",hueco=false}={}){
  const AZ="#1a3c8f",N="#111",T="#333";
  const tick=(y,lbl,val,bold)=>`
   <line x1="176" y1="${y}" x2="190" y2="${y}" stroke="${N}" stroke-width="1"/><circle cx="191" cy="${y}" r="1.6" fill="${N}"/>
   <text x="196" y="${y+3.5}" font-size="9.6" ${bold?'font-weight="700"':""} fill="${N}">${lbl}</text>
   ${val==null?"":`<line x1="${val.x1}" y1="${y+5}" x2="370" y2="${y+5}" stroke="${N}" stroke-width=".8"/>
   <text x="369" y="${y+3}" text-anchor="end" font-size="10.5" font-weight="700" fill="${val.c||N}">${val.t}</text>`}`;
  // trabajador: (x,yCabeza,escala)
  const persona=(x,y,s,colgado)=>{const k=v=>v*s;return`
   <g stroke="${N}" stroke-width="${2.2*s}" stroke-linecap="round" fill="none">
    <path d="M${x-k(5)} ${y+k(2)} Q${x} ${y-k(6)} ${x+k(5)} ${y+k(2)} Z" fill="${N}" stroke-width="${1*s}"/>
    <circle cx="${x}" cy="${y+k(6)}" r="${k(4)}" fill="#fff" stroke-width="${1.4*s}"/>
    <path d="M${x} ${y+k(10)} L${x} ${y+k(30)}"/>
    ${colgado?`<path d="M${x} ${y+k(14)} L${x-k(7)} ${y+k(26)} M${x} ${y+k(14)} L${x+k(6)} ${y+k(25)}"/>
     <path d="M${x} ${y+k(30)} L${x-k(5)} ${y+k(45)} M${x} ${y+k(30)} L${x+k(3)} ${y+k(45)}"/>`
    :`<path d="M${x} ${y+k(14)} L${x-k(7)} ${y+k(28)} M${x} ${y+k(14)} L${x+k(7)} ${y+k(28)}"/>
     <path d="M${x} ${y+k(30)} L${x-k(4)} ${y+k(46)} M${x} ${y+k(30)} L${x+k(4)} ${y+k(46)}"/>`}
   </g>
   <path d="M${x-k(4)} ${y+k(13)} L${x+k(4)} ${y+k(22)} M${x+k(4)} ${y+k(13)} L${x-k(4)} ${y+k(22)} M${x-k(4)} ${y+k(28)} L${x+k(4)} ${y+k(28)}" stroke="#e0a800" stroke-width="${1.6*s}" fill="none"/>`};
  const hatch=[...Array(16)].map((_,i)=>`<line x1="${62+i*7}" y1="244" x2="${68+i*7}" y2="236" stroke="${N}" stroke-width=".8"/>`).join("");
  return`<svg viewBox="0 0 374 252" xmlns="http://www.w3.org/2000/svg" font-family="Helvetica,Arial,sans-serif" style="width:100%;height:auto;display:block;background:#fff">
  <text transform="translate(13 118) rotate(-90)" text-anchor="middle" font-size="8.6" font-weight="700" fill="${T}">Distancia Anclaje - Obstáculo</text>
  <path d="M26 30 L20 30 L20 206 L26 206" stroke="${N}" stroke-width="1" fill="none"/>
  <text transform="translate(38 115) rotate(-90)" text-anchor="middle" font-size="8.6" font-weight="700" fill="${T}">Espacio libre de caída</text>
  <path d="M51 30 L45 30 L45 200 L51 200" stroke="${N}" stroke-width="1" fill="none"/>
  <rect x="56" y="30" width="120" height="170" fill="none" stroke="${N}" stroke-width="1"/>
  <line x1="56" y1="110" x2="176" y2="110" stroke="#999" stroke-width=".6" stroke-dasharray="3 2"/>
  <text x="140" y="11" text-anchor="middle" font-size="9" font-weight="700" fill="${N}">Anclaje</text>
  <rect x="131" y="16" width="18" height="7" fill="${N}"/><line x1="140" y1="23" x2="140" y2="30" stroke="${N}" stroke-width="1.6"/>
  <text x="61" y="43" font-size="8.4" font-weight="700" fill="${N}">Antes de</text><text x="61" y="53" font-size="8.4" font-weight="700" fill="${N}">la caída</text>
  <text x="61" y="124" font-size="8.4" font-weight="700" fill="${N}">Después</text><text x="61" y="134" font-size="8.4" font-weight="700" fill="${N}">de la caída</text>
  <!-- antes: de pie en la plataforma, eslinga corta al anclaje -->
  <path d="M140 30 L124 66" stroke="#555" stroke-width="1.3" fill="none"/>
  ${persona(118,52,.95,false)}
  <line x1="94" y1="98" x2="134" y2="98" stroke="${N}" stroke-width="2"/>
  <!-- después: eslinga extendida + absorbedor abierto, trabajador colgando -->
  <line x1="140" y1="30" x2="140" y2="75" stroke="#555" stroke-width="1.3"/>
  <path d="M140 75 l5 3 l-10 4 l10 4 l-10 4 l10 4 l-10 4 l10 4 l-10 4 l10 4 l-5 3" stroke="${AZ}" stroke-width="1.5" fill="none"/>
  <line x1="140" y1="113" x2="140" y2="122" stroke="#555" stroke-width="1.3"/>
  ${persona(140,118,1.05,true)}
  <!-- obstáculo y suelo -->
  <rect x="64" y="206" width="84" height="20" fill="${AZ}"/>
  <text x="106" y="214" text-anchor="middle" font-size="7.4" font-weight="700" fill="#fff">Obstáculo</text><text x="106" y="223" text-anchor="middle" font-size="7.4" font-weight="700" fill="#fff">más cercano</text>
  <line x1="60" y1="236" x2="176" y2="236" stroke="${N}" stroke-width="1.2"/>${hatch}
  <text x="64" y="251" font-size="7.6" fill="${T}">Suelo</text>
  <!-- cotas a la derecha -->
  <line x1="176" y1="30" x2="176" y2="200" stroke="${N}" stroke-width="1"/>
  ${[30,75,110,165,200].map(y=>`<line x1="171" y1="${y}" x2="181" y2="${y}" stroke="${N}" stroke-width="1"/>`).join("")}
  ${tick(52,"Longitud de eslinga",{x1:300,t:"1,80 m"})}
  ${tick(92,"Absorbedor del choque",{x1:310,t:"1,06 m"})}
  ${tick(137,"Altura del trabajador",hueco?null:{x1:304,t:alt?alt+" m":"",c:AZ})}
  ${tick(182,"Factor de seguridad",{x1:300,t:"0,90 m"})}
  <line x1="196" y1="203" x2="370" y2="203" stroke="${N}" stroke-width="2.2"/>
  <text x="196" y="221" font-size="11" font-weight="800" fill="${N}">=</text>
  <text x="208" y="221" font-size="8.2" font-weight="800" fill="${N}" font-style="italic">ESPACIO LIBRE DE CAÍDA</text>
  <line x1="330" y1="225" x2="370" y2="225" stroke="${N}" stroke-width=".8"/>
  <text id="elcTxt" x="369" y="221" text-anchor="end" font-size="10.5" font-weight="800" fill="${AZ}">${elc?elc+" m":""}</text>
</svg>`}
