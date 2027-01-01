(function(root){'use strict';
const FRAKCE=['imperium','republika','aliance','separatiste'],pole=x=>Array.isArray(x)?x:[],obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
function fakta(G,p,propad=0){
  const f={s:0,vr:0,v:[0,0,0],pv:0,mm:0,l:0,z:0,t3:0,d:propad},kola={};
  for(const z of G.zaznam){const t=z.t,m=/vyhrává výzvu (\S+) \((\d+) : (\d+)\)/.exec(t);
    if(m){const i=/^boj/i.test(m[1])?0:/^s[íi]l/i.test(m[1])?1:2;if(z.p===p){f.v[i]++;f.mm=Math.max(f.mm,+m[2],+m[3]);(kola[z.kolo]=kola[z.kolo]||new Set()).add(i)}else f.pv++}
    else if(/ umírá$/.test(t)){if(z.p===1-p)f.s++}else if(z.p===p){if(/ hraje loď: /.test(t))f.l++;else if(/: zachráněno$/.test(t))f.z++}
    if(t.startsWith(`Vražda: ${G.J(p)} platí`))f.vr++}
  f.t3=Object.values(kola).filter(s=>s.size===3).length;return f;
}
const strana=z=>z.ai?0:z.sit!==undefined?z.sit:null;
function podklady(D,X){
  const l=pole(D['gaw-statistiky']),moje=l.map(z=>({z,p:strana(z)})).filter(x=>x.p!==null).map(({z,p})=>({z,h:z.h[p],o:z.h[1-p],v:z.v===p,f:z.f||null})),V=moje.filter(x=>x.v),start=new Set(X.STARTOVNI.map(b=>b.nazev));
  const ve={};for(const x of moje)if(x.z.ve){const s=ve[x.z.ve]=ve[x.z.ve]||{her:0,v:0,por:0,odv:0};s.her++;if(x.v){s.v++;if(s.por)s.odv=1}else if(x.z.v!==2)s.por++}
  let serie=0,nej=0;for(const x of moje){serie=x.v?serie+1:0;nej=Math.max(nej,serie)}
  const karty=new Set();for(const x of moje)for(const id of Object.keys(obj(x.h.k)))if(X.K[id])karty.add(id);
  const tur=pole(D['gaw-turnaje']),val=pole(D['gaw-conquesty']),ces=pole(D['gaw-cesty']),dd=obj(D['gaw-duo']),doba=sectiDobu(D['gaw-doba']);
  return{l,moje,V,ve,nej,karty,tur,val,ces,dd,doba,start,X,D,hrane:Object.keys(X.K).filter(id=>X.K[id].typ!=='planeta'&&X.K[id].typ!=='atribut'&&!X.K[id].vytvorena).length};
}
const max=(l,f)=>l.reduce((m,x)=>Math.max(m,f(x)||0),0),fr=(P,f)=>P.V.filter(x=>x.h.fr===f).length,porazeni=(P,f)=>P.X.V.filter(v=>!v.dva&&(!f||v.frakce===f)&&P.ve[v.id]&&P.ve[v.id].v).length,vsech=(P,f)=>P.X.V.filter(v=>!v.dva&&(!f||v.frakce===f)).length;
const dva=P=>pole(P.dd.partie).filter(z=>z.v===1),vyh=(P,d)=>obj(P.dd.vyhry)[d]||0; // režim Dva na dva; skryté dvojice se v úspěších nejmenují
const dvo=(P,d)=>P.ces.filter(z=>z.vyhra&&z.duo===d).length+(P.ve[d]?P.ve[d].v:0);
const kam=(P,f)=>{const h=obj(obj(P.D['gaw-kampan']).hv),l=obj(P.X.kampane);return(f?pole(l[f]):FRAKCE.flatMap(f=>pole(l[f]))).map(id=>+h[id]||0)},misi=(P,f)=>kam(P,f).filter(Boolean).length,celych=P=>FRAKCE.filter(f=>kam(P,f).length&&kam(P,f).every(Boolean)).length;
const spolu=(...sk)=>P=>max(P.moje,x=>sk.filter(s=>Object.keys(obj(x.h.k)).some(id=>P.X.K[id]&&s.test(P.X.K[id].nazev))).length);
const S=[
 ['prvni','Začátky',1,'Křest ohněm','Dohraj první partii.',1,P=>P.l.length],
 ['vyhra','Začátky',1,'Chuť vítězství','Vyhraj partii.',1,P=>P.V.length],
 ['stavitel','Začátky',1,'Architekt','Sestav vlastní balíček.',1,P=>pole(P.D['gaw-balicky']).length],
 ['vlastni','Začátky',1,'Moje dílo','Vyhraj s vlastním balíčkem.',1,P=>P.V.filter(x=>x.f&&!P.start.has(x.h.bal)&&!x.z.cq&&!x.z.ce).length],
 ['vyzva','Začátky',1,'Kdo mě vyzval?','Zahraj si s velitelem.',1,P=>P.moje.filter(x=>x.z.ve).length],
 ['dva','Začátky',1,'Jeden stůl, dva generálové','Dohraj partii dvou hráčů u jednoho zařízení.',1,P=>P.l.filter(z=>strana(z)===null).length],
 ['imp10','Frakce',1,'Železná pěst','Vyhraj 10 partií za Impérium.',10,P=>fr(P,'imperium')],
 ['rep10','Frakce',1,'Strážci míru','Vyhraj 10 partií za Republiku.',10,P=>fr(P,'republika')],
 ['ali10','Frakce',1,'Jiskra odboje','Vyhraj 10 partií za Alianci.',10,P=>fr(P,'aliance')],
 ['sep10','Frakce',1,'Válečný stroj','Vyhraj 10 partií za Separatisty.',10,P=>fr(P,'separatiste')],
 ['imp50','Frakce',3,'Ruka Impéria','Vyhraj 50 partií za Impérium.',50,P=>fr(P,'imperium')],
 ['rep50','Frakce',3,'Hrdina Republiky','Vyhraj 50 partií za Republiku.',50,P=>fr(P,'republika')],
 ['ali50','Frakce',3,'Legenda Aliance','Vyhraj 50 partií za Alianci.',50,P=>fr(P,'aliance')],
 ['sep50','Frakce',3,'Hlava Konfederace','Vyhraj 50 partií za Separatisty.',50,P=>fr(P,'separatiste')],
 ['ctyri','Frakce',2,'Čtyři prapory','Vyhraj aspoň jednou za každou frakci.',4,P=>FRAKCE.filter(f=>fr(P,f)).length],
 ['atributy','Frakce',2,'Mnoho tváří','Vyhraj s pěti různými atributy.',5,P=>new Set(P.V.map(x=>x.h.atr).filter(Boolean)).size],
 ['blesk','Bitva',2,'Blesková válka','Vyhraj na žetony nejpozději ve 3. kole.',1,P=>P.V.filter(x=>x.z.kolo<=3&&x.z.duvod==='zetony').length],
 ['dlouha','Bitva',2,'Opotřebovací válka','Vyhraj partii, která trvala aspoň 9 kol.',1,P=>P.V.filter(x=>x.z.kolo>=9).length],
 ['drtiva','Bitva',2,'Žádné slitování','Vyhraj na žetony, když má soupeř nejvýš 2.',1,P=>P.V.filter(x=>x.z.duvod==='zetony'&&x.o.z<=2).length],
 ['nula','Bitva',3,'Ani jeden','Vyhraj na žetony, když soupeř nemá žádný.',1,P=>P.V.filter(x=>x.z.duvod==='zetony'&&x.o.z===0).length],
 ['chlup','Bitva',2,'O vlásek','Vyhraj, když soupeři chybí k vítězství jediný žeton.',1,P=>P.V.filter(x=>x.z.duvod==='zetony'&&x.o.z===14).length],
 ['obrat','Bitva',2,'Nová naděje','Vyhraj partii, ve které ti soupeř utekl o 7 žetonů.',7,P=>max(P.V,x=>x.f&&x.f.d)],
 ['vyhlad','Bitva',2,'Vyhladovění','Vyhraj, protože soupeři došel balíček.',1,P=>P.V.filter(x=>x.z.duvod==='balicek').length],
 ['masakr','Bitva',2,'Rozkaz 66','V jedné partii přijde soupeř o 12 postav smrtí.',12,P=>max(P.moje,x=>x.f&&x.f.s)],
 ['vrazda','Bitva',2,'Smluvní cena','Použij v jedné partii dvakrát Vraždu.',2,P=>max(P.moje,x=>x.f&&x.f.vr)],
 ['uder','Bitva',2,'Plná palebná síla','Vyhraj výzvu s mocí aspoň 30.',30,P=>max(P.moje,x=>x.f&&x.f.mm)],
 ['trojice','Bitva',2,'Na všech frontách','Vyhraj v jednom kole výzvu boje, Síly i vedení.',1,P=>max(P.moje,x=>x.f&&x.f.t3)],
 ['stit','Bitva',3,'Neprůstřelný štít','Vyhraj na žetony a nenech soupeře vyhrát ani jednu výzvu.',1,P=>P.V.filter(x=>x.f&&x.z.duvod==='zetony'&&x.f.pv===0).length],
 ['admiral','Bitva',2,'Admirál','Zahraj v jedné partii 5 lodí.',5,P=>max(P.moje,x=>x.f&&x.f.l)],
 ['zachrana','Bitva',1,'Dneska ne','Zachraň v jedné partii 3 karty před odchodem ze hry.',3,P=>max(P.moje,x=>x.f&&x.f.z)],
 ['boj8','Bitva',1,'Pán boje','Vyhraj v jedné partii 6 výzev boje.',6,P=>max(P.moje,x=>x.f&&x.f.v[0])],
 ['sila8','Bitva',1,'Síla je se mnou','Vyhraj v jedné partii 6 výzev Síly.',6,P=>max(P.moje,x=>x.f&&x.f.v[1])],
 ['ved8','Bitva',1,'Slovo má váhu','Vyhraj v jedné partii 6 výzev vedení.',6,P=>max(P.moje,x=>x.f&&x.f.v[2])],
 ['serie5','Bitva',2,'Na vlně','Vyhraj 5 partií v řadě.',5,P=>P.nej],
 ['serie10','Bitva',3,'Nezastavitelný postup','Vyhraj 10 partií v řadě.',10,P=>P.nej],
 ['pravidlo','Setkání',2,'Pravidlo dvou','Měj během jedné partie ve hře Císaře i Dartha Vadera.',2,spolu(/^Císař$/,/^Darth Vader$/)],
 ['rada','Setkání',2,'Rada Jediů','Měj během jedné partie ve hře Yodu, Mace Windu a Obi-Wana.',3,spolu(/Yoda$/,/^Mace Windu$/,/^Obi-Wan/)],
 ['rodina','Setkání',2,'Zlatá trojice','Měj během jedné partie ve hře Luka, Leiu a Hana.',3,spolu(/Luke/,/^Leia/,/^Han Solo$/)],
 ['triumvirat','Setkání',2,'Tři stíny','Měj během jedné partie ve hře Trayu, Siona a Nihila.',3,spolu(/^Darth Traya$/,/^Darth Sion$/,/^Darth Nihilus$/)],
 ['pani','Setkání',2,'Velení Separatistů','Měj během jedné partie ve hře Dookua, Grievouse a Asajj Ventress.',3,spolu(/Dooku$|Tyranus$/,/Grievous$/,/^Asajj Ventress$/)],
 ['hardcore','Velitelé',2,'Tvrdý oříšek','Poraz počítač na obtížnost Hardcore.',1,P=>P.V.filter(x=>x.z.obt==='hardcore').length],
 ['rovnovaha','Velitelé',3,'Rovnováha','Poraz Vyvoleného a Otce.',1,P=>P.V.filter(x=>x.z.obt==='vyvoleni').length],
 ['mortis','Velitelé',3,'Pán Mortisu','Poraz Vyvoleného a Otce třikrát.',3,P=>P.V.filter(x=>x.z.obt==='vyvoleni').length],
 ['genius','Velitelé',2,'Přelstít génia','Poraz velitele úrovně Génius.',1,P=>P.V.filter(x=>x.z.ve&&x.z.ur===4).length],
 ['odveta','Velitelé',1,'Odveta','Poraz velitele, který předtím porazil tebe.',1,P=>Object.values(P.ve).filter(s=>s.odv).length],
 ['znamy','Velitelé',2,'Staří známí','Sehraj 10 partií se stejným velitelem.',10,P=>max(Object.values(P.ve),s=>s.her)],
 ['vimp','Velitelé',2,'Pád Impéria','Poraz všechny velitele Impéria.',P=>vsech(P,'imperium'),P=>porazeni(P,'imperium')],
 ['vrep','Velitelé',2,'Konec Republiky','Poraz všechny velitele Republiky.',P=>vsech(P,'republika'),P=>porazeni(P,'republika')],
 ['vali','Velitelé',2,'Uhašená jiskra','Poraz všechny velitele Aliance.',P=>vsech(P,'aliance'),P=>porazeni(P,'aliance')],
 ['vsep','Velitelé',2,'Rozebraní droidi','Poraz všechny velitele Separatistů.',P=>vsech(P,'separatiste'),P=>porazeni(P,'separatiste')],
 ['vsichni','Velitelé',3,'Nikdo nezbyl','Poraz všechny velitele galaxie.',P=>vsech(P),P=>porazeni(P)],
 ['sila1200','Velitelé',2,'Jméno, které znají','Dosáhni v žebříčku síly 1200 bodů.',1200,P=>Math.round((obj(P.D['gaw-rating']).ja||{r:1000}).r)],
 ['sila1400','Velitelé',3,'První v galaxii','Dosáhni v žebříčku síly 1400 bodů.',1400,P=>Math.round((obj(P.D['gaw-rating']).ja||{r:1000}).r)],
 ['turnaj','Turnaje',2,'Šampion','Vyhraj turnaj.',1,P=>P.tur.filter(t=>t.vitez==='ja').length],
 ['turnaj5','Turnaje',3,'Pětinásobný šampion','Vyhraj 5 turnajů.',5,P=>P.tur.filter(t=>t.vitez==='ja').length],
 ['turvelky','Turnaje',3,'Velký turnaj','Vyhraj turnaj aspoň o osmi účastnících.',1,P=>P.tur.filter(t=>t.vitez==='ja'&&t.pocet>=8).length],
 ['turjeden','Turnaje',2,'S jedním balíčkem','Vyhraj turnaj, kde má každý jen jeden balíček.',1,P=>P.tur.filter(t=>t.vitez==='ja'&&t.jeden).length],
 ['cq','Conquest',2,'Pán galaxie','Vyhraj válku v Conquestu.',1,P=>P.val.filter(v=>v.v).length],
 ['cqvelka','Conquest',3,'Od Jádra po Vnější okraj','Vyhraj Conquest na největší mapě.',1,P=>P.val.filter(v=>v.v&&v.velikost===P.X.nejvetsi).length],
 ['cqcela','Conquest',3,'Celá, do posledního sektoru','Vyhraj Conquest s cílem ovládnout celou galaxii.',1,P=>P.val.filter(v=>v.v&&v.cil==='galaxie').length],
 ['cqfr','Conquest',3,'Čtyři galaxie','Vyhraj Conquest za každou frakci.',4,P=>new Set(P.val.filter(v=>v.v).map(v=>(v.hraci.find(h=>h.id==='ja')||{}).fr)).size],
 ['kam1','Kampaň',1,'Za dávných časů','Splň první misi kampaně.',1,P=>misi(P)],
 ['kamrep','Kampaň',2,'Za Republiku','Dokonči kampaň Republiky.',P=>kam(P,'republika').length,P=>misi(P,'republika')],
 ['kamsep','Kampaň',2,'Trpělivost temné strany','Dokonči kampaň Separatistů.',P=>kam(P,'separatiste').length,P=>misi(P,'separatiste')],
 ['kamali','Kampaň',2,'Slunce, které neuvidím','Dokonči kampaň Aliance.',P=>kam(P,'aliance').length,P=>misi(P,'aliance')],
 ['kamimp','Kampaň',2,'Jeden z nás','Dokonči kampaň Impéria.',P=>kam(P,'imperium').length,P=>misi(P,'imperium')],
 ['kamvse','Kampaň',3,'Čtyři strany jedné války','Dokonči kampaně všech čtyř frakcí.',4,celych],
 ['kamhv','Kampaň',3,'Hvězdná mapa','Získej v kampaních každou hvězdu.',P=>3*kam(P).length,P=>kam(P).reduce((a,b)=>a+b,0)],
 ['kamkun','Kampaň',3,'Čtyři tisíce let','Dokonči kampaň Exar Kun.',P=>kam(P,'kun').length||26,P=>misi(P,'kun')],
 ['kamvyp','Kampaň',3,'Jedna vteřina ticha','Dokonči kampaň Vypovězená.',P=>kam(P,'vypovezena').length||26,P=>misi(P,'vypovezena')],
 ['kamdlc','Kampaň',3,'Nic mezi hvězdami','Získej v obou kampaních rozšíření každou hvězdu.',P=>3*(kam(P,'kun').length+kam(P,'vypovezena').length)||156,P=>[...kam(P,'kun'),...kam(P,'vypovezena')].reduce((a,b)=>a+b,0)],
 ['sit','Dva hráči',2,'Na dálku','Dohraj partii přes internet.',1,P=>P.l.filter(z=>z.sit!==undefined).length],
 ['sitv','Dva hráči',2,'Přes půl galaxie','Vyhraj partii přes internet.',1,P=>P.V.filter(x=>x.z.sit!==undefined).length],
 ['ce1','Hypergalaktická Cesta',1,'První krok','Dohraj Hypergalaktickou Cestu, ať dopadne jakkoli.',1,P=>P.ces.length],
 ['cepatro','Hypergalaktická Cesta',1,'O patro výš','Poraz na Cestě velitele prvního patra.',1,P=>max(P.ces,z=>z.bossu)],
 ['cetri','Hypergalaktická Cesta',2,'Tři koruny','Poraz během jedné Cesty všechny tři velitele.',3,P=>max(P.ces,z=>z.bossu)],
 ['cekonec','Hypergalaktická Cesta',3,'Dva na jednoho','Poraz skrytou dvojici na konci Cesty.',1,P=>P.ces.filter(z=>z.vyhra).length],
 ['d2prvni','Dva na dva',1,'Záda na záda','Vyhraj partii Dva na dva.',1,P=>dva(P).length],
 ['d2obi','Dva na dva',2,'Rozdělení bratři','Porazte Obi-Wana a Anakina.',1,P=>vyh(P,'obiwan-anakin')],
 ['d2vader','Dva na dva',3,'Mistr padá s učedníkem','Porazte Dartha Vadera a Císaře.',1,P=>vyh(P,'vader-cisar')],
 ['d2han','Dva na dva',2,'Já vím','Porazte Hana a Leiu.',1,P=>vyh(P,'han-leia')],
 ['d2doo','Dva na dva',2,'Sbírka končí','Porazte Dookua a Grievouse.',1,P=>vyh(P,'dooku-grievous')],
 ['d2kun','Dva na dva',3,'Amulety zhasly','Porazte Exara Kuna a Ulica Qel-Dromu.',1,P=>vyh(P,'kun-ulic')],
 ['d2kreia','Dva na dva',3,'Konec lekce','Porazte Vypovězenou a Kreiu.',1,P=>vyh(P,'meetra-kreia')],
 ['d2clovek','Dva na dva',2,'Na tebe je spoleh','Vyhraj Dva na dva s kamarádem po boku.',1,P=>dva(P).filter(z=>!z.sp).length],
 ['d2spoj','Dva na dva',2,'Dobrá společnost','Vyhraj po boku čtyř různých velitelů.',4,P=>new Set(dva(P).map(z=>z.sp).filter(Boolean)).size],
 ['d2deset','Dva na dva',3,'Sehraný tým','Vyhraj deset partií Dva na dva.',10,P=>Math.max(dva(P).length,Object.values(obj(P.dd.vyhry)).reduce((a,b)=>a+b,0))],
 ['cebane','Hypergalaktická Cesta',3,'Pravidlo nikoho','Poraz Dartha Banea a Darth Zannah.',1,P=>dvo(P,'zannah-bane')],
 ['cerevan','Hypergalaktická Cesta',3,'Konec exilu','Poraz Revana a Vypovězenou.',1,P=>dvo(P,'revan-vypovezena')],
 ['cemalgus','Hypergalaktická Cesta',3,'Coruscant stojí dál','Poraz Dartha Malguse a Eleenu Daru.',1,P=>dvo(P,'malgus-eleena')],
 ['cebail','Hypergalaktická Cesta',3,'Umlčený Fulcrum','Poraz Baila Organu a Ahsoku Tano.',1,P=>dvo(P,'bail-ahsoka')],
 ['cectyri','Hypergalaktická Cesta',3,'Čtyři cesty, jeden konec','Dokonči Cestu za Luka, Sidiouse, Vadera i Yodu.',4,P=>new Set(P.ces.filter(z=>z.vyhra).map(z=>z.vel)).size],
 ['cestit','Hypergalaktická Cesta',3,'Ani škrábanec','Dokonči Cestu bez jediné prohrané bitvy.',1,P=>P.ces.filter(z=>z.vyhra&&z.vyher===z.bitev).length],
 ['cenelit','Hypergalaktická Cesta',3,'Beze slitování','Dokonči Cestu, aniž si do začátku vezmeš vlastní kartu.',1,P=>P.ces.filter(z=>z.vyhra&&(z.vybava===0||z.obt==='nelitostna')).length],
 ['cestihla','Hypergalaktická Cesta',3,'Stačí mi málo','Dokonči Cestu s balíčkem o nejvýš 35 kartách.',1,P=>P.ces.filter(z=>z.vyhra&&z.karet<=35).length],
 ['cevylep','Hypergalaktická Cesta',2,'Skleník plný bacty','Vylepši během jedné Cesty karty osmkrát.',8,P=>max(P.ces,z=>z.vylepseni)],
 ['cebitvy','Hypergalaktická Cesta',2,'Poutník','Vyhraj na Cestách dohromady 50 bitev.',50,P=>P.ces.reduce((a,z)=>a+(z.vyher||0),0)],
 ['spolecne','Dva hráči',3,'Bok po boku','Vyhraj Conquest společně s druhým hráčem.',1,P=>P.val.filter(v=>v.v&&v.hraci.some(h=>h.id==='dr'&&h.v)).length],
 ['srovnani','Dva hráči',1,'Kdo z koho','Porovnej své úspěchy s druhým hráčem.',1,P=>Object.keys(obj(P.D['gaw-souperi'])).length],
 ['her25','Věrnost',1,'Dvacet pět bitev','Dohraj 25 partií.',25,P=>P.moje.length],
 ['her100','Věrnost',2,'Veterán','Dohraj 100 partií.',100,P=>P.moje.length],
 ['her500','Věrnost',3,'Celý život ve válce','Dohraj 500 partií.',500,P=>P.moje.length],
 ['karty100','Věrnost',1,'Sběratel','Zahraj 100 různých karet.',100,P=>P.karty.size],
 ['karty300','Věrnost',2,'Znalec','Zahraj 300 různých karet.',300,P=>P.karty.size],
 ['kartyvse','Věrnost',3,'Archivář','Zahraj každou kartu ve hře.',P=>P.hrane,P=>P.karty.size],
 ['cas10','Věrnost',2,'Deset hodin','Stráv ve válce 10 hodin.',10,P=>Math.floor(P.doba.celkem/3600)],
 ['cas50','Věrnost',3,'Padesát hodin','Stráv ve válce 50 hodin.',50,P=>Math.floor(P.doba.celkem/3600)],
].map(([id,sk,st,n,t,cil,kolik])=>({id,sk,st,n,t,cil,kolik}));
const SKUPINY=[...new Set(S.map(u=>u.sk))],BODY=[0,1,2,4];
function vyhodnot(D,X,ted=0){
  const P=podklady(D,X),ma=obj(D['gaw-uspechy']),nove=[],stav=S.map(u=>{const cil=typeof u.cil==='function'?u.cil(P):u.cil,k=u.kolik(P)||0,hot=!!ma[u.id]||k>=cil;if(hot&&!ma[u.id])nove.push(u.id);return{...u,kolik:Math.min(k,cil),cil,hotovo:hot,cas:ma[u.id]||(hot?ted:0)}});
  return{stav,nove,ma:{...ma,...Object.fromEntries(nove.map(id=>[id,ted]))}};
}
function pridejDobu(o,zar,f,s){const d={...obj(o)};d[zar]={...obj(d[zar])};d[zar][f]=Math.round(((+d[zar][f]||0)+s)*10)/10;return d}
function slucDobu(a,b){const o={};for(const z of[...new Set([...Object.keys(obj(a)),...Object.keys(obj(b))])].sort()){const x=obj(obj(a)[z]),y=obj(obj(b)[z]);o[z]={};for(const f of FRAKCE)if(x[f]||y[f])o[z][f]=Math.max(+x[f]||0,+y[f]||0)}return o}
function sectiDobu(o){const r={celkem:0};for(const f of FRAKCE)r[f]=0;for(const d of Object.values(obj(o)))for(const f of FRAKCE){const s=+obj(d)[f]||0;r[f]+=s;r.celkem+=s}return r}
const slucUspechy=(a,b)=>{const o={};for(const k of[...new Set([...Object.keys(obj(a)),...Object.keys(obj(b))])].sort()){const x=+obj(a)[k]||Infinity,y=+obj(b)[k]||Infinity,m=Math.min(x,y);if(m<Infinity)o[k]=m}return o};
const slucSoupere=(a,b)=>{const o={};for(const k of[...new Set([...Object.keys(obj(a)),...Object.keys(obj(b))])].sort()){const x=obj(a)[k],y=obj(b)[k];o[k]=!x?y:!y?x:(x.cas||0)>=(y.cas||0)?x:y}return o};
function profil(D,X,jm,zar,cas){
  const{stav}=vyhodnot(D,X),P=podklady(D,X),f={};for(const k of FRAKCE)f[k]=[P.moje.filter(x=>x.h.fr===k).length,fr(P,k)];
  return{v:1,zar,jm:String(jm).slice(0,16),cas,u:stav.filter(s=>s.hotovo).map(s=>s.id),doba:P.doba,her:P.moje.length,vyher:P.V.length,fr:f,serie:P.nej,vel:porazeni(P),tur:P.tur.filter(t=>t.vitez==='ja').length,val:P.val.filter(v=>v.v).length,sila:Math.round((obj(D['gaw-rating']).ja||{r:1000}).r)};
}
function ocisti(p){
  if(!p||p.v!==1||typeof p.zar!=='string'||!/^[a-z0-9]{6,40}$/.test(p.zar))return null;const n=x=>Number.isFinite(+x)&&+x>0?Math.min(+x,1e9):0,d=obj(p.doba),f=obj(p.fr),zn=new Set(S.map(u=>u.id));
  return{v:1,zar:p.zar,jm:String(p.jm||'Hráč').slice(0,16),cas:Math.min(1e14,+p.cas||0),u:pole(p.u).filter(x=>zn.has(x)),doba:Object.fromEntries(['celkem',...FRAKCE].map(k=>[k,n(d[k])])),fr:Object.fromEntries(FRAKCE.map(k=>[k,[n(pole(f[k])[0]),n(pole(f[k])[1])]])),...Object.fromEntries(['her','vyher','serie','vel','tur','val','sila'].map(k=>[k,n(p[k])]))};
}
const body=l=>S.reduce((s,u)=>s+(l.includes(u.id)?BODY[u.st]:0),0);
const cas=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} h${m?` ${m} min`:''}`:`${m} min`};
const A={S,SKUPINY,BODY,FRAKCE,fakta,strana,vyhodnot,podklady,pridejDobu,slucDobu,sectiDobu,slucUspechy,slucSoupere,profil,ocisti,body,cas};
root.Uspechy=A;if(typeof module!=='undefined')module.exports=A;
})(typeof self!=='undefined'?self:globalThis);
