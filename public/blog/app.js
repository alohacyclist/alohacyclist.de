{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const ruhig=matchMedia('(prefers-reduced-motion:reduce)').matches;
const f1=n=>Math.round(n*10)/10;
/* fester Zufall: die Landschaft sieht bei jedem Laden gleich aus */
const zufall=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- Der Fahrer: von oben gezeichnet, der Schatten zeigt ihn von der Seite. setup bestimmt Rad und Taschen ---------- */
const knie=(h,f,a,b)=>{const dx=f[0]-h[0],dy=f[1]-h[1],d=Math.min(Math.hypot(dx,dy),a+b-.1),c=(a*a-b*b+d*d)/(2*d),k=Math.sqrt(Math.max(0,a*a-c*c));return[h[0]+dx/d*c-dy/d*k,h[1]+dy/d*c+dx/d*k]};
const P=a=>a.map(p=>f1(p[0])+','+f1(p[1])).join(' ');
function schatten(w,o){ // w = Kurbelwinkel; x = Fahrtrichtung, y = Höhe über Boden
  const rad=(x,p)=>{let s=`<circle cx="${x}" cy="17" r="16.5" fill="none" stroke-width="${o.breit?4.4:2.6}"/>`;for(let i=0;i<5;i++){const a=w*2.4+i*Math.PI/5;s+=`<path stroke-width=".8" d="M${f1(x+16*Math.cos(a))} ${f1(17+16*Math.sin(a))}L${f1(x-16*Math.cos(a))} ${f1(17-16*Math.sin(a))}"/>`}return s};
  const h=[-9,54],t=[-3,16],bein=a=>{const f=[t[0]-9*Math.cos(a),t[1]+9*Math.sin(a)],k=knie(h,f,23,24);return`<polyline fill="none" stroke-width="6.5" points="${P([h,k])}"/><polyline fill="none" stroke-width="5" points="${P([k,f])}"/><path stroke-width="4" d="M${f1(f[0]-3)} ${f1(f[1]-1)}h9"/>`};
  return rad(-28)+rad(28)+`<path fill="none" stroke-width="3" d="M-28 17L-3 16L18 43L-10 45L-28 17M-10 45L-3 16M28 17L18 47L25 53M-16 50h13"/>`
  +(o.h?`<path fill="none" stroke-width="2" d="M-14 37H-44"/><rect x="-45" y="13" width="21" height="22" rx="3"/>`:'')
  +(o.z?`<rect x="-41" y="38" width="17" height="8" rx="4"/><rect x="-52" y="37" width="12" height="7" rx="3.500"/>`:'')
  +(o.v?`<rect x="20" y="7" width="16" height="17" rx="3"/>`:'')
  +(o.l?`<rect x="27" y="42" width="13" height="13" rx="3"/>`:'')
  +(o.a?`<path stroke-width="2" d="M-13 45L-17 53L-44 60Q-50 55 -46 50L-22 41Z"/>`:'')
  +(o.r?`<rect x="25" y="41" width="14" height="13" rx="6.500"/>`:'')
  +(o.m?`<path d="M-7 40L14 40L-1 21Z"/>`:'')
  +(o.k?`<path d="M-14 62C-17 72 -8 84 0 84L5 76L-6 60Z" stroke-width="3"/>`:'')
  +bein(w)+bein(w+Math.PI)+`<path d="M-16 53C-17 68 -4 82 9 85C15 85 17 79 13 75C6 71 1 63 -1 53Z" stroke-width="2"/><polyline fill="none" stroke-width="5" points="${P([[10,79],[17,64],[26,55]])}"/><path d="M12 82L18 90" stroke-width="6"/><circle cx="21" cy="93" r="6.5"/><path d="M11 95C13 105 27 105 31 95Z" stroke-width="1.5"/>`;
}
function fahrer(el,farbe,o){
  const T=`fill="${o.t}" stroke="#5A5A5A" stroke-width="1"`,rw=o.breit?7:4.6,L=o.breit?23:15;
  el.innerHTML=`<g class="s" fill="${farbe}" stroke="${farbe}" stroke-linecap="round" stroke-linejoin="round" opacity=".42"></g><g class="l" display="none"><path d="M-6 40L-46 210Q0 236 46 210L6 40Z" fill="#FFE9A8" opacity=".5"/><path d="M-4 40L-22 150Q0 164 22 150L4 40Z" fill="#FFF6D6" opacity=".6"/></g>
  <g><rect x="${-rw/2}" y="12" width="${rw}" height="33" rx="${rw/2}" fill="#0B0B0B" stroke="#666" stroke-width=".7"/><rect x="${-rw/2}" y="-46" width="${rw}" height="33" rx="${rw/2}" fill="#0B0B0B" stroke="#666" stroke-width=".7"/><path d="M0 -14V26" stroke="${o.f}" stroke-width="3.4"/>`
  +(o.h?`<rect x="-16" y="-44" width="11" height="22" rx="2.5" ${T}/><rect x="5" y="-44" width="11" height="22" rx="2.5" ${T}/><path d="M-14 -40v14M14 -40v14" stroke="#EDEDED" stroke-width="1.300"/>`:'')
  +(o.z?`<rect x="-8" y="-42" width="16" height="17" rx="5" fill="#C8283A"/><path d="M-8 -34h16" stroke="#7E1420" stroke-width="1.500"/><rect x="-11" y="-53" width="22" height="10" rx="5" fill="#111" stroke="#666" stroke-width=".9"/>`:'')
  +(o.v?`<rect x="-13" y="20" width="8.500" height="16" rx="2" ${T}/><rect x="4.500" y="20" width="8.500" height="16" rx="2" ${T}/>`:'')
  +(o.a?`<path d="M-6 -15Q-8 -40 0 -47Q8 -40 6 -15Z" ${T}/><path d="M-6 -24h12M-6.500 -32h13" stroke="#8A8A8A" stroke-width="1.200"/>`:'')
  +`<path d="${o.breit?`M-${L} 24Q0 21 ${L} 24`:'M-15 24Q0 19 15 24M-15 23v8M15 23v8'}" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/>`
  +(o.l?`<rect x="-10" y="26" width="20" height="12" rx="3" ${T}/><path d="M-8 30h16" stroke="#8A8A8A" stroke-width="1.200"/>`:'')
  +(o.r?`<rect x="-17" y="26" width="34" height="11" rx="5.500" ${T}/><path d="M-8 26v11M8 26v11" stroke="#8A8A8A" stroke-width="1.400"/>`:'')
  +`<g class="b" stroke="#B9764F" stroke-width="5.5" stroke-linecap="round"></g>
  <path d="M-11 6L-${L} 24M11 6L${L} 24" stroke="#B9764F" stroke-width="4.500" stroke-linecap="round"/>
  <path d="M-8 -17Q-13 0 -12 9Q0 15 12 9Q13 0 8 -17Q0 -21 -8 -17Z" fill="${o.s}"/><path d="M2 -18Q7 -18 8 -17Q13 0 12 9Q8 11 4 12Q8 -2 2 -18Z" fill="#000" opacity=".16"/>`
  +(o.k?`<rect x="-7.500" y="-15" width="15" height="19" rx="5" fill="#24505A"/><path d="M-4 -9h8" stroke="#9BC7CF" stroke-width="1.300"/>`:'')
  +`<ellipse cx="0" cy="13" rx="7.6" ry="9.600" fill="#D8283B"/><path d="M-3.400 5.500v15M3.400 5.500v15" stroke="#F4F4F4" stroke-width="1.900" stroke-linecap="round"/><path d="M0 6v14" stroke="#5E0D16" stroke-width="1.700" stroke-linecap="round"/></g>`;
  const s=el.querySelector('.s'),b=el.querySelector('.b'),l=el.querySelector('.l');
  return(w,lang,seite,schraeg,nacht)=>{
    l.setAttribute('display',nacht?'inline':'none');s.setAttribute('display',nacht?'none':'inline');
    if(!nacht){s.setAttribute('transform',`matrix(0 1 ${f1(seite*lang)} ${schraeg} 0 0)`);s.innerHTML=schatten(w,o)}
    const a=6*Math.sin(w);b.innerHTML=`<path d="M-6 -10L-8 ${f1(-2+a)}"/><path d="M6 -10L8 ${f1(-2-a)}"/>`;
  };
}

/* ---------- Titelbild: am Handy kommt die Straße von rechts unter dem Titel herein ---------- */
let titelbild;
{
let t=1.1,z=null;
titelbild=()=>{
const eng=innerWidth<=820,r=zufall(7),KX=eng?590:640,sm=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)},m0=y=>eng?700+(y<620?(620-y)**2.4/680:0)+30*Math.sin((y-620)/75)*sm((y-620)/60)*sm((900-y)/160):700+(285+95*Math.sin(y/190+.4))*sm((900-y)/620),m=y=>m0(Math.min(900,y));let b='';
for(let i=0;i<190;i++){const y=r()*900,x=560+r()*820,q=7+r()*17;if(Math.abs(x-m(y))<100+q||x<KX+130+80*Math.sin(y/170)||(y<100&&x>1000)||(!eng&&y>690&&x>850)||(eng&&(y>850||y<530&&x<900)))continue;if(x>m(eng?710:430)-20&&x<m(eng?710:430)+(eng?230:330)&&Math.abs(y-(eng?730:560))<(eng?110:190))continue;b+=`<ellipse cx="${f1(x+q*1.1)}" cy="${f1(y+q*.35)}" rx="${f1(q*1.5)}" ry="${f1(q*.7)}" fill="#C27C0C"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q)}" fill="#5B8A3C"/><circle cx="${f1(x-q*.25)}" cy="${f1(y-q*.25)}" r="${f1(q*.6)}" fill="#7FAF4E"/>`}
const kueste=o=>{let d='';for(let y=-20;y<=920;y+=20)d+=(d?'L':'M')+f1(KX+o+80*Math.sin(y/170)*(eng?.7:1)+22*Math.sin(y/47))+' '+y;return d};
let st='';for(let y=eng?250:-40;y<=940;y+=10)st+=(st?'L':'M')+f1(m(y))+' '+y;
let wellen='';for(let i=0;i<60;i++){const x=r()*(KX-120),y=r()*900,w=20+r()*60;wellen+=`<path d="M${f1(x)} ${f1(y)}q${f1(w/4)} -7 ${f1(w/2)} 0t${f1(w/2)} 0"/>`}
$('#heropic').innerHTML=`<rect width="1400" height="900" fill="#FFC53D"/><path d="${kueste(70)}L-20 920L-20 -20Z" fill="#FFF3D0"/><path d="${kueste(8)}L-20 920L-20 -20Z" fill="#BDEBE3"/><path d="${kueste(-26)}L-20 920L-20 -20Z" fill="#45C4C4"/><path d="${kueste(-110)}L-20 920L-20 -20Z" fill="#0FA3B1"/><g fill="none" stroke="#fff" stroke-linecap="round"><path d="${kueste(6)}" stroke-width="9"/><path d="${kueste(-34)}" stroke-width="4" stroke-dasharray="70 34 20 50"/><g stroke-width="3" opacity=".5">${wellen}</g></g>${b}<path d="${st}" fill="none" stroke="#E0A01C" stroke-width="112"/><path d="${st}" fill="none" stroke="#2B1B17" stroke-width="88"/><path d="${st}" fill="none" stroke="#FFF3D0" stroke-width="4" stroke-dasharray="44 34"/><g id="hf"></g>`;
const g=$('#hf'),Y=eng?710:430,w=Math.atan2(m(Y+8)-m(Y-8),16);z=fahrer(g,'#2B1500',REISEN[0].setup);
g.setAttribute('transform',`translate(${f1(m(Y)-18)} ${Y}) rotate(${f1(-w*57.3)}) scale(${eng?1.25:1.75})`);z(t,1.55,1,-.06);
};
if(!ruhig){let l=0;const lauf=n=>{if(z&&!$('#v-start').hidden&&scrollY<innerHeight&&n-l>33){if(l&&n-l<200)t+=(n-l)/1000*4.6;l=n;z(t,1.55,1,-.06)}requestAnimationFrame(lauf)};requestAnimationFrame(lauf)}
}

