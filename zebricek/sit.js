(function(root){'use strict';
const SERVERY=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
const ZNAKY='ABCDEFGHJKMNPQRSTUVWXYZ23456789',DIL=40000,te=new TextEncoder(),td=new TextDecoder();
const kod=()=>[...crypto.getRandomValues(new Uint32Array(6))].map(x=>ZNAKY[x%ZNAKY.length]).join('');
const cisty=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/0/g,'Q').replace(/O/g,'Q').replace(/[1IL]/g,'J').slice(0,6); // znaky, které se pletou, v kódu nejsou
const kodZ=()=>Array.from({length:16},()=>{for(;;){const x=crypto.getRandomValues(new Uint8Array(1))[0];if(x<ZNAKY.length*8)return ZNAKY[x%ZNAKY.length]}}).join(''),cistyZ=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/[0O]/g,'Q').replace(/[1IL]/g,'J').slice(0,16);
const spoj=l=>{const o=new Uint8Array(l.reduce((s,x)=>s+x.length,0));let i=0;for(const x of l){o.set(x,i);i+=x.length}return o};
async function proud(data,S,f){try{const c=new S(f);const w=c.writable.getWriter();w.write(data).catch(()=>0);w.close().catch(()=>0);return new Uint8Array(await new Response(c.readable).arrayBuffer())}catch(e){return null}}
async function zabal(o){const d=te.encode(JSON.stringify(o)),z=root.CompressionStream&&d.length>300?await proud(d,root.CompressionStream,'deflate'):null;return z?spoj([[1],z]):spoj([[0],d])}
async function rozbal(u){const d=u[0]?await proud(u.subarray(1),root.DecompressionStream,'deflate'):u.subarray(1);return JSON.parse(td.decode(d))}
async function klice(k,ucel){
  const z=await crypto.subtle.importKey('raw',te.encode(k),'PBKDF2',false,['deriveBits']),b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('galaxy-at-war/'+ucel),iterations:150000},z,512));
  return{tema:[...b.subarray(0,16)].map(x=>x.toString(16).padStart(2,'0')).join(''),klic:await crypto.subtle.importKey('raw',b.subarray(32,64),'AES-GCM',false,['encrypt','decrypt'])};
}
const delka=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;o.push(b)}while(n);return o},text=s=>{const b=te.encode(s);return spoj([[b.length>>8,b.length&255],b])},paket=(h,...t)=>{const b=spoj(t);return spoj([[h],delka(b.length),b])};
function linka(url,odber,{zprava,stav}){
  let ws=null,zije=true,jede=false,cekani=800,ping=null,strop=null,buf=new Uint8Array(0),slysel=0;
  const spadlo=()=>{clearInterval(ping);clearTimeout(strop);const w=ws;ws=null;if(w){w.onopen=w.onclose=w.onerror=w.onmessage=null;try{w.close()}catch(e){}}if(jede){jede=false;stav()}if(zije){strop=setTimeout(pripoj,cekani*(.7+Math.random()*.6));cekani=Math.min(20000,cekani*1.7)}};
  function pripoj(){
    clearTimeout(strop);if(!zije||ws)return;buf=new Uint8Array(0);try{ws=new WebSocket(url,'mqtt')}catch(e){return spadlo()}
    ws.binaryType='arraybuffer';strop=setTimeout(spadlo,9000);ws.onclose=ws.onerror=spadlo;
    ws.onopen=()=>ws.send(paket(0x10,text('MQTT'),[4,2,0,60],text('g'+Array.from(crypto.getRandomValues(new Uint8Array(10)),x=>x.toString(36)).join('').slice(0,20))));
    ws.onmessage=e=>{slysel=Date.now();buf=spoj([buf,new Uint8Array(e.data)]);for(;;){let n=0,m=1,i=1;for(;;){if(i>=buf.length)return;const b=buf[i++];n+=(b&127)*m;m*=128;if(!(b&128))break;if(i>5)return spadlo()}if(buf.length<i+n)return;const h=buf[0],t=buf.slice(i,i+n);buf=buf.slice(i+n);prijmi(h,t)}};
  }
  function prijmi(h,t){
    const d=h>>4;if(d===2){if(t[1])return spadlo();ws.send(paket(0x82,[0,1],text(odber),[0]))}
    else if(d===9){if(t[2]>2)return spadlo();clearTimeout(strop);jede=true;cekani=800;slysel=Date.now();clearInterval(ping);ping=setInterval(()=>{if(Date.now()-slysel>50000)return spadlo();try{ws.send(new Uint8Array([0xC0,0]))}catch(e){spadlo()}},20000);stav()}
    else if(d===3){const n=t[0]<<8|t[1];zprava(td.decode(t.subarray(2,2+n)),t.subarray(2+n+((h>>1&3)?2:0)),!!(h&1))}
  }
  pripoj();
  return{get jede(){return jede},posli(tema,u,necham){if(!jede)return false;try{ws.send(paket(necham?0x31:0x30,text(tema),u));return true}catch(e){spadlo();return false}},probud(){if(!jede&&zije){cekani=800;if(ws&&ws.readyState===0)return;clearTimeout(strop);if(ws)spadlo();else pripoj()}else if(jede&&Date.now()-slysel>25000)spadlo()},konec(){zije=false;clearTimeout(strop);if(ws&&jede)try{ws.send(new Uint8Array([0xE0,0]))}catch(e){}spadlo();clearTimeout(strop)}};
}
async function pokoj(k,ucel,role,{zprava,stav,servery=api.servery}){
  const{tema,klic}=await klice(cisty(k),ucel),T='gaw1/'+tema+'/',videl=new Map(),casti=new Map();let zije=true,fronta=Promise.resolve(),prisle=Promise.resolve();
  const linky=servery.map(u=>linka(u,T+(role==='h'?'g':'h'),{stav:()=>zije&&stav&&stav(linky.filter(l=>l.jede).length),zprava:(t,u)=>{ // u: 8 bajtů číslo zprávy, 2 pořadí dílu, 2 počet dílů, data
    if(!zije||u.length<13)return;const id=[...u.subarray(0,8)].join(),i=u[8]<<8|u[9],n=u[10]<<8|u[11];if(videl.has(id)||i>=n||n>2000)return;
    const c=casti.get(id)||{l:[],n:0};casti.set(id,c);if(casti.size>40)casti.delete(casti.keys().next().value);if(!c.l[i]){c.l[i]=u.slice(12);c.n++}if(c.n<n)return;
    casti.delete(id);videl.set(id,1);if(videl.size>600)videl.delete(videl.keys().next().value);
    prisle=prisle.then(async()=>{try{const d=spoj(c.l),o=await rozbal(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.subarray(0,12),additionalData:te.encode(role==='h'?'g':'h')},klic,d.subarray(12))));if(zije)zprava(o)}catch(e){/* cizí nebo poškozená zpráva */}})}}));
  const posli=o=>{fronta=fronta.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),d=spoj([iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(role)},klic,await zabal(o)))]),id=crypto.getRandomValues(new Uint8Array(8)),n=Math.ceil(d.length/DIL);
    for(let i=0;i<n;i++){const u=spoj([id,[i>>8,i&255,n>>8,n&255],d.subarray(i*DIL,(i+1)*DIL)]);for(const l of linky)l.posli(T+role,u)}}).catch(e=>console.error(e));return fronta};
  const probud=()=>{if(!root.document||!document.hidden)linky.forEach(l=>l.probud())};if(root.addEventListener){root.addEventListener('online',probud);document.addEventListener('visibilitychange',probud)}
  return{posli,probud,get spojeno(){return linky.filter(l=>l.jede).length},konec(){zije=false;linky.forEach(l=>l.konec());if(root.removeEventListener){root.removeEventListener('online',probud);document.removeEventListener('visibilitychange',probud)}}};
}
async function schranka(tajemstvi,ja,{zprava,stav,servery=api.servery}){
  const{tema,klic}=await klice(tajemstvi,'schranka'),T='gaw2/'+tema+'/',casti=new Map(),videl=new Map();let zije=true,mam=[],fronta=Promise.resolve(),prisle=Promise.resolve();
  const dej=l=>mam.forEach((u,i)=>l.posli(T+ja+'/'+i,u,true));
  const linky=servery.map(u=>{let byl=false;const l=linka(u,T+'#',{stav:()=>{if(!zije)return;const ted=linky.find(x=>x.u===u);if(ted&&ted.l.jede&&!byl)dej(ted.l);byl=!!(ted&&ted.l.jede);stav&&stav(linky.filter(x=>x.l.jede).length)},zprava:(t,u)=>{
    const kdo=t.slice(T.length).split('/')[0];if(!zije||kdo===ja||!/^[a-z0-9]{6,20}$/.test(kdo)||u.length<13)return;const id=[...u.subarray(0,8)].join(),i=u[8]<<8|u[9],n=u[10]<<8|u[11];if(videl.has(id)||i>=n||n>2000)return;
    const c=casti.get(id)||{l:[],n:0};casti.set(id,c);if(casti.size>40)casti.delete(casti.keys().next().value);if(!c.l[i]){c.l[i]=u.slice(12);c.n++}if(c.n<n)return;
    casti.delete(id);videl.set(id,1);if(videl.size>300)videl.delete(videl.keys().next().value);
    prisle=prisle.then(async()=>{try{const d=spoj(c.l),o=await rozbal(new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.subarray(0,12),additionalData:te.encode(kdo)},klic,d.subarray(12))));if(zije)zprava(o,kdo)}catch(e){/* cizí nebo poškozená zpráva */}})}});return{u,l}});
  const posli=o=>{fronta=fronta.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12)),d=spoj([iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(ja)},klic,await zabal(o)))]),id=crypto.getRandomValues(new Uint8Array(8)),n=Math.ceil(d.length/DIL);
    mam=Array.from({length:n},(_,i)=>spoj([id,[i>>8,i&255,n>>8,n&255],d.subarray(i*DIL,(i+1)*DIL)]));for(const x of linky)dej(x.l)}).catch(e=>console.error(e));return fronta};
  const probud=()=>{if(!root.document||!document.hidden)linky.forEach(x=>x.l.probud())};if(root.addEventListener){root.addEventListener('online',probud);document.addEventListener('visibilitychange',probud)}
  async function over(ms=7000){const m=mam;if(!m.length)return null;const id=[...m[0].subarray(0,8)].join(),drzi=servery.map(()=>new Set()),byl=servery.map(()=>false),hot=()=>drzi.every(s=>s.size===m.length);
    const l=servery.map((u,j)=>linka(u,T+ja+'/#',{stav(){byl[j]=true},zprava:(t,u,r)=>{if(r&&u.length>12&&[...u.subarray(0,8)].join()===id)drzi[j].add(u[8]<<8|u[9])}})),t0=Date.now();
    while(!hot()&&Date.now()-t0<ms)await new Promise(r=>setTimeout(r,120));l.forEach(x=>x.konec());return{drzi:drzi.filter(s=>s.size===m.length).length,spojeno:byl.filter(Boolean).length,celkem:servery.length}}
  return{posli,probud,over,get spojeno(){return linky.filter(x=>x.l.jede).length},vymaz(){const n=Math.max(mam.length,4);mam=[];for(const x of linky)for(let i=0;i<n;i++)x.l.posli(T+ja+'/'+i,new Uint8Array(0),true)},
    konec(){zije=false;linky.forEach(x=>x.l.konec());if(root.removeEventListener){root.removeEventListener('online',probud);document.removeEventListener('visibilitychange',probud)}}};
}
const api={SERVERY,schranka,servery:SERVERY,kod,cisty,kodZ,cistyZ,pokoj,zabal,rozbal,podporovano:()=>!!(root.crypto&&crypto.subtle&&root.WebSocket)};
if(typeof module!=='undefined')module.exports=api;else root.Sit=api;
})(typeof self!=='undefined'?self:globalThis);
