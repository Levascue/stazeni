(function(root){'use strict';
const uzel=typeof module!=='undefined',U=uzel?require('./uspechy.js'):root.Uspechy,St=()=>uzel?require('./stat.js'):root.Stat;
const KLIC='galaxy-at-war/verejny-zebricek/1',ADRESA='https://levascue.github.io/stazeni/zebricek/',F=U.FRAKCE,NEJ=50;
const pole=x=>Array.isArray(x)?x:[],obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},cis=(x,m=1e9)=>Number.isFinite(+x)?Math.max(0,Math.min(m,+x)):0,txt=(x,n)=>String(x??'').slice(0,n);
const OBT={klasicka:'Klasická',hardcore:'Hardcore',velitel:'Velitelé',cesta:'Hypergalaktická Cesta',vyvoleni:'Vyvolený a Otec',dva:'Dva hráči',velitele:'Souboj velitelů'};
const drivejsi=(l,id)=>pole(l).filter(x=>typeof x==='string'&&/^[a-z0-9]{6,20}$/.test(x)&&x!==id).slice(-20);
function sestav(D,VS,id,jm,cas,poradi){
  const s=St(),l=pole(D['gaw-statistiky']),p=U.profil(D,VS,jm,id,cas),pr=s.prehled(l,VS.K),kdo=h=>[txt(h.jm,20),h.fr,txt(h.bal,30),h.z];
  const nej=s.zebricek([...l,...pole(D['gaw-zapasy-velitelu'])],true).slice(0,NEJ).map(z=>({i:txt(z.id+'/'+(z.sim?z.cas:''),30),c:z.cas,s:z.skore,o:z.sim?'velitele':z.ai?z.obt:'dva',k:z.kolo,d:z.duvod,t:z.tur?1:0,j:!z.sim&&(z.ai?z.v===0:z.sit===undefined||z.sit===z.v)?1:0,a:kdo(z.h[z.v]),b:kdo(z.h[1-z.v])}));
  const proti={};for(const z of l){const o=z.ai?z.obt:'dva',m=U.strana(z);if(!OBT[o]||m===null)continue;const x=proti[o]=proti[o]||[0,0];x[0]++;if(z.v===m)x[1]++}
  const jaS=poradi?poradi.findIndex(x=>x.u==='ja'):-1;
  const hv=obj(obj(D['gaw-kampan']).hv),kam=Object.fromEntries(F.map(f=>[f,[pole(obj(VS.kampane)[f]).filter(m=>hv[m]).length,pole(obj(VS.kampane)[f]).length]])),ce=pole(D['gaw-cesty']);
  const roz=Object.fromEntries(U.vyhodnot(D,VS).stav.filter(x=>!x.hotovo&&x.cil>1&&x.kolik).map(x=>[x.id,[Math.round(x.kolik),x.cil]]));
  const drive=drivejsi(obj(D['gaw-zebricek']).drive,id);
  return{...p,...(drive.length?{drive}:{}),nej,proti,kam,ces:[ce.length,ce.filter(z=>z.vyhra).length],velc:VS.V.length,roz,bal:pr.balickyUzivane.slice(0,3).map(b=>[txt(b.klic.split('|')[0],30),b.klic.split('|')[1],b.her,b.vyher]),kar:pr.karty.slice(0,3).map(k=>[txt(VS.K[k.klic].nazev,40),k.her,k.vyher]),...(jaS>=0?{misto:[jaS+1,poradi.length]}:{})};
}
function ocisti(z){
  const p=U.ocisti(z);if(!p)return null;const fr=f=>F.includes(f)||f==='neutralni'?f:null,h=x=>{x=pole(x);return[txt(x[0],20),fr(x[1])||'neutralni',txt(x[2],30),cis(x[3],99)]};
  const drive=drivejsi(z.drive,p.zar);
  return{...p,...(drive.length?{drive}:{}),nej:pole(z.nej).slice(0,NEJ).map(x=>({i:txt(obj(x).i,30),c:cis(x&&x.c,1e14),s:Math.round(cis(x&&x.s,9999)),o:OBT[obj(x).o]?x.o:'klasicka',k:cis(x&&x.k,99),d:obj(x).d==='balicek'||obj(x).d==='vzdani'?x.d:'zetony',t:obj(x).t?1:0,j:obj(x).j?1:0,a:h(obj(x).a),b:h(obj(x).b)})),
    kam:Object.fromEntries(F.map(f=>[f,[cis(pole(obj(z.kam)[f])[0],99),cis(pole(obj(z.kam)[f])[1],99)]])),ces:[cis(pole(z.ces)[0]),cis(pole(z.ces)[1])],velc:cis(z.velc,99),roz:Object.fromEntries(U.S.filter(u=>Array.isArray(obj(z.roz)[u.id])).map(u=>[u.id,[cis(z.roz[u.id][0]),cis(z.roz[u.id][1])||1]])),
    proti:Object.fromEntries(Object.keys(OBT).filter(k=>obj(z.proti)[k]).map(k=>[k,[cis(z.proti[k][0]),cis(z.proti[k][1])]])),bal:pole(z.bal).slice(0,3).map(b=>[txt(pole(b)[0],30),fr(pole(b)[1])||'neutralni',cis(pole(b)[2]),cis(pole(b)[3])]),kar:pole(z.kar).slice(0,3).map(b=>[txt(pole(b)[0],40),cis(pole(b)[1]),cis(pole(b)[2])]),...(Array.isArray(z.misto)?{misto:[cis(z.misto[0],99),cis(z.misto[1],99)]}:{})};
}
function prijmi(S,z,kdo){
  if(!z||z.v!==1)return false;const id=txt(kdo||z.zar,20);if(!/^[a-z0-9]{6,20}$/.test(id))return false;const st=S[id];
  if(z.pryc){const c=cis(z.pryc,1e14);if(!(c>0)||c>Date.now()+2*864e5||st&&(st.cas||0)>=c||!st&&Object.keys(S).length>=200)return false;S[id]={pryc:1,cas:c};return!!st&&!st.pryc} // i když starý záznam ještě nedorazil: jiný server ho může držet a poslat až potom
  const p=ocisti({...z,zar:id});if(!p||p.cas>Date.now()+2*864e5||!st&&Object.keys(S).length>=200||st&&(st.cas||0)>=p.cas)return false;S[id]=p;return true;
}
const partie=p=>p.nej.filter(x=>x.o!=='velitele'&&x.i);
function obsazen(m,v){if(m.jm!==v.jm||v.her<m.her)return false;const l=partie(m),w=new Set(partie(v).map(x=>x.i+x.c)),dno=v.nej.length>=NEJ?v.nej[v.nej.length-1].s:-1;return l.some(x=>w.has(x.i+x.c))&&l.every(x=>w.has(x.i+x.c)||x.s<=dno)}
function hraci(S){
  const l=Object.values(obj(S)).filter(x=>x&&!x.pryc).sort((a,b)=>b.her-a.her||(b.cas||0)-(a.cas||0)||(a.zar<b.zar?-1:1)),o=[];
  for(const p of l)if(!o.some(v=>pole(v.drive).includes(p.zar)||obsazen(p,v)))o.push(p);
  return o.filter(p=>!o.some(v=>v!==p&&pole(v.drive).includes(p.zar)&&!pole(p.drive).includes(v.zar)));
}
const pomer=p=>p.her?p.vyher/p.her:0;
const RADIT={sila:p=>p.sila,vyhry:p=>p.vyher,uspechy:p=>U.body(p.u),doba:p=>p.doba.celkem};
const serad=(l,co='sila')=>[...l].sort((a,b)=>RADIT[co](b)-RADIT[co](a)||b.vyher-a.vyher||(a.zar<b.zar?-1:1));
function frakce(p){
  const l=F.map(f=>({f,her:p.fr[f][0],vyher:p.fr[f][1],doba:p.doba[f],pomer:p.fr[f][0]?p.fr[f][1]/p.fr[f][0]:0,op:(p.fr[f][1]+1)/(p.fr[f][0]+2)}));if(!l.some(x=>x.her))return{l};
  const o=[...l].sort((a,b)=>b.her-a.her||b.doba-a.doba),d=l.some(x=>x.doba)?[...l].sort((a,b)=>b.doba-a.doba||b.her-a.her):o,u=l.filter(x=>x.her>=3).sort((a,b)=>b.op-a.op);
  return{l,oblibena:d[0],neoblibena:d[3],nejhranejsi:o[0],nejmene:o[3],uspesna:u[0]||null,neuspesna:u.length>1?u[u.length-1]:null};
}
function vyhry(l,jen){const m=new Map();for(const p of l)for(const x of p.nej){const k=x.o==='velitele'?p.zar+x.i:x.i+'/'+x.a[0]+'/'+x.a[3]+'/'+x.b[3],st=m.get(k);if(!st||x.j&&!st.j)m.set(k,{...x,zar:p.zar,kdo:p.jm})}return[...m.values()].filter(x=>!jen||x.o!=='velitele'&&x.j).sort((a,b)=>b.s-a.s||a.k-b.k||a.c-b.c).slice(0,NEJ)}
function pripoj(ja,{zmena,stav,servery},S={}){return root.Sit.schranka(KLIC,ja||'div'+Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(36)).join('').slice(0,12),{stav,zprava:(z,kdo)=>{if(prijmi(S,z,kdo))zmena(S)},...(servery?{servery}:{})})}
const A={KLIC,ADRESA,OBT,sestav,ocisti,prijmi,hraci,serad,RADIT,frakce,vyhry,pripoj,pomer};
if(uzel){module.exports=A;return}root.Zebricek=A;
root.ZebricekUI=function(X){
  const{$,app,vr,esc,uloz,nacti,okno,zavri,scena,menu,jmH,FR,znak}=X,KDY=new Set(['gaw-statistiky','gaw-uspechy','gaw-turnaje','gaw-conquesty','gaw-rating','gaw-kampan','gaw-cesty','gaw-sit-jmeno','gaw-posledni','gaw-zebricek']);
  let R=null,bezi=0,cas=null,posl='',S={},na=0,videt=false;
  const smi=()=>root.Sit&&Sit.podporovano()&&!root.BALIK_ONLINE&&(!navigator.webdriver||root.ZEBRICEK),chce=()=>X.nast().zebricek!=='ne',jmeno=()=>nacti('gaw-sit-jmeno',null)||jmH();
  const ja=()=>{let z=nacti('gaw-zebricek',null);if(!z||!/^[a-z0-9]{10,20}$/.test(z.id)){z={id:Array.from(crypto.getRandomValues(new Uint32Array(3)),x=>x.toString(36)).join('').slice(0,16).padEnd(10,'0'),od:Date.now()};uloz('gaw-zebricek',z)}return z.id};
  const zaznam=()=>{const d=X.data();if(!pole(d['gaw-statistiky']).length)return null;d['gaw-zapasy-velitelu']=nacti('gaw-zapasy-velitelu',null);return sestav(d,X.VS,ja(),jmeno(),Date.now(),Turnaj.poradi(nacti('gaw-rating',null)||{}))};
  function odesli(){clearTimeout(cas);cas=null;if(!R||!chce())return;try{const z=zaznam();if(!z)return;const t=JSON.stringify({...z,cas:0});if(t===posl)return;posl=t;prijmi(S,z,z.zar);R.posli(z)}catch(e){console.error(e)}}
  async function zapni(){const c=++bezi;if(R){R.konec();R=null}na=0;posl='';if(!smi()||!chce()&&!videt)return;const id=ja(),stare=nacti('gaw-zebricek-poslano',null);
    const r=await pripoj(id,{zmena:()=>{if(videt&&!(document.activeElement||{}).id?.startsWith('zjm'))kresli()},stav:n=>{na=n;if(videt)stavT()},servery:root.ZEBRICEK&&root.ZEBRICEK.servery},S);if(c!==bezi)return r.konec();R=r;
    if(!chce())return;if(stare&&stare!==id)pryc(stare);uloz('gaw-zebricek-poslano',id,true);odesli()}
  async function pryc(id){delete S[id];const r=await pripoj(id,{zmena(){},servery:root.ZEBRICEK&&root.ZEBRICEK.servery});await r.posli({v:1,pryc:Date.now()});setTimeout(()=>r.konec(),15000)}
  function zmena(k){if(k==='gaw-zebricek'&&R)return void setTimeout(zapni,50);if(!R||!KDY.has(k)||cas!==null)return;cas=setTimeout(odesli,4000)}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)odesli()});addEventListener('online',()=>{if(R)R.probud()});
  function prepni(ano){X.nastav({zebricek:ano?'ano':'ne'});if(!ano&&R){const r=R,id=ja();R=null;bezi++;delete S[id];r.posli({v:1,pryc:Date.now()});setTimeout(()=>r.konec(),4000);posl='';if(videt)setTimeout(()=>{if(videt)zapni()},4500)}else zapni()}
  const web=()=>{if(root.Android&&Android.otevri)Android.otevri(ADRESA);else root.open(ADRESA,'_blank','noopener')};
  const stavT=()=>{const e=$('#zst');if(e)e.textContent=!smi()?'Tahle verze hry se na internet připojit nesmí.':na?'Spojeno, žebříček je živý.':'Čeká se na internet. Jakmile bude, tvůj postup se pošle sám.'};
  function kresli(){
    const l=serad(hraci(S)),id=ja();app.innerHTML=`<div class="nebe"><div class="str uzka zebw"><header><button id="zpet">Zpět</button><h2>Síň slávy</h2></header>${X.sekce('zeb')}
    <p class="uv">Tvůj postup se na web posílá sám, jakmile je zařízení na internetu. Stránku si bez hesla otevře každý, kdo má odkaz.</p><p id="zst" class="pozn" role="status"></p>
    <div class="akce" style="margin:0 0 16px"><button class="hl" id="zweb">Otevřít žebříček na webu</button><button id="zkop">Zkopírovat odkaz</button></div>
    <div class="karton zebn"><label>Jméno v žebříčku<input id="zjm" maxlength="16" value="${esc(jmeno())}"></label><div class="dvo" role="group" aria-label="Posílat postup na web"><button data-ze="ano" class="${chce()?'on':''}" aria-pressed="${chce()}">Posílat</button><button data-ze="ne" class="${chce()?'':'on'}" aria-pressed="${!chce()}">Neposílat</button></div><small>Na webu je vidět jméno, úspěchy, odehraná doba, počty partií, frakce a nejlepší výhry. Nic jiného.</small></div>
    ${l.length?`<h3>Hráči</h3><ol class="zeb">${l.map((p,i)=>{const f=frakce(p);return`<li class="${p.zar===id?'ja':''}"><em>${i+1}.</em>${f.oblibena?znak(f.oblibena.f):'<span class="mini"></span>'}<div><b>${esc(p.jm)}</b><small>${p.vyher} : ${p.her-p.vyher}, ${U.cas(p.doba.celkem)}, úspěchů ${p.u.length}</small></div><strong>${p.sila}</strong></li>`}).join('')}</ol><p class="pozn">Číslo vpravo je síla. Roste s výhrami nad veliteli, nejvíc nad těmi silnějšími.</p>`:''}</div></div>`;
    $('#zpet').onclick=()=>{zavriZ();menu()};$('#sins').onclick=()=>{zavriZ();X.sin()};$('#usp').onclick=()=>{zavriZ();X.usp()};app.onclick=e=>{const b=e.target.closest('[data-ze]');if(b){prepni(b.dataset.ze==='ano');kresli()}};
    $('#zweb').onclick=web;$('#zkop').onclick=async()=>{let ok=false;try{ok=!!(root.Android&&Android.kopiruj&&Android.kopiruj(ADRESA));if(!ok){await navigator.clipboard.writeText(ADRESA);ok=true}}catch(e){}$('#zst').textContent=ok?'Odkaz je zkopírovaný.':ADRESA};
    $('#zjm').onchange=e=>{const v=e.target.value.trim().slice(0,16);if(v){uloz('gaw-sit-jmeno',v);odesli();kresli()}};stavT();
  }
  const zavriZ=()=>{videt=false;app.onclick=null;if(!chce()&&R){R.konec();R=null;bezi++}};
  function otevri(){zavri();scena('hrobky','linear-gradient(#060910b8,#060910e6)');videt=true;kresli();if(!R)zapni()}
  return{zapni,zmena,otevri,odesli,zavri:zavriZ,get S(){return S}};
};
})(typeof self!=='undefined'?self:globalThis);