/* ---------- Übersicht: alle Routen im selben Maßstab, verbunden zu einer Straße ---------- */
$('#baender').innerHTML=REISEN.map((t,i)=>`<section class="band${i%2?'':' re'}" id="b-${t.id}" style="background:${t.bg};color:${t.ink}"><div class="bt"><h2>${t.name}</h2><p class="m">${[t.jahr,t.km,t.von].filter(Boolean).join(', ')}</p><p class="z">${t.zeile}</p><div class="fuss"><a class="los" href="#${t.id}" aria-label="${t.name}: Losfahren">Losfahren</a><p class="rad"><svg viewBox="-24 -62 196 124" aria-hidden="true"></svg><span><b>Setup</b>${t.setup.text}</span></p></div></div></section>`).join('');
$$('.rad svg').forEach((e,i)=>fahrer(e,REISEN[i].ink,REISEN[i].setup)(.9,1.45,1,-.05));
const glatt=p=>{if(p.length<3)return'M'+p.map(q=>f1(q[0])+' '+f1(q[1])).join('L');let d=`M${f1(p[0][0])} ${f1(p[0][1])}`;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=`C${f1(b[0]+(c[0]-a[0])/6)} ${f1(b[1]+(c[1]-a[1])/6)} ${f1(c[0]-(e[0]-b[0])/6)} ${f1(c[1]-(e[1]-b[1])/6)} ${f1(c[0])} ${f1(c[1])}`}return d};
function linie(){
  titelbild();
  const W=$('#reisen').clientWidth;if(!W)return;
  const eng=W<820,s=Math.min(W,1700)*(eng?.86:.8)/3390,dick=eng?9:15,lay=[];
  for(const t of REISEN){const el=$('#b-'+t.id),a=t.p.flat(),x0=Math.min(...a.map(p=>p[0]))*s,x1=Math.max(...a.map(p=>p[0]))*s,y0=Math.min(...a.map(p=>p[1]))*s,y1=Math.max(...a.map(p=>p[1]))*s,h=y1-y0,breit=t.id=='nullarbor';
    el.classList.toggle('breit',breit);el.style.minHeight='';el.style.paddingBottom='';
    lay.push({t,el,x0,x1,y0,y1,h,stapel:breit||eng})}
  for(const l of lay){if(l.stapel)l.el.style.paddingBottom=l.h+(eng?110:150)+'px';else l.el.style.minHeight=Math.max(520,l.h+200)+'px'}
  const H=$('#reisen').clientHeight,sv=$('#linie');sv.setAttribute('viewBox',`0 0 ${W} ${H}`);
  let defs='',land='',weg='',flug='',vor=[W/2,-2];
  lay.forEach((l,i)=>{const t=l.t,top=l.el.offsetTop,bh=l.el.offsetHeight,w=l.x1-l.x0;
    let cx=l.stapel?W*(l.t.id=='nullarbor'?.5:[.62,.4,.7,.5][i%4]):W*(i%2?.72:.27);cx=Math.max(24+w/2,Math.min(W-24-w/2,cx));
    const cy=l.stapel?top+bh-(eng?55:75)-l.h/2:top+bh/2,ox=cx-(l.x0+l.x1)/2,oy=cy-(l.y0+l.y1)/2;
    defs+=`<clipPath id="c${i}"><rect x="0" y="${top}" width="${W}" height="${bh}"/></clipPath>`;
    land+=`<g clip-path="url(#c${i})"><path fill="${t.land}" transform="translate(${f1(ox)} ${f1(oy)}) scale(${s})" d="${t.d}"/></g>`;
    const seg=t.p.map(q=>q.map(p=>[p[0]*s+ox,p[1]*s+oy]));
    seg.forEach((q,j)=>{const a=q[0],dy=a[1]-vor[1],bx=j||!i?0:(i%2?1:-1)*W*.13;
      const R=W-13,fd=eng&&!j?`M${f1(vor[0])} ${f1(vor[1])}C${f1(vor[0])} ${f1(vor[1]+40)} ${R} ${f1(vor[1]+10)} ${R} ${f1(vor[1]+70)}L${R} ${f1(Math.max(vor[1]+70,a[1]-50))}C${R} ${f1(a[1]-12)} ${f1(a[0])} ${f1(a[1]-34)} ${f1(a[0])} ${f1(a[1])}`:`M${f1(vor[0])} ${f1(vor[1])}C${f1(vor[0]+bx)} ${f1(vor[1]+dy*.35)} ${f1(a[0]+bx)} ${f1(a[1]-dy*.35)} ${f1(a[0])} ${f1(a[1])}`;
      for(const n of j||!i?[i]:[i-1,i])flug+=`<path clip-path="url(#c${n})" d="${fd}" stroke="${REISEN[n].road}" stroke-width="${eng?2.5:3.5}" stroke-dasharray="2 ${eng?9:13}" stroke-linecap="round" fill="none"/>`;
      if(Math.max(w,l.h)<6){const m=[cx,cy];weg+=`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${eng?4:6}" fill="${t.road}"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${eng?15:24}" fill="none" stroke="${t.road}" stroke-width="2"/>`;vor=m;return}
      const kurz=Math.max(w,l.h)<140,mini=Math.max(w,l.h)<75,D=mini?dick*.3:kurz?dick*.62:dick,d=glatt(q);
      weg+=`<path d="${d}" stroke="${t.road}" stroke-width="${D}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${kurz?'':`<path d="${d}" stroke="${t.bg}" stroke-width="${eng?1.2:1.8}" stroke-dasharray="${eng?'6 6':'11 10'}" fill="none"/>`}`;vor=q[q.length-1]})});
  sv.innerHTML=`<defs>${defs}</defs>${land}${flug}${weg}`;
}

/* ---------- Landschaft ---------- */
const mix=(h,z,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*(1-k)+z*k).toString(16).padStart(2,'0')).join('');
const dunkel=(c,k)=>mix(c,0,k),hell=(c,k)=>mix(c,255,k),lum=h=>(.3*parseInt(h.slice(1,3),16)+.59*parseInt(h.slice(3,5),16)+.11*parseInt(h.slice(5,7),16))/255;
const oval=(x,y,q,c)=>`<ellipse cx="${f1(x+q*1.2)}" cy="${f1(y+q*.3)}" rx="${f1(q*1.45)}" ry="${f1(q*.72)}" fill="${c}"/>`;
const baum=(x,y,q,a,b,c)=>oval(x,y,q,c)+`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q)}" fill="${a}"/><circle cx="${f1(x-q*.28)}" cy="${f1(y-q*.26)}" r="${f1(q*.6)}" fill="${b}"/>`;
const punkt=(x,y,r,f)=>`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}"/>`;
const form=(x,y,k,inner)=>`<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(k)})">${inner}</g>`;
/* Känguru, Kaktus, Ziege: von oben kaum zu erkennen, der Schatten verrät sie */
const kaenguru=(x,y,k)=>form(x,y,k,`<path fill="#0A2A33" opacity=".38" transform="rotate(8)" d="M2 6C14 10 20 6 30 4C38 -6 52 -10 62 -4C70 0 78 -3 84 -5L98 -14L92 -4L104 -8L95 1C97 6 92 9 86 8C76 8 72 10 66 9L58 18L55 14L58 7C48 8 40 9 32 11C22 15 14 18 4 12L2 24L-2 22Z"/><ellipse rx="7" ry="11" fill="#9A5B3A"/><circle cy="11" r="5" fill="#B87450"/><path d="M0 -9Q4 -20 -2 -28" stroke="#9A5B3A" stroke-width="4" fill="none" stroke-linecap="round"/>`);
const kaktus=(x,y,k,s)=>form(x,y,k,`<g stroke="${s}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="13"><path d="M0 0H86"/><path stroke-width="9" d="M34 0V-22H60M46 0V22H78"/></g><circle r="11" fill="#2F7D55"/><path d="M-11 0H11M0 -11V11M-8 -8L8 8M-8 8L8 -8" stroke="#7CC494" stroke-width="1.800"/>`);
const ziege=(x,y,k,s)=>form(x,y,k,`<g fill="${s}"><path d="M4 -4L40 -10L46 -18L56 -16L60 -10L50 -4L46 8L18 10L2 6Z"/><path d="M20 -7L52 -7L52 -24L55 -24L53 -4Z" opacity="0"/><path d="M12 8L30 18L33 16L20 6ZM36 6L56 14L58 11L42 2Z"/></g><ellipse rx="6" ry="10" fill="#F7F2E6"/><circle cy="11" r="4.200" fill="#E4D9C2"/><path d="M-2 14L-5 9M2 14L5 9" stroke="#6B5B45" stroke-width="1.600"/>`);
const palme=(x,y,q,a,s)=>{const w=c=>{let d='';for(let i=0;i<8;i++){const t=i*Math.PI/4+x%1.3;d+=`<path d="M0 0Q${f1(Math.cos(t-.35)*q)} ${f1(Math.sin(t-.35)*q)} ${f1(Math.cos(t)*q*1.55)} ${f1(Math.sin(t)*q*1.55)}Q${f1(Math.cos(t+.35)*q)} ${f1(Math.sin(t+.35)*q)} 0 0Z" fill="${i%2||c==s?c:hell(c,.18)}"/>`}return d};return form(x+q*1.5,y+q*.4,1,w(s))+form(x,y,1,w(a)+punkt(0,0,q*.17,'#6A4A22'))};
const klecks=(x,y,q,r)=>{let d='';for(let i=0;i<9;i++){const a=i*2*Math.PI/9,p=q*(.7+r()*.5);d+=(i?'L':'M')+f1(x+Math.cos(a)*p*1.2)+' '+f1(y+Math.sin(a)*p)}return d+'Z'};
const jurte=(x,y,q,s)=>oval(x+q*.5,y,q*1.1,s)+punkt(x,y,q,'#F6F1E4')+punkt(x-q*.18,y-q*.18,q*.7,'#FFFFFF')+`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q*.2)}" fill="#8A5A34"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(q)}" fill="none" stroke="#B4543A" stroke-width="2.500"/>`;

/* ---------- Geschichte ---------- */
const story=$('#story'),hud=$('#hud'),wetter=$('#wetter');
let N=null,NR=[],kap=[],malen=null,pt=[],marken=[],SW=0,SH=0,SO=0,bewegt=-1,plan=0;
async function laden(id){
  N=REISEN.find(t=>t.id==id);const i=REISEN.indexOf(N),w=REISEN[(i+1)%REISEN.length];
  let h;try{const a=await fetch('texte/'+id+'.html');if(!a.ok)throw 0;h=await a.text()}catch{h='<section class="ch" data-c="#FFD21F" data-ink="#1D1400" data-deko="" data-wig="0" data-seite="r"><div class="cap"><h2 data-i="0" data-ort="">Umleitung.</h2></div><div class="tx"><p>Diese Geschichte lädt gerade nicht. Prüfe deine Verbindung und lade die Seite neu.</p></div></section>'}
  if(wo!=id)return;
  story.innerHTML=`<div id="fahrer" aria-hidden="true"><svg viewBox="-260 -260 520 520"></svg></div><section class="titel" data-c="${N.bg}" data-ink="${N.ink}"><svg class="karte" id="karte" role="img" aria-label="Karte mit der ungefähren Route: ${N.von}"></svg><div class="tt"><h1>${N.name}</h1><p>${N.unter}</p><p class="su"><b>Setup</b>${N.setup.text}</p></div></section>${h}<section class="ende" data-c="${w.bg}" data-ink="${w.ink}"><svg class="welle" id="welle" preserveAspectRatio="none" viewBox="0 0 1000 120" aria-hidden="true"></svg><p class="aloha">Aloha.</p><dl></dl><div class="platz"></div><p class="wn">Die Straße geht weiter</p><p class="weiter"><a href="#${w.id}">${w.name}</a></p><p class="klein"><a href="#reisen">Alle Reisen</a><br>Route und Anzeigen im Schild sind nachempfunden, der Text ist Christians. Überschriften und Schilder sind neu.</p></section>`;
  story.querySelector('.titel').className='titel';story.querySelector('.titel').classList.toggle('lang',N.name.length>10);
  const z=story.querySelector('.zahlen');$('.ende dl').innerHTML=z?JSON.parse(z.textContent).map(a=>`<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join(''):'';z?.remove();
  const g=story.querySelector('.bilder');if(g){$('.platz').append(g);const sc=g.querySelector('.galerie'),gs=d=>sc.scrollBy({left:d*Math.min(innerWidth*.8,460),behavior:ruhig?'auto':'smooth'});g.querySelector('#gz').onclick=()=>gs(-1);g.querySelector('#gv').onclick=()=>gs(1);sc.onkeydown=e=>{if(e.key=='ArrowRight'){gs(1);e.preventDefault()}if(e.key=='ArrowLeft'){gs(-1);e.preventDefault()}}}
  kap=$$('.story>section');kap.forEach(k=>{k.style.setProperty('--c',k.dataset.c);k.style.setProperty('--ink',k.dataset.ink)});
  $$('.foto').forEach(f=>f.innerHTML=`<button type="button"><i></i><b>${f.dataset.t}</b>Platz für dein Foto, ${f.dataset.w}</button>`);
  let snacks=0;const abs=$$('#story .tx p');for(const[t,q,d,o]of FUNDE){if(t!=id)continue;const p=abs.find(e=>e.textContent.includes(q));if(!p)continue;const n=o=='w3'?3:1;for(let j=0;j<n;j++){const e=document.createElement('div');e.className='fund '+(o=='s'?'neben':'essen')+' f-'+d;e.dataset.j=j;e.setAttribute('aria-hidden','true');e.innerHTML=`<svg viewBox="${o=='s'?'-110 -115 220 230':'-40 -44 80 88'}">${DING[d]}</svg>`;e.anker=p;p.closest('.ch').prepend(e);if(o!='s')snacks++}}
  if(snacks)$('.ende dl').insertAdjacentHTML('beforeend',`<div><dt>${snacks} Snack${snacks>1?'s':''}</dt><dd>unterwegs eingesammelt</dd></div>`);
  malen=fahrer($('#fahrer svg'),'#1A0906',N.setup);NR=N.p.flat();document.title=N.name+' – Aloha Cycling Blog';
  bauen();const s=location.hash.slice(1);if(s!=id)document.getElementById(s)?.scrollIntoView();
}
const dat=$('#datei');let ziel=null;
addEventListener('click',e=>{const b=e.target.closest('.foto');if(b){ziel=b;dat.click()}});
dat.onchange=()=>{const f=dat.files[0];if(!f||!ziel)return;ziel.querySelector('img')?.remove();const i=new Image;i.alt=ziel.dataset.t;i.src=URL.createObjectURL(f);i.style.pointerEvents='none';ziel.append(i);dat.value=''};

/* Straßenmitte an Höhe y: weich zwischen Stützpunkten */
const X=y=>{let a=0,b=pt.length-1;if(y<=pt[0][1])return pt[0][0];if(y>=pt[b][1])return pt[b][0];while(b-a>1){const m=a+b>>1;pt[m][1]<=y?a=m:b=m}const u=(y-pt[a][1])/(pt[b][1]-pt[a][1]),v=u*u*(3-2*u);return pt[a][0]+(pt[b][0]-pt[a][0])*v};
const svgEl=c=>{const v=document.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('class',c);return v};
/* Überschriften so weit verkleinern, dass kein Wort in die Straße ragt */
function passt(){const hoch=N&&(()=>{const x=NR.map(p=>p[0]),y=NR.map(p=>p[1]);return(Math.max(...y)-Math.min(...y))/(Math.max(...x)-Math.min(...x))>.62})();story.querySelector('.titel').classList.toggle('hoch',!!hoch);
  $$('.titel h1,.cap h2,.ruf,.weiter a').forEach(e=>{e.style.fontSize='';let g=parseFloat(getComputedStyle(e).fontSize);for(let i=0;i<14;i++){const m=document.createRange();m.selectNodeContents(e);const w=e.matches('a')?story.clientWidth-40:e.getBoundingClientRect().width-parseFloat(getComputedStyle(e).paddingLeft)-parseFloat(getComputedStyle(e).paddingRight);if(m.getBoundingClientRect().width<=w+1)break;g*=.94;e.style.fontSize=g+'px'}})}
function bauen(){
  $$('#story .fund.neben').forEach(e=>e.anker.classList.add('luft'));
  SW=story.clientWidth;if(!SW||!kap.length)return;
  $$('.str,.rand').forEach(e=>e.remove());passt();
  SH=story.offsetHeight;SO=story.offsetTop;const eng=SW<=820,VH=innerHeight;
  const Lr=eng?24:SW*.79,Ll=eng?24:SW*.19,breit=eng?30:58;pt=[];
  const kt=kap[0],start=[SW*(eng?.84:.79),kt.offsetHeight-2],K=kap.slice(1,-1);pt.push(start);
  for(const k of K){const t=k.offsetTop,h=k.offsetHeight,ch=k.querySelector('.cap').offsetHeight,sx=k.dataset.seite=='r'?Lr:Ll,w=+k.dataset.wig*(eng?7:SW*.075);
    if(eng)pt.push([SW*.84,t+VH*.03]);pt.push([sx,t+ch*(eng?.27:.17)]);
    let i=0;const stopp=t+h-VH*(eng?.16:.46);pt.push([sx,t+ch*.9]);
    if(k.classList.contains('null')||!w)pt.push([sx,stopp]);
    else{for(let y=t+ch+260;y<stopp-(eng?120:200);y+=eng?300:430)pt.push([sx+w*(i++%2?-1:1)*(.7+.3*Math.sin(y)),y]);pt.push([sx,stopp])}
  }
  const en=kap[kap.length-1];pt.push([SW*.5,en.offsetTop+40]);
  pt=pt.filter((p,i)=>!i||p[1]>pt[i-1][1]+30);
  K.forEach((k,n)=>{const h=k.offsetHeight,t=k.offsetTop,ch=k.querySelector('.cap').offsetHeight,r=zufall(n*97+5+N.id.length*13),da=k.dataset.deko,c=k.dataset.c,re=k.dataset.seite=='r',nacht=k.classList.contains('nacht'),schotter=k.classList.contains('schotter'),dk=lum(c)<.3;
    let d='';const step=eng?16:24;for(let y=-70;y<h+step;y+=step){const yy=Math.min(y,h);d+=(d?'L':'M')+f1(X(t+yy))+' '+f1(yy)}
    let u='';const sh=dunkel(c,dk?.4:.16),A=dk?hell(c,.16):dunkel(c,.4),B=dk?hell(c,.3):dunkel(c,.24);
    const frei=(x,y,q)=>Math.abs(x-X(t+y))>breit/2+q*1.5+8,anzahl=Math.min(300,h/(eng?14:22));
    const setz=(anz,fn,min=8,max=24)=>{for(let i=0;i<anz;i++){const q=min+r()*(max-min),y=40+r()*(h-80);let x;if(eng){if(y>ch*.95)continue;x=r()*SW;if(y>ch*.27&&y<ch*.85&&x>30)continue}else if(y<ch){x=r()*SW;if(y>ch*.12&&y<ch*.92&&(re?x<SW*.72:x>SW*.27))continue}else x=re?SW*(.64+r()*.36):SW*r()*.36;if(frei(x,y,q))u+=fn(x,y,q)}};
    const baeume=(anz,a=A,b=B,min=10,max=34)=>setz(anz,(x,y,q)=>baum(x,y,q,a,b,sh),min,max);
    const haus=(x,y,q)=>{const a=q*1.7,b=q*1.2,g=[hell(c,dk?.5:.78),dk?'#C9654A':'#D4553F',hell(c,.6)][r()*3|0];return`<path d="M${f1(x-a)} ${f1(y+b)}h${f1(2*a)}v${f1(-2*b)}l${f1(q)} ${f1(q*.5)}v${f1(2*b)}h${f1(-2*a)}Z" fill="${sh}"/><rect x="${f1(x-a)}" y="${f1(y-b)}" width="${f1(2*a)}" height="${f1(2*b)}" fill="${g}"/><rect x="${f1(x-a)}" y="${f1(y-b)}" width="${f1(2*a)}" height="${f1(b)}" fill="#fff" opacity=".22"/>`+(nacht&&r()<.5?`<rect x="${f1(x-3)}" y="${f1(y-3)}" width="7" height="7" fill="#FFD66B"/>`:'')};
    const aecker=reb=>{for(let y=ch*(eng?.86:.1);y<h&&(!eng||y<ch);y+=eng?60:300){const x=eng?0:re?SW*.71:0,b=eng?SW:SW*.29,H=eng?44:230+r()*50;let l='';for(let q=8;q<H;q+=reb?17:13)l+=`M${f1(x+4)} ${f1(y+q)}h${f1(b-8)}`;u+=`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(b)}" height="${f1(H)}" fill="${[dunkel(c,.07),hell(c,.2),dunkel(c,.11)][r()*3|0]}"/><path d="${l}" stroke="${reb?A:dunkel(c,.22)}" stroke-width="${reb?7:1.5}" ${reb?'stroke-dasharray="1 13" stroke-linecap="round"':'opacity=".55"'}/>`}};
    ({wald:()=>baeume(anzahl),kork:()=>baeume(anzahl*.6,'#4E5B2E','#73833F',9,26),
      busch:()=>baeume(anzahl/5,dk?'#A8871F':'#7C7A2A',dk?'#C7A63A':'#A8A340',5,13),
      stadt:()=>setz(anzahl/2.4,haus,12,26),dorf:()=>{setz(anzahl/4,haus,12,24);baeume(anzahl/3)},
      feld:()=>aecker(0),wein:()=>aecker(1),
      wiese:()=>{baeume(anzahl/6);const f=['#FFE14D','#FFFFFF','#FF6B6B','#B18CFF'];setz(anzahl*1.2,(x,y,q)=>punkt(x,y,q*.4,f[r()*4|0])+punkt(x+q,y+q*.7,q*.3,f[r()*4|0]),7,13)},
      kaktus:()=>{setz(anzahl/7,(x,y,q)=>kaktus(x,y,q/14,sh),11,20);baeume(anzahl/9,A,B,5,10)},
      palme:()=>setz(anzahl/2.2,(x,y,q)=>palme(x,y,q,dk?hell(c,.22):dunkel(c,.42),sh),13,28),
      mango:()=>{setz(anzahl/3,(x,y,q)=>palme(x,y,q,'#2F8A4A',sh),13,26);setz(anzahl,(x,y,q)=>oval(x,y,q,sh)+punkt(x,y,q,'#E8452C')+punkt(x-q*.2,y-q*.2,q*.6,'#FF7A3D'),5,8)},
      lava:()=>setz(anzahl/1.8,(x,y,q)=>`<path d="${klecks(x,y,q,r)}" fill="${hell(c,.1)}"/><path d="${klecks(x-q*.1,y-q*.12,q*.6,r)}" fill="${hell(c,.18)}"/>`,12,40),
      glut:()=>setz(anzahl/2,(x,y,q)=>`<path d="${klecks(x,y,q*1.15,r)}" fill="${r()<.45?'#FF5A1F':'#7A1E12'}"/><path d="${klecks(x,y,q,r)}" fill="#2A1418"/>`,14,40),
      kuerbis:()=>{baeume(anzahl/5);setz(anzahl/1.3,(x,y,q)=>oval(x,y,q,sh)+punkt(x,y,q,'#E8701A')+`<path d="M${f1(x)} ${f1(y-q)}V${f1(y+q)}M${f1(x-q*.5)} ${f1(y-q*.85)}Q${f1(x-q*.9)} ${f1(y)} ${f1(x-q*.5)} ${f1(y+q*.85)}M${f1(x+q*.5)} ${f1(y-q*.85)}Q${f1(x+q*.9)} ${f1(y)} ${f1(x+q*.5)} ${f1(y+q*.85)}" stroke="#B34E0C" stroke-width="1.500" fill="none"/>`+punkt(x,y,q*.2,'#3E6B2A'),7,15)},
      kirsche:()=>setz(anzahl/1.6,(x,y,q)=>{let k=baum(x,y,q,'#2E7A48','#4A9C5E',sh);for(let i=0;i<7;i++){const a=r()*6.3,p=q*r()*.8;k+=punkt(x+Math.cos(a)*p,y+Math.sin(a)*p,2.6,'#FF3355')}return k},14,30),
      stein:()=>setz(anzahl/1.8,(x,y,q)=>oval(x,y,q*.8,sh)+`<path d="${klecks(x,y,q*.9,r)}" fill="${A}"/><path d="${klecks(x-q*.15,y-q*.2,q*.5,r)}" fill="${B}"/>`,6,24),
      schnee:()=>setz(anzahl/2,(x,y,q)=>oval(x,y,q*.9,dunkel(c,.13))+`<path d="${klecks(x,y,q,r)}" fill="#7E96A6"/><path d="${klecks(x-q*.1,y-q*.15,q*.72,r)}" fill="#FFFFFF"/>`,9,38),
      wolken:()=>setz(anzahl/3.5,(x,y,q)=>`<g fill="#fff" opacity=".82">${punkt(x,y,q)}${punkt(x+q,y+q*.25,q*.8)}${punkt(x-q*.9,y+q*.3,q*.7)}${punkt(x+q*.3,y-q*.5,q*.7)}</g>`,18,46),
      jurte:()=>{setz(anzahl/9,(x,y,q)=>jurte(x,y,q,sh),15,24);setz(anzahl/3,(x,y,q)=>oval(x,y,q*.6,sh)+`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(q*.35)}" ry="${f1(q*.6)}" fill="${['#6B3F22','#F3EAD8','#2E2320'][r()*3|0]}"/>`,8,14)},
      ziege:()=>{baeume(anzahl/3,'#4E5B2E','#73833F',9,24);setz(anzahl/5,(x,y,q)=>ziege(x,y,q/12,sh),10,16)},
      parkplatz:()=>{let l='';const x0=re?SW*.62:0,x1=re?SW:SW*.36;for(let y=30;y<(eng?ch*.24:h);y+=eng?34:58)l+=`M${f1(eng?SW*.45:x0+14)} ${y}h${f1((eng?SW*.5:x1-x0-28)*.36)}M${f1(eng?SW*.75:x1-14)} ${y}h${f1(-(eng?0:(x1-x0-28)*.3))}`;u+=`<path d="${l}" stroke="${hell(c,.6)}" stroke-width="3" opacity=".55"/>`},
      vegas:()=>{const nn=['#FF3D8B','#FFD21F','#28E0E8','#FF7A1F','#8CFF5A'];setz(anzahl/2.6,(x,y,q)=>{const a=q*1.9,b=q*1.35,f=nn[r()*5|0],g=nn[r()*5|0];return`<rect x="${f1(x-a)}" y="${f1(y-b)}" width="${f1(2*a)}" height="${f1(2*b)}" rx="4" fill="#12051F" stroke="${f}" stroke-width="3.500"/><rect class="neon n${r()*3|0}" x="${f1(x-a+7)}" y="${f1(y-b+7)}" width="${f1(2*a-14)}" height="${f1(2*b-14)}" rx="2" fill="none" stroke="${g}" stroke-width="2.500" stroke-dasharray="1 7" stroke-linecap="round"/>`+(q>19?`<path d="M${f1(x)} ${f1(y-9)}l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1Z" fill="${f}"/>`:'')},13,28)},
      industrie:()=>{setz(anzahl/5,(x,y,q)=>oval(x+q*.5,y,q*1.2,sh)+punkt(x,y,q,dk?hell(c,.2):'#8D939B')+punkt(x-q*.08,y-q*.08,q*.78,dk?hell(c,.3):'#B4BAC1')+`<path d="M${f1(x-q*.7)} ${f1(y)}h${f1(q*1.4)}M${f1(x)} ${f1(y-q*.7)}v${f1(q*1.4)}" stroke="${sh}" stroke-width="2"/>`,15,34);setz(anzahl/9,(x,y,q)=>`<path d="M${f1(x)} ${f1(y-q*.5)}h${f1(q*9)}v${f1(q)}h${f1(-q*9)}Z" fill="${sh}"/>`+punkt(x,y,q,'#7A2E22')+punkt(x,y,q*.72,'#A5432E')+punkt(x,y,q*.4,'#1A1210'),9,15);baeume(anzahl/5)},
      nacht:()=>baeume(anzahl/1.5,dunkel(c,.35),hell(c,.08),10,30),
      strand:()=>{const li=!re&&!eng,kx=(y,o)=>li?SW*.07-o-26*Math.sin(y/190)-9*Math.sin(y/53):(eng?SW*.985:SW*.91)+o+(eng?6:26)*Math.sin(y/190)+(eng?3:9)*Math.sin(y/53),rd=li?-60:SW+60,z=o=>{let s='';for(let y=0;y<=h+30;y+=30)s+=(s?'L':'M')+f1(kx(y,o))+' '+y;return s};
        u+=[[0,'#A9EBE4'],[eng?7:34,'#2CC5C9'],[eng?14:80,'#0796AC']].map(a=>`<path d="${z(a[0])}L${rd} ${h}L${rd} 0Z" fill="${a[1]}"/>`).join('');
        if(NR.length&&['nullarbor','ostkueste'].includes(N.id)&&c=='#FFFFFF'){const m=re?.52:.62;if(eng)u+=kaenguru(SW*.3,ch*.13,.9)+kaenguru(SW*.55,ch*.88,.8);else{u+=kaenguru(SW*m,ch*.13,1.3)+kaenguru(SW*.42,ch*.92,1.1);for(let y=ch+300;y<h-500;y+=900+r()*600)u+=kaenguru(SW*(re?.655:.25),y,1)}}}
    })[da]?.();
    const asp=nacht?hell(c,.13):schotter?(dk?hell(c,.24):dunkel(c,.3)):'#2B1B17',strich=nacht?hell(c,.5):'#FFF3D0',v=svgEl('str');v.setAttribute('height',h);v.setAttribute('viewBox',`0 0 ${SW} ${h}`);
    const bahn=`<path d="${d}" fill="none" stroke="${asp}" stroke-width="${breit}"/>`+(schotter?`<path d="${d}" fill="none" stroke="${dunkel(asp,.22)}" stroke-width="${breit*.72}" stroke-dasharray="3 11"/><path d="${d}" fill="none" stroke="${asp}" stroke-width="${breit*.3}"/>`:`<path d="${d}" fill="none" stroke="${strich}" stroke-width="${eng?1.8:2.6}" stroke-dasharray="${eng?'16 16':'30 26'}"/>`);
    v.innerHTML=u+(da=='vegas'?[-1,1].map(o=>`<path class="neon n${o+1}" d="${d}" transform="translate(${o*(breit/2+(eng?4:9))} 0)" fill="none" stroke="${o<0?'#FFD21F':'#FF3D8B'}" stroke-width="${eng?4:6}" stroke-dasharray="0 ${eng?12:19}" stroke-linecap="round"/>`).join(''):'')+bahn;k.prepend(v);
    const rr=zufall(n+40),flach=k.previousElementSibling.lastElementChild?.matches('figure');let e='M0 61';for(let x=0;x<=SW+40;x+=40)e+=`L${x} ${f1(flach?56:20+22*Math.sin(x/(150+n*17)+n)+rr()*12)}`;
    const ra=svgEl('rand');ra.setAttribute('viewBox',`0 0 ${SW} 60`);ra.innerHTML=`<path d="${e}V61Z" fill="${c}"/><g transform="translate(0 60)">${bahn}</g>`;k.prepend(ra);
  });
  // Titelkarte: eingepasst, hohe Routen neben dem Namen
  const TH=kt.offsetHeight,frei=TH-kt.querySelector('.tt').offsetHeight,xs=NR.map(p=>p[0]),ys=NR.map(p=>p[1]),bw=Math.max(...xs)-Math.min(...xs),bh=Math.max(...ys)-Math.min(...ys),mx=(Math.max(...xs)+Math.min(...xs))/2,my=(Math.max(...ys)+Math.min(...ys))/2,hoch=bh/bw>.62;
  const s=eng?Math.min(SW*.84/bw,(frei-150)/bh):hoch?Math.min(SW*.4/bw,TH*.72/bh):Math.min(SW*.86/bw,TH*.34/bh),ox=(eng?SW*.5:hoch?SW*.74:SW*.5)-mx*s,oy=(eng?75+(frei-75)/2-15:TH*(hoch?.46:.29))-my*s;
  const Q=p=>[p[0]*s+ox,p[1]*s+oy],seg=N.p.map(q=>q.map(Q)),alle=seg.flat(),dick=eng?11:18,anf=alle[0],k0=$('#karte');k0.setAttribute('viewBox',`0 0 ${SW} ${TH}`);
  let flug='';for(let i=1;i<seg.length;i++){const a=seg[i-1].at(-1),b=seg[i][0];flug+=`M${f1(a[0])} ${f1(a[1])}Q${f1((a[0]+b[0])/2+20)} ${f1((a[1]+b[1])/2-24)} ${f1(b[0])} ${f1(b[1])}`}
  const rechts=SW-(eng?9:16);
  k0.innerHTML=`<path d="${N.d}" fill="${N.land}" transform="translate(${ox} ${oy}) scale(${s})"/><path d="M${f1(anf[0])} ${f1(anf[1])}${anf[1]>TH*.6?`C${f1(anf[0])} ${f1(TH*.86)} ${f1(start[0])} ${f1(TH*.8)} ${f1(start[0])} ${TH-60}`:`C${rechts} ${f1(anf[1]+30)} ${rechts} ${f1(anf[1]+(TH-anf[1])*.4)} ${rechts} ${f1(TH*.8)}S${f1(start[0])} ${f1(TH*.9)} ${f1(start[0])} ${TH-60}`}${flug}" fill="none" stroke="${N.road}" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>`+seg.map(q=>`<path d="${glatt(q)}" fill="none" stroke="${N.road}" stroke-width="${dick}" stroke-linejoin="round" stroke-linecap="round"/><path d="${glatt(q)}" fill="none" stroke="${N.bg}" stroke-width="${eng?1.3:2}" stroke-dasharray="${eng?'7 7':'14 12'}"/>`).join('')
  +N.kt.map(([i,n,klein])=>{const p=alle[i],q=alle[i+1]||alle[i-1],ob=q[1]>p[1]+4,li=p[0]>SW*(eng?.62:.84),seite=hoch,tx=seite?p[0]+(li?-1:1)*(dick*.5+12):Math.max(12,Math.min(SW-12,p[0]+(li?12:-10))),ty=seite?p[1]+(eng?5:7):p[1]+(ob?-(dick*.5+10):dick*.5+(eng?19:28));return`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${eng?5:8}" fill="#FFD21F" stroke="#2B1B17" stroke-width="3"/>${eng&&klein?'':`<text x="${f1(tx)}" y="${f1(ty)}" text-anchor="${li?'end':'start'}" font-family="Overpass" font-weight="800" font-size="${eng?15:21}" fill="${N.ink}" stroke="${N.land}" stroke-width="${eng?4:6}" stroke-linejoin="round" paint-order="stroke">${n}</text>`}`}).join('');
  // Minikarte im Schild
  const ms=Math.min(74/Math.max(bw,1),44/Math.max(bh,1)),m=$('#mini');m.setAttribute('viewBox','-46 -31 92 62');m.dataset.s=ms;m.dataset.x=mx;m.dataset.y=my;
  m.innerHTML=`<path d="${N.d}" transform="scale(${ms}) translate(${-mx} ${-my})" fill="#2E8F5C"/>`+N.p.map(q=>`<path d="${glatt(q.map(p=>[(p[0]-mx)*ms,(p[1]-my)*ms]))}" fill="none" stroke="#fff" stroke-width="2.200" stroke-linejoin="round"/>`).join('')+`<circle id="md" r="4.500" fill="#FFD21F" stroke="#0B3B22" stroke-width="1.500"/>`;
  const wc=en.dataset.c;let w='M0 121H1000V60';for(let x=1000;x>=0;x-=20)w+=`L${x} ${f1(56+24*Math.sin(x/70)+10*Math.sin(x/23))}`;$('#welle').innerHTML=`<path d="${w}Z" fill="#fff" transform="translate(0 -9)"/><path d="${w}Z" fill="${wc}"/>`;
  // Fundstücke neben ihre Textstelle setzen: Essen auf die Straße, alles andere daneben
  let letzte=0;essen=[];for(const e of $$('#story .fund').sort((a,b)=>a.anker.offsetTop+a.anker.closest('.ch').offsetTop+a.anker.closest('.tx').offsetTop-b.anker.offsetTop-b.anker.closest('.ch').offsetTop-b.anker.closest('.tx').offsetTop)){const k=e.anker.closest('.ch'),b=e.anker.closest('.tx'),y0=b.offsetTop+e.anker.offsetTop,re=k.dataset.seite=='r';
    if(e.classList.contains('essen')){const y=y0+e.anker.offsetHeight*.55+e.dataset.j*(eng?46:78);e.style.top=f1(y)+'px';e.style.left=f1(X(k.offsetTop+y))+'px';essen.push({e,y:SO+k.offsetTop+y-(eng?14:26)})}
    else if(eng){e.style.top=f1(y0-(e.anker.previousElementSibling?112:104))+'px';e.style.left=SW*.6+'px'}
    else{const y=y0+Math.min(170,e.anker.offsetHeight*.5),sx=X(k.offsetTop+y);e.style.top=f1(y)+'px';e.style.left=f1(re?Math.min(SW-88,sx+135):Math.max(88,sx-135))+'px'}}
  marken=$$('#story [data-i]').map(e=>({y:e.getBoundingClientRect().top+scrollY,i:+e.dataset.i,ort:e.dataset.ort,km:e.dataset.km?+e.dataset.km:null,g:e.dataset.g!=null?+e.dataset.g:null,w:e.dataset.w}));
  texte=$$('#story [data-gt]').map(e=>({y:e.getBoundingClientRect().top+scrollY,t:e.dataset.gt}));
  bewegt=-1;ticken();
}
let texte=[],essen=[];
const zw=(a,b,u,f)=>a[f]==null?b[f]:b[f]==null?a[f]:a[f]+(b[f]-a[f])*u;
function anzeige(k,a,b,u,km,i,y){ // liefert [Füllung 0–1, Text, Farbe]
  const g=N.gauge;if(!g)return null;
  if(g.typ=='wasser'){if(!(km>=2000&&km<3200&&k.classList.contains('null')))return null;const l=marken.findLast(m=>m.km<=km&&(m.w||m.km==2000)),li=Math.max(0,12-(km-l.km)*.06);return[li/12,li.toFixed(1).replace('.',',')+' l',l.w=='bore'?'#C99355':'#7FDCFF',li<2.5]}
  if(g.typ=='hoehe'){const h=Math.round(zw(a,b,u,'g')/10)*10;return[h/g.max,h.toLocaleString('de-DE')+' m'+(g.luft?`, Luft ${Math.round(100*Math.exp(-h/7900))} %`:''),'#FFFFFF']}
  if(g.typ=='breite'){const q=Math.min(N.br.length-2,i|0),br=N.br[q]+(N.br[q+1]-N.br[q])*(i-q);return[1-(-br-12)/24,Math.abs(br).toFixed(1).replace('.',',')+'° Süd','#FFD21F']}
  if(g.typ=='gast')return[a.g/g.max,a.g+(a.g==1?' Gastgeber':' Gastgeber'),'#FFD21F'];
  if(g.typ=='espresso')return[Math.min(1,a.g/10),a.g+(a.g==1?' Espresso':' Espressi'),'#8A4B22'];
  if(g.typ=='uhr'){const t=Math.round(zw(a,b,u,'g'));return[(t-325)/847,(t/60|0)+':'+String(t%60).padStart(2,'0')+' Uhr','#FFD21F']}
  if(g.typ=='runde'){const t=zw(a,b,u,'g'),q=Math.min(51,Math.floor(t/1380*51)),h=(720+Math.round(t/5)*5)%1440;return[q/51,`Runde ${q}, ${h/60|0}:${String(h%60).padStart(2,'0')}`,'#FFB238']}
  if(g.typ=='riegel'){const t=texte.findLast(q=>q.y<=y+innerHeight*.8)||texte[0];return[.9,t.t.replace('Clifbars: ',''),'#E8701A']}
}
function ticken(){plan=0;if($('#v-reise').hidden||!pt.length||!marken.length)return;
  const eng=SW<=820,y=scrollY+innerHeight*.46;if(y===bewegt)return;bewegt=y;
  const yr=y-SO,start=kap[0].offsetHeight,ende=kap[kap.length-1].offsetTop,f=$('#fahrer'),da=yr>start+20&&yr<ende-70,k=kap.findLast(k=>k.offsetTop<=yr)||kap[0],kl=k.classList;
  f.style.opacity=da?1:0;hud.classList.toggle('li',(k.dataset.seite||kap[1].dataset.seite)=='l');hud.classList.toggle('an',yr>start-innerHeight*.1&&yr<ende-innerHeight*.2);
  wetter.className=da?['regen','nebel','sturm'].filter(n=>kl.contains(n)).join(' ')+(kl.contains('nacht')?' dunkel':''):'';
  for(const f of essen)f.e.classList.toggle('weg',y>f.y);
  const x=X(yr),w=Math.atan2(X(yr+14)-X(yr-14),28);
  if(da){const z=k.dataset.zeit,nacht=z=='n',tag=nacht?0:Math.min(1,(+z||0)+(yr-k.offsetTop)/k.offsetHeight*.7),lang=.35+2*Math.pow(Math.abs(tag-.5)*2,1.3),r=!ruhig&&kl.contains('schotter')?Math.sin(y/3.1)*2.2+Math.sin(y/7)*1.6:0,wi=!ruhig&&(kl.contains('wind')||kl.contains('sturm'))?Math.sin(y/90)*(eng?5:16):0;
    f.style.transform=`translate3d(${f1(x+wi+r*.4)}px,0,0) rotate(${f1(-w*57.3+r+wi*.5)}deg) scale(${eng?.52:1})`;malen(y/62,eng?Math.min(lang,.8):lang,eng||x>SW/2?1:-1,-.15,nacht)}
  const n=marken.findLastIndex(m=>m.y<=y),a=marken[Math.max(0,n)],b=marken[Math.min(marken.length-1,n+1)],u=n<0||a===b?0:(y-a.y)/(b.y-a.y),km=zw(a,b,u,'km');
  let i=zw(a,b,u,'i');$('#h-ort').textContent=a.ort;const kt=$('#h-km'),fein=km>1990&&km<3210&&N.id=='nullarbor'||N.id=='300';kt.hidden=!!N.ohneKm||km==null;if(km!=null)kt.textContent=(Math.round(km/(fein?1:10))*(fein?1:10)).toLocaleString('de-DE')+' km';
  if(N.gauge?.typ=='runde')i=(zw(a,b,u,'g')/1380*51%1)*(NR.length-1);
  const j=Math.min(NR.length-2,i|0),p=NR[j],q=NR[j+1],M=$('#mini').dataset;$('#md')?.setAttribute('transform',`translate(${f1((p[0]+(q[0]-p[0])*(i-j)-M.x)*M.s)} ${f1((p[1]+(q[1]-p[1])*(i-j)-M.y)*M.s)})`);
  const we=$('#h-w'),z=anzeige(k,a,b,u,km,i,y);we.classList.toggle('an',!!z);if(z){we.firstElementChild.style.cssText=`--f:${Math.max(.02,Math.min(1,z[0]))};--wf:${z[2]}`;we.lastElementChild.textContent=z[1];we.classList.toggle('knapp',!!z[3])}
}
addEventListener('scroll',()=>{plan||=requestAnimationFrame(ticken)},{passive:true});

/* ---------- Ansichten ---------- */
let wo='';
function zeigen(){const h=location.hash.slice(1),R=REISEN.find(t=>t.id==h),v=R?h:h.startsWith('k-')?'nullarbor':'start';
  if(v!=wo){wo=v;const reise=v!='start'&&v!='entwurf';for(const[n,a]of[['start',v=='start'],['reise',reise]])$('#v-'+n).hidden=!a;
    document.body.classList.toggle('innen',v!='start');document.body.style.background=v=='start'?'#04282C':reise?REISEN[(REISEN.findIndex(t=>t.id==v)+1)%REISEN.length].bg:'#FFD21F';document.body.style.color=v=='start'?'#fff':'#1d1400';hud.classList.remove('an');wetter.className='';scrollTo(0,0);
    $('.top').style.color=reise?REISEN.find(t=>t.id==v).ink:v=='start'?'#062A2B':'#1d1400';
    if(reise){story.innerHTML='';kap=[];marken=[];pt=[];story.style.background=REISEN.find(t=>t.id==v).bg;laden(v);return}document.title='Aloha Cycling Blog';v=='start'&&linie()}
  const z=h&&h!=v&&document.getElementById(h);z?z.scrollIntoView():h==v&&scrollTo(0,0)}
addEventListener('hashchange',zeigen);
addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash==location.hash){e.preventDefault();zeigen()}});
let br=0,tm;const neu=()=>wo=='start'?linie():wo!='entwurf'&&bauen();new ResizeObserver(()=>{const w=document.documentElement.clientWidth;if(w!=br){br=w;clearTimeout(tm);tm=setTimeout(neu,120)}}).observe(document.body);
zeigen();document.fonts?.ready.then(neu);
}
