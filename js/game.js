const LAJU=9; // kecepatan bola: dipakai tembakan, garis bidik, dan CPU
const W=320,H=520,R=20,D=40,RH=34.64,COLS=8,SX=160,SY=480,DEAD=434;
const C=[['#ef4f5f','#a5182a'],['#ffc53d','#b87900'],['#35c28f','#12714f'],['#4a9dff','#1d56ad'],['#b06cf0','#6a2aa8'],['#f2f0e6','#9a9684']];
const $=id=>document.getElementById(id);
const cv=$('game'),ctx=cv.getContext('2d',{alpha:false}),cpuCv=$('cpu'),cctx=cpuCv.getContext('2d',{alpha:false});
const fxOv=$('fxOverlay'),fxCtx=fxOv?fxOv.getContext('2d'):null;
let crossFx=[];
const compact=(a,f)=>{let w=0;for(let i=0;i<a.length;i++)if(f(a[i]))a[w++]=a[i];a.length=w};
let store={best:0,unlocked:1};
try{Object.assign(store,JSON.parse(localStorage.getItem('lpm')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('lpm',JSON.stringify(store))}catch(e){}};
/* cadangan data: kode yang bisa disalin dan dipulihkan di perangkat/alamat lain */
const BK=['best','bestStage','bosses','champ','cupid','done','fx','rogue','stars','unlocked'];
const bkHash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h.toString(36)};
function bkMake(){const o={};BK.forEach(k=>{if(store[k]!==undefined)o[k]=store[k]});const j=JSON.stringify(o);return 'LPM1.'+bkHash(j)+'.'+btoa(unescape(encodeURIComponent(j)))}
function bkRead(c){try{const p=String(c).replace(/\s+/g,'').split('.');if(p[0]!=='LPM1'||p.length!==3)return null;const j=decodeURIComponent(escape(atob(p[2])));if(bkHash(j)!==p[1])return null;const o=JSON.parse(j);if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};BK.forEach(k=>{if(Object.prototype.hasOwnProperty.call(o,k))r[k]=o[k]});['best','bestStage','unlocked'].forEach(k=>{if(k in r&&!Number.isFinite(r[k]))delete r[k]});if(r.unlocked<1)r.unlocked=1;if('stars' in r){const b={};for(const k in Object(r.stars)){const v=r.stars[k];if(+k>=0&&+k<LEVELS.length&&[1,2,3].includes(v))b[+k]=v}r.stars=b}return r}catch(e){return null}}
const rnd=n=>Math.random()*n|0;
/* bintang level dinilai dari waktu main (hitung mundur dan jeda tidak dihitung).
   WAKTU = batas bintang 3 dalam detik (sekitar 3 dtk x jumlah tembakan median bot, minimal 25); bintang 2 = 1,6x batas itu.
   Ubah angka di sini kalau sebuah level terasa terlalu ketat atau longgar. */
const WAKTU=[30,30,35,50,25,25,210,135,95,25,260,50,235,130,95,120,140,150,165,180];
const batasBintang=(l,n)=>n===3?WAKTU[l]:Math.round(WAKTU[l]*1.6/5)*5;
const detik=ms=>Math.floor(ms/1000),jam=d=>Math.floor(d/60)+':'+String(d%60).padStart(2,'0');
const bintangUntuk=(l,d)=>d<=batasBintang(l,3)?3:d<=batasBintang(l,2)?2:1;
const teksBintang=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const htmlBintang=n=>[1,2,3].map(i=>`<i class="${i<=n?'on':''}">★</i>`).join('');
/* hadiah bintang di layar menang: muncul satu per satu (jeda 0,45 dtk) dengan nada naik */
const hadiahBintang=n=>`<div class="hadiah" role="img" aria-label="${n} dari 3 bintang">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}" style="--d:${(.25+(i-1)*.45).toFixed(2)}s">★</i>`).join('')}</div>${n===3?'<p class="sempurna">SEMPURNA!</p>':''}`;
function bunyiBintang(){const el=document.querySelector('.hadiah');if(!el)return;const n=el.querySelectorAll('.on').length,hidup=()=>el.isConnected&&state==='over';
 for(let i=0;i<n;i++)setTimeout(()=>{if(hidup())tone([784,988,1319][i],.22,'square',.07,0,[1047,1319,1760][i])},CALM?i*120:550+i*450);
 if(n===3)setTimeout(()=>{if(hidup())[1047,1319,1568,2093].forEach((f,i)=>tone(f,.14,'triangle',.08,i*.07))},CALM?400:1800)}

/* ---------- level: angka = warna, titik = kosong ---------- */
const LEVELS=[
 ['00112233','0011223','22330011','.......'],
 ['30313031','.0.1.0.','..0110..','..111..'],
 ['00044400','1122211','00111004','.2.3.2.','..3..3..'],
 ['01230123','0123012','12301230','.30.12.'],
 ['4......4','44...44','.404404.','.20002.','..2222..','...11..'],
 ['55255455','0.2.4.1','0.2.4.11','0.2.4.1','03.2.4.1','33...44'],
 ['12345012','3450123','50123450','2345012','..4..5..','..0..1.'],
 ['00550055','1122334','44332211','5050505','.234432.','..1..1.','...55...'],
 ['00112233','4455001','22334455','0011223','44550011','..2233.'],
 ['..1111..','.12221.','12333321','.12221.','..1111..','...44..'],
 ['03030303','1414141','25252525','0303030','14141414','2525252','..0..0..'],
 ['55455355','4.0.0.3','4.1.1.3.','2.0.0.1','2.3.3.1.','..3.3..'],
 ['01234012','3401234','12340123','4012340','23401234','0123401','.4.3.2.1'],
 ['10101010','0505050','41414141','4343434','23232323','5252525','..1..1..','..5.5..'],
 ['00112233','4455445','10325410','5432105','00221144','3355335','.1.2.3.4','..5.0.5'],
 ['55012355','0123450','43210432','5432105','00551144','2233442','.0.1.2.3','..4.5.0'],
 ['00112233','4455001','12345012','3450123','50123450','2345012','.012345.','..0.2.4'],
 ['50505050','1234123','43214321','0505050','11223344','5500112','.3.4.5.0','..1.2.3'],
 ['01234501','2345012','45012345','0123450','23450123','4501234','01234501','.2.3.4.'],
 ['55443322','1100554','33221100','5432105','01234501','5432105','22334455','.0.1.2.3']
];

/* ---------- karakter & skill ---------- */
const CHARS=[
 {n:'Cika',k:'Ninja daun',s:'Kuncir Goyang',d:'Pelontar lawan bergoyang dan garis bidiknya hilang selama 3 detik.'},
 {n:'Momo',k:'Penyihir persik',s:'Hujan Lumpur',d:'Menempelkan 6 bola acak ke papan lawan.'},
 {n:'Tupi',k:'Pemanah',s:'Batu Kenari',d:'Melempar 3 batu. Batu pecah jika ada letupan di sebelahnya, atau ikut rontok.'},
 {n:'Oyen',k:'Pendekar',s:'Tebasan Langit',d:'Pedang suci menebas langit-langit lawan: turun 3/4 baris (batas turun 4,5 baris), lalu skill ini butuh jeda 3 detik.'},
 {n:'Wira',k:'Cendekia',s:'Tatapan Beku',d:'Lawan tidak bisa menembak selama 4 detik.'},
 {n:'Lili',k:'Idola bintang',s:'Kilau Silau',d:'Warna bola di papan lawan tersamar selama 6 detik.'}
];
// bos turnamen: satu per tingkat kesulitan (Santai, Sedang, Jago)
CHARS.push({n:'Yuki',k:'Bos · Ratu salju',s:'Badai Salju',d:'Membekukan lawan 3 detik dan menempelkan 3 bola.'},
 {n:'Raka',k:'Bos · Jenderal api',s:'Gempuran Api',d:'Menurunkan langit-langit lawan dan menempelkan 3 bola.'},
 {n:'Noir',k:'Bos · Raja bayangan',s:'Gerhana',d:'Menyamarkan warna 6 detik dan menggoyang pelontar 5 detik.'});
CHARS.push({n:'Kuro',k:'Hadiah · Kura-kura penjaga',s:'Cangkang Kokoh',d:'Menghapus baris terbawah papanmu sendiri dan menahan lawan 1,5 detik.'},
 {n:'Dara',k:'Hadiah · Penari kembang api',s:'Kembang Api Raya',d:'Menjatuhkan 5 batu dari atas ke papan lawan dan menggoyang pelontarnya 2 detik.'},
 {n:'Ratri',k:'Hadiah · Ratu pasar malam',s:'Komidi Putar',d:'Menahan lawan 2 detik, menyamarkan warna 4 detik, dan menurunkan langit-langit satu baris.'});
CHARS.push({n:'Simba',k:'Kucing anggora gendut',s:'Cakar Pencuri',d:'Mencakar 3 bola terbawah di papanmu, lalu melemparnya ke papan lawan.'});
CHARS.push({n:'Cupid',k:'Hadiah · Pemanah asmara',s:'Panah Asmara',d:'Selama 3 detik, lawan menembak otomatis ke arah acak dan tidak bisa membidik.'});
CHARS.push({n:'Sirna',k:'Penjubah bermata laser',s:'Laser Hampa',d:'Laser menghanguskan baris teratas papanmu sendiri, lalu mengacak warna kombinasi bola terbesar di papan lawan sambil meneror layarnya.'});
CHARS.push({n:'Medusa',k:'Hadiah · Ratu ular',s:'Tatapan Batu',d:'Tatapan mata Medusa mengubah 4 bola berwarna di papan lawan menjadi batu.'});
const CUPID_SKOR=5000,LOVE=3000,AUTO_JEDA=250;
// karakter hadiah: id -> level yang harus ditamatkan
const REWARD={9:5,10:10,11:15,15:20},REWARD_AT=Object.values(REWARD);
const BASE=6,doneN=()=>Math.max(store.done||0,(store.unlocked||1)-1),open_=i=>i<BASE||i===12||i===14||(i===13?!!store.cupid:REWARD[i]?doneN()>=REWARD[i]:(store.bosses||[]).includes(i));
let myChar=0,cpuChar=1,tour=null,clock=0;
const SRCK=id=>id===9?['frozen']:id===10?['wobble']:id===11?['frozen','dark']:id===8?['dark','wobble']:id===6?['frozen']:id===0?['wobble']:id===4?['frozen']:id===5?['dark']:id===13?['love']:[];
/* Cakar Pencuri (ms): lama luncuran, selang antarbola, dan jeda tembak selama bola meluncur */
const FLY=800,GAP=110,WAIT=500,LOCK=WAIT+2*GAP+560;
/* gempa kecil: skill yang menempelkan bola mengguncang bola-bola di sekitar titik kena */
let QS=0;const qpow=id=>({1:7,2:9,6:6,7:7,10:9,12:10})[id]||0;
function quake(b,x,y,id,delay=0){if(CALM||!qpow(id))return;(b.qk=b.qk||[]).push({x,y,t:-delay,id,f:0,dur:id===12?700:520,amp:qpow(id),rad:id===12?170:140});if(b.qk.length>9)b.qk.shift()}
function quakeFx(b,q){const rr=Math.random,big=q.id===12,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
 add({k:'ring',x:q.x,y:q.y,life:420,r:big?120:90,c:'#d9a066'});add({k:'ring',x:q.x,y:q.y,life:640,r:big?190:140,c:'#fff4dc'});
 for(let i=0;i<(big?12:8);i++){const a=rr()*6.283,v=1+rr()*3;add({k:'chunk',x:q.x,y:q.y,vx:Math.cos(a)*v,vy:-2-rr()*3,life:700,r:4+rr()*5,c:q.id===2?(i%3?'#9aa0b5':'#5d6278'):(i%3?'#c9a24b':'#7d611f'),rot:rr()*6,spin:(rr()-.5)*.03})}
 for(let i=0;i<6;i++){const a=rr()*6.283;add({k:'smoke',x:q.x+Math.cos(a)*R,y:q.y+Math.sin(a)*R,vx:Math.cos(a)*1.4,vy:Math.sin(a)-.3,life:700,r:6+Math.random()*6})}
 if(b===me)tone(big?70:90,.18,'sine',.09)}
/* sisi pengirim: papan lawan yang kita lihat belum berisi bola kiriman, jadi gempa diperkirakan di dekat sisi tempat bola mendarat */
function skillQuake(b,id){if(CALM||!qpow(id))return;const cs=[];each(b,(v,r,c)=>cs.push(pos(b,r,c)));if(!cs.length)return;
 const top=id===1||id===10||id===12;cs.sort((a,z)=>top?a.y-z.y:z.y-a.y);const pool=cs.slice(0,12),n=id===12?3:id===10?5:3;
 for(let i=0;i<n;i++){const p=pool[rnd(pool.length)];quake(b,p.x,p.y,id,(id===12?WAIT:560)+i*(id===12?GAP:110))}}
/* langit-langit tidak bisa diturunkan skill lebih dari SKY_MAX (cegah turun terus-menerus); mengembalikan jarak yang benar-benar turun */
const SKY_MAX=RH*4.5;
function dropRow(b,amt=RH){const a=Math.max(0,Math.min(amt,SKY_MAX-b.drop));b.lastDrop=a;if(!a)return 0;b.drop+=a;if(!CALM)b.dshift-=a;return a}
/* Tatapan Batu (Medusa): mengubah hingga 4 bola berwarna di papan lawan menjadi batu dengan animasi transformasi */
function petrify(foe,n=4){
 const cells=[];each(foe,(v,r,c)=>{if(v<6)cells.push([r,c,v])});
 if(!cells.length)return;
 // acak urutan
 for(let i=cells.length-1;i>0;i--){const j=rnd(i+1);[cells[i],cells[j]]=[cells[j],cells[i]]}
 const targets=cells.slice(0,n);
 targets.forEach(([r,c,oldColor],i)=>{
  foe.g[r][c]=6;
  if(!CALM){
   const p=pos(foe,r,c);
   foe.fx.push({k:'petrify',x:p.x,y:p.y,vx:0,vy:0,c:oldColor,r:R,t:-i*120,life:950});
  }
 });
 if(!CALM&&foe===me){
  tone(85,.45,'sawtooth',.08,0,42);
  tone(620,.32,'triangle',.06,.12,310);
 }
}
function foeFx(id,foe,user,cols){QS=id;try{foeFx0(id,foe,user,cols)}finally{QS=0}}
function foeFx0(id,foe,user,cols){
 if(id===15){petrify(foe,4)}
 else if(id===12){const c=cols||(user?stealBalls(user,3):[]);if(c.length){addGarbage(foe,c.length,c,true,WAIT);if(!CALM)foe.lock=LOCK}}
 else if(id===13)foe.love=LOVE;else if(id===14){if(user)laserTop(user);scrambleBest(foe);foe.terror=TER;if(!CALM&&foe===me){tone(55,.9,'sawtooth',.09);tone(58,.9,'sine',.09,.05)}}
 else if(id===9){if(user)clearBottom(user);foe.frozen=1500}else if(id===10){addGarbage(foe,5,6,true);foe.wobble=2000}else if(id===11){foe.frozen=2000;foe.dark=4000;dropRow(foe)}else if(id===6){foe.frozen=3000;addGarbage(foe,3)}else if(id===7){dropRow(foe);addGarbage(foe,3)}
 else if(id===8){foe.dark=6000;foe.wobble=5000}else if(id===0)foe.wobble=3000;else if(id===1)addGarbage(foe,6,undefined,true);else if(id===2)addGarbage(foe,3,6);
 else if(id===3){if(dropRow(foe,RH*.75)<RH*.25)addGarbage(foe,2)}else if(id===4)foe.frozen=4000;else foe.dark=6000;
 for(const k of SRCK(id))(foe.src=foe.src||{})[k]=id}
/* lama efek tiap skill (ms). Selama masih berlangsung, bar skill pemakainya tidak terisi */
const durasiSkill=id=>({0:3000,3:3000,4:4000,5:6000,6:3000,8:6000,9:1500,10:2000,11:4000,12:LOCK,13:LOVE,14:1800,15:1600})[id]||0;
function useSkill(user,foe){if(user.dead||user.meter<100||user.frozen>0)return false;user.meter=0;const id=user.ch;user.jeda=durasiSkill(id);if(id===14&&!CALM)user.pow=POW;
 if(NET){if(user!==me)return false;let cols;if(id===9)clearBottom(me);if(id===12)cols=stealBalls(me,3);if(id===14)laserTop(me);const T=NET.bd[netNext()]||ai;netSend({t:'sk',id,cols,to:T.slot});
  for(const k of SRCK(id))(T.src=T.src||{})[k]=id;
  T.flash=500;T.hurtT=Math.max(T.hurtT||0,2000);skillFx(T,id,me);skillQuake(T,id);cutin={t:1600,id,mine:true};me.skFx={id,mine:true,t:0,dur:1900};me.aura=3000;me.atkT=2200;[330,247,494,740].forEach((f,i)=>tone(f,.14,'sawtooth',.05,i*.07));
  netSnap();hud();return true}
 foeFx(id,foe,user);
 foe.flash=500;foe.hurtT=Math.max(foe.hurtT||0,2000);skillFx(foe,id,user);cutin={t:1600,id,mine:user===me};me.skFx={id,mine:user===me,t:0,dur:1900};if(user!==me&&!CALM)me.shake=Math.max(me.shake||0,260);user.aura=3000;user.atkT=2200;[330,247,494,740].forEach((f,i)=>tone(f,.14,'sawtooth',.05,i*.07));
 foe.chkT=Math.max(foe.chkT||0,720);hud();return true}

/* ---------- papan ---------- */
function makeBoard(){return{waktu:0,g:[],parity:0,drop:0,shots:0,shot:null,cur:0,next:0,falls:[],pops:[],colors:4,ch:0,meter:0,frozen:0,dark:0,wobble:0,flash:0,full:0,fx:[],qk:[],kick:0,ang:0,aura:0,atkT:0,hurtT:0,shotT:0,joyT:0,glare:0,fz:0,pend:{},lock:0,love:0,jeda:0,auto:0,hit:null,dshift:0,last:null,lastC:0,stack:0,stVis:0,stPop:0,stGone:0,stGoneN:0,stGoneAt:0}}
const short=(b,r)=>(r+b.parity)&1;
const len=(b,r)=>COLS-short(b,r);
const pos=(b,r,c)=>({x:R+c*D+(short(b,r)?R:0),y:b.drop+R+r*RH});
const get=(b,r,c)=>{if(r<0||c<0||c>=len(b,r)||!b.g[r])return null;const v=b.g[r][c];return v===undefined?null:v};
function set(b,r,c,v){while(b.g.length<=r)b.g.push(Array(len(b,b.g.length)).fill(null));b.g[r][c]=v}
function neigh(b,r,c){const s=short(b,r),a=s?c:c-1;return[[r,c-1],[r,c+1],[r-1,a],[r-1,a+1],[r+1,a],[r+1,a+1]].filter(([y,x])=>y>=0&&x>=0&&x<len(b,y))}
function each(b,f){b.g.forEach((row,r)=>row.forEach((v,c)=>{if(v!==null)f(v,r,c)}))}
function group(b,r,c,color){const seen=new Set([r+','+c]),out=[[r,c]];
 for(let i=0;i<out.length;i++)for(const[y,x]of neigh(b,...out[i])){const k=y+','+x;if(!seen.has(k)&&get(b,y,x)===color){seen.add(k);out.push([y,x])}}return out}
function floating(b){const seen=new Set(),q=[];
 for(let c=0;c<len(b,0);c++)if(get(b,0,c)!==null){seen.add('0,'+c);q.push([0,c])}
 for(let i=0;i<q.length;i++)for(const[y,x]of neigh(b,...q[i])){const k=y+','+x;if(!seen.has(k)&&get(b,y,x)!==null){seen.add(k);q.push([y,x])}}
 const out=[];each(b,(v,r,c)=>{if(!seen.has(r+','+c))out.push([r,c])});return out}
function pick(b){const s=new Set();each(b,v=>{if(v<6)s.add(v)});const a=[...s];
 if(b===me&&run&&rp('elang')&&Math.random()<.4*rp('elang'))for(let r=b.g.length-1;r>=0;r--){const f=b.g[r].filter(v=>v!==null&&v<6);if(f.length)return f[rnd(f.length)]}
 return a.length?a[rnd(a.length)]:rnd(b.colors)}
function reload(b){const s=new Set();each(b,v=>s.add(v));
 b.cur=(!s.size||s.has(b.next))?b.next:pick(b);b.next=pick(b)}
function hasBonus(b){let h=false;each(b,v=>{if(v===7)h=true});return h}
function countBomb(b){let n=0;each(b,v=>{if(v===8)n++});return n}
/* bola bom: maksimal 2 di papan; muncul dari papan awal, baris baru, dan bola kiriman */
function bombIn(b,rows,p){if(Math.random()>=p||countBomb(b)>=2)return;const cells=[];rows.forEach(r=>{if(b.g[r])b.g[r].forEach((v,c)=>{if(v!==null&&v<6)cells.push([r,c])})});if(!cells.length)return;const[r,c]=cells[rnd(cells.length)];b.g[r][c]=8}
function boomFx(b,x,y){if(CALM)return;const add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
 add({k:'flash',x,y,life:260,r:78});add({k:'ring',x,y,life:420,r:96,c:'#ffd166'});add({k:'ring',x,y,life:560,r:132,c:'#ff7a2e'});
 for(let i=0;i<34;i++){const q=Math.random()*6.283,v=2+Math.random()*8;add({k:'spark',x,y,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:300+Math.random()*400,c:i%3?'#ff9a2e':i%2?'#ffe27a':'#fff4dc'})}
 for(let i=0;i<12;i++)add({k:'smoke',x:x+(Math.random()-.5)*30,y:y+(Math.random()-.5)*30,vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*3-.6,life:700,r:8+Math.random()*10});
 for(let i=0;i<6;i++)add({k:'chunk',x,y,vx:(Math.random()-.5)*10,vy:-2-Math.random()*6,life:800,r:5+Math.random()*4,c:'#3a3f5c',rot:Math.random()*6,spin:.02});
 b.shake=Math.max(b.shake||0,420);b.hit={x,y,t:0}}
function boomSnd(){if(!ac||efekMati)return;try{bnoise(.55,.22,ac.currentTime,120);tone(110,.45,'sawtooth',.12,0,32);tone(60,.5,'sine',.16,0,28);tone(1400,.1,'square',.04,0,200)}catch(e){}}
function bonusIn(b,rows,p){if(Math.random()>=p||hasBonus(b))return;const cells=[];rows.forEach(r=>{if(b.g[r])b.g[r].forEach((v,c)=>{if(v!==null&&v<6)cells.push([r,c])})});if(!cells.length)return;const[r,c]=cells[rnd(cells.length)];b.g[r][c]=7}
function randomRows(b,n){b.g=[];b.pend={};for(let r=0;r<n;r++)for(let c=0;c<len(b,r);c++){
 let v=rnd(b.colors);if(c&&Math.random()<.4)v=b.g[r][c-1];set(b,r,c,v)}}

/* ---------- fisika tembakan ---------- */
function fire(b,ang){if(b.shot||b.frozen>0||b.lock>0)return false;if(b.love>0)ang=(Math.random()*2-1)*1.35;b.shot={x:SX,y:SY,vx:Math.sin(ang)*LAJU,vy:-Math.cos(ang)*LAJU,c:b.cur};b.shotT=220;muzzle(b,ang);return true}
function hits(b,x,y){if(y-R<=b.drop)return true;let h=false;each(b,(v,r,c)=>{if(!h){const p=pos(b,r,c);if((p.x-x)**2+(p.y-y)**2<(D*.84)**2)h=true}});return h}
function advance(b,s){s.x+=s.vx;s.y+=s.vy;
 if(s.x<R){s.x=2*R-s.x;s.vx*=-1;return'wall'}if(s.x>W-R){s.x=2*(W-R)-s.x;s.vx*=-1;return'wall'}}
function cellFor(b,x,y){let best=null,bd=1e9;
 for(let r=0;r<=b.g.length+1;r++)for(let c=0;c<len(b,r);c++){if(get(b,r,c)!==null)continue;
  if(r>0&&!neigh(b,r,c).some(([a,d])=>get(b,a,d)!==null))continue;
  const p=pos(b,r,c),d=(p.x-x)**2+(p.y-y)**2;if(d<bd){bd=d;best=[r,c]}}return best}
function land(b){const s=b.shot;b.shot=null;const[r,c]=cellFor(b,s.x,s.y);set(b,r,c,s.c);b.last=pos(b,r,c);b.lastC=s.c;
 let popped=0,dropped=0;const g=group(b,r,c,s.c),bon=neigh(b,r,c).filter(([y,x])=>get(b,y,x)===7),bm=neigh(b,r,c).filter(([y,x])=>get(b,y,x)===8);
 if(bm.length){b.bombHit=true;const rm=new Map(),qq=bm.slice(),seen=new Set(),add=(y,x)=>{const k=y+','+x;if(!rm.has(k)&&get(b,y,x)!==null)rm.set(k,[y,x,b.g[y][x]])};
  add(r,c);if(g.length>=3)for(const[y,x]of g)add(y,x);
  while(qq.length){const[y,x]=qq.pop(),k=y+','+x;if(seen.has(k))continue;seen.add(k);add(y,x);boomFx(b,pos(b,y,x).x,pos(b,y,x).y);
   for(const[p,q]of neigh(b,y,x)){add(p,q);if(get(b,p,q)===8)qq.push([p,q])}}
  for(const[y,x,v]of rm.values()){b.pops.push({...pos(b,y,x),c:v===8?1:v>=6?5:v,t:0});b.g[y][x]=null;if(v!==6)popped++}
  for(const[y,x]of floating(b)){const p=pos(b,y,x);b.falls.push({x:p.x,y:p.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null;dropped++}}
 else if(bon.length&&s.c<6){b.bonusHit=true;const col=s.c,all=[];each(b,(v,y,x)=>{if(v===col||(v===7&&bon.some(([p,q])=>p===y&&q===x)))all.push([y,x,v])});
  for(const[y,x,v]of all){b.pops.push({...pos(b,y,x),c:v>=6?5:v,t:0});b.g[y][x]=null;popped++}
  for(const[y,x]of floating(b)){const p=pos(b,y,x);b.falls.push({x:p.x,y:p.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null;dropped++}}
 else if(g.length>=3){for(const[y,x]of g)for(const[p,q]of neigh(b,y,x))if(get(b,p,q)===6){b.pops.push({...pos(b,p,q),c:5,t:0});b.g[p][q]=null}
  for(const[y,x]of g){b.pops.push({...pos(b,y,x),c:b.g[y][x],t:0});b.g[y][x]=null;popped++}
  for(const[y,x]of floating(b)){const p=pos(b,y,x);b.falls.push({x:p.x,y:p.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null;dropped++}}
 while(b.g.length&&b.g[b.g.length-1].every(v=>v===null))b.g.pop();
 return{popped,dropped}}
/* bola kiriman yang masih dalam animasi terbang belum dihitung; cek ulang dilakukan lateCheck() setelah mendarat */
const overflow=b=>{let o=false;each(b,(v,r,c)=>{const q=b.pend[r+','+c];if(q&&q.t<q.dur)return;if(pos(b,r,c).y+R>DEAD+4)o=true});return o};
const empty=b=>!b.g.some(r=>r.some(v=>v!==null&&v!==6&&v!==7&&v!==8));
/* aturan duel / multiplayer: papan bersih TIDAK menang; papan diisi baris baru, menang hanya dengan membuat papan lawan penuh */
function refillBoard(b,isMe){randomRows(b,3);b.shot=null;if(!CALM)b.dshift=-RH;b.flash=300;if(isMe){say('Papan bersih!  Baris baru masuk');[523,659,784].forEach((f,i)=>tone(f,.1,'triangle',.07,i*.06))}}
const bonusMsg=b=>b.bonusNew?(b.bonusNew==='bom'?(b.bonusNew=false,'  Ada bola bom!'):(b.bonusNew=false,'  Ada bola bonus!')):'';
/* kiriman biasa (bukan batu / warna curian) berpeluang membawa 1 bola bonus: peluang makin besar untuk kiriman besar, supaya ada momen balas dendam */
function addGarbage(b,n,color,top,wait=0){let i=0;const bi=(color===undefined&&n>0&&!hasBonus(b)&&Math.random()<Math.min(.3,.04+n*.035))?rnd(n):-1;let bb=(color===undefined&&n>0&&countBomb(b)<2&&Math.random()<Math.min(.28,.05+n*.03))?rnd(n):-1;if(bb===bi)bb=-1;let k0=0;while(n-->0){const free=[];
 for(let r=0;r<=b.g.length;r++)for(let c=0;c<len(b,r);c++)if(get(b,r,c)===null&&(r===0||neigh(b,r,c).some(([a,d])=>get(b,a,d)!==null)))free.push([r,c]);
 if(!free.length)return;const[r,c]=free[rnd(free.length)];set(b,r,c,i===bi?7:i===bb?8:Array.isArray(color)?color[i]:color??rnd(b.colors));if(i===bi||i===bb)b.bonusNew=i===bb?'bom':true;if(!CALM)b.pend[r+','+c]={t:-wait-i*110,dur:560,top,q:QS};i++}}
/* Cakar Pencuri: cakar bola paling bawah milik pemilik papan; mengembalikan daftar warnanya untuk dilempar ke lawan */
function stealBalls(b,n){const cells=[];each(b,(v,r,c)=>{if(v<6)cells.push([r,c,v,Math.random()])});
 cells.sort((a,z)=>z[0]-a[0]||a[3]-z[3]);const take=cells.slice(0,n),cols=[];let sx=0,sy=0;
 take.forEach(([r,c,v],i)=>{const p=pos(b,r,c);b.pops.push({...p,c:v,t:0});b.g[r][c]=null;cols.push(v);quake(b,p.x,p.y,12,i*GAP);sx+=p.x;sy+=p.y;
  if(!CALM)b.fx.push({k:'fball',x:p.x,y:p.y,x0:p.x,y0:p.y,vx:0,vy:0,t:0,life:FLY+i*GAP,c:v})});
 if(!CALM&&take.length)b.lock=LOCK;
 for(const[y,x]of floating(b)){const p=pos(b,y,x);b.falls.push({x:p.x,y:p.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null}
 while(b.g.length&&b.g[b.g.length-1].every(v=>v===null))b.g.pop();
 if(!CALM&&take.length){const cx=sx/take.length,cy=sy/take.length,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
  add({k:'claw',x:cx+14,y:cy,life:560,r:84,rot:-.5,c:'#ffb347'});add({k:'claw',x:cx-14,y:cy+6,life:560,r:76,rot:.55,c:'#ff9a2e',t:-130});
  for(let i=0;i<16;i++){const q=Math.random()*6.283,v=2+Math.random()*4;add({k:'spark',x:cx,y:cy,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:300+Math.random()*250,c:i%2?'#ffb347':'#fff4dc'})}}
 return cols}
function clawStrike(b){const rr=Math.random,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
 add({k:'claw',x:W*.68,y:b.drop+80,life:600,r:78,rot:-.55,c:'#ffb347'});add({k:'claw',x:W*.34,y:b.drop+120,life:600,r:70,rot:.5,c:'#ff9a2e',t:-170});
 add({k:'ring',x:SX,y:b.drop+60,life:520,r:120,c:'#ffb347'});quake(b,W*.68,b.drop+80,12,0);quake(b,W*.34,b.drop+120,12,170);
 for(let i=0;i<22;i++)add({k:'dot',x:rr()*W,y:b.drop+rr()*30,vx:(rr()-.5)*2,vy:2+rr()*3,life:700,r:2+rr()*3,c:i%3?'#ffb347':'#fff4dc'})}
function pushRow(b){if(!CALM)b.dshift=-RH;b.pend={};b.parity^=1;b.g.unshift(Array(len(b,0)).fill(0).map(()=>rnd(b.colors)));if(!NET||b===me){bonusIn(b,[0],.05);bombIn(b,[0],.06)}}

function clearBottom(b){let r=b.g.length-1;while(r>=0&&b.g[r].every(v=>v===null))r--;if(r<0)return;
 for(let c=0;c<b.g[r].length;c++){const v=b.g[r][c];if(v!==null){b.pops.push({...pos(b,r,c),c:v>=6?5:v,t:0});b.g[r][c]=null}}
 for(const[y,x]of floating(b)){const p=pos(b,y,x);b.falls.push({x:p.x,y:p.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null}
 while(b.g.length&&b.g[b.g.length-1].every(v=>v===null))b.g.pop()}
/* ---------- suara (disintesis, tanpa berkas) ---------- */
let ac=null,musikMati=store.musik===0,efekMati=store.sfx===0,beat=0,musicT=0;
function initAudio(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}
function tone(f,dur=.08,type='square',vol=.05,when=0,to){if(!ac||efekMati)return;const t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur)}
/* BGM orisinal bergaya arcade (disintesis): melodi, arpeggio, bas, kick/snare/hat. Dijadwalkan dengan jam audio agar ritmenya rapat. */
const BPM=152,MID=n=>440*2**((n-69)/12);
const CH={C:[36,[0,4,7]],G:[43,[0,4,7]],A:[45,[0,3,7]],F:[41,[0,4,7]]};
const PROG=['CGAFCGFG','AFCGAFGC'].join('').split('').map(k=>CH[k]);
const LEAD=[
 76,0,79,76,72,0,76,79, 74,0,79,74,71,0,74,79, 72,0,76,72,69,0,72,76, 69,72,77,0,76,72,69,0,
 76,79,84,0,83,79,76,0, 74,79,83,0,81,79,74,0, 77,0,81,77,74,0,77,81, 79,78,79,83,0,86,0,0,
 81,0,81,84,81,0,79,76, 77,0,77,81,77,0,76,72, 76,79,84,79,76,79,84,0, 74,79,83,79,74,71,74,0,
 81,84,86,84,81,84,0,81, 84,81,77,81,84,0,81,77, 83,0,79,83,86,0,83,79, 84,0,79,0,76,79,84,0];
let bgmStep=0,bgmNext=0,nbuf=null;
function btone(f,dur,type,vol,at,to){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+dur);
 g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(ac.destination);o.start(at);o.stop(at+dur)}
function bnoise(dur,vol,at,hp){nbuf=nbuf||(()=>{const b=ac.createBuffer(1,ac.sampleRate>>1,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b})();
 const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=nbuf;f.type='highpass';f.frequency.value=hp;
 g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.001,at+dur);s.connect(f).connect(g).connect(ac.destination);s.start(at);s.stop(at+dur)}
function bgmPlay(s,at,sp){const st=s%8,[r,m]=PROG[(s>>3)%PROG.length],q=60/BPM/2/sp,n=LEAD[s%LEAD.length];
 if(n)btone(MID(n),q*.9,'square',.026,at);
 if(st%2)btone(MID(r+24+m[(st>>1)%3]),q*.8,'square',.011,at);
 if(st%2===0)btone(MID(r+(st%4===2?12:0)),q*1.6,'triangle',.08,at);
 if(st===0||st===4)btone(150,.12,'sine',.12,at,42);
 if(st===2||st===6){bnoise(.11,.05,at,1500);btone(190,.07,'triangle',.03,at,110)}
 bnoise(.03,.012,at,7000)}
let bgmMode='';
function music(dt){if(!ac||musikMati||ac.state!=='running'){bgmNext=0;return}
 if(bgmMode!=='play'){bgmMode='play';bgmNext=0}
 const now=ac.currentTime;if(!bgmNext||bgmNext<now-.2)bgmNext=now+.06;
 const sp=(me&&overflowSoon(me))?1.14:1;
 while(bgmNext<now+.25){bgmPlay(bgmStep,bgmNext,sp);bgmNext+=60/BPM/2/sp;bgmStep=(bgmStep+1)%(LEAD.length)}}

/* BGM orisinal beranda, pilih karakter, pilih level & lobi: suasana pasar malam hangat (F mayor, 116 BPM) */
const MBPM=116;
const MCH={
 F:[41,[0,4,7]],D:[38,[0,3,7]],Bb:[46,[0,4,7]],C:[48,[0,4,7]],
 A:[45,[0,3,7]],G:[43,[0,3,7]]
};
const MPROG=['F','D','Bb','C','F','D','Bb','C','Bb','C','A','D','G','C','F','C'].map(k=>MCH[k]);
const MLEAD=[
 /* A: hangat & menyambut (suasana lampu pasar malam) */
 77,0,74,77, 79,0,77,74,   72,0,69,72, 74,0,0,0,
 74,0,70,74, 77,0,74,70,   72,0,76,79, 77,0,0,0,
 81,0,79,77, 81,0,84,0,    81,0,79,77, 74,0,0,0,
 77,0,74,72, 74,0,77,79,   81,0,79,77, 77,0,0,0,
 /* B: ceria & mengundang petualangan */
 82,0,81,79, 77,0,74,77,   79,0,77,76, 72,0,0,0,
 79,0,76,72, 76,0,79,81,   77,0,74,69, 74,0,0,0,
 79,0,77,74, 79,0,82,0,    84,0,81,79, 76,0,0,0,
 77,0,74,72, 74,0,79,76,   72,0,76,79, 77,0,0,0
];
let mStep=0,mNext=0;
function menuBgmPlay(s,at){
 const st=s%8,[r,m]=MPROG[(s>>3)%MPROG.length],q=60/MBPM/2;
 const sw=(st%2)?q*.12:0; // sedikit swing agar terasa hidup
 const n=MLEAD[s%MLEAD.length];
 // melodi kotak musik / marimba malam
 if(n){
  btone(MID(n),q*1.65,'triangle',.048,at+sw);
  btone(MID(n+12),q*.55,'sine',.014,at+sw);
 }
 // arpeggio lembut pengiring akor
 if(st%2===1){
  const arp=r+24+m[((s>>1)+st)%3];
  btone(MID(arp),q*.9,'sine',.016,at+sw);
 }
 // bas oom-pah ringan (root & fifth)
 if(st===0||st===4){
  const bn=st===0?r:r+7;
  btone(MID(bn),q*2.6,'triangle',.058,at);
 }
 // perkusi tipis: woodblock & shaker halus
 if(st===2||st===6){
  btone(980,.035,'triangle',.012,at,640);
  bnoise(.04,.014,at,5200);
 }else if(st%2===1){
  bnoise(.025,.007,at+sw,7600);
 }
}
function menuMusic(){
 if(!ac||musikMati||ac.state!=='running'){mNext=0;return}
 if(bgmMode!=='menu'){bgmMode='menu';mNext=0}
 const now=ac.currentTime;if(!mNext||mNext<now-.2)mNext=now+.06;
 while(mNext<now+.28){menuBgmPlay(mStep,mNext);mNext+=60/MBPM/2;mStep=(mStep+1)%(MLEAD.length)}
}

/* ---------- permainan ---------- */
let run=null,mode='level',level=0,diff=1,me=makeBoard(),ai=null,angle=0,score=0,state='menu',keys={},aiWait=0,banner='',bannerT=0;
/* hitung mundur sebelum main: 3, 2, READY (tiap 750 ms, papan dibekukan), lalu GO! (750 ms, permainan sudah jalan) */
let cdT=0,cdG=0,cdPh=-1;const CD_N=2250,CD_STEP=750;
function cdBeep(ph){tone(ph<3?523:1046,ph<3?.16:.4,'square',.08,0,ph<3?undefined:1568)}

const DIFF=[{n:'Mudah',wait:2600,err:.22},{n:'Sedang',wait:1900,err:.09},{n:'Sulit',wait:1300,err:.025}];

/* ---------- roguelike: mode tanpa akhir ----------
   Petualangan terdiri dari lantai. Tiap lantai punya target letupan. Bola menyentuh garis bawah = kehilangan nyawa.
   Selesai satu lantai = pilih 1 jimat yang bertahan sampai petualangan berakhir. Tiap lantai ke-5 adalah bos. */
const PERKS={
 hati:{i:'❤️',n:'Hati Cadangan',d:'+1 nyawa maksimum dan pulihkan 1 nyawa.',max:3,ok:()=>run.max<6},
 rem:{i:'⏳',n:'Rem Waktu',d:'Baris baru turun 2 tembakan lebih lambat.',max:3},
 emas:{i:'🪙',n:'Koin Emas',d:'Semua poin +40%.',max:3},
 pudar:{i:'🎨',n:'Warna Luntur',d:'Jumlah warna bola berkurang 1 (minimal 3).',max:2,ok:()=>stageColors()>3},
 panen:{i:'🎯',n:'Target Ringan',d:'Target tiap lantai 20% lebih kecil.',max:3},
 elang:{i:'🦅',n:'Mata Elang',d:'Bola berikutnya lebih sering cocok dengan baris terbawah.',max:2},
 tebas:{i:'✂️',n:'Tebasan',d:'Bola rontok bernilai +100% poin dan progres.',max:2},
 bantal:{i:'🛡️',n:'Bantalan',d:'Saat kehilangan nyawa, 2 baris tambahan ikut dibersihkan.',max:2},
 petir:{i:'⚡',n:'Petir Berkala',d:'Tiap beberapa tembakan, baris terbawah tersambar petir.',max:3},
 tabib:{i:'🩹',n:'Tabib',d:'Selesaikan lantai tanpa kehilangan nyawa: pulihkan 1 nyawa.',max:1}};
const MODS={cepat:{n:'Cepat',d:'baris turun lebih sering'},warna:{n:'Pelangi',d:'+1 warna bola'},tebal:{n:'Tebal',d:'+2 baris di awal'},batu:{n:'Hujan batu',d:'baris baru berisi batu'}};
const rp=k=>(run&&run.perks[k])||0;
const stageColors=()=>Math.max(3,Math.min(6,4+(run.stage>=4)+(run.stage>=8)-rp('pudar')+(run.mods.includes('warna')?1:0)));
const pushEvery=()=>Math.max(3,Math.min(12,8-(run.stage/4|0)+rp('rem')*2-(run.mods.includes('cepat')?2:0)));
const petirEvery=()=>Math.max(5,10-rp('petir')*2);
function stageSetup(){const st=run.stage,b=me;run.boss=st%5===0;run.hurt=false;run.prog=0;run.mods=[];
 if(run.boss){run.mods=['cepat','warna'];if(st>=10)run.mods.push('batu')}
 else if(st>=3&&Math.random()<.7){const ks=Object.keys(MODS);run.mods.push(ks[rnd(4)]);if(st>=9&&Math.random()<.5){const o=ks.filter(k=>!run.mods.includes(k));run.mods.push(o[rnd(o.length)])}}
 run.goal=Math.max(12,Math.round((26+5*st)*(run.boss?1.4:1)*.8**rp('panen')));
 b.colors=stageColors();run.rows=4+(st>=6?1:0)+(run.mods.includes('tebal')?2:0);
 b.parity=0;randomRows(b,run.rows);bonusIn(b,[0,1,2,3],.15);bombIn(b,[0,1,2,3],.2);b.shots=0;b.drop=0;b.dshift=0;b.pops=[];b.falls=[];
 say((run.boss?'BOS! Lantai ':'Lantai ')+st+(run.mods.length?' · '+run.mods.map(k=>MODS[k].n).join(' + '):''));hud()}
const rogueGain=(pop,drop)=>Math.round((pop*10+(drop?20*2**Math.min(drop,9)*(1+rp('tebas')):0))*(1+.4*rp('emas')));
function cekCupid(){if(score>=CUPID_SKOR&&!store.cupid){store.cupid=true;cupidBaru=true;save();say('Cupid terbuka!')}}
function rogueRow(b){if(!run.mods.includes('batu'))return;const cs=[...Array(b.g[0].length).keys()].sort(()=>Math.random()-.5);for(const c of cs.slice(0,2))b.g[0][c]=6}
function rogueScore(b,popped,dropped){run.prog+=popped+dropped*(1+rp('tebas'));
 if(rp('petir')&&b.shots%petirEvery()===0)zap(b);
 if(empty(b)){giveSkill('bersih');score+=500;say('Papan bersih!  +500');randomRows(b,run.rows)}
 cekCupid()}
function zap(b){let r=b.g.length-1;while(r>=0&&b.g[r].every(v=>v===null))r--;if(r<0)return;let n=0;
 b.g[r].forEach((v,c)=>{if(v!==null){b.pops.push({...pos(b,r,c),c:v>=6?5:v,t:0});b.g[r][c]=null;if(v!==6)n++}});
 for(const[y,x]of floating(b)){const q=pos(b,y,x);b.falls.push({x:q.x,y:q.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null;n++}
 while(b.g.length&&b.g[b.g.length-1].every(v=>v===null))b.g.pop();
 run.prog+=n;score+=Math.round(n*10*(1+.4*rp('emas')));say('Petir!  '+n+' bola');tone(880,.25,'sawtooth',.06,0,220);b.flash=300}
/* ---------- skill aktif: stack didapat dari syarat, dipakai manual ---------- */
const SKILLS={sambar:{i:'⚡',n:'Sambaran',d:'Sambar baris terbawah.'},bom:{i:'💣',n:'Bom Ledak',d:'Tembakan berikutnya meledak di area sekitar.'},warna:{i:'🎨',n:'Sapu Warna',d:'Hapus semua bola sewarna bola di meriam.'},jeda:{i:'⏸️',n:'Jeda Baris',d:'Tahan 2 baris baru berikutnya.'},bidik:{i:'⭐',n:'Bidik Emas',d:'Tembakan berikutnya bernilai 3x poin dan progres.'},pulih:{i:'💖',n:'Pulih',d:'Pulihkan 1 nyawa.'}};
const TRIG={jatuh:{n:'Jatuhkan 3+ bola',pool:['sambar','bom']},kombo:{n:'Cocokkan 4+ bola',pool:['warna','jeda']},besar:{n:'Skor 300+ dalam 1 tembakan',pool:['bidik','pulih','bom']},bersih:{n:'Papan bersih',pool:Object.keys(SKILLS)}};
const SKMAX=9;
function giveSkill(t){const p=TRIG[t].pool.filter(k=>(run.sk[k]||0)<SKMAX);if(!p.length)return;const k=p[rnd(p.length)];run.sk[k]=(run.sk[k]||0)+1;
 say('+1 '+SKILLS[k].i+' '+SKILLS[k].n+' (x'+run.sk[k]+') · '+TRIG[t].n);[660,880,1100].forEach((f,i)=>tone(f,.1,'triangle',.07,i*.06))}
function skillTriggers(popped,dropped,gain){if(dropped>=3)giveSkill('jatuh');if(popped>=4)giveSkill('kombo');if(gain>=300)giveSkill('besar')}
function wipe(b,test){let n=0;each(b,(v,r,c)=>{if(test(v,r,c)){b.pops.push({...pos(b,r,c),c:v>=6?5:v,t:0});b.g[r][c]=null;if(v!==6)n++}});
 for(const[y,x]of floating(b)){const q=pos(b,y,x);b.falls.push({x:q.x,y:q.y,c:b.g[y][x],vx:Math.random()*4-2,vy:-rnd(3)});b.g[y][x]=null;n++}
 while(b.g.length&&b.g[b.g.length-1].every(v=>v===null))b.g.pop();
 run.prog+=n;score+=Math.round(n*10*(1+.4*rp('emas')));b.flash=300;return n}
function armShot(b,popped,dropped){const a=run.arm;run.arm=null;
 if(a==='bom'&&b.last){const n=wipe(b,(v,r,c)=>{const p=pos(b,r,c);return(p.x-b.last.x)**2+(p.y-b.last.y)**2<(D*2.1)**2});say('Boom!  '+n+' bola');tone(70,.35,'sawtooth',.1,0,30)}
 if(a==='bidik'){score+=rogueGain(popped,dropped)*2;run.prog+=(popped+dropped*(1+rp('tebas')))*2;say('Bidik Emas x3!')}}
function useSk(k){if(state!=='play'||cdT>0||!run||mode!=='endless'||!(run.sk[k]>0))return;
 if(k==='pulih'&&run.lives>=run.max)return say('Nyawa sudah penuh');
 if((k==='bom'||k==='bidik')&&run.arm)return say('Sudah ada skill siap tembak');
 if(k==='sambar'){if(empty(me))return;zap(me)}
 else if(k==='warna'){const c=me.cur;if(c===6)return;say('Sapu Warna!  '+wipe(me,v=>v===c)+' bola');tone(520,.3,'sawtooth',.06,0,1200)}
 else if(k==='jeda'){run.hold+=2;say('Baris baru tertahan 2x')}
 else if(k==='pulih'){run.lives++;say('Nyawa +1!  '+run.lives);tone(784,.2,'triangle',.07)}
 else{run.arm=k;say(SKILLS[k].n+' siap! Tembak sekarang')}
 run.sk[k]--;hud();if(run.prog>=run.goal)rogueAfter(me)}
let skSig='';
function skRender(){const bar=$('skbar'),on=mode==='endless'&&!!run&&!ai&&(state==='play'||state==='pause');
 if(!on){if(!bar.hidden){bar.hidden=true;skSig=''}return}
 const sig=Object.keys(SKILLS).map(k=>run.sk[k]||0).join()+run.arm+run.hold;if(sig===skSig&&!bar.hidden)return;skSig=sig;bar.hidden=false;
 bar.innerHTML=Object.keys(SKILLS).map((k,i)=>`<button data-k="${k}" ${run.sk[k]?'':'disabled'} class="${run.arm===k?'arm':''}" title="${SKILLS[k].n}: ${SKILLS[k].d}"><span>${SKILLS[k].i}</span><em>${run.sk[k]||0}</em><i>${i+1}</i></button>`).join('');
 bar.querySelectorAll('button').forEach(x=>x.onclick=()=>{useSk(x.dataset.k);x.blur()})}
function skillInfoHtml(){return `<p style="font-size:13px;text-align:left"><b>Skill aktif</b> (ketuk ikon atau tekan 1–6):<br>${Object.values(TRIG).map(t=>'• '+t.n+' → +1 stack '+t.pool.map(k=>SKILLS[k].i).join('')).join('<br>')}</p><div class="plist">${Object.keys(SKILLS).map(k=>`<p>${SKILLS[k].i} <b>${SKILLS[k].n}</b> x${run.sk[k]||0}<br><small>${SKILLS[k].d}</small></p>`).join('')}</div>`}
function rogueAfter(b){if(run.prog>=run.goal)return stageClear();if(overflow(b))hurt(b)}
function hurt(b){run.lives--;run.hurt=true;if(run.lives<=0){hud();return end(false)}
 const lim=DEAD-RH*(2+2*rp('bantal')),over=r=>b.g[r].every(v=>v===null)||b.g[r].some((v,c)=>v!==null&&pos(b,r,c).y+R>lim);
 while(b.g.length&&over(b.g.length-1)){const r=b.g.length-1;b.g[r].forEach((v,c)=>{if(v!==null)b.pops.push({...pos(b,r,c),c:v>=6?5:v,t:0})});b.g.pop()}
 b.flash=500;say('Nyawa -1!  Sisa '+run.lives);tone(110,.4,'sawtooth',.1,0,60);hud()}
function pickPerks(n){const ks=Object.keys(PERKS).filter(k=>rp(k)<PERKS[k].max&&(!PERKS[k].ok||PERKS[k].ok()));return ks.sort(()=>Math.random()-.5).slice(0,n)}
function stageClear(){const st=run.stage,boss=run.boss,bonus=100*st+150*run.mods.length+(run.hurt?0:100);score+=bonus;cekCupid();
 const sembuh=[];if(!run.hurt&&rp('tabib')&&run.lives<run.max){run.lives++;sembuh.push('Tabib +1 nyawa')}
 if(boss&&run.lives<run.max){run.lives++;sembuh.push('Hadiah bos +1 nyawa')}
 state='perk';hud();[523,659,784,1046].forEach((f,i)=>tone(f,.16,'square',.06,i*.1));if(!CALM)confetti_();
 const opts=pickPerks(3);
 showMenu(`<h1 class="rwin">${boss?'Bos dikalahkan!':'Lantai '+st+' selesai!'}</h1><p>Bonus +${bonus}${run.hurt?'':' (tanpa luka)'}${sembuh.length?'<br>'+sembuh.join(' · '):''}</p>
 ${opts.length?'<p>Pilih satu jimat:</p>'+opts.map(k=>`<button class="perk" data-k="${k}"><span>${PERKS[k].i}</span><b>${PERKS[k].n}${rp(k)?' · Lv '+(rp(k)+1):''}</b><small>${PERKS[k].d}</small></button>`).join(''):'<p>Semua jimat sudah maksimal. Bonus +500!</p><button class="main" id="mNext">Lanjut</button>'}`);
 document.querySelectorAll('#menu .perk').forEach(x=>x.onclick=()=>takePerk(x.dataset.k));
 if($('mNext'))$('mNext').onclick=()=>{score+=500;takePerk(null)}}
function confetti_(){const keep=fin;fin={p:[],t:0};confetti(0);fin=keep}
function takePerk(k){if(state!=='perk')return;if(k){run.perks[k]=rp(k)+1;if(k==='hati'){run.max++;run.lives=Math.min(run.max,run.lives+1)}}
 run.stage++;stageSetup();reload(me);state='play';$('menu').hidden=true;hud()}
function runInfoHtml(){const ks=Object.keys(run.perks).filter(k=>run.perks[k]);
 return skillInfoHtml()+`<p>Nyawa ${'♥'.repeat(run.lives)}${'♡'.repeat(run.max-run.lives)} · Target ${Math.min(run.prog,run.goal)}/${run.goal}</p>
 ${run.mods.length?'<p>Kutukan lantai: '+run.mods.map(k=>'<b>'+MODS[k].n+'</b> ('+MODS[k].d+')').join(', ')+'</p>':''}
 <div class="plist">${ks.length?ks.map(k=>`<p>${PERKS[k].i} <b>${PERKS[k].n}${run.perks[k]>1?' Lv '+run.perks[k]:''}</b><br><small>${PERKS[k].d}</small></p>`).join(''):'<p>Belum punya jimat. Selesaikan lantai untuk memilih.</p>'}</div>`}
function showRun(){if(state!=='play'||!run)return;state='pause';showMenu(`<h1>Lantai ${run.stage}${run.boss?' · Bos':''}</h1>${runInfoHtml()}<button class="main" id="mGo">Lanjutkan</button><button id="mHome">Menu utama</button>`);$('mGo').onclick=pause;$('mHome').onclick=home}
function rogueEnd(){const ks=Object.keys(run.perks).filter(k=>run.perks[k]);return `<p>Mencapai <b>lantai ${run.stage}</b> · Lantai terjauh ${store.bestStage||run.stage}</p>${ks.length?'<p style="font-size:22px">'+ks.map(k=>PERKS[k].i).join(' ')+'</p>':''}`}
function rogueHero(){state='menu';showMenu(`<div class="cl"><h1>Pilih jagoan</h1>${cards(myChar)}<p id="ci">${infoLite(myChar)}</p></div><div class="cr">${detail()}<button class="main" id="mGo">Mulai petualangan</button><button id="mBack">Kembali</button></div>`,'wide chr');
 wireCards(i=>{myChar=i;$('ci').innerHTML=infoLite(i)});$('mGo').onclick=()=>start('endless');$('mBack').onclick=home}
function rogueIntro(){if(store.rogue)return rogueHero();
 showMenu(`<h1>Mode tanpa akhir</h1><p>Sekarang berupa petualangan roguelike:</p>
 <p style="text-align:left">• Letupkan bola sebanyak <b>target</b> untuk menamatkan lantai.<br>• Bola menyentuh garis bawah = <b>kehilangan nyawa</b> (kamu punya 3 ♥), bukan langsung kalah.<br>• Tiap lantai tamat, pilih <b>1 jimat</b> yang bertahan sampai petualangan berakhir.<br>• Mulai lantai 3 ada <b>kutukan lantai</b>, dan tiap lantai ke-5 adalah <b>bos</b>.<br>• Picu syarat (jatuhkan 3+ bola, cocokkan 4+, skor 300+ sekali tembak, papan bersih) untuk mendapat <b>stack skill aktif</b>, lalu ketuk ikonnya atau tekan 1–6.<br>• Ketuk tombol ♥ di bawah untuk melihat jimatmu. Skor 5000 membuka <b>Cupid</b>.</p>
 <p>Lantai terjauhmu: ${store.bestStage||0}</p><button class="main" id="mGo">Lanjut: pilih karakter</button><button id="mHome">Kembali</button>`);
 $('mGo').onclick=()=>{store.rogue=1;save();rogueHero()};$('mHome').onclick=home}
let cupidBaru=false;
function say(t){banner=t;bannerT=1100}
function start(m,seed){initAudio();bgmStep=0;bgmNext=0;mode=m;run=null;me=makeBoard();ai=null;cutin=null;fin=null;score=0;cupidBaru=false;angle=0;state='play';$('menu').hidden=true;me.ch=myChar;
 if(m==='level'){LEVELS[level].forEach((row,r)=>[...row].slice(0,len(me,r)).forEach((ch,c)=>set(me,r,c,ch==='.'?null:+ch)));
  me.colors=1+Math.max(...LEVELS[level].join('').replace(/\./g,'').split('').map(Number));bonusIn(me,[0,1,2],.25);bombIn(me,[0,1,2],.15);say('Level '+(level+1))}
 else if(m==='endless'){run={stage:1,lives:3,max:3,prog:0,goal:0,perks:{},sk:{},arm:null,hold:0,mods:[],boss:false,hurt:false,rows:4};stageSetup()}
 else{me.colors=4;randomRows(me,4);if(!seed&&!NET){bonusIn(me,[0,1,2,3],.12);bombIn(me,[0,1,2,3],.18)}if(seed)me.g=seed.map(r=>r.slice());ai=makeBoard();ai.colors=4;ai.ch=cpuChar;ai.g=me.g.map(r=>r.slice());aiWait=1800;say('Duel mulai!');
  $('cpuName').textContent=CHARS[cpuChar].n;$('cpuSkill').textContent=CHARS[cpuChar].s;face($('cpuFace'),cpuChar);if(NET)netBoards();$('meName').textContent=CHARS[myChar].n+' (kamu)';$('meSkill').textContent=CHARS[myChar].s;face($('meFace'),myChar)}
 for(const b of new Set([me,ai,...(NET&&NET.bd?Object.values(NET.bd):[])]))if(b){b.next=pick(b);reload(b)}
 if(!(NET&&NET.bd))netChips();$('cpuBox').hidden=!ai;$('bSkill').classList.toggle('off',!ai);document.querySelector('.app').classList.toggle('duel',!!ai);cdT=CD_N;cdG=0;cdPh=-1;bannerT=0;hud();resize()}
function hud(){$('modeLabel').textContent=mode==='level'?'Level':mode==='duel'?(tour?'Turnamen':NET?'Skor':'Duel'):run?(run.boss?'★ Bos ':'Lantai ')+run.stage:'Tanpa akhir';
 $('info').textContent=mode==='level'?(level+1)+' / '+LEVELS.length:mode==='duel'?(tour?(tour.i+1)+' / '+tour.foes.length:NET?netWinsText():DIFF[diff].n):run?Math.min(run.prog,run.goal)+' / '+run.goal:'Arkade';
 $('score').textContent=score;$('best').textContent=store.best;meters()}
/* panel objektif di atas papan (mode Arkade) */
let objSig='';
function objRender(){const box=$('obj'),on=mode==='level'&&(state==='play'||state==='pause');box.hidden=!on;if(!on)return;
 const d=detik(me.waktu),n=bintangUntuk(level,d),sig=level+':'+d;if(sig===objSig)return;objSig=sig;
 const el=$('objBintang');el.innerHTML=htmlBintang(n);el.setAttribute('aria-label',n+' bintang masih bisa diraih');
 $('objWaktu').textContent=jam(d);$('objTarget').textContent=n>1?'★'.repeat(n)+' sampai '+jam(batasBintang(level,n)):''}
let meterSig='';
function meters(){objRender();skRender();
 const v=Math.round(me.meter),rg=mode==='endless'&&!!run&&!ai,on=state==='play'||state==='pause';
 const aiM=ai?Math.round(ai.meter):-1,cd=me.jeda>0?Math.ceil(me.jeda/1000):0;
 const t=rg?'♥'.repeat(run.lives)+'♡'.repeat(run.max-run.lives)+' · Jimat '+Object.values(run.perks).reduce((x,y)=>x+y,0):cd>0?'★ Cooldown '+cd+'s':'★ Auto '+v+'%';
 const sig=v+'|'+aiM+'|'+rg+'|'+on+'|'+state+'|'+!!ai+'|'+t;
 if(sig===meterSig)return;meterSig=sig;
 const k=$('bSkill');k.style.setProperty('--fill',v+'%');k.classList.toggle('ready',v>=100);
 k.classList.toggle('rogue',rg);if(k.textContent!==t)k.textContent=t;
 if(ai)$('cpuMeter').style.width=aiM+'%';
 k.classList.toggle('off',rg?!(on||state==='perk'):!on||!ai);$('cpuMeter').parentNode.style.visibility=on?'':'hidden';
 $('bPause').disabled=!on;$('top').hidden=!(on||state==='perk')}
function end(win,remote){if(state!=='play')return;state='over';fin={win,p:[],t:0};bannerT=0;if(win&&!CALM)confetti(90);if(score>store.best){store.best=score}
 let reward=-1;if(win&&mode==='level'){for(const k in REWARD)if(REWARD[k]===level+1&&!open_(+k))reward=+k;store.unlocked=Math.max(store.unlocked,Math.min(LEVELS.length,level+2));store.done=Math.max(store.done||0,level+1)}
 let hasil='';if(win&&mode==='level'){const n=bintangUntuk(level,detik(me.waktu)),lama=(store.stars||{})[level]||0;store.stars={...store.stars,[level]:Math.max(lama,n)};
  hasil=`${hadiahBintang(n)}<p>Waktu ${jam(detik(me.waktu))}${n<3?` · ${n+1} bintang: maksimal ${jam(batasBintang(level,n+1))}`:''}</p>`}
 const duel=mode==='duel',t=duel?tour:null;
 const lastLv=level===LEVELS.length-1,champ=t&&win&&t.i===t.foes.length-1;const fresh=champ&&!(store.bosses||[]).includes(cpuChar);
 if(champ){store.champ=(store.champ||[]).concat(myChar);if(fresh)store.bosses=(store.bosses||[]).concat(cpuChar)}if(mode==='endless'&&run)store.bestStage=Math.max(store.bestStage||0,run.stage);save();const skorAkhir=score;score=0;cutin=null;for(const b of[me,ai])if(b){b.frozen=b.dark=b.wobble=b.love=b.lock=b.jeda=0;b.skFx=null}hud();
 [523,659,784,1046].forEach((f,i)=>tone(win?f:f/(i+1),.18,'square',.06,i*.13));
 const title=champ?CHARS[myChar].n+' juara pasar malam!':duel?(win?CHARS[myChar].n+' menang!':CHARS[cpuChar].n+' menang'):win?(lastLv?'Semua level tamat!':'Bersih!'):mode==='endless'?'Petualangan berakhir':'Gelembung penuh';
 const again=t&&win?(champ?'Turnamen baru':'Lawan berikutnya'):win&&mode==='level'&&!lastLv?'Level berikutnya':t?'Coba lagi':mode==='endless'?'Petualangan baru':'Main lagi';
 setTimeout(()=>{if(state!=='over')return;showMenu(`<canvas id="rFace" width="160" height="160" style="width:96px;height:96px;margin:0 auto;display:block"></canvas><h1 class="${win?'rwin':'rlose'}">${title}</h1>${NET?netScoreHtml():''}${hasil}<p>Skor ${skorAkhir}</p>${mode==='endless'&&run?rogueEnd():''}${cupidBaru?'<p><b>Karakter baru: Cupid! Pilih di mode arkade atau duel.</b></p>':''}${fresh?`<p><b>${CHARS[cpuChar].n} sekarang bisa dimainkan!</b></p>`:''}${reward>=0?`<div style="background:var(--panel);border-radius:12px;padding:10px"><canvas id="rNew" width="128" height="128" style="width:72px;height:72px;display:block;margin:0 auto"></canvas><b style="color:var(--lamp)">Karakter baru: ${CHARS[reward].n}!</b><br>${CHARS[reward].k.replace('Hadiah · ','')}</div>`:''}<button class="main" id="mAgain">${again}</button>${duel?'<button id="mPick">Ganti karakter</button>':''}<button id="mHome">Menu utama</button>`);
  resultAnim(win);bunyiBintang();if(reward>=0)face($('rNew'),reward);$('mAgain').onclick=()=>{if(t&&win){if(champ)return startTour();t.i++;cpuChar=t.foes[t.i];return versus()}
   if(win&&mode==='level'&&!lastLv)level++;start(mode)};
  if(duel)$('mPick').onclick=selectChar;$('mHome').onclick=home;if(NET)netPost()},1700)}

/* ---------- animasi menang / kalah ---------- */
function confetti(n){const cols=['#ef4f5f','#ffc53d','#35c28f','#4a9dff','#b06cf0','#fff4dc'];
 for(let i=0;i<n;i++)fin.p.push({x:Math.random()*W,y:-10-Math.random()*80,vx:(Math.random()-.5)*2,vy:2+Math.random()*3,r:Math.random()*6,vr:(Math.random()-.5)*.4,ph:Math.random()*6,w:5+Math.random()*5,c:cols[rnd(6)]})}
function stepFin(){const f=fin;if(!f||CALM)return;f.t+=16;
 if(f.t<2600){if(f.win){if(f.t%48===0)confetti(4)}
  else if(f.t%32===0)for(let i=0;i<2;i++)f.p.push({x:Math.random()*(W+40),y:-10,vx:-1.2,vy:7+Math.random()*4,l:10+Math.random()*10})}
 f.p=f.p.filter(p=>{p.x+=p.vx+(f.win?Math.sin(p.y/30+p.ph)*.8:0);p.y+=p.vy;if(p.vr)p.r+=p.vr;return p.y<H+20})}
function drawFin(g,t){const f=fin,e=CALM?9999:f.t;
 if(f.win){g.fillStyle='rgba(255,230,110,'+Math.max(0,.45-e/700)+')';g.fillRect(0,0,W,H);
  for(const p of f.p){g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.w/4,p.w,p.w/2);g.restore()}}
 else{g.fillStyle='rgba(10,16,40,'+Math.min(.5,e/500)+')';g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(143,180,255,.7)';g.lineWidth=1.5;g.beginPath();for(const p of f.p){g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*2,p.y-p.l)}g.stroke()}
 const k=Math.min(1,e/350),pop=k<1?1+Math.sin(k*Math.PI)*.35:1+(f.win&&!CALM?Math.sin(e/160)*.04:0),y=170+(f.win?0:Math.min(1,e/900)*14);
 g.save();g.translate(W/2,y);g.scale(k*pop,k*pop);g.rotate(f.win?0:-.05);g.textAlign='center';g.font='56px "Lilita One",sans-serif';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#14213d';
 const txt=f.win?'MENANG!':'KALAH';g.strokeText(txt,0,0);g.fillStyle=f.win?'#ffc53d':'#a9b8da';g.fillText(txt,0,0);g.restore()}
// karakter beranimasi di layar hasil
function resultAnim(win){const c=$('rFace');if(!c)return;const g=c.getContext('2d'),id=myChar;let P=[];
 const loop=t=>{if(!c.isConnected||state!=='over')return;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,160,160);
  if(win&&!CALM&&Math.random()<.5)P.push({x:Math.random()*160,y:-6,vy:1.5+Math.random()*2,r:Math.random()*6,c:['#ef4f5f','#ffc53d','#35c28f','#4a9dff','#b06cf0'][rnd(5)]});
  P=P.filter(p=>p.y<170);for(const p of P){p.y+=p.vy;p.r+=.1;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-3,-2,6,4);g.restore()}
  g.setTransform(160/84,0,0,160/84,80,80);
  if(win){
   if(!CALM)for(let i=0;i<4;i++){const q=t/300+i*1.57;g.fillStyle='#ffe277';g.beginPath();g.arc(Math.cos(q)*36,-4+Math.sin(q)*30,2.6+Math.sin(t/120+i)*1.2,0,7);g.fill()}
   drawChar(g,id,t,-14,0,false,'win')}
  else{drawChar(g,id,t,8,.5,false,'scared');
   if(!CALM)for(const x of[-6,11]){const q=(t/500+x)%1;g.fillStyle='#9fd4ff';g.beginPath();g.ellipse(x,-1+q*18,1.8,2.6,0,0,7);g.fill()}}
  requestAnimationFrame(loop)};
 requestAnimationFrame(loop)}
/* rekomendasi tingkat: kesulitan pertama yang bosnya belum dikalahkan */
const recDiff=()=>{for(let d=0;d<3;d++)if(!(store.bosses||[]).includes(BASE+d))return d;return 2};

/* ---------- layar pilih karakter ---------- */
function face(c,id,sil){if(!c)return;const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
 g.setTransform(c.width/84,0,0,c.width/84,c.width/2,c.height/2);drawChar(g,id,0,0,0,!!sil,'idle1');
 if(sil){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='source-over'}
 const sp=typeof PIX_CHAR!=='undefined'&&PIX_CHAR[id];if(sp&&!sp.complete){sp.addEventListener('load',()=>{if(c.isConnected)face(c,id,sil)},{once:true})}}
const ORDER=[0,1,2,3,4,5,12,6,7,8,9,10,11,13,14,15]; // Simba terbuka sejak awal, Medusa terbuka setelah level 20
function cards(sel,skip=-1){return `<div class="cards" id="cs">${ORDER.map(i=>{const c=CHARS[i];return i===skip?'':`<button data-i="${i}" aria-pressed="${i===sel}" ${open_(i)?'':'disabled data-lock="1"'}><canvas width="128" height="128"></canvas>${open_(i)?c.n:'???'}</button>`}).join('')}</div>`}
const detail=()=>`<div class="cd" id="cd"><canvas id="cprev" width="256" height="256" title="Ketuk untuk lihat animasi skill" style="cursor:pointer"></canvas><div><b id="cdn"></b><div id="cdt"></div></div></div>`;
let prevChar=0,prevAtk=0,prevAtk0=0,prevTok=0;
function startCharPreview(i){
 prevChar=i;prevAtk=0;prevAtk0=0;const c=$('cprev');if(!c)return;
 c.onclick=()=>{prevAtk0=performance.now();prevAtk=prevAtk0+1450};
 const tok=++prevTok,g=c.getContext('2d');
 const loop=t=>{if(tok!==prevTok||!c.isConnected)return;
  if(!document.hidden){
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
   g.setTransform(c.width/92,0,0,c.width/92,c.width/2,c.height/2+2);
   const atk=t<prevAtk;
   drawChar(g,prevChar,CALM?0:t,atk?-14:0,0,false,atk?'attack':'idle',atk?{atkEl:t-prevAtk0}:null);
  }
  requestAnimationFrame(loop)};
 requestAnimationFrame(loop)}
function syncDetail(i){const d=$('cd');if(!d)return;startCharPreview(i);$('cdn').textContent=CHARS[i].n;const c=$('ci');$('cdt').innerHTML=c?c.innerHTML:''}
function wireCards(f){[...$('cs').children].forEach(b=>{face(b.firstChild,+b.dataset.i,!!b.dataset.lock);b.onclick=()=>{[...$('cs').children].forEach(x=>x.setAttribute('aria-pressed',x===b));f(+b.dataset.i);syncDetail(+b.dataset.i)}});
 const sel=[...$('cs').children].find(x=>x.getAttribute('aria-pressed')==='true');if(sel)syncDetail(+sel.dataset.i)}
const infoLite=i=>`<b style="color:var(--lamp)">${CHARS[i].k}</b>`;
const info=i=>`<b style="color:var(--lamp)">${CHARS[i].k} · ${CHARS[i].s}</b><br>${CHARS[i].d}`;
const diffRow=()=>`<div class="row" id="df">${DIFF.map((d,i)=>`<button data-i="${i}" aria-pressed="${i===diff}">${d.n}${i===recDiff()?'<span class="tag">★ Disarankan</span>':''}</button>`).join('')}</div>`;
const wireDiff=()=>{$('df').onclick=e=>{const b=e.target.closest('button');if(!b)return;diff=+b.dataset.i;[...$('df').children].forEach(x=>x.setAttribute('aria-pressed',x===b))}};
function leaveArena(keepNet,keepTour){
 if(!keepNet&&NET)netLeave();
 ai=null;run=null;if(!keepTour)tour=null;fin=null;cutin=null;crossFx.length=0;if(fxOv)fxOv.hidden=true;
 $('cpuBox').hidden=true;$('foes').hidden=true;
 $('bSkill').classList.add('off');
 const app=document.querySelector('.app');
 if(app)app.classList.remove('duel','multi');
 hud();resize();
}
function selectChar(){state='menu';leaveArena(false,false);
 showMenu(`<div class="cl"><h1>Pilih jagoan</h1><p id="ci" class="ci">${info(myChar)}</p>${cards(myChar)}</div><div class="cr">${detail()}
 ${diffRow()}
 <button class="main" id="mTour">Turnamen: 4 lawan + 1 bos<span class="tag">★ Rekomendasi</span></button><button id="mFree">Duel bebas</button><button id="mHome">Kembali</button>
 <p>Letupan dan rontokan mengisi meter. Saat penuh, skill aktif otomatis. Selama efek skillmu masih berlangsung, meter tidak terisi.</p>
 <p>Bos terbuka: ${(store.bosses||[]).length}/3. Kalahkan bos di Mudah, Sedang, dan Sulit.</p>
 <p>Karakter hadiah: ${REWARD_AT.length&&[9,10,11,15].filter(open_).length}/4. Tamatkan level 5, 10, 15, dan 20.</p>
 <p>Cupid: ${store.cupid?'sudah terbuka':'capai skor '+CUPID_SKOR+' di mode tanpa akhir'}.</p></div>`,'wide chr');
 wireCards(i=>{myChar=i;$('ci').innerHTML=info(i)});
 wireDiff();
 $('mTour').onclick=startTour;$('mFree').onclick=selectFoe;$('mHome').onclick=home}
function levelSelect(){state='menu';leaveArena(false,false);level=Math.min(level,store.unlocked-1);
 showMenu(`<h1>Pilih level</h1><div class="row lvgrid" id="lv">${LEVELS.map((_,i)=>`<button data-i="${i}" class="${REWARD_AT.includes(i+1)?'rw':''}" aria-label="Level ${i+1}${REWARD_AT.includes(i+1)?', hadiah karakter baru':''}, ${(store.stars||{})[i]||0} dari 3 bintang" aria-pressed="${i===level}" ${i>=store.unlocked?'disabled':''}>${i+1}${REWARD_AT.includes(i+1)?'🎁':''}<small class="bt" aria-hidden="true" style="display:block;font-size:13px">${htmlBintang((store.stars||{})[i]||0)}</small></button>`).join('')}</div><p>Tamatkan level 🎁 (5, 10, 15, dan 20) untuk membuka karakter baru. Makin cepat tamat, makin banyak bintang.</p>
 <button class="main" id="mLevel">Lanjut: pilih karakter</button><button id="mBack">Kembali</button>`,'wide mid lvl');
 $('lv').onclick=e=>{const b=e.target.closest('button');if(!b)return;level=+b.dataset.i;[...$('lv').children].forEach(x=>x.setAttribute('aria-pressed',x===b))};
 $('mLevel').onclick=pickHero;$('mBack').onclick=home}
function pickHero(){state='menu';
 showMenu(`<div class="cl"><h1>Pilih jagoan</h1>${cards(myChar)}<p id="ci">${infoLite(myChar)}</p></div>
 <div class="cr">${detail()}<button class="main" id="mGo">Mulai level ${level+1}</button><button id="mBack">Kembali</button></div>`,'wide chr');
 wireCards(i=>{myChar=i;$('ci').innerHTML=infoLite(i)});$('mGo').onclick=()=>start('level');$('mBack').onclick=levelSelect}
function selectFoe(){cpuChar=CHARS.findIndex((_,i)=>i!==myChar&&open_(i));
 showMenu(`<div class="cl"><h1>Pilih lawan</h1><p id="ci" class="ci">${info(cpuChar)}</p>${cards(cpuChar,myChar)}</div><div class="cr">${detail()}<p>Tingkat kesulitan musuh</p>${diffRow()}<button class="main" id="mGo">Lanjut</button><button id="mBack">Kembali</button></div>`,'wide chr');
 wireCards(i=>{cpuChar=i;$('ci').innerHTML=info(i)});wireDiff();$('mGo').onclick=versus;$('mBack').onclick=selectChar}
function startTour(){const foes=CHARS.map((_,i)=>i).filter(i=>i<BASE&&i!==myChar);
 for(let i=foes.length-1;i>0;i--){const j=rnd(i+1);[foes[i],foes[j]]=[foes[j],foes[i]]}foes.length=4;foes.push(BASE+diff);tour={i:0,foes};cpuChar=foes[0];versus()}
function versus(){state='menu';leaveArena(false,true);
 showMenu(`<h1>${tour?(cpuChar>=BASE&&tour.i===4?'Babak 5: BOS!':'Babak '+(tour.i+1)):'Duel bebas'}</h1>${tour?'':`<p>Tingkat: <b style="color:var(--lamp)">${DIFF[diff].n}</b></p>`}<div class="vs"><div><canvas id="v1" width="200" height="200"></canvas>${CHARS[myChar].n}<br>${CHARS[myChar].s}</div>VS<div><canvas id="v2" width="200" height="200"></canvas>${CHARS[cpuChar].n}<br>${CHARS[cpuChar].s}</div></div>
 <button class="main" id="mGo">Mulai</button><button id="mBack">Ganti karakter</button>`);
 face($('v1'),myChar);face($('v2'),cpuChar);$('mGo').onclick=()=>start('duel');$('mBack').onclick=selectChar}
/* ---------- multiplayer: WebRTC langsung antar pemain, kode ditukar manual ---------- */
let NET=null,netT=0,netTk=0;
const b64u=u=>{let t='';for(const x of u)t+=String.fromCharCode(x);return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64u=t=>{t=t.replace(/-/g,'+').replace(/_/g,'/');while(t.length%4)t+='=';const q=atob(t),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);return u};
async function pack(o){const j=JSON.stringify(o);
 try{if(window.CompressionStream){const z=new Blob([j]).stream().pipeThrough(new CompressionStream('deflate-raw'));return'LPM1.'+b64u(new Uint8Array(await new Response(z).arrayBuffer()))}}catch(e){}
 return'LPM0.'+b64u(new TextEncoder().encode(j))}
async function unpack(str){const[tag,body]=str.replace(/\s+/g,'').split('.'),u=unb64u(body||'');
 if(tag==='LPM1'){const z=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(z).text())}
 if(tag==='LPM0')return JSON.parse(new TextDecoder().decode(u));throw new Error('format')}
/* STUN aktif untuk cara manual WebRTC (server TURN gratis lama PeerJS/OpenRelay sudah mati sehingga justru memperlambat ICE) */
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:global.stun.twilio.com:3478','stun:stun.cloudflare.com:3478']}];
const mkPC=()=>new RTCPeerConnection({iceServers:ICE});
const gathered=pc=>new Promise(res=>{if(pc.iceGatheringState==='complete')return res();
 const f=()=>{if(pc.iceGatheringState==='complete'){pc.removeEventListener('icegatheringstatechange',f);res()}};pc.addEventListener('icegatheringstatechange',f);setTimeout(res,5000)});
const setSt=t=>{const e=$('st');if(e)e.textContent=t};
const mkNet=x=>Object.assign({me:0,pl:{},cn:{},wins:{}},x);
function rawSend(c,o){try{if(c&&c.readyState==='open')c.send(JSON.stringify(o))}catch(e){}}
function hostRoute(o){for(const k in NET.cn){const s=+k;if(s===o.f)continue;if(o.to!=null&&o.to!==s)continue;rawSend(NET.cn[s],o)}}
function netSend(o){if(!NET)return;o.f=NET.me;if(NET.host)hostRoute(o);else rawSend(NET.dc,o)}
/* jenis pesan yang boleh dikirim tamu; ro, go, wl, dan fin hanya milik host */
const DARI_TAMU=['hb','bye','pk','sh','sn','gb','sk','out'];
function inMsg(s,m){if(!NET||!m)return;
 if(NET.host){if(m.t==='bye')return hostLeft(s);(NET.seen=NET.seen||{})[s]=Date.now();if(m.t==='hb'||!DARI_TAMU.includes(m.t))return;m.f=s;hostRoute(m);if(m.to==null||m.to===0)netRecv(m)}
 else{if(m.t==='bye'){if(m.f===0)netClosed();return}netRecv(m)}}
/* jaga tab tetap hidup di latar belakang (mis. saat berpindah ke WhatsApp untuk kirim kode): audio hampir hening + notifikasi media */
let kaEl=null;
function keepAlive(on){try{
 if(!on){if(kaEl){const a=kaEl;kaEl=null;a.pause();a.removeAttribute('src');a.load();URL.revokeObjectURL(a._u)}
  if(navigator.mediaSession)navigator.mediaSession.metadata=null;return}
 if(kaEl)return;
 const rate=8000,n=rate*2,b=new ArrayBuffer(44+n),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);
 for(let i=0;i<n;i++)v.setUint8(44+i,128+((i>>3)&1?1:-1));
 const u=URL.createObjectURL(new Blob([b],{type:'audio/wav'})),a=new Audio(u);a._u=u;a.loop=true;a.volume=.05;kaEl=a;
 a.play().catch(()=>keepAlive(false));
 if(navigator.mediaSession&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:'Letup Pasar Malam',artist:'Ruangan multiplayer aktif'});
 }catch(e){}}
function netLeave(){const n=NET;NET=null;netTk++;keepAlive(false);if(n){clearTimeout(n.to);clearTimeout(n.rt);clearTimeout(n.rt2);clearTimeout(n.rw);clearInterval(n.dgi);clearInterval(n.iv);clearInterval(n.hbi);try{n.wl&&n.wl.release()}catch(e){}
  /* beri tahu lawan secara eksplisit bahwa kita keluar (jangan menunggu deteksi putus yang bisa lambat), baru tutup koneksi */
  try{if(n.host){for(const k in n.cn)rawSend(n.cn[k],{t:'bye',f:0})}else rawSend(n.dc,{t:'bye',f:n.me})}catch(e){}
  setTimeout(()=>{try{n.dc&&n.dc.close()}catch(e){}for(const k in n.cn)try{n.cn[k].close()}catch(e){}try{n.pc&&n.pc.close()}catch(e){}try{n.hub&&n.hub.close()}catch(e){}},250)}}
function watch(pc){pc.onconnectionstatechange=()=>{const st=pc.connectionState;
 if(st==='connected')setSt('Tersambung! Menyiapkan permainan…');
 else if(st==='failed'){setSt('Gagal tersambung. Jaringan (NAT) mungkin menghalangi; coba jaringan lain atau hotspot.');if(NET&&NET.pc===pc)netClosed()}}}
function wireDC(dc){dc.onopen=()=>{if(NET&&NET.host)hostAdd(1,dc)};dc.onmessage=e=>{try{inMsg(NET&&NET.host?1:0,JSON.parse(e.data))}catch(err){}};dc.onclose=()=>{if(NET&&NET.host)hostLeft(1);else netClosed()}}
function netClosed(){if(!NET||NET.closed||NET.host)return;NET.closed=true;
 if(state==='play'){say('Host keluar');end(true,true)}
 else if(state==='over'){const b=$('mAgain');if(b&&!b.hidden){b.hidden=true;b.insertAdjacentHTML('beforebegin','<p>Ruangan ditutup.</p>')}}
 else if(NET.lobby){lobbyOpp();lobbyLock()}
 else setSt('Koneksi terputus.')}
async function copyTxt(ta,btn){ta.focus();ta.select();ta.setSelectionRange(0,1e6);let ok=false;
 try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){try{ok=document.execCommand('copy')}catch(e2){}}
 btn.textContent=ok?'Tersalin ✓':'Tahan lalu salin manual'}
async function pasteTxt(ta,btn){try{ta.value=await navigator.clipboard.readText()}catch(e){btn.textContent='Tempel manual di kotak';ta.focus()}}
const netOk=c=>Number.isInteger(c)&&c>=0&&c<CHARS.length;

const ROOM_CH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BUILD='MP-4';
const setDg=t=>{const e=$('dg');if(e)e.textContent=t};
const DG_CSS='font-size:11px;line-height:1.4;color:var(--muted);word-break:break-word';
/* ---------- jalur WSS MQTT multi-broker (bebas NAT/CGNAT, bebas error 1008 PeerJS, dukung port 443 + 8884 + 8084) ---------- */
const MP_BROKERS=[
 {id:'shiftr',name:'Server 1 (443)',url:'wss://public.cloud.shiftr.io:443/',user:'public',pass:'public'},
 {id:'hivemq',name:'Server 2',url:'wss://broker.hivemq.com:8884/mqtt'},
 {id:'emqx',name:'Server 3',url:'wss://broker.emqx.io:8084/mqtt'}
];
const _te=new TextEncoder(),_td=new TextDecoder();
const _mStr=s=>{const b=_te.encode(s),o=new Uint8Array(2+b.length);o[0]=b.length>>8;o[1]=b.length&255;o.set(b,2);return o};
const _mCat=arr=>{let n=0;for(const a of arr)n+=a.length;const o=new Uint8Array(n);let i=0;for(const a of arr){o.set(a,i);i+=a.length}return o};
const _mPkt=(ty,body)=>{const vl=[];let x=body.length;do{let d=x&127;x>>=7;if(x>0)d|=128;vl.push(d)}while(x>0);return _mCat([new Uint8Array([ty,...vl]),body])};
const _mConn=(cid,u,p)=>{const fl=2|(u?0x80:0)|(p?0x40:0),parts=[_mStr('MQTT'),new Uint8Array([4,fl,0,25]),_mStr(cid)];if(u)parts.push(_mStr(u));if(p)parts.push(_mStr(p));return _mPkt(0x10,_mCat(parts))};
const _mSub=(id,tp)=>_mPkt(0x82,_mCat([new Uint8Array([id>>8,id&255]),_mStr(tp),new Uint8Array([0])]));
const _mPub=(tp,txt)=>_mPkt(0x30,_mCat([_mStr(tp),_te.encode(txt)]));
const _rid=n=>Array.from({length:n},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[rnd(36)]).join('');

function mkMqttBus(cfg,topic,onMsg,onReady,onState){
 let ws=null,closed=false,ready=false,subOk=false,pid=1,pt=0,rt=0,ct=0,lastRx=0,backoff=1200,rx=new Uint8Array(0);
 const sendRaw=u=>{try{if(ws&&ws.readyState===1)ws.send(u)}catch(e){}};
 const cleanup=()=>{clearInterval(pt);clearTimeout(ct);pt=0;ct=0;rx=new Uint8Array(0);if(ws){const w=ws;ws=null;w.onopen=w.onmessage=w.onerror=w.onclose=null;try{if(w.readyState===1)w.send(new Uint8Array([0xe0,0]))}catch(e){}try{w.close()}catch(e){}}ready=false;subOk=false};
 const sched=()=>{if(closed)return;clearTimeout(rt);rt=setTimeout(()=>{rt=0;if(!closed)connect()},backoff);backoff=Math.min(5000,Math.round(backoff*1.4))};
 const connect=()=>{if(closed)return;cleanup();
  try{ws=new WebSocket(cfg.url,'mqtt');ws.binaryType='arraybuffer'}catch(e){if(onState)onState();sched();return}
  ct=setTimeout(()=>{if(!ready&&!closed){cleanup();if(onState)onState();sched()}},8000);
  ws.onopen=()=>{if(closed||!ws)return;lastRx=Date.now();sendRaw(_mConn('lpm_'+_rid(10),cfg.user,cfg.pass))};
  ws.onmessage=ev=>{if(closed)return;lastRx=Date.now();const chunk=new Uint8Array(ev.data);
   const u=rx.length?_mCat([rx,chunk]):chunk;let off=0;
   while(off<u.length){const start=off,hdr=u[off++],ty=hdr>>4;let mult=1,rem=0,b,okLen=false;
    while(off<u.length){b=u[off++];rem+=(b&127)*mult;mult*=128;if(!(b&128)){okLen=true;break}}
    if(!okLen||off+rem>u.length){rx=u.slice(start);return}
    const end=off+rem;
    if(ty===2){if(rem>=2&&u[off+1]===0){clearTimeout(ct);backoff=1200;ready=true;sendRaw(_mSub(pid=(pid%65000)+1,topic));
      clearInterval(pt);pt=setInterval(()=>{if(!ws||ws.readyState!==1)return;if(Date.now()-lastRx>45000){cleanup();if(onState)onState();sched();return}sendRaw(new Uint8Array([0xc0,0]))},15000)}
     else{cleanup();if(onState)onState();sched();return}}
    else if(ty===9){subOk=true;if(onReady)onReady(bus);if(onState)onState()}
    else if(ty===3&&rem>=2){const qos=(hdr>>1)&3,tl=(u[off]<<8)|u[off+1],ps=off+2+tl+(qos>0?2:0);
     if(ps<=end){const txt=_td.decode(u.subarray(ps,end));if(onMsg)onMsg(bus,txt)}}
    off=end}
   rx=new Uint8Array(0)};
  ws.onerror=()=>{};
  ws.onclose=()=>{const was=ready;cleanup();if(onState)onState();if(!closed)sched();if(was&&onState)onState()}};
 const bus={id:cfg.id,name:cfg.name,get ok(){return !closed&&ready&&subOk&&!!ws&&ws.readyState===1},
  pub(tp,obj){if(!bus.ok)return false;try{sendRaw(_mPub(tp,typeof obj==='string'?obj:JSON.stringify(obj)));return true}catch(e){return false}},
  poke(force){if(closed)return;if(force||!bus.ok||Date.now()-lastRx>12000){clearTimeout(rt);backoff=1200;connect()}else sendRaw(new Uint8Array([0xc0,0]))},
  close(){closed=true;clearTimeout(rt);cleanup()}};
 connect();return bus}

function mkRoomHub(topic,onMsg,onReady,onState){
 const buses=MP_BROKERS.map(cfg=>mkMqttBus(cfg,topic,onMsg,onReady,onState));
 return{buses,
  alive(){return buses.filter(b=>b.ok)},
  keepOnly(winner){for(const b of buses)if(b!==winner)b.close()},
  poke(force){for(const b of buses)b.poke(force)},
  close(){for(const b of buses)b.close()}}}

function netFail(msg){netLeave();state='menu';
 showMenu(`<h1>Belum bisa</h1><p>${msg}</p><button class="main" id="nBack">Coba lagi</button><button id="nMan">Pakai cara manual</button><button id="mHome">Menu utama</button>`);
 $('nBack').onclick=netMenu;$('nMan').onclick=netManual;$('mHome').onclick=home}
function netMenu(){state='menu';netLeave();
 showMenu(`<h1>Multiplayer</h1><p>Satu orang membuat ruangan, yang lain (maksimal 4 pemain) memasukkan kode 4 karakter. Setelah tersambung, semua memilih karakter di lobi.</p>
 <button class="main" id="nHost">Buat ruangan</button>
 <div class="row"><input class="rc" id="rc" maxlength="4" placeholder="KODE" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Kode ruangan"><button id="nJoin">Gabung</button></div>
 <p class="netst" id="st"></p><p id="dg" style="${DG_CSS}">Versi ${BUILD}. Semua pemain harus memakai versi terbaru.</p><button id="nMan">Cara manual (WebRTC langsung)</button><button id="mHome">Kembali</button>`);
 const rc=$('rc');rc.oninput=()=>{rc.value=rc.value.toUpperCase().replace(/[^A-Z0-9]/g,'')};
 const go=()=>netEasyJoin(rc.value);rc.onkeydown=e=>{if(e.key==='Enter')go()};
 $('nHost').onclick=netEasyHost;$('nJoin').onclick=go;$('nMan').onclick=netManual;$('mHome').onclick=home}
function netManual(){state='menu';netLeave();
 showMenu(`<h1>Cara manual</h1><p>Tanpa layanan perantara: kalian saling bertukar kode panjang satu kali. Pakai ini bila cara biasa gagal.</p>
 <button class="main" id="nHost">Buat ruangan manual</button><button id="nJoin">Gabung ruangan manual</button><button id="mHome">Kembali</button>`);
 $('nHost').onclick=netHost;$('nJoin').onclick=netJoin;$('mHome').onclick=netMenu}
function netWait(t){showMenu(`<h1>Multiplayer</h1><p class="netst" id="st">${t}</p><p id="dg" style="${DG_CSS}"></p><button id="mHome">Batal</button>`);$('mHome').onclick=netMenu}
function roomScreen(code){
 showMenu(`<h1>Ruangan dibuat</h1><p>Beri tahu teman-temanmu kode ini (maks. 4 pemain):</p><div class="room" id="room">${code}</div><button class="main" id="nShare">Bagikan kode</button><p class="netst" id="st">Menunggu teman bergabung…</p><p id="dg" style="${DG_CSS}"></p><p class="netst">Setelah membagikan kode, kembali ke layar ini. Ruangan otomatis tersambung ulang saat kamu kembali.</p><button id="mHome">Batal</button>`);
 $('mHome').onclick=netMenu;
 $('nShare').onclick=async e=>{const isPub=/^https?:/.test(location.protocol)&&!/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(location.hostname);const url=isPub?location.href.split(/[?#]/)[0]+'?room='+code:'',text='Ayo main bareng di Letup Pasar Malam! Kode ruangan: '+code;
  try{if(navigator.share){await navigator.share(url?{title:'Letup Pasar Malam',text,url}:{title:'Letup Pasar Malam',text});return}}catch(err){if(err&&err.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url?text+'\n'+url:text);e.target.textContent='Tersalin ✓'}catch(err){e.target.textContent='Kode: '+code}}}

function hostTick(){const n=NET;if(!n||!n.host||!n.hub||!n.code)return;
 const al=n.hub.alive();
 setDg('Versi '+BUILD+' · server aktif: '+al.length+'/'+n.hub.buses.length+(al.length?' ('+al.map(b=>b.name).join(', ')+')':' (menyambung ulang…)')+(Object.keys(n.cn).length?' · pemain: '+(Object.keys(n.cn).length+1):''));
 if(document.visibilityState==='visible'&&navigator.wakeLock&&(!n.wl||n.wl.released))navigator.wakeLock.request('screen').then(l=>{if(NET===n)n.wl=l;else try{l.release()}catch(e){}}).catch(()=>{});
 if(n.shown&&!n.began)setSt(al.length?'Menunggu teman bergabung…':'Menyambung ulang ke server…')}

const newCode=()=>Array.from({length:4},()=>ROOM_CH[rnd(ROOM_CH.length)]).join('');

function hostMakeConn(bus,code,gid,sid){
 const tp='lpm4/'+code+'/g/'+gid;
 return{relay:true,pid:gid,bus,
  get readyState(){return bus.ok?'open':'closed'},
  send:t=>bus.pub(tp,{lpm:4,k:'d',sid,d:t}),
  close:()=>bus.pub(tp,{lpm:4,k:'bye',sid})}}

function hostMqttIn(n,bus,txt){if(NET!==n||!n.host)return;let m;try{m=JSON.parse(txt)}catch(e){return}
 if(!m||m.lpm!==4||typeof m.gid!=='string')return;
 const gid=m.gid,tp='lpm4/'+n.code+'/g/'+gid;
 if(m.k==='hi'){n.inHi=(n.inHi||0)+1;
  if(n.playing){bus.pub(tp,{lpm:4,k:'busy',sid:n.sid});return}
  const ex=Object.keys(n.cn).find(k=>n.cn[k]&&n.cn[k].pid===gid);
  if(ex==null&&![1,2,3].find(k=>!n.cn[k])){bus.pub(tp,{lpm:4,k:'full',sid:n.sid});return}
  bus.pub(tp,{lpm:4,k:'ok',sid:n.sid,bid:bus.id});return}
 if(m.sid&&m.sid!==n.sid)return;
 if(m.k==='join'){if(n.playing){bus.pub(tp,{lpm:4,k:'busy',sid:n.sid});return}
  let slot=Object.keys(n.cn).find(k=>n.cn[k]&&n.cn[k].pid===gid);
  if(slot!=null){slot=+slot;n.cn[slot]=hostMakeConn(bus,n.code,gid,n.sid);(n.seen=n.seen||{})[slot]=Date.now();rawSend(n.cn[slot],{t:'wl',you:slot,f:0,to:slot});sendRoster();return}
  slot=[1,2,3].find(k=>!n.cn[k]);if(!slot){bus.pub(tp,{lpm:4,k:'full',sid:n.sid});return}
  n.cn[slot]=hostMakeConn(bus,n.code,gid,n.sid);hostAdd(slot);return}
 const k=Object.keys(n.cn).find(s=>n.cn[s]&&n.cn[s].pid===gid);if(k==null)return;
 if(n.cn[k].bus!==bus)n.cn[k]=hostMakeConn(bus,n.code,gid,n.sid);
 if(m.k==='d'){try{inMsg(+k,JSON.parse(m.d))}catch(e){}}
 else if(m.k==='bye')hostLeft(+k)}

async function netEasyHost(){initAudio();netLeave();const tk=netTk;keepAlive(true);netWait('Menghubungi server ruangan…');
 if(typeof WebSocket==='undefined'){netFail('Peramban tidak mendukung WebSocket. Pakai cara manual.');return}
 if(tk!==netTk)return;
 const code=newCode(),sid='h_'+_rid(8);
 const n=NET=mkNet({host:true,code,sid,pl:{0:{ch:myChar,r:false}}});
 const topic='lpm4/'+code+'/h';
 const onReady=()=>{if(NET!==n)return;n.opened=true;
  if(!n.shown){n.shown=true;clearTimeout(n.to);roomScreen(code);n.iv=setInterval(hostTick,2000)}
  hostTick()};
 n.hub=mkRoomHub(topic,(bus,txt)=>hostMqttIn(n,bus,txt),onReady,()=>hostTick());
 n.to=setTimeout(()=>{if(NET===n&&!n.shown)netFail('Tidak bisa menghubungi server ruangan. Periksa koneksi internetmu, lalu coba lagi atau pakai cara manual.')},14000);
 hostTick()}

async function netEasyJoin(raw){const code=(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(code.length!==4){setSt('Masukkan kode 4 karakter.');return}
 if(typeof WebSocket==='undefined'){netFail('Peramban tidak mendukung WebSocket. Pakai cara manual.');return}
 initAudio();netLeave();const tk=netTk;keepAlive(true);netWait('Menyambung ke ruangan '+code+'…');
 if(tk!==netTk)return;
 const gid='g_'+_rid(10),hTopic='lpm4/'+code+'/h',gTopic='lpm4/'+code+'/g/'+gid;
 const n=NET=mkNet({host:false,code,gid,me:-1});
 let tryN=0,chosen=null;
 const sendHi=()=>{if(NET!==n||chosen)return;const al=n.hub.alive();
  if(al.length){tryN++;al.forEach(b=>b.pub(hTopic,{lpm:4,k:'hi',gid}));
   setSt(tryN<=2?'Mencari ruangan '+code+'…':'Menunggu host ruangan '+code+'… (percobaan '+tryN+')'+(tryN>5?' Pastikan temanmu masih di layar ruangan dan memakai versi '+BUILD+'.':''))}
  else setSt('Menghubungi server…');
  clearTimeout(n.rt);n.rt=setTimeout(sendHi,2200)};
 const sendJoin=()=>{if(NET!==n||n.began||!chosen)return;
  chosen.pub(hTopic,{lpm:4,k:'join',gid,sid:n.sid});
  clearTimeout(n.rt2);n.rt2=setTimeout(sendJoin,2000)};
 const onMsg=(bus,txt)=>{if(NET!==n)return;let m;try{m=JSON.parse(txt)}catch(e){return}
  if(!m||m.lpm!==4)return;
  if(m.k==='full'){clearTimeout(n.rt);clearTimeout(n.rt2);setSt('Ruangan penuh (maksimal 4 pemain).');return}
  if(m.k==='busy'){clearTimeout(n.rt);clearTimeout(n.rt2);setSt('Permainan di ruangan ini sedang berlangsung. Tunggu selesai lalu coba lagi.');return}
  if(m.k==='ok'&&!chosen&&typeof m.sid==='string'){
   chosen=bus;n.sid=m.sid;n.relayT=Date.now();clearTimeout(n.rt);
   n.hub.keepOnly(bus);
   n.dc={relay:true,bus,get readyState(){return bus.ok?'open':'closed'},send:t=>bus.pub(hTopic,{lpm:4,k:'d',gid,sid:n.sid,d:t}),close:()=>bus.pub(hTopic,{lpm:4,k:'bye',gid,sid:n.sid})};
   setSt('Ruangan ditemukan! Masuk lobi…');
   clearInterval(n.iv);n.iv=setInterval(()=>{if(NET===n&&n.dc&&Date.now()-n.relayT>35000)netClosed()},5000);
   sendJoin();return}
  if(bus!==chosen||(n.sid&&m.sid&&m.sid!==n.sid))return;
  if(m.k==='d'){n.relayT=Date.now();try{inMsg(0,JSON.parse(m.d))}catch(e){}}
  else if(m.k==='bye')netClosed()};
 const onReady=bus=>{if(NET!==n)return;if(!chosen){bus.pub(hTopic,{lpm:4,k:'hi',gid});if(!n.rt)n.rt=setTimeout(sendHi,2200)}else if(bus===chosen&&!n.began)sendJoin()};
 const updDg=()=>{if(NET!==n)return;const al=n.hub.alive();
  setDg('Versi '+BUILD+' · server: '+(chosen?chosen.name+(chosen.ok?' (tersambung)':' (menyambung ulang…)'):al.length+'/'+n.hub.buses.length+' aktif')+(tryN?' · mencari '+tryN+'x':''))};
 n.hub=mkRoomHub(gTopic,onMsg,onReady,updDg);
 n.poke=away=>{if(NET!==n)return;n.hub.poke(!!away);if(!chosen)setTimeout(sendHi,350);else if(!n.began)setTimeout(sendJoin,350)};
 n.dgi=setInterval(updDg,1000);
 n.rt=setTimeout(sendHi,1800);updDg()}
function netNoRtc(){showMenu('<h1>Tidak didukung</h1><p>Peramban ini tidak mendukung koneksi langsung (WebRTC). Coba Chrome, Safari, atau Firefox terbaru.</p><button class="main" id="mHome">Kembali</button>');$('mHome').onclick=home}
async function netHost(){if(!window.RTCPeerConnection)return netNoRtc();initAudio();netLeave();
 showMenu(`<h1>Buat ruangan</h1><p><b style="color:var(--lamp)">1.</b> Kirim kode ini ke temanmu.</p><textarea id="c1" readonly>Menyiapkan kode…</textarea><button id="nCopy">Salin kode</button>
 <p><b style="color:var(--lamp)">2.</b> Tempel kode balasan dari temanmu.</p><textarea id="c2" placeholder="Tempel kode balasan di sini"></textarea>
 <div class="row"><button id="nPaste">Tempel</button><button class="main" id="nGo">Sambungkan</button></div><p class="netst" id="st"></p><button id="mHome">Batal</button>`);
 $('mHome').onclick=home;$('nCopy').onclick=e=>copyTxt($('c1'),e.target);$('nPaste').onclick=e=>pasteTxt($('c2'),e.target);
 $('nGo').onclick=async()=>{try{const o=await unpack($('c2').value);if(o.t!=='answer'||!NET)throw 0;await NET.pc.setRemoteDescription({type:'answer',sdp:o.s});setSt('Menyambungkan…')}catch(e){setSt('Kode balasan tidak valid.')}};
 try{const pc=mkPC(),dc=pc.createDataChannel('lpm');NET=mkNet({pc,dc,host:true,pl:{0:{ch:myChar,r:false}}});watch(pc);wireDC(dc);
  await pc.setLocalDescription(await pc.createOffer());await gathered(pc);
  if(!NET||NET.pc!==pc)return;const code=await pack({t:'offer',s:pc.localDescription.sdp});const e=$('c1');if(e)e.value=code}
 catch(e){setSt('Gagal membuat kode.')}}
function netJoin(){if(!window.RTCPeerConnection)return netNoRtc();initAudio();netLeave();
 showMenu(`<h1>Gabung ruangan</h1><p><b style="color:var(--lamp)">1.</b> Tempel kode dari temanmu.</p><textarea id="c2" placeholder="Tempel kode ruangan di sini"></textarea>
 <div class="row"><button id="nPaste">Tempel</button><button class="main" id="nGo">Buat balasan</button></div>
 <div id="out" hidden><p><b style="color:var(--lamp)">2.</b> Kirim kode ini kembali ke temanmu.</p><textarea id="c1" readonly></textarea><button id="nCopy">Salin kode</button></div>
 <p class="netst" id="st"></p><button id="mHome">Batal</button>`);
 $('mHome').onclick=home;$('nPaste').onclick=e=>pasteTxt($('c2'),e.target);$('nCopy').onclick=e=>copyTxt($('c1'),e.target);
 $('nGo').onclick=async()=>{let pc;try{const o=await unpack($('c2').value);if(o.t!=='offer')throw 0;
   netLeave();pc=mkPC();NET=mkNet({pc,host:false,me:-1});watch(pc);pc.ondatachannel=e=>{NET.dc=e.channel;wireDC(e.channel)};
   setSt('Menyiapkan balasan…');await pc.setRemoteDescription({type:'offer',sdp:o.s});await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);
   if(!NET||NET.pc!==pc)return;const code=await pack({t:'answer',s:pc.localDescription.sdp});$('c1').value=code;$('out').hidden=false;setSt('Kirim kode balasan ke temanmu. Menunggu tersambung…')}
  catch(e){setSt('Kode ruangan tidak valid.')}}}

const netOthers=()=>Object.keys(NET.pl).map(Number).filter(k=>k!==NET.me);
const netSlots=()=>Object.keys(NET.pl).map(Number).sort((a,b)=>a-b);
function netWinsText(){return netSlots().map(k=>NET.wins[k]||0).join(' – ')}
function netScoreHtml(){return `<div class="sc">${netSlots().map(k=>`<div>${k===NET.me?'Kamu':'P'+(k+1)}<b>${NET.wins[k]||0}</b></div>`).join('<span>–</span>')}</div>`}
function sendRoster(){if(!NET||!NET.host)return;netSend({t:'ro',pl:netSlots().map(k=>[k,NET.pl[k].ch,NET.pl[k].r?1:0])});if(NET.lobby&&state==='menu'){lobbyOpp();lobbyLock()}}
function netPick(ch,r){if(!NET)return;NET.myReady=r;if(NET.host){NET.pl[0]={ch,r};sendRoster();netTryStart()}else{NET.pl[NET.me]={ch,r};netSend({t:'pk',ch,r,to:0})}}
function hostWatch(){if(!NET||!NET.host)return;const now=Date.now();for(const k in NET.cn){const c=NET.cn[k];if(c&&c.relay&&c.readyState==='open')rawSend(c,{t:'hb',f:0});if(c&&c.readyState==='open'&&now-((NET.seen||{})[k]||now)>35000)hostLeft(+k)}}
function hostAdd(slot,c){if(!NET)return;(NET.seen=NET.seen||{})[slot]=Date.now();if(!NET.hbi)NET.hbi=setInterval(hostWatch,4000);if(c)NET.cn[slot]=c;NET.pl[slot]={ch:0,r:false};delete NET.wins[slot];
 rawSend(NET.cn[slot],{t:'wl',you:slot,f:0,to:slot});
 if(!NET.began){NET.began=true;if(state!=='play')netLobby()}sendRoster()}
function hostLeft(slot){if(!NET||!NET.cn[slot])return;const oc=NET.cn[slot];delete NET.cn[slot];try{oc.close()}catch(e){}if(NET.seen)delete NET.seen[slot];delete NET.pl[slot];delete NET.wins[slot];
 if(NET.playing&&!NET.fin&&NET.alive&&NET.alive.has(slot)){hostRoute({t:'out',f:slot});netRecv({t:'out',f:slot})}
 sendRoster();if(state==='over'){const b=$('mAgain');if(b&&!b.hidden&&!netOthers().length){b.hidden=true;b.insertAdjacentHTML('beforebegin','<p>Semua pemain lain keluar.</p>')}}}
function netTryStart(){if(!NET||!NET.host||!NET.lobby||state!=='menu')return;const ks=netSlots();if(ks.length>=2&&ks.every(k=>NET.pl[k].r))startNet()}
function startNet(){tour=null;const ks=netSlots();NET.lobby=false;NET.playing=true;NET.fin=false;NET.alive=new Set(ks);NET.myReady=false;
 start('duel');netSend({t:'go',g:me.g,pl:ks.map(k=>[k,NET.pl[k].ch])});ks.forEach(k=>NET.pl[k].r=false)}
function netBoards(){NET.bd={};NET.fin=false;me.dead=false;const ss=netOthers();
 for(const k of ss){const b=makeBoard();b.colors=4;b.ch=NET.pl[k].ch;b.g=me.g.map(r=>r.slice());b.slot=k;NET.bd[k]=b}
 ai=NET.bd[ss[0]];netFocus(ss[0])}
function netFocus(k){const b=NET.bd&&NET.bd[k];if(!b)return;ai=b;NET.tgt=k;cpuChar=b.ch;
 $('cpuName').textContent=(Object.keys(NET.bd).length>1?'P'+(k+1)+' · ':'')+CHARS[b.ch].n;$('cpuSkill').textContent=CHARS[b.ch].s;face($('cpuFace'),b.ch);netChips()}
function netRefocus(){const b=Object.values(NET.bd).find(x=>!x.dead);if(b)netFocus(b.slot)}

/* ---------- stack kiriman (gaya Bust-a-Move 99) ---------- */
const STACK_MAX=9999,STACK_DROP=8,STACK_SHOW=10,STPOP=480,PAL=['#ff5a5f','#ffc53d','#35c28f','#4a9dff'];
const lanternX=i=>16+i*23;
function stackFx(b,n,mine){b.stPop=STPOP;b.hurtT=Math.max(b.hurtT||0,1600);if(mine){say('Kiriman +'+n+' masuk stack');tone(150,.14,'square',.06);tone(210,.12,'triangle',.05,.09)}}
function deliverStack(b){const n=Math.min(STACK_DROP,b.stack|0);if(n<=0)return;b.stack-=n;b.hurtT=Math.max(b.hurtT||0,1600);
 if(!CALM){b.stGone=420;b.stGoneN=n;b.stGoneAt=b.stack;for(let j=0;j<n&&b.stack+j<STACK_SHOW;j++){const x=lanternX(b.stack+j);for(let i=0;i<5;i++)b.fx.push({k:'spark',x,y:28,vx:(Math.random()-.5)*3,vy:Math.random()*2.5,t:0,life:300+Math.random()*200,c:i%2?'#ff9a2e':'#fff4dc'})}}
 addGarbage(b,n);
 if(b===me){say('Kiriman '+n+' bola mendarat!'+bonusMsg(b));tone(120,.32,'sawtooth',.06,0,55);tone(90,.2,'square',.05,.12)}}
const ropeY=(x,cp)=>{const u=x/W;return(1-u)*(1-u)*6+2*u*(1-u)*cp+u*u*6};
const lanternCache=[];
function spriteLantern(hot){const idx=hot?1:0;if(lanternCache[idx])return lanternCache[idx];
 const s=document.createElement('canvas');s.width=112;s.height=112;const g=s.getContext('2d');
 g.scale(2,2);g.translate(28,8);
 const f=hot?'#ff5a5f':'#ffb347';
 const gl=g.createRadialGradient(0,17,2,0,17,22);gl.addColorStop(0,hot?'rgba(255,90,95,.55)':'rgba(255,197,61,.5)');gl.addColorStop(1,'rgba(255,197,61,0)');g.fillStyle=gl;g.fillRect(-24,-4,48,48);
 g.strokeStyle='#14213d';g.lineWidth=1.4;g.beginPath();g.moveTo(0,0);g.lineTo(0,5);g.stroke();g.fillStyle='#14213d';g.fillRect(-4,5,8,3);
 const bd=g.createRadialGradient(-2.5,14,1,0,17,11);bd.addColorStop(0,'#fff4dc');bd.addColorStop(.45,f);bd.addColorStop(1,hot?'#b3262c':'#d9741a');
 g.fillStyle=bd;g.beginPath();g.ellipse(0,17,8.5,9.5,0,0,7);g.fill();g.lineWidth=1.6;g.stroke();
 g.strokeStyle='rgba(20,33,61,.4)';g.lineWidth=1;g.beginPath();g.ellipse(0,17,4,9.5,0,0,7);g.stroke();g.beginPath();g.moveTo(-8.3,17);g.lineTo(8.3,17);g.stroke();
 g.fillStyle='#14213d';g.fillRect(-3.5,26,7,3);g.strokeStyle=f;g.lineWidth=1.8;g.beginPath();g.moveTo(0,29);g.lineTo(0,34);g.stroke();
 return(lanternCache[idx]=s)}
function lantern(g,x,t,i,hot,sc,al,dy,y0){const sw=CALM?0:Math.sin(t/420+i*.9)*.13,fl=CALM?1:(hot?.85+.15*Math.sin(t/70+i*2.3):1);
 g.save();g.globalAlpha=al*fl;g.translate(x,y0+dy);if(sw)g.rotate(sw);const k=sc*1.18;if(k!==1)g.scale(k,k);
 g.drawImage(spriteLantern(hot),-28,-8,56,56);g.restore()}
function drawStack(g,b,t){const n=Math.min(STACK_MAX,b.stack|0),gone=b.stGone>0?(b.stGoneN|0):0;const v=Math.max(0,Math.min(1,b.stVis||0));if(n<=0&&!(gone>0)&&v<=.01)return;
 const hot=n>=6,vh=n>=STACK_DROP,pulse=CALM?1:.6+.4*Math.sin(t/150),sh=vh&&!CALM?Math.sin(t/38)*1.6:0,k0=b.stPop>0?1-b.stPop/STPOP:1,
  cp=18+(CALM?0:Math.sin(t/650)*2.2+sh),show=Math.min(n,STACK_SHOW);
 g.save();g.textAlign='center';g.globalAlpha=v;g.translate(0,-(1-v)*(1-v)*56);
 const gr=g.createLinearGradient(0,0,0,52);gr.addColorStop(0,'rgba(10,16,40,.84)');gr.addColorStop(.6,'rgba(10,16,40,.45)');gr.addColorStop(1,'rgba(10,16,40,0)');g.fillStyle=gr;g.fillRect(0,0,W,52);
 if(vh){g.fillStyle='rgba(255,90,95,'+(.1+.18*pulse)+')';g.fillRect(0,0,W,40)}
 /* tali berpilin yang melengkung, dengan kilau yang berjalan */
 const rope=()=>{g.beginPath();g.moveTo(0,6);g.quadraticCurveTo(W/2,cp,W,6)};
 g.lineCap='round';rope();g.strokeStyle='#7a4a1c';g.lineWidth=4;g.stroke();rope();g.strokeStyle='#e8b45a';g.lineWidth=2.4;g.stroke();
 rope();g.strokeStyle='rgba(255,244,200,.85)';g.lineWidth=1;g.setLineDash([2,4]);g.lineDashOffset=CALM?0:-t/35;g.stroke();g.setLineDash([]);
 /* bendera segitiga kecil di antara lampion */
 for(let i=0;;i++){const x=27.5+i*23;if(x>W-84)break;const y=ropeY(x,cp)+1,sw=CALM?0:Math.sin(t/360+i*1.1)*2.4;
  g.fillStyle=PAL[(i+1)%4];g.beginPath();g.moveTo(x-5,y);g.lineTo(x+5,y);g.lineTo(x+sw,y+11.5);g.closePath();g.fill();g.lineWidth=1;g.strokeStyle='rgba(20,33,61,.75)';g.stroke()}
 /* lampu kecil kelap-kelip sepanjang tali */
 for(let j=0,x=8;x<W-4;x+=13,j++){const y=ropeY(x,cp)+2.5,c=PAL[(j+(CALM?0:t/230|0))%4],a=CALM||n<=0?1:.55+.45*Math.sin(t/130+j*1.7);
  g.globalAlpha=a*.3*v;g.fillStyle=c;g.beginPath();g.arc(x,y,4.4,0,7);g.fill();g.globalAlpha=a*v;g.beginPath();g.arc(x,y,1.9,0,7);g.fill()}
 g.globalAlpha=v;
 /* penutupan: kilau putih menyapu tali dari kiri ke kanan sebelum tali terangkat */
 if(n<=0&&v<1&&!CALM){const sx=(1-v)*(W+90)-45,gs=g.createLinearGradient(sx-34,0,sx+34,0);gs.addColorStop(0,'rgba(255,244,220,0)');gs.addColorStop(.5,'rgba(255,244,220,.75)');gs.addColorStop(1,'rgba(255,244,220,0)');
  g.save();g.globalAlpha=v;g.fillStyle=gs;g.fillRect(sx-34,0,68,26);g.restore();
  for(let j=0;j<7;j++){const px=sx-30+j*10,py=ropeY(Math.max(0,Math.min(W,px)),cp)+3+Math.sin(j*2.1)*3;g.fillStyle=PAL[j%4];g.beginPath();g.arc(px,py,1.8,0,7);g.fill()}}
 /* lampion menggantung mengikuti lengkung tali */
 for(let i=0;i<show;i++){let sc=1;if(i===show-1&&k0<1)sc=k0<.5?.3+k0/.5*1.15:1.45-(k0-.5)/.5*.45;const x=lanternX(i),y0=ropeY(x,cp)+1;lantern(g,x,t,i,hot,sc,v,0,y0);
  if(!CALM)for(let m=0;m<2;m++){const ph=(t/650+i*.37+m*.5)%1;g.globalAlpha=(1-ph)*.9*v;g.fillStyle=m?'#fff4dc':'#ffe27a';g.beginPath();g.arc(x+Math.sin(ph*12+i)*5,y0+41+ph*16,1.4*(1-ph*.5),0,7);g.fill()}}
 g.globalAlpha=v;
 if(gone>0){const k=1-b.stGone/420;for(let j=0;j<gone;j++){const idx=(b.stGoneAt|0)+j;if(idx>=STACK_SHOW)continue;const x=lanternX(idx);lantern(g,x,t,idx,true,1+k*.25,(1-k)*v,k*k*78,ropeY(x,cp)+1)}}
 /* kiriman baru: cincin kilau + konfeti */
 if(n>0&&k0<1&&!CALM){const ox=lanternX(show-1),oy=ropeY(ox,cp)+24;
  g.lineWidth=2.2;g.strokeStyle='rgba(255,226,122,'+(.8*(1-k0))+')';g.beginPath();g.arc(ox,oy,6+k0*26,0,7);g.stroke();
  for(let j=0;j<18;j++){const a=-1.57+(j-8.5)*.2+Math.sin(j*7.3)*.3,sp=30+(j*37)%28,px=ox+Math.cos(a)*sp*k0,py=oy+Math.sin(a)*sp*k0+64*k0*k0;
   g.save();g.globalAlpha=(1-k0)*v;g.translate(px,py);g.rotate(k0*9+j);g.fillStyle=PAL[j%4];g.fillRect(-1.6,-2.6,3.2,5.2);g.restore()}}
 /* lencana jumlah */
 const nb=n>0?n:(b.stGoneN|0);
 if(nb>0){const bx=W-72,by=13,pp=()=>{g.beginPath();if(g.roundRect)g.roundRect(bx,by,64,30,12);else g.rect(bx,by,64,30)};
  pp();g.fillStyle='rgba(20,33,61,.94)';g.fill();
  if(!CALM){g.save();pp();g.clip();const sx=((t/9)%150)-45,sg=g.createLinearGradient(bx+sx,by,bx+sx+28,by+30);sg.addColorStop(0,'rgba(255,244,220,0)');sg.addColorStop(.5,'rgba(255,244,220,.25)');sg.addColorStop(1,'rgba(255,244,220,0)');g.fillStyle=sg;g.fillRect(bx,by,64,30);g.restore()}
  pp();g.lineWidth=2;g.strokeStyle=vh?'rgba(255,90,95,'+(.55+.45*pulse)+')':hot?'#ff9a2e':'#ffc53d';g.stroke();
  g.font='800 8px Nunito,sans-serif';g.fillStyle='#fff4dc';g.fillText('KIRIMAN',bx+32,by+10);
  const bs=k0<1&&!CALM?1+.5*Math.sin(Math.PI*k0)*(1-k0):1;g.save();g.translate(bx+32,by+26);g.scale(bs,bs);
  g.font='17px "Lilita One",sans-serif';g.fillStyle=vh?'#ff8a8f':hot?'#ffb347':'#ffc53d';g.fillText('+'+nb,0,0);g.restore()}
 g.restore()}

function netChips(){const el=$('foes'),app=document.querySelector('.app'),ks=NET&&NET.bd?Object.keys(NET.bd).map(Number):[];
 const on=ks.length>1;el.hidden=!on;app.classList.toggle('multi',on);if(!on)return;
 el.innerHTML=ks.map(k=>`<button class="chip ${k===NET.tgt?'on':''} ${NET.bd[k].dead?'x':''}" data-s="${k}"><canvas width="56" height="56"></canvas>P${k+1}${NET.bd[k].dead?' ✕':''}</button>`).join('');
 [...el.children].forEach(b=>{face(b.firstChild,NET.bd[+b.dataset.s].ch);b.onclick=()=>netFocus(+b.dataset.s)})}
/* serangan otomatis menyebar rata: kiriman dibagi ke semua lawan hidup, titik awal bergilir; makin banyak lawan, total kiriman sedikit dinaikkan */
const netAlive=()=>Object.values(NET.bd||{}).filter(b=>!b.dead).map(b=>b.slot);
function netNext(){const a=netAlive();if(!a.length)return null;NET.rr=((NET.rr||0)+1)%a.length;return a[NET.rr]}
function netAttack(n){const a=netAlive(),k=a.length;if(!k)return;const tot=Math.ceil(n*(1+.3*(k-1))),base=Math.floor(tot/k),rem=tot%k,off=NET.rr=((NET.rr||0)+1)%k;
 a.forEach((sl,i)=>{const c=base+(((i-off+k)%k)<rem?1:0);if(c>0)netSend({t:'gb',n:c,to:sl})})}
function netOut(){if(!NET||!me||me.dead||state!=='play')return;me.dead=true;say('Tersingkir! Menunggu pemenang…');
 if(NET.alive)NET.alive.delete(NET.me);netSend({t:'out'});outCheck()}
function outCheck(){if(NET&&NET.host&&NET.playing&&!NET.fin&&NET.alive&&NET.alive.size===1)hostFin([...NET.alive][0])}
function hostFin(w){NET.fin=true;NET.playing=false;netSend({t:'fin',w});applyFin(w)}
function applyFin(w){NET.fin=true;NET.wins[w]=(NET.wins[w]||0)+1;if(state!=='play')return;if(w!==NET.me&&NET.pl[w])cpuChar=NET.pl[w].ch;end(w===NET.me,true)}
function lobbyOpp(){const o=$('op');if(!o||!NET)return;const ks=netOthers();
 if(NET.closed||!ks.length){o.innerHTML=`<div class="opp"><div><small>Pemain 1/4</small><b>${NET.closed?'Ruangan ditutup':'Menunggu pemain lain…'}</b><span>${NET.closed?'Host keluar':'Pemain lain bisa bergabung dengan kode ruangan'}</span></div></div>`;return}
 o.innerHTML=ks.map(k=>{const p=NET.pl[k];return `<div class="opp"><canvas data-f="${p.ch}" width="128" height="128"></canvas><div><small>P${k+1}${k===0?' · Host':''}</small><b>${CHARS[p.ch].n}</b><span class="${p.r?'ok':''}">${p.r?'Sudah siap ✓':'Sedang memilih karakter…'}</span></div></div>`}).join('')+`<p class="netst">${ks.length+1}/4 pemain</p>`;
 o.querySelectorAll('canvas').forEach(c=>face(c,+c.dataset.f))}
function lobbyLock(){const b=$('nReady');if(!b||!NET)return;const none=NET.closed||!netOthers().length,r=NET.myReady&&!none;
 b.disabled=!!none;b.textContent=none?'Menunggu pemain lain…':r?(netSlots().every(k=>NET.pl[k]&&NET.pl[k].r)?'Memulai…':'Menunggu pemain lain… (ketuk untuk batal)'):'Siap bermain';
 const cs=$('cs');if(cs)[...cs.children].forEach(x=>x.disabled=r||!!x.dataset.lock)}
function netLobby(){if(!NET)return;state='menu';leaveArena(true,false);NET.lobby=true;NET.playing=false;NET.myReady=false;
 showMenu(`<h1>Pilih karakter</h1>${NET.code?`<p>Ruangan <b style="color:var(--lamp)">${NET.code}</b></p>`:''}${netScoreHtml()}<div class="roster" id="op"></div><p id="ci" class="ci">${info(myChar)}</p>${cards(myChar)}
 <div class="stk"><button class="main" id="nReady">Siap bermain</button></div><button id="mHome">Keluar ruangan</button>`);
 wireCards(i=>{myChar=i;$('ci').innerHTML=info(i);netPick(i,false)});
 $('nReady').onclick=()=>{if(!NET||NET.closed||!netOthers().length)return;netPick(myChar,!NET.myReady);lobbyLock()};
 $('mHome').onclick=home;netPick(myChar,false);lobbyOpp();lobbyLock()}
function netPost(){const p=$('mPick');if(p)p.hidden=true;const a=$('mAgain'),h=$('mHome');if(h)h.textContent='Keluar ruangan';
 if(a){a.textContent='Pilih karakter';a.onclick=netLobby;
  if(NET.closed||!netOthers().length){a.hidden=true;a.insertAdjacentHTML('beforebegin','<p>Tidak ada pemain lain di ruangan.</p>')}}}
function netSnap(){if(!NET||!me)return;
 netSend({t:'sn',g:me.g.map(r=>r.map(v=>v===null?-1:v)),p:me.parity,d:Math.round(me.drop*100)/100,cur:me.cur,nx:me.next,m:Math.round(me.meter),fr:Math.round(me.frozen),dk:Math.round(me.dark),wb:Math.round(me.wobble),lv:Math.round(me.love),st:me.stack|0})}
function netApply(m,bb){const b=bb||ai;if(!b||b.dead||!Array.isArray(m.g))return;
 const g=m.g.slice(0,40).map(r=>(Array.isArray(r)?r:[]).slice(0,COLS).map(v=>(v==null||v<0)?null:Math.min(8,v|0)));
 const par=m.p&1,drop=Number.isFinite(+m.d)?+m.d:0;
 if(par===b.parity){let n=0;for(let r=0;r<b.g.length&&n<60;r++)for(let c=0;c<b.g[r].length;c++){const o=b.g[r][c];
   if(o!==null&&(!g[r]||g[r][c]==null)){b.pops.push({...pos(b,r,c),c:o>=6?5:o,t:0});n++}}}
 else if(!CALM)b.dshift=-RH;
 b.g=g;b.parity=par;b.drop=drop;b.pend={};if(!b.shot&&netOk(m.cur)&&m.cur<6)b.cur=m.cur;if(m.nx>=0&&m.nx<6)b.next=m.nx|0;
 b.meter=Math.max(0,Math.min(100,+m.m||0));b.frozen=Math.max(0,+m.fr||0);b.dark=Math.max(0,+m.dk||0);b.wobble=Math.max(0,+m.wb||0);b.love=Math.max(0,+m.lv||0);
 const ns=Math.max(0,Math.min(STACK_MAX,m.st|0)),os=b.stack|0;if(ns>os)b.stPop=STPOP;else if(ns<os&&!CALM){b.stGone=420;b.stGoneN=os-ns;b.stGoneAt=ns}b.stack=ns}
function recvSkill(id,cols,A){if(!netOk(id)||!ai||me.dead)return;
 foeFx(id,me,null,cols);me.flash=500;me.hurtT=Math.max(me.hurtT||0,2000);skillFx(me,id,A);cutin={t:1600,id,mine:false};me.skFx={id,mine:false,t:0,dur:1900};if(!CALM)me.shake=Math.max(me.shake||0,260);if(A){A.aura=3000;A.atkT=2200;A.meter=0}
 [330,247,494,740].forEach((f,i)=>tone(f,.14,'sawtooth',.05,i*.07));
 netSnap();me.chkT=Math.max(me.chkT||0,720);hud()}
function netRecv(m){if(!NET||!m)return;const f=m.f,B=NET.bd&&NET.bd[f];
 switch(m.t){
  case'wl':NET.me=m.you|0;clearTimeout(NET.rt2);clearInterval(NET.dgi);if(!NET.hbi)NET.hbi=setInterval(()=>netSend({t:'hb',to:0}),3000);if(!NET.began){NET.began=true;if(state!=='play')netLobby()}break;
  case'ro':if(!NET.host&&Array.isArray(m.pl)){NET.pl={};for(const[k,c,r]of m.pl.slice(0,4))if(netOk(c))NET.pl[k|0]={ch:c,r:!!r};const p=NET.pl[NET.me];NET.myReady=!!(p&&p.r);
   if(NET.bd)for(const k in NET.bd){const b=NET.bd[k];if(!NET.pl[k]&&!b.dead){b.dead=true;if(NET.alive)NET.alive.delete(+k);if(NET.tgt==k)netRefocus();netChips()}}
   if(NET.lobby&&state==='menu'){lobbyOpp();lobbyLock()}}break;
  case'pk':if(NET.host&&!NET.playing&&NET.pl[f]&&netOk(m.ch)){NET.pl[f].ch=m.ch;NET.pl[f].r=!!m.r;sendRoster();netTryStart()}break;
  case'go':if(!NET.host&&Array.isArray(m.pl)){NET.pl={};for(const[k,c]of m.pl.slice(0,4))if(netOk(c))NET.pl[k|0]={ch:c,r:false};NET.alive=new Set(Object.keys(NET.pl).map(Number));NET.lobby=false;NET.playing=true;NET.fin=false;NET.myReady=false;tour=null;
   start('duel',Array.isArray(m.g)?m.g.slice(0,40).map(r=>(Array.isArray(r)?r:[]).slice(0,COLS).map(v=>v==null?null:Math.min(5,v|0))):null)}break;
  case'sh':if(state==='play'&&B&&!B.dead&&Number.isFinite(m.a)&&m.c>=0&&m.c<6){const a=Math.max(-1.4,Math.min(1.4,m.a));
   B.ang=a;B.cur=m.c|0;B.shot={x:SX,y:SY,vx:Math.sin(a)*LAJU,vy:-Math.cos(a)*LAJU,c:m.c|0};B.shotT=220;muzzle(B,a)}break;
  case'sn':if(state==='play'&&B){netApply(m,B)}break;
  case'gb':if(state==='play'&&!me.dead){const n=Math.min(99,Math.max(0,m.n|0));if(n){me.stack=Math.min(STACK_MAX,(me.stack|0)+n);stackFx(me,n,true);netSnap();hud()}}break;
  case'sk':if(state==='play')recvSkill(m.id,Array.isArray(m.cols)?m.cols.slice(0,6).map(v=>Math.max(0,Math.min(5,v|0))):[],B);break;
  case'out':if(NET.alive)NET.alive.delete(f);if(B){B.dead=true;if(NET.tgt===f)netRefocus();netChips()}outCheck();break;
  case'fin':if(!NET.host)applyFin(m.w|0);break;
  }}

function showMenu(html,cls){const m=$('menu');if(cls===undefined&&state==='menu'&&!document.querySelector('.app').classList.contains('duel'))cls='wide mid';m.className='menu'+(cls?' '+cls:'');m.innerHTML=html;m.hidden=false;m.scrollTop=0}
function home(){if(NET)netLeave();state='menu';ai=null;run=null;tour=null;fin=null;score=0;cutin=null;crossFx.length=0;if(fxOv)fxOv.hidden=true;$('cpuBox').hidden=true;$('foes').hidden=true;document.querySelector('.app').classList.remove('multi');$('bSkill').classList.add('off');document.querySelector('.app').classList.remove('duel');hud();resize();if(!document.hidden)draw(performance.now());
 level=Math.min(level,store.unlocked-1);
 showMenu(`<img class="home-bg" src="assets/home-bg.jpg" alt="" aria-hidden="true">
  <div class="hl"><div class="poster"><canvas id="poster" width="640" height="340" role="img" aria-label="Poster: para jagoan Letup Pasar Malam berpose di bawah lampu pasar malam"></canvas><div class="ptitle"><h1>Letup Pasar Malam</h1></div></div>
  <p class="intro">Bidik, lalu cocokkan 3 bola sewarna. Pilih jagoanmu dan jadilah juara pasar malam!</p></div>
  <div class="hr"><h1 class="htitle-desk">Letup Pasar Malam</h1><p class="intro-desk">Bidik, lalu cocokkan 3 bola sewarna. Pilih jagoanmu dan jadilah juara pasar malam!</p><div class="modes"><button class="main" id="mLevel">Arkade</button><button class="orange" id="mEndless">Endless - Roguelike</button>
 <button class="main" id="mDuel">Turnamen<span class="tag">vs AI</span></button><button class="blue" id="mNet">Multiplayer</button></div>

 <p class="how">HP: geser untuk membidik, lepas untuk menembak.<br>PC: mouse, atau ← → dan Spasi; ↑ untuk tukar.<br>Duel &amp; multiplayer: papan bersih tidak menang, buat papan lawan penuh!<br>Kiriman lawan antre dulu di stack (lampion di atas papan), lalu jatuh setelah kamu melempar bola.<br>Bola kelap-kelip (langka): kena tembakan, semua bola sewarna tembakanmu lenyap!</p><div class="mini"><button id="mInstall" hidden>Pasang Aplikasi</button><button id="mBk">Cadangan data</button><button id="mReset">Reset progres</button></div></div>`,'wide home');
 posterStart();$('mLevel').onclick=levelSelect;$('mEndless').onclick=rogueIntro;$('mDuel').onclick=selectChar;$('mNet').onclick=netMenu;$('mReset').onclick=confirmReset;$('mBk').onclick=()=>backupMenu();if(window.LPM_ON_HOME)window.LPM_ON_HOME()}
/* ---------- poster di menu utama ---------- */
function drawPoster(g,ms){const t=CALM?1300:ms,W=320,H=170;g.setTransform(2,0,0,2,0,0);g.globalAlpha=1;
 let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0b1330');gr.addColorStop(.62,'#1d2f55');gr.addColorStop(1,'#43407f');g.fillStyle=gr;g.fillRect(0,0,W,H);
 g.save();g.translate(160,100);g.rotate(t/9000);g.fillStyle='rgba(255,197,61,.07)';
 for(let i=0;i<14;i++){g.rotate(Math.PI*2/14);g.beginPath();g.moveTo(0,0);g.lineTo(-34,-260);g.lineTo(34,-260);g.fill()}g.restore();
 gr=g.createRadialGradient(160,92,6,160,92,105);gr.addColorStop(0,'rgba(255,197,61,.38)');gr.addColorStop(1,'rgba(255,197,61,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);
 for(let i=0;i<10;i++){const x=(i*53+17)%W,y=30+(i*37)%90,a=CALM?.7:.35+.65*Math.abs(Math.sin(t/520+i*1.9)),r=1.6+(i%3);
  g.globalAlpha=a;g.fillStyle='#fff4dc';g.beginPath();g.moveTo(x,y-r*2);g.lineTo(x+r*.6,y-r*.6);g.lineTo(x+r*2,y);g.lineTo(x+r*.6,y+r*.6);g.lineTo(x,y+r*2);g.lineTo(x-r*.6,y+r*.6);g.lineTo(x-r*2,y);g.lineTo(x-r*.6,y-r*.6);g.fill()}g.globalAlpha=1;
 for(let i=0;i<8;i++){const x=(i*41+30)%W,y=H-((t/34+i*29)%(H+30))+10;g.globalAlpha=.8;ball(g,x,y,i%5,8+(i%3)*2)}g.globalAlpha=1;
 g.fillStyle='#14213d';g.fillRect(0,H-34,W,34);g.fillStyle='#ffc53d';g.fillRect(0,H-34,W,2);
 for(let i=0;i<17;i++){g.fillStyle=i%2?'#fff4dc':'#ef4f5f';g.beginPath();g.moveTo(i*20,H-32);g.lineTo(i*20+20,H-32);g.lineTo(i*20+10,H-24);g.fill()}
 const chars=[[2,50,86,.85,0,0],[5,270,86,.85,8,2],[0,102,94,1.12,-14,1],[1,218,94,1.12,6,3],[3,160,80,1.62,-14,4]];
 for(const[id,x,y,sc,arm,ph]of chars){
  g.save();g.translate(x,y);g.scale(sc,sc);drawChar(g,id,t+ph*310,0,0,false,'idle');g.restore()}
 g.strokeStyle='#5b6aa3';g.lineWidth=1;const sag=x=>6+Math.sin(x/W*Math.PI)*13;
 g.beginPath();for(let x=0;x<=W;x+=8)g.lineTo(x,sag(x));g.stroke();
 for(let i=0;i<=16;i++){const x=i*20,y=sag(x),col=C[i%5][0];
  if(i%2){g.fillStyle=col;g.beginPath();g.moveTo(x-7,y);g.lineTo(x+7,y);g.lineTo(x,y+15);g.fill()}
  else{const on=CALM||Math.sin(t/230+i*1.7)>-.35;
   if(on){const h=g.createRadialGradient(x,y+4,1,x,y+4,13);h.addColorStop(0,'rgba(255,214,102,.6)');h.addColorStop(1,'rgba(255,214,102,0)');g.fillStyle=h;g.fillRect(x-13,y-9,26,26)}
   g.fillStyle=on?'#ffe277':'#7d6a2a';g.beginPath();g.arc(x,y+4,3.4,0,7);g.fill()}}}
function posterStart(){const c=$('poster');if(!c)return;const g=c.getContext('2d');
 const loop=t=>{if(!c.isConnected)return;if(!$('menu').hidden)drawPoster(g,t);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
function backupMenu(msg){const code=bkMake();
 showMenu(`<h1>Cadangan data</h1><p>Progresmu tersimpan di browser ini. Salin kode di bawah dan simpan (catatan atau chat) untuk jaga-jaga kalau game pindah alamat atau data browser terhapus.</p><textarea id="bkOut" readonly>${code}</textarea><button class="main" id="bkCopy">Salin kode</button><p>Punya kode cadangan? Tempel di sini untuk memulihkan. Data di perangkat ini akan tertimpa.</p><textarea id="bkIn" placeholder="Tempel kode LPM1... di sini"></textarea><button class="orange" id="bkLoad">Pasang kode</button><p id="bkMsg" style="min-height:1.2em">${msg||''}</p><button id="bkBack">Kembali</button>`);
 $('bkOut').onclick=e=>e.target.select();
 $('bkCopy').onclick=async()=>{const t=$('bkOut');t.select();let ok=false;try{await navigator.clipboard.writeText(code);ok=true}catch(e){try{ok=document.execCommand('copy')}catch(e2){}}$('bkMsg').textContent=ok?'Kode disalin.':'Tekan lama pada kotak kode, lalu pilih Salin.'};
 $('bkLoad').onclick=()=>{const r=bkRead($('bkIn').value);if(!r){$('bkMsg').textContent='Kode tidak valid atau terpotong. Pastikan disalin utuh.';return}
  store=Object.assign({best:0,unlocked:1,fx:store.fx,musik:store.musik,sfx:store.sfx},r);save();applyFx();backupMenu('Data berhasil dipulihkan.')};
 $('bkBack').onclick=home}
function confirmReset(){showMenu(`<h1>Reset progres?</h1><p>Semua level terbuka, rekor skor, karakter bos yang sudah kamu kalahkan, dan karakter hadiah akan dihapus. Tindakan ini tidak bisa dibatalkan.</p><button class="main" id="mNo">Batal</button><button id="mYes" style="background:var(--cabai);color:#fff">Ya, hapus semua</button>`);
 $('mNo').onclick=home;
 $('mYes').onclick=()=>{store={best:0,unlocked:1,fx:store.fx,musik:store.musik,sfx:store.sfx};try{localStorage.removeItem('lpm')}catch(e){}if(store.fx!=null||store.musik!=null||store.sfx!=null)save();level=0;myChar=0;cpuChar=1;diff=1;showMenu('<h1>Progres direset</h1><p>Permainan kembali seperti baru.</p><button class="main" id="mOk">Menu utama</button>');$('mOk').onclick=home}}
/* tombol musik & efek di menu jeda */
const TOMBOL_SUARA='<div class="row suara"><button id="bSound"></button><button id="bSfx"></button></div>';
function labelSuara(){for(const[id,ikon,nama,mati]of[['bSound','♪','Musik',musikMati],['bSfx','🔊','Efek',efekMati]]){const e=$(id);e.textContent=(mati?'✕':ikon)+' '+nama+(mati?' mati':' nyala');e.setAttribute('aria-pressed',!mati)}}
function pasangSuara(){$('bSound').onclick=()=>{musikMati=!musikMati;store.musik=musikMati?0:1;save();initAudio();labelSuara();musUpdate()};
 $('bSfx').onclick=()=>{efekMati=!efekMati;store.sfx=efekMati?0:1;save();initAudio();labelSuara()};labelSuara()}
/* multiplayer tidak bisa dijeda: menu pengaturan tampil, permainan tetap berjalan */
function menuNet(){if(state!=='play')return;if(!$('menu').hidden&&$('mTutup')){$('menu').hidden=true;$('menu').innerHTML='';return}
 showMenu('<h1>Pengaturan</h1><p>Permainan multiplayer tetap berjalan.</p>'+TOMBOL_SUARA+'<button class="main" id="mTutup">Kembali bermain</button><button id="mHome">Keluar</button>');
 pasangSuara();$('mTutup').onclick=menuNet;$('mHome').onclick=home}
function pause(){if(NET)return menuNet();if(state==='play'){state='pause';showMenu('<h1>Jeda</h1><button class="main" id="mGo">Lanjutkan</button><button id="mRe">Ulangi</button>'+TOMBOL_SUARA+'<button id="mHome">Menu utama</button>');pasangSuara();
 $('mGo').onclick=pause;$('mRe').onclick=()=>start(mode);$('mHome').onclick=home}
 else if(state==='pause'){state='play';$('menu').hidden=true;cdT=CD_N;cdG=0;cdPh=-1;bannerT=0;banner='';keys={}}}
const aimNow=()=>angle+(me.wobble>0?Math.sin(clock/230)*.3:0);
function shoot(manual=true){if(state!=='play'||cdT>0||me.dead||(manual&&me.love>0))return;const a=aimNow();if(fire(me,a)){if(NET)netSend({t:'sh',a:me.ang,c:me.shot.c});tone(300,.1,'square',.05,0,700)}}
/* Panah Asmara: selama aktif, papan korban menembak sendiri (jeda AUTO_JEDA ms setelah bola menempel) */
function autoFire(b,dt){if(state!=='play'||!(b.love>0)){b.auto=0;return}
 if(b.shot||(b.auto-=dt)>0)return;b.auto=AUTO_JEDA;if(b===me)shoot(false);else fire(b,0)}
function swap(){if(state==='play'&&!(cdT>0)&&!me.shot){[me.cur,me.next]=[me.next,me.cur];tukarT=performance.now();tone(440,.05)}}

/* setelah bola menempel */
function resolve(b,isMe){const{popped,dropped}=land(b);if(b.bombHit){b.bombHit=false;if(isMe){say('BOOM!  '+popped+' bola meledak');}boomSnd()}if(b.bonusHit){b.bonusHit=false;b.flash=300;if(isMe){say('Bola Bonus!  Satu warna disapu');[523,659,784,1047].forEach((f,i)=>tone(f,.12,'triangle',.08,i*.06))}}if(b.last&&!CALM)impact(b,b.last.x,b.last.y,(C[b.lastC]||C[5])[0],10);
 let gain=popped*10+(dropped?20*2**Math.min(dropped,9):0);if(mode==='endless'&&run)gain=rogueGain(popped,dropped);
 if(isMe){score+=gain;if(popped){for(let i=0;i<Math.min(popped,6);i++)tone(500+i*110,.07,'sine',.09,i*.05)}else tone(180,.05,'triangle',.08);
  if(dropped){tone(900,.35,'sawtooth',.04,.2,150);say('Rontok '+dropped+'!  +'+gain)}}
 b.shots++;
 if(popped>=4||dropped>=2)b.joyT=Math.max(b.joyT||0,dropped>=2?780:600);
 if(mode==='duel'&&empty(b))refillBoard(b,isMe);
 if(isMe&&mode==='endless'&&run){armShot(b,popped,dropped);skillTriggers(popped,dropped,gain)}
 if(ai&&popped&&!(b.jeda>0))b.meter=Math.min(100,b.meter+popped*5+dropped*8);
 if(ai){const foe=isMe?ai:me,send=Math.max(0,popped-3)+dropped;
  /* gaya Bust-a-Move 99: serangan lawan antre di stack dulu, lalu semuanya dijatuhkan setelah pemain melempar bola (kena atau meleset, tanpa tangkisan) */
  if(send){if(NET){if(isMe&&!me.dead)netAttack(send)}else{foe.stack=Math.min(STACK_MAX,(foe.stack|0)+send);stackFx(foe,send,foe===me)}}
  if((b.stack|0)>0&&(!NET||isMe))deliverStack(b)}
 if(mode==='level'){if(b.shots%(7-(level/7|0))===0){b.drop+=RH/2;if(!CALM)b.dshift=-RH/2;if(isMe)tone(90,.25,'sawtooth',.08)}}
 else if(b.shots%(mode==='endless'?pushEvery():9)===0){if(mode==='endless'&&run.hold>0){run.hold--;say('Baris tertahan!')}else{pushRow(b);if(mode==='endless')rogueRow(b)}}
 if(mode==='endless')rogueScore(b,popped,dropped);
 reload(b);hud();
 if(ai&&!NET&&overflow(isMe?ai:me))return end(isMe);
 if(NET&&isMe)netSnap();
 if(NET){if(isMe&&overflow(b))netOut();return}
 if(mode==='endless')return rogueAfter(b);
 if(empty(b))end(isMe);else if(overflow(b))end(!isMe)}

/* komputer: coba banyak sudut, pilih hasil terbaik */
function trial(b,a){const s={x:SX,y:SY,vx:Math.sin(a)*LAJU,vy:-Math.cos(a)*LAJU};
 for(let i=0;i<300;i++){advance(b,s);if(hits(b,s.x,s.y))break}
 const[r,c]=cellFor(b,s.x,s.y),copy={g:b.g.map(x=>x.slice()),parity:b.parity,drop:b.drop};set(copy,r,c,b.cur);
 const g=group(copy,r,c,b.cur),y=pos(b,r,c).y;
 if(g.length>=3){for(const[p,q]of g)copy.g[p][q]=null;return 100+g.length*10+floating(copy).length*20}
 return g.filter(([p,q])=>get(copy,p,q)!==null).length*12-y/10-(y+R>DEAD?500:0)}
function level_(){const d=DIFF[diff],i=tour?tour.i:0;const boss=ai&&tour&&ai.ch>=BASE&&ai.ch<9;return{wait:d.wait*(1-i*.07)*(boss?.9:1),err:d.err*(1-i*.14)*(boss?.8:1)}}
function think(){let best=0,bv=-1e9;for(let a=-1.3;a<=1.3;a+=.05){const v=trial(ai,a)+Math.random();if(v>bv){bv=v;best=a}}
 const err=level_().err+(ai.wobble>0?.25:0)+(ai.dark>0?.45:0);
 fire(ai,Math.max(-1.35,Math.min(1.35,best+(Math.random()-.5)*2*err)))}
function cpuTurn(dt){if(ai.frozen>0)return;
 if(ai.love>0){autoFire(ai,dt);aiWait=Math.max(aiWait,300)}
 if(ai.meter>=100){if((ai.full+=dt)>1500){ai.full=0;useSkill(ai,me)}}
 if(state==='play'&&!ai.shot&&!(ai.lock>0)&&!(ai.love>0)&&(aiWait-=dt)<=0){think();aiWait=level_().wait}}

function step(b,isMe,dt){
 const wasBrk=b.wobble>0;
 for(const k of['frozen','dark','wobble','flash','aura','atkT','hurtT','shotT','joyT','glare','lock','love','jeda','stPop','stGone','shake','dsHold','heat','snap'])if(b[k]>0)b[k]-=dt;
 if(wasBrk&&!(b.wobble>0))fixCannon(b);
 if(b.shk&&(b.shk.w-=dt)<=0){b.shake=b.shk.d;b.shk=null}
 /* penanda stack: muncul meluncur dari atas, lalu terangkat dan memudar halus setelah lampion berjatuhan */
 b.stVis=Math.max(0,Math.min(1,(b.stVis||0)+(((b.stack|0)>0||b.stGone>200)?dt/300:-dt/(CALM?250:600))));
 if(b.shot){for(let i=0;i<dt/8;i++){
   if(advance(b,b.shot)==='wall'&&isMe)tone(220,.03);
   if(hits(b,b.shot.x,b.shot.y)){if(NET&&!isMe)b.shot=null;else resolve(b,isMe);break}}}
 compact(b.falls,f=>{f.vy+=dt*.03;f.x+=f.vx;f.y+=f.vy;return f.y<H+R});
 compact(b.pops,p=>(p.t+=dt)<280);
 if(b.kick>0)b.kick-=dt;
 b.fz=b.frozen>0?b.fz+dt:0;
 if(b.wobble>0&&!CALM){const a=isMe?aimNow():(b.shot?b.ang:0),x=SX+Math.sin(a)*34,y=SY-Math.cos(a)*34;
  if(Math.random()<.4)b.fx.push({k:'spark',x,y,vx:(Math.random()-.5)*5,vy:-1-Math.random()*4,t:0,life:240,c:Math.random()<.5?'#ffd166':'#9fe8ff'});
  if(Math.random()<.12)b.fx.push({k:'smoke',x,y,vx:(Math.random()-.5),vy:-.8-Math.random(),t:0,life:700,r:5+Math.random()*5})}
 for(const k in b.pend){const q=b.pend[k],o=q.t;q.t+=dt;if(o<q.dur&&q.t>=q.dur){const[y,x]=k.split(',').map(Number),p=pos(b,y,x);b.chkT=320;if(get(b,y,x)!==null){impact(b,p.x,p.y,'#fff4dc',8);if(q.q)quake(b,p.x,p.y,q.q)}}if(q.t>q.dur+50)delete b.pend[k]}
 if(b.hit&&(b.hit.t+=dt)>320)b.hit=null;
 if(b.qk&&b.qk.length){for(const q of b.qk){q.t+=dt;if(!q.f&&q.t>=0){q.f=1;quakeFx(b,q)}}compact(b.qk,q=>q.t<q.dur)}
 if(b.terror>0)b.terror-=dt;if(b.pow>0)b.pow-=dt;
 if(b.skFx){b.skFx.t+=dt;if(b.skFx.t>=b.skFx.dur)b.skFx=null}
 if(b.sir){const z=b.sir;z.t+=dt;if(!z.done&&z.t>=z.go){z.done=true;if(z.real)scrambleCells(b,z.cells)}if(z.t>=z.end)b.sir=null}
 if(!(b.dsHold>0)){b.dshift*=Math.pow(.99,dt);if(Math.abs(b.dshift)<.3)b.dshift=0}
 if(b.shot&&!CALM)b.fx.push({k:'dot',x:b.shot.x+(Math.random()-.5)*14,y:b.shot.y+(Math.random()-.5)*14,vx:0,vy:.3,t:0,life:220,r:2+Math.random()*3,c:C[b.shot.c]?C[b.shot.c][0]:'#fff'});
 compact(b.fx,p=>{p.x+=p.vx;p.y+=p.vy;if(p.k==='chunk')p.vy+=.35;else if(p.k==='flake'){p.vx=Math.sin(p.t/500+p.rot)*.5}else if(p.k!=='star'){p.vx*=.95;p.vy*=.95}else{p.vx*=.985;p.vy*=.985}return(p.t+=dt)<p.life});
 if(b.fx.length>180)b.fx.splice(0,b.fx.length-180)}

/* ---------- meriam & efek ---------- */
function muzzle(b,a){b.kick=200;b.ang=a;if(CALM)return;const x=SX+Math.sin(a)*50,y=SY-Math.cos(a)*50,col=(C[b.cur]||C[5])[0];
 b.mcol=col;b.heat=900;
 b.fx.push({k:'flash',x,y,vx:0,vy:0,t:0,life:150,r:34},{k:'ring',x,y,vx:0,vy:0,t:0,life:300,r:44,c:col},{k:'ring',x,y,vx:0,vy:0,t:0,life:420,r:66,c:'#fff4dc'},{k:'ring',x:SX,y:SY,vx:0,vy:0,t:0,life:360,r:52,c:col});
 for(let i=0;i<24;i++){const q=a+(Math.random()-.5)*1.5,v=2+Math.random()*6;b.fx.push({k:'spark',x,y,vx:Math.sin(q)*v,vy:-Math.cos(q)*v,t:0,life:240+Math.random()*260,c:i%3?col:'#fff4dc'})}
 for(let i=0;i<8;i++)b.fx.push({k:'smoke',x,y,vx:(Math.random()-.5)*2.6+Math.sin(a)*1.2,vy:(Math.random()-.5)*1.6-.5-Math.cos(a)*1.2,t:0,life:520,r:5+Math.random()*6});
 /* selongsong emas terlontar ke samping */
 b.fx.push({k:'chunk',x:SX+Math.cos(a)*12,y:SY+Math.sin(a)*12-10,vx:Math.cos(a)*(2+Math.random()*2),vy:-3-Math.random()*2,t:0,life:700,r:5,c:'#ffd166',rot:Math.random()*6,spin:.02})}
/* pelontar pulih: kilau hijau-putih + dentingan naik */
function fixCannon(b){if(CALM)return;const a=b.ang||0,x=SX+Math.sin(a)*34,y=SY-Math.cos(a)*34,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
 add({k:'ring',x:SX,y:SY,life:520,r:70,c:'#7dffb0'});add({k:'ring',x,y,life:380,r:46,c:'#fff'});add({k:'flash',x,y,life:200,r:34});
 for(let i=0;i<10;i++){const q=Math.random()*6.283;add({k:'star',x:SX+Math.cos(q)*14,y:SY-26+Math.sin(q)*14,vx:Math.cos(q)*1.6,vy:-1-Math.random()*2.2,life:700,r:5+Math.random()*5,c:i%2?'#9dffc4':'#fff4dc',rot:Math.random()*6})}
 b.heat=500;tone(660,.12,'triangle',.05,0,880);tone(990,.14,'triangle',.05,.09,1320);tone(1480,.2,'sine',.04,.18)}
function impact(b,x,y,col,n){if(CALM)return;b.hit={x,y,t:0};
 b.fx.push({k:'ring',x,y,vx:0,vy:0,t:0,life:240,r:26,c:col},{k:'ring',x,y,vx:0,vy:0,t:0,life:380,r:42,c:'#fff4dc'});
 for(let i=0;i<n;i++){const q=i/n*Math.PI*2+Math.random()*.4,v=2+Math.random()*3;b.fx.push({k:'spark',x:x+Math.cos(q)*R*.8,y:y+Math.sin(q)*R*.8,vx:Math.cos(q)*v,vy:Math.sin(q)*v,t:0,life:240+Math.random()*160,c:i%2?col:'#fff4dc'})}}
function heart(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.moveTo(x,y+r);g.bezierCurveTo(x-r*1.6,y-r*.1,x-r*.8,y-r*1.3,x,y-r*.4);g.bezierCurveTo(x+r*.8,y-r*1.3,x+r*1.6,y-r*.1,x,y+r);g.fill()}
function skillFx(b,id,user){if(CALM)return;
 if(id===15){const rr=Math.random,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
  add({k:'ring',x:SX,y:DEAD/2,life:680,r:160,c:'#4ade80'});
  for(let i=0;i<26;i++)add({k:'star',x:rr()*W,y:DEAD*.2+rr()*DEAD*.7,vx:(rr()-.5)*1.4,vy:-1.2-rr()*2.6,life:750+rr()*500,r:3+rr()*5,c:i%3?'#4ade80':'#fde047',rot:rr()*6})}
 if(id===14){b.terror=TER;laserFx(b);if(NET&&b!==me)sirVisit(b,bestCluster(b),false)}if(id===13){const rr=Math.random,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});add({k:'ring',x:SX,y:DEAD/2,life:700,r:170,c:'#ff8fb8'});
 for(let i=0;i<36;i++)add({k:'heart',x:rr()*W,y:DEAD*.3+rr()*DEAD*.7,vx:(rr()-.5)*1.5,vy:-1-rr()*3,life:900+rr()*600,r:5+rr()*8,c:i%3?'#ff5c8a':'#ffc2d4'})}if(id===12)clawStrike(b);if(id===4||id===6||id===9||id===11)iceBurst(b,id);if(id===0||id===8||id===10)breakCannon(b);if(id===5||id===8||id===11)sparkleBurst(b,id);const rr=Math.random,add=o=>b.fx.push({vx:0,vy:0,t:0,...o}),
 col=['#4fd68a','#ff8fb8','#d9a066','#ff9a2e','#cfd3ee','#ffe277','#bfeaff','#ff4d3d','#b06cf0','#2c8a6b','#f43f5e','#ffd166','#ff9a2e','#ff5c8a','#ff1744','#4ade80'][id];
 if(id===3)swordFx(b);
 if(id===7)dragonFx(b,user);
 if(id===11){add({k:'slash',x:0,y:b.drop+30,life:380,c:'#fff'});
  for(let i=0;i<24;i++)add({k:'spark',x:i*14,y:b.drop+4,vx:(rr()-.5)*3,vy:2+rr()*4,life:420,c:i%2?col:'#fff4dc'})}
 if(id===4||id===6||id===9||id===11){add({k:'ring',x:SX,y:DEAD/2,life:520,r:150,c:col});
  for(let i=0;i<34;i++)add({k:'dot',x:rr()*W,y:rr()*DEAD*.6,vx:(rr()-.5)*2,vy:2+rr()*4,life:900,r:2+rr()*4,c:i%3?col:'#fff'})}
 if(id===0||id===8||id===10)for(let i=0;i<24;i++){const L=rr()<.5;add({k:'dot',x:L?-8:W+8,y:rr()*DEAD,vx:(L?1:-1)*(4+rr()*5),vy:(rr()-.5)*3,life:800,r:3+rr()*3,c:i%3?col:'#fff4dc'})}
 if(id===5||id===8||id===11){add({k:'ring',x:SX,y:DEAD/2,life:560,r:170,c:col});
  for(let i=0;i<30;i++)add({k:'dot',x:rr()*W,y:rr()*DEAD,vx:0,vy:-.6-rr()*1.6,life:900,r:2+rr()*3,c:i%2?col:'#fff'})}}
/* ---------- Gempuran Api (Raka): Naga Api raksasa melintas penuh lintas layar (dari papan pemain melintasi tengah ke papan lawan sambil menyembur api) ---------- */
const DRAGON_IMG=new Image();DRAGON_IMG.src='assets/fx/fire-dragon.png?v=1.1.9';
function dragonFx(target,user){if(CALM)return;
 const fromMe=target!==me,dir=fromMe?1:-1,seed=Math.random()*1000,cy=target.drop+target.dshift;
 // 1. Sinematik naga raksasa di kanvas overlay penuh (melintas utuh tanpa terpotong tepi papan & di atas flash cut-in!)
 crossFx.push({k:'dragon',t:0,dur:2350,fromMe,seed});
 // 2. Efek bara, retakan langit-langit, gelombang kejut & getaran di papan lawan tepat saat naga tiba menyembur api
 target.dsHold=1280;target.shk={w:1220,d:650};
 target.fx.push({vx:0,vy:0,t:-1050,k:'dragon',dir,y:cy,life:1350,seed});
 // Efek suara auman naga saat muncul + deru semburan api + dentuman langit-langit
 tone(145,.48,'sawtooth',.08,0,58);tone(220,.42,'triangle',.065,.05,88);tone(310,.26,'sawtooth',.045,.12,145);
 if(ac&&!efekMati){try{bnoise(.85,.20,ac.currentTime+1.05,400)}catch(e){}}
 tone(65,.55,'sine',.14,1.25,34);tone(175,.38,'sawtooth',.065,1.15,68);tone(520,.28,'triangle',.05,1.2,230)}
function drawDragonBreath(g,mx,my,ang,len,spread,e,seed){
 g.save();const baseA=g.globalAlpha;g.translate(mx,my);g.rotate(ang);
 const ph=e*.028;
 const gr=g.createRadialGradient(len*.38,0,5,len*.38,0,len*.78);
 gr.addColorStop(0,'rgba(255,248,200,.78)');gr.addColorStop(.45,'rgba(255,115,24,.48)');gr.addColorStop(1,'rgba(239,68,68,0)');
 g.fillStyle=gr;g.beginPath();g.ellipse(len*.4,0,len*.78,spread*1.5,0,0,7);g.fill();
 for(const[col,lK,sK,off]of[['rgba(220,38,38,.92)',1.08,1.12,0],['rgba(255,122,24,.96)',.90,.80,1.2],['rgba(255,216,72,.98)',.68,.50,2.4],['#fffbe6',.40,.24,3.6]]){
  g.fillStyle=col;g.beginPath();g.moveTo(-4,0);
  const w1=spread*sK*(.85+.24*Math.sin(ph+off)),w2=spread*sK*(.85+.24*Math.cos(ph*1.2+off));
  g.quadraticCurveTo(len*lK*.45,-w1*.75,len*lK,-w1*.35+Math.sin(ph*1.4+off)*6);
  g.quadraticCurveTo(len*lK*1.12,Math.sin(ph*1.7+off)*5,len*lK,w2*.35+Math.cos(ph*1.3+off)*6);
  g.quadraticCurveTo(len*lK*.45,w2*.75,-4,0);g.closePath();g.fill();
 }
 for(let i=0;i<14;i++){
  const p=((e*.0045+i/14+seed*.01)%1),bx=6+p*len*1.12,by=Math.sin(ph*.9+i*2.3)*spread*(.25+p*.85);
  g.globalAlpha=baseA*(1-p)*.95;g.fillStyle=i%3===0?'#fffbe6':i%3===1?'#ffd166':'#ff5a1f';
  g.beginPath();g.arc(bx,by,(3.5+p*5.5)*(1-p*.5),0,7);g.fill();
 }
 g.restore()}
function drawDragon(g,p){
 // Efek bara langit-langit & hujan percikan api di papan target tepat saat naga melintas di atasnya
 const e=p.t,cl=x=>Math.max(0,Math.min(1,x)),dir=p.dir||1,cy=p.y,
  rg=n=>{const x=Math.sin(p.seed+n*12.9898)*43758.5453;return x-Math.floor(x)};
 const flyMs=900,u=cl(e/flyMs),out=cl((p.life-e)/340);
 g.save();
 const reach=cl(u*1.15);
 if(reach>0){
  const fade=cl(1-(e-650)/680)*out;
  const rx0=dir>0?0:W*(1-reach),rx1=dir>0?W*reach:W;
  g.globalAlpha=fade*.95;g.lineCap='round';
  g.strokeStyle='rgba(220,38,38,.92)';g.lineWidth=18*fade+3;g.beginPath();g.moveTo(rx0,cy);g.lineTo(rx1,cy);g.stroke();
  g.strokeStyle='#ff9a2e';g.lineWidth=10*fade+2;g.beginPath();g.moveTo(rx0,cy);g.lineTo(rx1,cy);g.stroke();
  g.strokeStyle='#fffbe6';g.lineWidth=4*fade+1;g.beginPath();g.moveTo(rx0,cy);g.lineTo(rx1,cy);g.stroke();
  g.strokeStyle='#ffd166';g.lineWidth=2;
  for(let i=0;i<11;i++){
   const cx0=(i+.3+rg(i)*.4)*W/11;if(cx0<rx0||cx0>rx1)continue;
   const lg=18+rg(i+20)*36;g.beginPath();let kx=cx0,ky=cy;g.moveTo(kx,ky);
   for(let k=1;k<=4;k++){kx+=(rg(i*7+k)-.5)*16;ky+=lg/4;g.lineTo(kx,ky)}g.stroke();
  }
 }
 for(let i=0;i<36;i++){
  const xi=rg(i+60)*W,prog=dir>0?xi/W:(W-xi)/W,bt=prog*flyMs*.8,age=e-bt;
  if(age<0||age>780)continue;
  const k=age/780,sx=xi+(rg(i+90)-.5)*60*k+dir*28*k,sy=cy+10+(.07+rg(i+30)*.18)*age+.0002*age*age;
  g.globalAlpha=out*(1-k);g.fillStyle=i%3===0?'#fffbe6':i%3===1?'#ffd166':'#ff5a1f';
  if(i%4===0)star4(g,sx,sy,2.8+rg(i)*3.8*(1-k),k*6+i);
  else{g.beginPath();g.arc(sx,sy,2.2+rg(i)*3.2*(1-k),0,7);g.fill()}
 }
 if(e>220){
  const k=cl((e-220)/580);g.globalAlpha=out*(1-k);
  g.strokeStyle='#ffe277';g.lineWidth=6*(1-k)+1;g.beginPath();g.ellipse(W/2,cy+12,26+k*240,10+k*48,0,0,7);g.stroke();
  g.strokeStyle='#ff5a1f';g.lineWidth=3.5*(1-k)+1;g.beginPath();g.ellipse(W/2,cy+12,12+k*185,6+k*32,0,0,7);g.stroke();
  const fl=cl(1-(e-220)/360);if(fl>0){g.globalAlpha=fl*.32;g.fillStyle='#ff7a18';g.fillRect(0,0,W,H)}
 }
 g.restore()}
function drawCrossFx(t){
 if(!fxOv||!fxCtx)return;
 if(!crossFx.length||CALM||state!=='play'){if(!fxOv.hidden)fxOv.hidden=true;return}
 if(fxOv.hidden)fxOv.hidden=false;
 const vw=innerWidth,vh=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
 const tw=Math.round(vw*dpr),th=Math.round(vh*dpr);
 if(fxOv.width!==tw||fxOv.height!==th){fxOv.width=tw;fxOv.height=th}
 fxCtx.setTransform(dpr,0,0,dpr,0,0);
 fxCtx.clearRect(0,0,vw,vh);
 const rMe=cv.getBoundingClientRect(),rFoe=cpuCv&&!$('cpuBox').hidden?cpuCv.getBoundingClientRect():null;
 const cl=x=>Math.max(0,Math.min(1,x));
 for(const p of crossFx){
  if(p.k!=='dragon')continue;
  const e=p.t,dur=p.dur;
  const fromR=p.fromMe?rMe:(rFoe&&rFoe.width>10?rFoe:rMe);
  const toR=p.fromMe?(rFoe&&rFoe.width>10?rFoe:rMe):rMe;
  const dir=(toR.left+toR.width*.5)>=(fromR.left+fromR.width*.5)?1:-1;
  // Titik jalur lintas layar (C1 Hermite spline agar badan naga melengkung luwes di 60fps!):
  // P0=Raka -> P1=naik gagah di papan asal -> P2=tiba di papan lawan -> P3=menyapu habis papan lawan
  const p0={x:fromR.left+fromR.width*.24,y:fromR.top+fromR.height*.82};
  const p1={x:fromR.left+fromR.width*(dir>0?.62:.16),y:fromR.top+fromR.height*.34};
  const p2={x:toR.left+toR.width*(dir>0?.18:.82),y:toR.top+toR.height*.26};
  const p3={x:toR.left+toR.width*(dir>0?1.16:-.16),y:toR.top+toR.height*.29};
  const m0x=(p1.x-p0.x)*1.08,m0y=(p1.y-p0.y)*1.08;
  const m1x=(p2.x-p0.x)*.5,m1y=(p2.y-p0.y)*.5;
  const m2x=(p3.x-p1.x)*.5,m2y=(p3.y-p1.y)*.5;
  const m3x=(p3.x-p2.x),m3y=(p3.y-p2.y);
  const herm=(a,b,ma,mb,u)=>{const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a+(u3-2*u2+u)*ma+(-2*u3+3*u2)*b+(u3-u2)*mb};
  const curvePt=ms=>{
   let x,y;
   if(ms<0){const k=ms/520;x=p0.x+m0x*k;y=p0.y+m0y*k}
   else if(ms<520){const u=ms/520;x=herm(p0.x,p1.x,m0x,m1x,u);y=herm(p0.y,p1.y,m0y,m1y,u)}
   else if(ms<1280){const u=(ms-520)/760;x=herm(p1.x,p2.x,m1x,m2x,u);y=herm(p1.y,p2.y,m1y,m2y,u)}
   else{const u=(ms-1280)/1070;x=herm(p2.x,p3.x,m2x,m3x,u);y=herm(p2.y,p3.y,m2y,m3y,u)}
   return{x,y:y+Math.sin(ms*.009)*13*cl(ms/240)}
  };
  const scK=e<520?(.62+.38*(1-(1-e/520)*(1-e/520))):(e<1280?1.05:1.12);
  const str=e<520?0:(e<1280?.25*(e-520)/760:1);
  const baseSc=Math.max(.75,Math.min(1.55,Math.min(fromR.width,toR.width)/260))*scK;
  const DW=256*baseSc,DH=128*baseSc;
  const frames=DRAGON_IMG.naturalWidth>=1900?8:4;
  const fi=((e/65)|0)%frames;
  const fadeIn=cl(e/140),fadeOut=cl((dur-e)/260),al=fadeIn*fadeOut;

  // Sampel kurva berdasarkan panjang busur (arc-length) agar panjang tubuh naga presisi & tidak melar/gepeng saat berbelok
  const S=64,pts=[];
  let cumD=0;
  for(let k=0;k<S;k++){
   const pt=curvePt(e-k*12);
   if(k>0)cumD+=Math.hypot(pt.x-pts[k-1].x,pt.y-pts[k-1].y);
   pts.push({x:pt.x,y:pt.y,d:cumD});
  }
  const sampleSpine=dist=>{
   let k=0;
   while(k<S-2&&pts[k+1].d<dist)k++;
   const a=pts[k],b=pts[k+1],seg=b.d-a.d||1,f=Math.max(0,(dist-a.d)/seg);
   const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
   const pf=pts[Math.max(0,k-1)],pb=pts[Math.min(S-1,k+2)];
   let tx=pf.x-pb.x,ty=pf.y-pb.y,tl=Math.hypot(tx,ty)||1;
   return{x,y,tx:tx/tl,ty:ty/tl};
  };
  const headS=sampleSpine(32*baseSc),midS=sampleSpine(128*baseSc),tailS=sampleSpine(208*baseSc);

  fxCtx.save();
  // 1. Lingkaran api pemanggilan di dekat karakter Raka saat mulai muncul
  if(e<540){
   const k=e/540;fxCtx.globalAlpha=(1-k)*.75;
   fxCtx.strokeStyle='#ffe277';fxCtx.lineWidth=4*(1-k)+1.5;fxCtx.beginPath();fxCtx.arc(p0.x,p0.y,22+k*95*baseSc,0,7);fxCtx.stroke();
   fxCtx.fillStyle='rgba(255,122,24,'+((1-k)*.32)+')';fxCtx.beginPath();fxCtx.arc(p0.x,p0.y,18+k*70*baseSc,0,7);fxCtx.fill();
  }
  // 2. Jejak pita api panjang mengekor lembut mengikuti kurva ekor melintasi celah antar-papan
  for(let i=0;i<16;i++){
   const sp=sampleSpine(DW*(.86+i*.075)),f=1-i/16;
   fxCtx.globalAlpha=f*.52*al;
   fxCtx.fillStyle=i<4?'#ffe277':i<9?'#ff7a18':'#dc2626';
   fxCtx.beginPath();fxCtx.arc(sp.x,sp.y,(19-i*1.05)*baseSc,0,7);fxCtx.fill();
  }
  // 3. Aura gelap-bara sepanjang lekukan tubuh naga agar siluet 100% menonjol di atas bola warna-warni
  fxCtx.globalAlpha=al;
  for(const[sp,rx,ry]of[[tailS,72,44],[midS,86,52],[headS,76,52]]){
   const bgG=fxCtx.createRadialGradient(sp.x,sp.y,8*baseSc,sp.x,sp.y,rx*baseSc);
   bgG.addColorStop(0,'rgba(36,8,4,.46)');bgG.addColorStop(.55,'rgba(239,68,68,.20)');bgG.addColorStop(1,'rgba(239,68,68,0)');
   fxCtx.fillStyle=bgG;fxCtx.beginPath();fxCtx.ellipse(sp.x,sp.y,rx*baseSc,ry*baseSc,0,0,7);fxCtx.fill();
  }
  // 4. Tubuh & ekor Naga Api (8-frame + 22 irisan melengkung real-time 60fps mengikuti jalur lintasan!)
  fxCtx.imageSmoothingEnabled=false;
  if(DRAGON_IMG.complete&&DRAGON_IMG.naturalWidth){
   const NS=22,sw=192/NS,dw=(sw/256)*DW+2.0;
   for(let i=0;i<NS;i++){
    const sx0=i*sw,sxMid=sx0+sw*.5;
    const sp=sampleSpine(((256-sxMid)/256)*DW);
    const tailF=Math.max(0,(192-sxMid)/192);
    const rip=Math.sin(e*.015-tailF*5.4)*tailF*7.5*baseSc;
    const px=sp.x-sp.ty*rip,py=sp.y+sp.tx*rip;
    const rot=Math.atan2(sp.ty,Math.max(.18,sp.tx*dir));
    fxCtx.save();
    fxCtx.translate(px,py);
    fxCtx.scale(dir,1);
    fxCtx.rotate(rot);
    fxCtx.drawImage(DRAGON_IMG,fi*256+sx0,0,sw+.7,128,-dw*.5,-DH*.5,dw,DH);
    fxCtx.restore();
   }
   // 5. Kepala Naga tajam utuh (tanpa distorsi) + semburan api raksasa keluar tepat dari rahangnya!
   const hRot=Math.atan2(headS.ty,Math.max(.18,headS.tx*dir));
   fxCtx.save();
   fxCtx.translate(headS.x,headS.y);
   fxCtx.scale(dir,1);
   fxCtx.rotate(hRot);
   const bAng=str>.5?.44:.10,bLen=(115+str*90)*baseSc,bSpr=(24+str*30)*baseSc;
   drawDragonBreath(fxCtx,10*baseSc,8*baseSc,bAng,bLen,bSpr,e,p.seed);
   fxCtx.imageSmoothingEnabled=false;
   fxCtx.drawImage(DRAGON_IMG,fi*256+190.5,0,65.5,128,-33.5*baseSc,-DH*.5,65.5*baseSc,DH);
   fxCtx.restore();
  }
  fxCtx.restore();
 }
}
/* ---------- Tebasan Langit: pedang suci menebas langit-langit ---------- */
function swordFx(b){if(CALM)return;const cy=b.drop+b.dshift;
 b.dsHold=520;b.shk={w:480,d:560};b.fx.push({vx:0,vy:0,t:0,k:'sword',x:0,y:cy,life:1300,seed:Math.random()*1000});
 tone(260,.4,'sawtooth',.05,0,1500);tone(1760,.3,'triangle',.05,.08,2400);tone(880,.2,'square',.03,.3,1760);
 tone(65,.45,'sine',.14,.48);tone(1318,.7,'triangle',.05,.48,1568);tone(2093,.6,'sine',.035,.56);tone(110,.25,'sawtooth',.06,.48,40)}
function excalibur(g,L){
 const gl=g.createRadialGradient(0,L*.45,6,0,L*.45,L*.95);gl.addColorStop(0,'rgba(255,244,180,.6)');gl.addColorStop(1,'rgba(255,197,61,0)');g.fillStyle=gl;g.fillRect(-L,-L*.5,2*L,L*2);
 g.fillStyle='#6b3a1f';g.fillRect(-3.5,-32,7,24);g.strokeStyle='#d9a066';g.lineWidth=1.2;g.beginPath();for(let y=-30;y<-8;y+=5){g.moveTo(-3.5,y);g.lineTo(3.5,y+3)}g.stroke();
 const bd=g.createLinearGradient(-9,0,9,0);bd.addColorStop(0,'#8fb8f5');bd.addColorStop(.45,'#fff');bd.addColorStop(.55,'#dff0ff');bd.addColorStop(1,'#6f9be0');
 g.fillStyle=bd;g.beginPath();g.moveTo(-9,2);g.lineTo(9,2);g.lineTo(7,L-26);g.lineTo(0,L);g.lineTo(-7,L-26);g.closePath();g.fill();g.strokeStyle='#4b6fb5';g.lineWidth=1.2;g.stroke();
 g.strokeStyle='rgba(110,150,225,.75)';g.lineWidth=1.4;g.beginPath();g.moveTo(0,10);g.lineTo(0,L-36);g.stroke();
 g.fillStyle='#ffc53d';g.beginPath();g.moveTo(-34,-1);g.quadraticCurveTo(-26,-13,0,-9);g.quadraticCurveTo(26,-13,34,-1);g.quadraticCurveTo(24,5,0,4);g.quadraticCurveTo(-24,5,-34,-1);g.closePath();g.fill();g.strokeStyle='#b87900';g.lineWidth=1.5;g.stroke();
 g.fillStyle='#35b9ff';g.beginPath();g.arc(0,-2.5,3.6,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-1,-3.6,1.2,0,7);g.fill();
 g.fillStyle='#ffc53d';g.beginPath();g.arc(0,-36,5.5,0,7);g.fill();g.strokeStyle='#b87900';g.stroke()}
function drawSword(g,p){const e=p.t,cy=p.y,L=150,cl=x=>Math.max(0,Math.min(1,x)),E3=x=>1-(1-x)**3,A=cl(e/360),B=cl((e-360)/260),q=B*B,out=cl((p.life-e)/320),
 rg=n=>{const x=Math.sin(p.seed+n*12.9898)*43758.5453;return x-Math.floor(x)};
 let gx,gy,rot;if(e<360){gx=60;gy=-210+(cy+14+210)*E3(A);rot=.5-.05*A}else{gx=60+(W+90-60)*q;gy=cy+14+6*q;rot=.45-.3*q}
 g.save();g.globalAlpha=out;
 // tiang cahaya dari langit
 if(e<640){const pa=(e<360?A:1-B)*.6,pg=g.createLinearGradient(gx-26,0,gx+26,0);pg.addColorStop(0,'rgba(255,244,180,0)');pg.addColorStop(.5,'rgba(255,250,220,'+pa+')');pg.addColorStop(1,'rgba(255,244,180,0)');g.fillStyle=pg;g.fillRect(gx-26,0,52,Math.max(0,gy+20))}
 // jejak tebasan (bulan sabit cahaya)
 if(e>=360){for(let i=0;i<16;i++){const u=cl(B-i*.028);if(u<=0)break;const uq=u*u,x=60+(W+90-60)*uq,y=cy+14+6*uq,r=.45-.3*uq,tx=x-L*Math.sin(r),ty=y+L*Math.cos(r);
   g.globalAlpha=out*(1-i/16)*.85;g.strokeStyle=i<3?'#fff':'#ffe277';g.lineWidth=11-i*.6;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()}g.globalAlpha=out}
 // garis belahan di langit-langit
 if(e>=360){const reach=Math.min(W,gx),fade=cl(1-(e-640)/640)*out;g.globalAlpha=fade;g.lineCap='round';g.strokeStyle='rgba(255,197,61,.9)';g.lineWidth=12*fade+2;g.beginPath();g.moveTo(0,cy);g.lineTo(reach,cy);g.stroke();g.strokeStyle='#fff';g.lineWidth=5*fade+1;g.stroke();
  // retakan
  g.strokeStyle='#fff4dc';g.lineWidth=2;for(let i=0;i<11;i++){const x0=(i+.3+rg(i)*.4)*W/11;if(x0>reach)continue;const lg=18+rg(i+20)*34;g.beginPath();let x=x0,y=cy;g.moveTo(x,y);for(let k=1;k<=4;k++){x+=(rg(i*7+k)-.5)*16;y+=lg/4;g.lineTo(x,y)}g.stroke()}
  g.globalAlpha=out}
 // pedang
 if(e<700){g.save();g.globalAlpha=out*(1-cl((e-620)/160));g.translate(gx,gy);g.rotate(rot);excalibur(g,L);g.restore()}
 // percikan emas di sepanjang tebasan
 for(let i=0;i<30;i++){const xi=rg(i+60)*W,bt=360+260*Math.sqrt(cl((xi-60)/(W+30))),age=e-bt;if(age<0||age>650)continue;
  const k=age/650,x=xi+(rg(i+90)-.5)*70*k,y=cy+(-(.05+rg(i+30)*.12)*age)+.00022*age*age;g.globalAlpha=out*(1-k);g.fillStyle=i%3?'#ffd166':'#fff';star4(g,x,y,2.5+rg(i)*4*(1-k),k*6+i)}
 // gelombang kejut + kilatan saat langit pecah
 if(e>470){const k=cl((e-470)/520);g.globalAlpha=out*(1-k);g.strokeStyle='#fff4dc';g.lineWidth=6*(1-k)+1;g.beginPath();g.ellipse(W/2,cy,30+k*230,8+k*40,0,0,7);g.stroke();
  g.strokeStyle='#ffc53d';g.lineWidth=3*(1-k)+1;g.beginPath();g.ellipse(W/2,cy,10+k*170,4+k*26,0,0,7);g.stroke();
  const fl=cl(1-(e-470)/360);if(fl>0){g.globalAlpha=fl*.6;g.fillStyle='#fff8d6';g.fillRect(0,0,W,H)}}
 g.restore()}
function iceBurst(b,id){const rr=Math.random,add=o=>b.fx.push({vx:0,vy:0,t:0,rot:rr()*6,...o});
 add({k:'ring',x:SX,y:DEAD/2,life:800,r:170,c:'#eaf8ff'});add({k:'ring',x:SX,y:DEAD/2,life:1200,r:250,c:'#9fd4ff'});
 add({k:'bigflake',x:SX,y:DEAD/2,life:1600,r:100});
 for(let i=0;i<34;i++){const q=rr()*6.283,v=1+rr()*4.5;add({k:'shard',x:SX,y:DEAD/2,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:1100+rr()*800,r:3+rr()*5,c:i%3?'#dff4ff':'#9fd4ff',rot:q+1.57})}
 for(let i=0;i<30;i++)add({k:'flake',x:rr()*W,y:-12-rr()*160,vx:0,vy:.7+rr()*1.3,life:3200,r:5+rr()*6,c:i%3?'#f4fbff':'#bfe6ff'})}
function breakCannon(b){const rr=Math.random,a=b.ang||0,x=SX+Math.sin(a)*34,y=SY-Math.cos(a)*34,add=o=>b.fx.push({vx:0,vy:0,t:0,...o});
 b.kick=200;b.snap=350;b.shake=Math.max(b.shake||0,260);tone(170,.3,'sawtooth',.08,0,45);tone(1100,.1,'square',.04,0,300);tone(90,.35,'sine',.1,.02);
 add({k:'ring',x:SX,y:SY,life:520,r:90,c:'#ef4f5f'});add({k:'flash',x,y,life:220,r:46});add({k:'ring',x,y,life:380,r:70,c:'#ffd166'});add({k:'ring',x,y,life:560,r:110,c:'#ef4f5f'});
 for(let i=0;i<7;i++)add({k:'chunk',x:x+(rr()-.5)*12,y:y+(rr()-.5)*8,vx:(rr()-.5)*9,vy:-3-rr()*6,life:1200,r:7+rr()*8,c:i%3?'#c9a24b':'#7d611f',rot:rr()*6,spin:(rr()-.5)*.03});
 for(let i=0;i<28;i++){const q=rr()*6.283,v=2+rr()*6;add({k:'spark',x,y,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:300+rr()*300,c:i%3?'#ffd166':'#9fe8ff'})}
 for(let i=0;i<10;i++)add({k:'smoke',x,y,vx:(rr()-.5)*3,vy:-.6-rr()*1.8,life:900,r:7+rr()*8})}
function sparkleBurst(b,id){const rr=Math.random,add=o=>b.fx.push({vx:0,vy:0,t:0,rot:rr()*6,...o}),hue=()=>'hsl('+(rr()*360|0)+',100%,75%)';
 b.glare=700;
 add({k:'ring',x:SX,y:DEAD/2,life:500,r:120,c:'#ffe277'});add({k:'ring',x:SX,y:DEAD/2,life:750,r:190,c:'#ffffff'});add({k:'ring',x:SX,y:DEAD/2,life:1000,r:260,c:hue()});
 for(let i=0;i<70;i++){const q=rr()*6.283,v=2+rr()*7;add({k:'star',x:SX,y:DEAD/2,vx:Math.cos(q)*v,vy:Math.sin(q)*v,life:900+rr()*700,r:5+rr()*8,c:i%4?hue():'#fff'})}
 for(let i=0;i<50;i++)add({k:'star',x:rr()*W,y:-10-rr()*120,vx:(rr()-.5)*1.2,vy:1.6+rr()*2.6,life:1500,r:4+rr()*7,c:i%3?hue():'#ffe277'})}
/* efek teror/mimpi buruk di layar korban skill Sirna */
const TER=2600;
function drawTerror(g,b){if(CALM)return;const el=TER-b.terror,i=Math.min(1,el/250,b.terror/700),pulse=.75+.25*Math.sin(el/110),R0=Math.random,cv=g.canvas,sc=cv.width/W;
 g.save();g.setTransform(1,0,0,1,0,0);
 g.globalAlpha=.5*i;g.drawImage(cv,(R0()-.5)*8*i*sc,(R0()-.5)*5*i*sc);
 g.globalAlpha=1;for(let n=0;n<4;n++)if(R0()<.6*i){const sy=R0()*cv.height*.9,sh=(6+R0()*26)*sc;g.drawImage(cv,0,sy,cv.width,sh,(R0()-.5)*32*i*sc,sy,cv.width,sh)}
 g.restore();
 const vg=g.createRadialGradient(W/2,H*.45,40,W/2,H*.45,H*.62);vg.addColorStop(0,'rgba(40,0,10,0)');vg.addColorStop(.6,'rgba(30,0,10,'+.45*i*pulse+')');vg.addColorStop(1,'rgba(5,0,3,'+.92*i+')');
 g.globalAlpha=1;g.fillStyle=vg;g.fillRect(0,0,W,H);g.fillStyle='rgba(150,0,30,'+.16*i*pulse+')';g.fillRect(0,0,W,H);
 // cakar bayangan merayap dari tepi
 g.fillStyle='rgba(4,0,6,'+.95*i+')';
 for(let n=0;n<5;n++){const y0=n*DEAD/4+20,rc=i*(44+30*Math.sin(el/200+n));
  g.beginPath();g.moveTo(0,y0-16);g.quadraticCurveTo(rc*.7,y0-10,rc,y0+6+n%2*6);g.quadraticCurveTo(rc*.5,y0+9,0,y0+18);g.fill();
  g.beginPath();g.moveTo(W,y0+4);g.quadraticCurveTo(W-rc*.7,y0+10,W-rc,y0+24-n%2*6);g.quadraticCurveTo(W-rc*.5,y0+26,W,y0+36);g.fill()}
 // mata merah yang mengintai
 for(let n=0;n<9;n++){const ph=(el/900+n*.37)%1,vis=Math.sin(ph*Math.PI);if(((el/140+n*3)|0)%9===0)continue;
  const ex=(n*83+40)%(W-40)+20,ey=(n*151+60)%(DEAD-40)+20,sz=5+(n%3)*2;g.globalAlpha=Math.max(0,vis*i*.9);
  for(const d of[-1,1]){g.fillStyle='rgba(255,23,68,.25)';g.beginPath();g.ellipse(ex+d*sz*1.7,ey,sz*1.8,sz,0,0,7);g.fill();g.fillStyle='#ff1744';g.beginPath();g.ellipse(ex+d*sz*1.7,ey,sz,sz*.42,d*.25,0,7);g.fill()}}
 g.globalAlpha=1;if(R0()<.06*i){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,W,H)}}

/* efek tenaga laser di layar pemakai Sirna: singkat, ringan, tidak menutupi tengah papan */
const POW=2200,POWF=1300;
function drawPow(g,b){const el=POW-b.pow,k=el/POWF,a=Math.min(1,el/120)*(1-k)**1.3;if(!(a>0))return;
 g.save();
 const vg=g.createRadialGradient(W/2,H*.45,H*.28,W/2,H*.45,H*.7);vg.addColorStop(0,'rgba(255,23,68,0)');vg.addColorStop(1,'rgba(255,23,68,'+.38*a+')');g.fillStyle=vg;g.fillRect(0,0,W,H);
 for(const[d,w]of[[0,1],[.18,.7]]){const kk=Math.max(0,k-d);if(kk<=0)continue;g.strokeStyle='rgba(255,70,70,'+(.75*a*w)+')';g.lineWidth=6*(1-kk)+1;g.beginPath();g.arc(SX,SY,kk*300,0,7);g.stroke()}
 g.fillStyle='rgba(255,40,60,'+.16*a+')';for(let n=-3;n<=3;n++){const an=-Math.PI/2+n*.2,wd=.035*(1+(3-Math.abs(n))*.3);g.beginPath();g.moveTo(SX,SY);g.lineTo(SX+Math.cos(an-wd)*340,SY+Math.sin(an-wd)*340);g.lineTo(SX+Math.cos(an+wd)*340,SY+Math.sin(an+wd)*340);g.fill()}
 for(let n=0;n<16;n++){const x=(n*53+20)%W,y=H-20-el*(.12+(n%4)*.05);g.fillStyle=n%3?'rgba(255,90,60,'+a+')':'rgba(255,209,194,'+a+')';g.beginPath();g.arc(x+Math.sin(el/180+n)*6,y,1.5+(n%3),0,7);g.fill()}
 g.restore()}
function drawFx(g,b){if(b.pow>0)drawPow(g,b);if(b.terror>0)drawTerror(g,b);if(b.sir)drawSir(g,b);for(const p of b.fx){if(p.t<0)continue;const k=Math.min(1,p.t/p.life);g.globalAlpha=1-k;g.beginPath();
  if(p.k==='spark'){g.strokeStyle=p.c;g.lineWidth=2.5;g.lineCap='round';g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*2.5,p.y-p.vy*2.5);g.stroke()}
  else if(p.k==='petrify'){
   /* animasi transformasi bola musuh menjadi batu oleh Medusa */
   g.save();g.globalAlpha=1;
   // Tahap 1 (0 - 0.4): sinar tatapan hijau dari atas, bola warna asli memudar, kilatan hijau-emas & cincin pembatuan
   if(k<.4){
    const s1=k/.4;
    // sinar tatapan mata Medusa dari tengah atas ke bola target
    const bAlpha=(1-s1)*.85;
    g.strokeStyle='rgba(74,222,128,'+bAlpha+')';g.lineWidth=10*(1-s1)+2;g.lineCap='round';
    g.beginPath();g.moveTo(SX,26);g.lineTo(p.x,p.y);g.stroke();
    g.strokeStyle='rgba(253,224,71,'+bAlpha+')';g.lineWidth=3*(1-s1)+1;
    g.beginPath();g.moveTo(SX,26);g.lineTo(p.x,p.y);g.stroke();
    // bola warna lama memudar di bawah batu
    g.globalAlpha=1-s1;ball(g,p.x,p.y,p.c,p.r);g.globalAlpha=1;
    // cincin pembatuan mengembang
    g.strokeStyle='rgba(74,222,128,'+(1-s1)+')';g.lineWidth=4*(1-s1)+1;
    g.beginPath();g.arc(p.x,p.y,p.r*(.5+s1*1.4),0,7);g.stroke();
    // kilatan hijau-emas di atas bola
    const fg=g.createRadialGradient(p.x,p.y,2,p.x,p.y,p.r*1.25);
    fg.addColorStop(0,'rgba(253,224,71,'+(.85*(1-s1))+')');
    fg.addColorStop(.5,'rgba(74,222,128,'+(.65*(1-s1))+')');
    fg.addColorStop(1,'rgba(74,222,128,0)');
    g.fillStyle=fg;g.beginPath();g.arc(p.x,p.y,p.r*1.25,0,7);g.fill();
   }
   // Tahap 2 (0.4 - 1.0): retakan batu menjalar, debu batu abu-abu berputar, serpihan batu terlempar
   else{
    const s2=(k-.4)/.6;
    const al=1-s2;
    // retakan batu menjalar di permukaan bola
    g.save();g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.clip();
    g.strokeStyle='rgba(20,24,36,'+(al*.95)+')';g.lineWidth=2;g.lineCap='round';
    const rLen=p.r*s2*1.1;
    for(let i=0;i<5;i++){
     const ang=i*1.25+.3;
     g.beginPath();g.moveTo(p.x,p.y);
     g.lineTo(p.x+Math.cos(ang)*rLen*.55,p.y+Math.sin(ang)*rLen*.55);
     g.lineTo(p.x+Math.cos(ang+.25)*rLen,p.y+Math.sin(ang+.25)*rLen);
     g.stroke();
    }
    g.restore();
    // debu batu abu-abu berputar
    for(let i=0;i<6;i++){
     const ang=i*1.047+s2*2.2,dist=p.r*(.4+s2*.95),rad=3+5*(1-s2);
     g.fillStyle='rgba(156,163,175,'+(al*.65)+')';
     g.beginPath();g.arc(p.x+Math.cos(ang)*dist,p.y+Math.sin(ang)*dist,rad,0,7);g.fill();
    }
    // serpihan / kerikil batu terlempar keluar
    for(let i=0;i<5;i++){
     const ang=i*1.256+.6,dist=p.r*(.6+s2*1.6),py=p.y+Math.sin(ang)*dist+s2*s2*18;
     const px=p.x+Math.cos(ang)*dist;
     g.fillStyle=i%2?'#9aa0b5':'#5d6278';
     g.globalAlpha=al;
     g.fillRect(px-2.5,py-2.5,5,5);
    }
   }
   g.restore();
  }
  else if(p.k==='heart'){heart(g,p.x,p.y,p.r,p.c)}
  else if(p.k==='star'){g.fillStyle=p.c;star4(g,p.x,p.y,p.r*(.55+.45*Math.abs(Math.sin(p.t/55+p.rot)))*(1-k*.35),p.rot+p.t/180)}
  else if(p.k==='flake'){flake(g,p.x,p.y,p.r,p.rot+p.t/900,p.c)}
  else if(p.k==='bigflake'){const e=Math.min(1,p.t/380);flake(g,p.x,p.y,p.r*(.35+.65*(1-(1-e)**3)),p.rot+p.t/650,'#eaf8ff',3.2)}
  else if(p.k==='shard'){g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=p.c;g.beginPath();g.moveTo(0,-p.r*1.7);g.lineTo(p.r*.55,0);g.lineTo(0,p.r*1.7);g.lineTo(-p.r*.55,0);g.fill();g.restore()}
  else if(p.k==='chunk'){g.save();g.translate(p.x,p.y);g.rotate(p.rot+p.t*p.spin);g.fillStyle=p.c;g.fillRect(-p.r/2,-p.r/3,p.r,p.r*.66);g.fillStyle='#2a1c0a';g.fillRect(-p.r/2,-p.r/3,p.r*.25,p.r*.66);g.restore()}
  else if(p.k==='claw'){const e=Math.min(1,k*3.4);g.globalAlpha=Math.min(1,(1-k)*2);g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.lineCap='round';
   for(let i=-1;i<=1;i++){const ox=i*p.r*.3,y1=-p.r+2*p.r*e;
    for(const[col,w]of[[p.c,10*(1-k)+2],['#fff',3*(1-k)+.8]]){g.beginPath();g.moveTo(ox,-p.r);g.quadraticCurveTo(ox+p.r*.14,0,ox+p.r*.02,y1);g.strokeStyle=col;g.lineWidth=w;g.stroke()}}
   g.restore()}
  else if(p.k==='fball'){const e=k*k,x=p.x0+(W+30-p.x0)*e,y=p.y0+(-30-p.y0)*e-Math.sin(Math.PI*e)*28;g.globalAlpha=1;ball(g,x,y,p.c,R*(1-.45*e))}
  else if(p.k==='ring'){g.strokeStyle=p.c;g.lineWidth=4*(1-k)+1;g.arc(p.x,p.y,8+p.r*k,0,7);g.stroke()}
  else if(p.k==='laser'){const e=Math.min(1,k*3),x0=p.d>0?0:W,x1=x0+p.d*W*e;g.lineCap='round';g.strokeStyle='#ff1744';g.lineWidth=16*(1-k)+3;g.moveTo(x0,p.y);g.lineTo(x1,p.y);g.stroke();g.beginPath();g.strokeStyle='#fff';g.lineWidth=5*(1-k)+1;g.moveTo(x0,p.y);g.lineTo(x1,p.y);g.stroke()}
  else if(p.k==='zap'){g.lineJoin='round';g.lineCap='round';for(const[w,c]of[[6,'#ff1744'],[1.8,'#fff']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const[x1,y1,x2,y2]of p.segs){const j=()=>(Math.random()-.5)*9;g.moveTo(x1,y1);g.lineTo((x1+x2)/2+j(),(y1+y2)/2+j());g.lineTo(x2,y2)}g.stroke()}}
  else if(p.k==='sword'){g.globalAlpha=1;drawSword(g,p)}
  else if(p.k==='dragon'){g.globalAlpha=1;drawDragon(g,p)}
  else if(p.k==='slash'){g.strokeStyle=p.c;g.lineWidth=12*(1-k)+1;g.lineCap='round';const e=Math.min(1,k*3);g.moveTo(-10,p.y-40);g.lineTo(-10+(W+20)*e,p.y-40+80*e);g.stroke()}
  else if(p.k==='flash'){g.fillStyle='#fff4a8';for(let i=0;i<16;i++){const q=i*Math.PI/8,r=(i%2?.4:1)*p.r*(1-k*.4);g.lineTo(p.x+Math.cos(q)*r,p.y+Math.sin(q)*r)}g.fill()}
  else{g.fillStyle=p.k==='smoke'?'#c9cbe0':p.c;if(p.k==='smoke')g.globalAlpha*=.45;g.arc(p.x,p.y,p.k==='smoke'?p.r*(1+k):p.r*(1-k*.5),0,7);g.fill()}}
 g.globalAlpha=1}
function iceShell(g,b){const e=CALM?1:Math.min(1,(b.fz||0)/500),P=[[-30,10],[-24,-18],[-8,-42],[10,-40],[26,-16],[32,12],[0,24]];
 g.save();g.translate(SX,SY);g.globalAlpha=e;g.beginPath();P.forEach(([x,y])=>g.lineTo(x,y));g.closePath();
 g.fillStyle='rgba(190,232,255,.38)';g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;g.lineJoin='round';g.stroke();
 g.lineWidth=1;g.strokeStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(-8,-42);g.lineTo(0,0);g.lineTo(26,-16);g.moveTo(0,0);g.lineTo(-24,-18);g.moveTo(0,0);g.lineTo(0,24);g.stroke();
 g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=3;g.beginPath();g.moveTo(-21,-10);g.lineTo(-13,-30);g.stroke();
 if(!CALM){const tw=Math.max(0,Math.sin(clock/230));g.fillStyle='#fff';star4(g,14,-28,2+7*tw,clock/500)}g.restore()}
function cannon(g,b,a){const k=CALM?0:Math.max(0,b.kick)/200,brk=b.wobble>0,live=brk&&!CALM,col=(C[b.cur]||C[5])[0],ht=CALM?0:Math.min(1,Math.max(0,b.heat||0)/900),fl=CALM?0:Math.max(0,(b.kick-110)/90),sn=CALM?0:Math.max(0,b.snap||0)/350,
 pul=CALM?.6:.5+.5*Math.sin(clock/240),ready=!b.shot&&!brk&&!(b.frozen>0),bx=SX+Math.sin(a)*34,by=SY-Math.cos(a)*34,
 bp=()=>{g.beginPath();g.moveTo(-10,-4);g.lineTo(-13,-42);g.lineTo(13,-42);g.lineTo(10,-4);g.closePath()};
 // cincin siaga: berdenyut dengan warna bola saat siap menembak
 if(ready){g.save();g.globalAlpha=.22+.3*pul;g.strokeStyle=col;g.lineWidth=3;g.beginPath();g.arc(SX,SY,32+pul*2.5,0,7);g.stroke();g.restore()}
 // bara jatuh & gelombang kejut saat rusak
 if(brk&&!CALM){for(let i=0;i<4;i++){const ph=((clock/520+i*.27)%1);g.globalAlpha=(1-ph)*.9;g.fillStyle=i%2?'#ffb43a':'#ff6a3a';g.beginPath();g.arc(bx+(i-1.5)*5+Math.sin(ph*5+i)*3,by+ph*34,2.2*(1-ph*.5),0,7);g.fill()}g.globalAlpha=1;
  if(sn>0){const q=1-sn;g.globalAlpha=sn;g.strokeStyle='#fff';g.lineWidth=6*sn+1;g.beginPath();g.arc(bx,by,10+q*56,0,7);g.stroke();g.globalAlpha=1}}
 g.save();g.translate(SX,SY);if(live){g.translate((Math.random()-.5)*3.5,(Math.random()-.5)*2.5);a+=(Math.random()-.5)*.07}
 g.rotate(a);g.translate(0,k*11);g.scale(1+k*.22,1-k*.12);
 if(!brk){
  bp();const bg=g.createLinearGradient(-13,0,13,0);bg.addColorStop(0,'#7d611f');bg.addColorStop(.3,'#e9c76a');bg.addColorStop(.46,'#fff1b0');bg.addColorStop(.72,'#c9a24b');bg.addColorStop(1,'#6b5118');
  g.fillStyle=bg;g.fill();g.strokeStyle='#4a3810';g.lineWidth=1.2;g.lineJoin='round';g.stroke();
  if(ht>0){bp();g.fillStyle='rgba(255,106,40,'+ht*.5+')';g.fill()}
  g.fillStyle='#7d611f';g.fillRect(-11.5,-16,23,4);g.fillRect(-13,-38,26,3.5);
  g.fillStyle='#ffe9a0';for(const x of[-8,8]){g.beginPath();g.arc(x,-14,1.2,0,7);g.arc(x,-36.3,1.2,0,7);g.fill()}
  // bibir moncong
  g.fillStyle='#8f6f26';g.beginPath();g.moveTo(-14,-42);g.lineTo(-17,-51);g.lineTo(17,-51);g.lineTo(14,-42);g.closePath();g.fill();g.stroke();
  g.strokeStyle='#ffe9a0';g.lineWidth=1.4;g.beginPath();g.moveTo(-16,-50.5);g.lineTo(16,-50.5);g.stroke();
  g.fillStyle='#1a1208';g.beginPath();g.ellipse(0,-51,11,3,0,0,7);g.fill();
  if(ht>0){const mg=g.createRadialGradient(0,-51,1,0,-51,26);mg.addColorStop(0,'rgba(255,200,90,'+ht*.9+')');mg.addColorStop(1,'rgba(255,106,40,0)');g.fillStyle=mg;g.fillRect(-28,-78,56,56)}
  // permata: warna bola yang sedang dimuat
  const gg=g.createRadialGradient(0,-27,1,0,-27,13);gg.addColorStop(0,col);gg.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=.35+.4*pul;g.fillStyle=gg;g.beginPath();g.arc(0,-27,13,0,7);g.fill();g.globalAlpha=1;
  g.fillStyle=col;g.strokeStyle='#fff4dc';g.lineWidth=1.2;g.beginPath();g.moveTo(0,-33);g.lineTo(5,-27);g.lineTo(0,-21);g.lineTo(-5,-27);g.closePath();g.fill();g.stroke();
  g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.moveTo(-1.5,-30);g.lineTo(1,-29);g.lineTo(-1.5,-26);g.closePath();g.fill();
  // kobaran api tembakan
  if(fl>0){const c2=b.mcol||col;g.save();g.globalAlpha=Math.min(1,fl*1.3);g.fillStyle=c2;g.beginPath();g.moveTo(-15,-51);g.lineTo(-7,-51-44*fl);g.lineTo(0,-51-84*fl);g.lineTo(7,-51-44*fl);g.lineTo(15,-51);g.closePath();g.fill();
   for(const sd of[-1,1]){g.beginPath();g.moveTo(sd*14,-51);g.lineTo(sd*(14+28*fl),-55-6*fl);g.lineTo(sd*14,-47);g.closePath();g.fill()}
   g.fillStyle='#fff8dc';g.beginPath();g.moveTo(-8,-51);g.lineTo(0,-51-54*fl);g.lineTo(8,-51);g.closePath();g.fill();g.restore()}
 }else{if(live&&Math.random()<.12)g.globalAlpha=.55;
  // badan bawah dengan tepi patah bergerigi
  g.fillStyle='#c9a24b';g.fillRect(-11,-30,22,26);
  g.beginPath();g.moveTo(-11,-30);g.lineTo(-7,-37);g.lineTo(-3,-31);g.lineTo(2,-38);g.lineTo(6,-31);g.lineTo(11,-36);g.lineTo(11,-30);g.fill();
  g.fillStyle='#7d611f';g.fillRect(-12,-22,24,5);
  if(sn>0){g.fillStyle='rgba(255,255,255,'+sn*.85+')';g.fillRect(-11,-36,22,32)}
  // retakan hangus
  g.strokeStyle='#2a1c0a';g.lineWidth=1.8;g.lineJoin='round';g.beginPath();g.moveTo(-3,-30);g.lineTo(-6,-23);g.lineTo(-1,-18);g.lineTo(-5,-11);g.moveTo(5,-30);g.lineTo(8,-24);g.lineTo(3,-19);g.stroke();
  // permata retak berkedip merah
  g.fillStyle=live&&Math.sin(clock/110)>0?'#ef4f5f':'#4a1a20';g.beginPath();g.moveTo(0,-20);g.lineTo(4,-15);g.lineTo(0,-10);g.lineTo(-4,-15);g.closePath();g.fill();
  // ujung patah menggantung, berayun
  g.save();g.translate(11,-33);g.rotate(1.1+(CALM?0:Math.sin(clock/55)*.22));
  g.fillStyle='#c9a24b';g.fillRect(0,-6,24,12);g.fillStyle='#7d611f';g.fillRect(20,-9,8,18);
  g.fillStyle='#2a1c0a';g.beginPath();g.moveTo(0,-6);g.lineTo(3,-2);g.lineTo(0,2);g.lineTo(3,6);g.lineTo(0,6);g.fill();g.restore();
  // percikan listrik
  if(live&&Math.random()<.45){g.strokeStyle=Math.random()<.5?'#9fe8ff':'#fff4a8';g.lineWidth=2;g.beginPath();let x=-4+Math.random()*8,y=-34;g.moveTo(x,y);
   for(let i=0;i<4;i++){x+=(Math.random()-.5)*16;y-=3+Math.random()*5;g.lineTo(x,y)}g.stroke()}
  if(CALM){g.strokeStyle='#9fe8ff';g.lineWidth=2;g.beginPath();g.moveTo(-2,-34);g.lineTo(4,-39);g.lineTo(0,-43);g.stroke()}
  g.globalAlpha=1}
 g.restore();
 // dudukan: roda gigi ikut berputar saat membidik
 g.save();g.translate(SX,SY);g.rotate(a*1.5);g.fillStyle='#5c4614';for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.fillRect(-3,-32,6,6)}g.restore();
 const bs=g._cbGrad||(()=>{const gr=g.createRadialGradient(SX-7,SY-9,3,SX,SY,28);gr.addColorStop(0,'#d9b24f');gr.addColorStop(1,'#6b5118');return(g._cbGrad=gr)})();g.fillStyle=bs;g.beginPath();g.arc(SX,SY,27,0,7);g.fill();
 g.strokeStyle='#ffe9a0';g.globalAlpha=.55;g.lineWidth=2;g.beginPath();g.arc(SX,SY,25.5,0,7);g.stroke();g.globalAlpha=1;g.strokeStyle='#3b2c0c';g.lineWidth=2;g.beginPath();g.arc(SX,SY,27.5,0,7);g.stroke();
 // lampu tepi: berlari saat siap, merah berkedip saat rusak, padam saat memuat ulang
 for(let i=0;i<6;i++){const q=i*Math.PI/3+Math.PI/6,x=SX+Math.cos(q)*23.5,y=SY+Math.sin(q)*23.5;
  const lit=brk?(CALM?i%2===0:Math.floor(clock/160)%2===i%2):ready&&(CALM||(Math.floor(clock/140)%6===i));
  g.fillStyle=lit?(brk?'#ef4f5f':col):ready?'rgba(255,255,255,.22)':'#3b2c0c';g.beginPath();g.arc(x,y,lit?2.6:1.9,0,7);g.fill();
  if(lit&&!CALM){g.globalAlpha=.4;g.beginPath();g.arc(x,y,5,0,7);g.fill();g.globalAlpha=1}}
 if(b.frozen>0)iceShell(g,b)}

/* ---------- penanda skill (kiri layar) ---------- */
let cutin=null,fin=null;
const outcome=b=>!fin?0:((b===me)===fin.win?1:-1);
const pill=(g,x,y,w,h,fill,line)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w-12,y+h);g.lineTo(x,y+h);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=line;g.lineWidth=3;g.stroke()};
/* bola energi (duel): cairan naik sesuai meter, persentase di tengah. Saat penuh berubah emas dan memancar */
const DEK_Y=478,TUKAR={x:230,y:DEK_Y,r:22},ORB={x:284,y:DEK_Y,r:22};
const labelDek=(g,tx,x)=>{g.textAlign='center';g.textBaseline='alphabetic';g.font='800 10px Nunito,sans-serif';g.lineWidth=3;g.lineJoin='round';g.strokeStyle='#14213d';g.strokeText(tx,x,DEK_Y+35);g.fillStyle='#d5def5';g.fillText(tx,x,DEK_Y+35)};
let tukarT=0;
function slotTukar(g,t){const{x,y,r}=TUKAR,k=CALM?0:Math.max(0,1-(performance.now()-tukarT)/260);
 g.fillStyle='#101a36';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.lineWidth=3;g.strokeStyle='#ffc53d';g.beginPath();g.arc(x,y,r+k*4,0,7);g.stroke();
 idleBall(g,x,y,me.next,t,15*(1+k*.3));labelDek(g,'⇄ TUKAR',x)}
let orbIsi=0;
function orbEnergi(g,t){const{x,y,r}=ORB,v=Math.max(0,Math.min(100,me.meter)),jeda=me.jeda>0,penuh=v>=100&&!jeda;
 orbIsi+=(v-orbIsi)*(CALM?1:.12);const w=CALM?0:t,warna=jeda?['#8b93ad','#4a5270']:penuh?['#ffe277','#f08a00']:['#6dffc4','#12916a'];
 g.save();g.translate(x,y);if(penuh&&!CALM){const d=1+Math.sin(w/110)*.07;g.scale(d,d)}
 // pendar luar
 if(penuh||v>60&&!jeda){const k=penuh?1:(v-60)/80,h=g.createRadialGradient(0,0,r*.8,0,0,r*1.7);h.addColorStop(0,penuh?'rgba(255,210,80,.75)':'rgba(80,255,190,'+(.45*k)+')');h.addColorStop(1,'rgba(255,210,80,0)');g.fillStyle=h;g.beginPath();g.arc(0,0,r*1.7,0,7);g.fill()}
 // kaca & cairan
 g.save();g.beginPath();g.arc(0,0,r,0,7);g.clip();g.fillStyle='#101a36';g.fillRect(-r,-r,r*2,r*2);
 const muka=r-orbIsi/100*r*2,amp=CALM||orbIsi<=1||orbIsi>=99?0:2.6;
 for(const[fase,alfa,geser]of[[0,.55,-2],[2.4,1,0]]){const c=g.createLinearGradient(0,muka,0,r);c.addColorStop(0,warna[0]);c.addColorStop(1,warna[1]);g.globalAlpha=alfa;g.fillStyle=c;g.beginPath();g.moveTo(-r,r);
  for(let i=-r;i<=r;i+=3)g.lineTo(i,muka+geser+Math.sin(i/7+w/220+fase)*amp);g.lineTo(r,r);g.fill()}
 g.globalAlpha=1;
 if(!CALM&&orbIsi>6)for(let i=0;i<5;i++){const q=(w/(900+i*170)+i*.23)%1,by=r-q*(r-muka);g.globalAlpha=(1-q)*.7;g.fillStyle='#fff';g.beginPath();g.arc(Math.sin(i*2.3+w/400)*r*.6,by,1+i%3*.7,0,7);g.fill()}
 g.globalAlpha=.28;g.fillStyle='#fff';g.beginPath();g.ellipse(-r*.34,-r*.46,r*.38,r*.2,-.6,0,7);g.fill();g.restore();
 g.lineWidth=3;g.strokeStyle=jeda?'#6c7493':penuh?'#fff4dc':'#ffc53d';g.beginPath();g.arc(0,0,r,0,7);g.stroke();
 // percikan mengelilingi saat penuh
 if(penuh)for(let i=0;i<4;i++){const q=w/500+i*1.571;g.fillStyle='#fff';star4(g,Math.cos(q)*(r+6),Math.sin(q)*(r+6),4+(CALM?0:Math.sin(w/90+i)*1.5),q)}
 const tx=jeda?Math.ceil(me.jeda/1000)+'s':Math.round(v)+'%';g.textAlign='center';g.textBaseline='middle';g.font='900 '+(v>=100?13:15)+'px Nunito,sans-serif';g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#14213d';g.strokeText(tx,0,1);g.fillStyle='#fff';g.fillText(tx,0,1);
 g.restore()}
function skillHud(g,t){g.textAlign='left';
 // efek yang sedang berjalan, lengkap dengan sisa waktu
 let y=290;for(const[b,mine]of[[me,false],[ai,true]])if(b){const grp={};
  for(const[key,def,max]of[['wobble',0,5000],['frozen',4,4000],['dark',5,6000],['love',13,3000],['terror',14,TER]]){if(!(b[key]>0))continue;
   const id=b.src&&b.src[key]!=null?b.src[key]:def,e=grp[id];if(!e||b[key]>e.rem)grp[id]={id,rem:b[key],max}}
  for(const e of Object.values(grp)){const id=e.id,col=id===14?'#ff1744':mine?'#35c28f':'#ef4f5f',pulse=CALM?0:Math.sin(t/(id===14?70:110))*2;
   pill(g,-4,y,144+pulse,36,'rgba(12,22,48,.9)',col);g.save();g.translate(19,y+18);g.scale(.36,.36);drawChar(g,id,t,0,0);g.restore();
   g.fillStyle='#fff4dc';g.font='800 11px Nunito,sans-serif';g.fillText(CHARS[id].s,39,y+13);
   g.fillStyle=col;g.fillText((mine?'ke lawan ':'kena kamu ')+Math.ceil(e.rem/1000)+'s',39,y+25);g.fillRect(39,y+29,84*Math.min(1,e.rem/e.max),3);
   if(id===14&&!CALM){const sx=-2+((t/4)%136);g.fillStyle='rgba(255,23,68,.35)';g.fillRect(sx,y+3,8,30);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(sx+3,y+3,2,30);g.fillStyle='rgba(255,23,68,'+(.12+.1*Math.sin(t/60))+')';g.fillRect(-4,y,144,36)}
   y-=42}}
 // cut-in saat skill dipakai
 if(cutin&&cutin.t>0){const e=1600-cutin.t,inn=CALM?1:Math.min(1,e/180),out=CALM?0:Math.max(0,(220-cutin.t)/220),x=-260*((1-inn)**3+out**2),col=cutin.id===15?'#4ade80':cutin.mine?'#35c28f':'#ef4f5f';
  g.save();g.translate(x,0);
  if(!CALM){g.strokeStyle='rgba(255,244,220,.6)';g.lineWidth=2;for(let i=0;i<9;i++){const lx=(e*.7+i*53)%300,ly=146+(i*29)%96;g.beginPath();g.moveTo(lx,ly);g.lineTo(lx+28,ly);g.stroke()}}
  pill(g,-6,158,250,74,col,'#fff4dc');pill(g,-6,166,232,58,'#14213d','#14213d');
  if([4,6,9,11].includes(cutin.id)&&!CALM)for(let i=0;i<9;i++)flake(g,(i*41+t/14)%236,166+((i*31+t/20)%58),3+(i%3)*1.5,t/600+i,'#dff4ff');
  if([5,8,11].includes(cutin.id)&&!CALM)for(let i=0;i<14;i++){const tw=.5+.5*Math.sin(t/80+i*2.1);g.fillStyle=i%3===0?'#fff':'hsl('+((i*41+t/5)%360|0)+',100%,78%)';star4(g,(i*37+t/12)%236,166+(i*23)%58,2+7*tw,t/200+i)}
  if(cutin.id===12&&!CALM){const sw=(e/380)%1;g.save();g.beginPath();g.rect(-6,166,232,58);g.clip();g.lineCap='round';g.strokeStyle='rgba(255,154,46,'+(1-sw)+')';g.lineWidth=4;for(let i=0;i<3;i++){const x=90+i*16+sw*110;g.beginPath();g.moveTo(x,160);g.lineTo(x+34,232);g.stroke()}g.restore()}
  if(cutin.id===14&&!CALM){g.save();g.beginPath();g.rect(-6,166,232,58);g.clip();g.fillStyle='rgba(255,23,68,'+(.14+.08*Math.sin(e/60))+')';g.fillRect(-6,166,232,58);const ly=166+(e/6)%58,bx=((e/3)%260)-20;g.fillStyle='rgba(255,23,68,.7)';g.fillRect(-6,ly,232,2);g.fillStyle='#fff';g.fillRect(bx,ly-1,26,4);for(let i=0;i<10;i++){g.fillStyle='rgba(255,110,90,.8)';g.fillRect((i*47+e/9)%232,224-((e/12+i*19)%58),2,3)}g.restore()}
  if(cutin.id===15&&!CALM){g.save();g.beginPath();g.rect(-6,166,232,58);g.clip();g.fillStyle='rgba(74,222,128,'+(.14+.08*Math.sin(e/70))+')';g.fillRect(-6,166,232,58);g.strokeStyle='rgba(163,230,53,.65)';g.lineWidth=2;for(let i=0;i<4;i++){const wy=174+i*13;g.beginPath();for(let wx=0;wx<230;wx+=10){const yw=wy+Math.sin(wx/16+e/90+i)*3;if(wx===0)g.moveTo(wx,yw);else g.lineTo(wx,yw)}g.stroke()}g.restore()}
  if(cutin.id===13&&!CALM)for(let i=0;i<8;i++)heart(g,90+(i*31)%140,224-((e/14+i*17)%56),3+(i%3)*1.5,'rgba(255,92,138,.6)');
  const z=CALM?1:1+Math.max(0,1-e/300)*.5;g.save();g.translate(40,192);g.scale(z,z);drawChar(g,cutin.id,t,-10,0,false,'attack');g.restore();
  g.fillStyle=col;g.font='800 11px Nunito,sans-serif';g.fillText(CHARS[cutin.id].n+(cutin.mine?' (kamu)':' (lawan)'),82,187);
  g.fillStyle='#ffc53d';g.font='19px "Lilita One",sans-serif';g.fillText(CHARS[cutin.id].s,82,211);g.restore()}}

/* ---------- gambar ---------- */
/* bola warna & batu (0..6) digambar sekali ke canvas tersembunyi, lalu disalin tiap frame */
const bolaCache=[];
let bolaGen=0,bgBaseCv=null;
function resetBolaCache(){bolaCache.length=0;lanternCache.length=0;bokehCache.length=0;bolaGen++;bgBaseCv=null;ctx._cbGrad=ctx._beamGrad=ctx._frVig=ctx._frIc=cctx._cbGrad=cctx._beamGrad=cctx._frVig=cctx._frIc=null}
function spriteBola(c){const k=Math.min(3,Math.max(1.5,cv.width/W)),lama=bolaCache[c];
 if(lama&&lama.k===k&&lama.gen===bolaGen)return lama.cv;
 const s=document.createElement('canvas');s.width=s.height=Math.ceil(D*k);const g=s.getContext('2d');
 if(!g)return null;
 g.scale(s.width/D,s.width/D);lukisBola(g,R,R,c,R);
 bolaCache[c]={k,gen:bolaGen,cv:s};return s}
function ball(g,x,y,c,r=R){if(c>=0&&c<=6){const sp=spriteBola(c);if(sp){const d=r*2;g.drawImage(sp,x-r,y-r,d,d);return}}lukisBola(g,x,y,c,r)}
/* badan bola kaca bersama: dipakai bola warna, batu, pelangi, dan bom */
function kacaBola(g,x,y,r,hi,a,d,rim,gl=1){const R0=r-.4;g.save();g.beginPath();g.arc(x,y,R0,0,7);g.clip();
 let gr=g.createRadialGradient(x-r*.28,y-r*.34,r*.05,x+r*.05,y+r*.05,r*1.02);gr.addColorStop(0,hi);gr.addColorStop(.38,a);gr.addColorStop(.85,d);gr.addColorStop(1,d);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
 gr=g.createRadialGradient(x+r*.12,y+r*.88,0,x+r*.12,y+r*.88,r*.78);gr.addColorStop(0,'rgba(255,255,255,'+.5*gl+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
 gr=g.createRadialGradient(x,y,r*.7,x,y,r);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(20,6,30,.38)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);g.restore();
 g.lineWidth=r*.1;g.strokeStyle=rim;g.beginPath();g.arc(x,y,r-g.lineWidth/2-.1,0,7);g.stroke();
 g.lineWidth=r*.05;g.strokeStyle='rgba(255,255,255,'+.22*gl+')';g.beginPath();g.arc(x,y,r*.84,Math.PI*.95,Math.PI*1.55);g.stroke()}
function kilauBola(g,x,y,r,gl=1){g.save();g.translate(x-r*.36,y-r*.43);g.rotate(-.75);
 const gr=g.createLinearGradient(0,-r*.3,0,r*.3);gr.addColorStop(0,'rgba(255,255,255,'+.95*gl+')');gr.addColorStop(1,'rgba(255,255,255,'+.25*gl+')');
 g.fillStyle=gr;g.beginPath();g.ellipse(0,0,r*.34,r*.18,0,0,7);g.fill();g.restore();
 g.fillStyle='rgba(255,255,255,'+.85*gl+')';g.beginPath();g.arc(x+r*.18,y-r*.6,r*.07,0,7);g.fill()}
function lukisBola(g,x,y,c,r){
 if(c===7){const t=CALM?0:performance.now(),h=(t/7)%360,H=o=>'hsl('+((h+o)%360)+',';
  kacaBola(g,x,y,r,H(0)+'100%,88%)',H(90)+'95%,62%)',H(200)+'90%,42%)',H(200)+'80%,24%)');
  g.save();if(!CALM){const sg=g.createRadialGradient(x,y,0,x,y,r*.85);sg.addColorStop(0,'rgba(255,255,255,.75)');sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.beginPath();g.arc(x,y,r*.85,0,7);g.fill()}g.globalAlpha=.95;g.fillStyle='#fff';star4(g,x,y,r*.62*(CALM?.85:.6+.4*Math.sin(t/110)),t/900);g.restore();
  g.fillStyle='#fff';for(let i=0;i<3;i++){const q=t/300+i*2.094;g.globalAlpha=CALM?.8:.5+.5*Math.sin(t/90+i*2);g.beginPath();g.arc(x+Math.cos(q)*r*.74,y+Math.sin(q)*r*.74,r*.08,0,7);g.fill()}
  g.globalAlpha=1;kilauBola(g,x,y,r);return}
 if(c===6){kacaBola(g,x,y,r,'#b4b9cc','#7d8296','#3f4355','rgba(30,32,44,.95)',.35);
  g.save();g.beginPath();g.arc(x,y,r-1,0,7);g.clip();g.lineCap='round';g.lineJoin='round';
  const cr=()=>{g.beginPath();g.moveTo(x-r*.62,y-r*.3);g.lineTo(x-r*.18,y-r*.04);g.lineTo(x-r*.28,y+r*.5);g.moveTo(x-r*.18,y-r*.04);g.lineTo(x+r*.22,y-r*.12);g.lineTo(x+r*.62,y-r*.42);g.moveTo(x+r*.22,y-r*.12);g.lineTo(x+r*.3,y+r*.45)};
  g.lineWidth=r*.15;g.strokeStyle='rgba(255,255,255,.28)';g.translate(r*.04,r*.05);cr();g.stroke();g.translate(-r*.04,-r*.05);g.lineWidth=r*.12;g.strokeStyle='#2a2c3a';cr();g.stroke();g.restore();
  kilauBola(g,x,y,r,.55);return}
 if(c===8){const t=CALM?0:performance.now(),p=CALM?.5:.5+.5*Math.sin(t/140);
  kacaBola(g,x,y,r,'#7d86b3','#2f3557','#0b0d1c','rgba(4,5,14,.95)',.8);
  /* lambang ledakan menyala di tengah */
  g.save();g.translate(x,y+r*.08);if(!CALM){const bg=g.createRadialGradient(0,0,r*.1,0,0,r*(.8+.25*p));bg.addColorStop(0,'rgba(255,122,46,.7)');bg.addColorStop(1,'rgba(255,122,46,0)');g.fillStyle=bg;g.beginPath();g.arc(0,0,r*(.8+.25*p),0,7);g.fill()}
  const sp=(n,ro,ri,rot)=>{g.beginPath();for(let i=0;i<n*2;i++){const q=rot+i*Math.PI/n,k=i%2?ri:ro;g.lineTo(Math.cos(q)*k,Math.sin(q)*k)}g.closePath()};
  g.fillStyle='#ff5a2e';sp(8,r*.58,r*.3,t/1400);g.fill();g.fillStyle='#ffb02e';sp(8,r*.4,r*.2,t/1400);g.fill();g.fillStyle='#fff4c2';g.beginPath();g.arc(0,0,r*.13*(.8+.4*p),0,7);g.fill();g.restore();
  /* tutup sumbu + sumbu + percikan */
  g.fillStyle='#5b5f78';g.beginPath();g.rect(x+r*.04,y-r*1.02,r*.34,r*.2);g.fill();g.fillStyle='#8f94b3';g.fillRect(x+r*.04,y-r*1.02,r*.34,r*.06);
  const fx=x+r*.52,fy=y-r*1.38;g.lineCap='round';g.strokeStyle='#8a5a2b';g.lineWidth=r*.12;g.beginPath();g.moveTo(x+r*.21,y-r*1.02);g.quadraticCurveTo(x+r*.2,y-r*1.3,fx,fy);g.stroke();
  const fl=CALM?1:.7+.3*Math.sin(t/60),gl=g.createRadialGradient(fx,fy,0,fx,fy,r*.55);gl.addColorStop(0,'rgba(255,230,120,'+.9*fl+')');gl.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=gl;g.beginPath();g.arc(fx,fy,r*.55,0,7);g.fill();
  g.fillStyle='#fff';star4(g,fx,fy,r*.3*fl,t/120);
  kilauBola(g,x,y,r,.8);return}
 const[a,d]=C[c],mix=(hx,w)=>{const n=parseInt(hx.slice(1),16);return'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(255-v)*w)).join(',')+')'};
 kacaBola(g,x,y,r,mix(a,.45),a,d,'rgba('+[1,3,5].map(i=>parseInt(d.slice(i,i+2),16)).join(',')+',.9)');
 // simbol per warna agar mudah dibedakan (timbul, dengan bayangan lembut)
 const sym=(ox,oy,col)=>{g.fillStyle=g.strokeStyle=col;g.lineWidth=r*.16;const s=r*.34,X=x+ox,Y=y+oy;g.beginPath();
  if(c===0){g.arc(X,Y,s*.8,0,7);g.fill()}
  else if(c===1){for(let i=0;i<10;i++){const q=i*Math.PI/5-Math.PI/2,k=i%2?s*.5:s*1.2;g.lineTo(X+Math.cos(q)*k,Y+Math.sin(q)*k)}g.fill()}
  else if(c===2){g.moveTo(X,Y-s);g.lineTo(X+s,Y+s*.8);g.lineTo(X-s,Y+s*.8);g.fill()}
  else if(c===3){g.rect(X-s*.75,Y-s*.75,s*1.5,s*1.5);g.fill()}
  else if(c===4){g.moveTo(X-s,Y);g.lineTo(X+s,Y);g.moveTo(X,Y-s);g.lineTo(X,Y+s);g.stroke()}
  else{g.arc(X,Y,s*.8,0,7);g.stroke()}};
 sym(0,r*.07,'rgba(40,10,40,.35)');sym(0,0,c===5?'#6d6959':'rgba(255,255,255,.88)');
 kilauBola(g,x,y,r)}
/* kepingan salju 6 lengan bercabang */
function flake(g,x,y,r,rot=0,col='#fff',lw){g.save();g.translate(x,y);g.rotate(rot);g.strokeStyle=col;g.lineCap='round';g.lineWidth=lw||Math.max(1,r*.16);g.beginPath();
 for(let i=0;i<6;i++){const q=i*Math.PI/3,c=Math.cos(q),s=Math.sin(q);g.moveTo(0,0);g.lineTo(c*r,s*r);
  if(r>3.5)for(const d of[-1,1]){g.moveTo(c*r*.58,s*r*.58);g.lineTo(c*r*.58+Math.cos(q+d*.9)*r*.34,s*r*.58+Math.sin(q+d*.9)*r*.34)}}
 g.stroke();g.restore()}
/* bintang 4 sudut untuk efek kelap-kelip */
function star4(g,x,y,r,rot=0){g.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4+rot,k=i%2?r*.28:r;g.lineTo(x+Math.cos(q)*k,y+Math.sin(q)*k)}g.closePath();g.fill()}
/* ---------- idle ---------- */
/* store.fx: 0 = efek hemat; selain itu (default) efek penuh, apa pun pengaturan sistem */
let CALM=false;
function applyFx(){CALM=store.fx===0;const h=document.documentElement.classList;h.toggle('fx',store.fx===1);h.toggle('calm',store.fx===0);fxUpdate()}
function fxUpdate(){const b=$('bFx');b.textContent='✨ '+(CALM?'Efek hemat':'Efek penuh');b.setAttribute('aria-pressed',!CALM);b.setAttribute('aria-label',CALM?'Efek hemat. Ketuk untuk menyalakan efek penuh':'Efek penuh menyala. Ketuk untuk mode hemat')}
function musUpdate(){const b=$('bMus');if(!b)return;b.textContent=(musikMati?'✕':'♪')+' Musik';b.setAttribute('aria-pressed',!musikMati);b.setAttribute('aria-label',musikMati?'Musik mati. Ketuk untuk menyalakan musik':'Musik nyala. Ketuk untuk mematikan musik')}
$('bMus').onclick=e=>{musikMati=!musikMati;store.musik=musikMati?0:1;save();initAudio();musUpdate();e.target.blur()};
$('bFx').onclick=e=>{store.fx=CALM?1:0;applyFx();save();e.target.blur()};
const unlockBgm=()=>{if(!musikMati)initAudio()};
document.addEventListener('pointerdown',unlockBgm,{once:true,passive:true});
document.addEventListener('keydown',unlockBgm,{once:true,passive:true});
musUpdate();
applyFx();
// bola "kenyal" bergantian + kilau yang menyapu diagonal (tanpa save/restore tiap bola)
function idleBall(g,x,y,c,t,r=R){if(CALM){ball(g,x,y,c,r);return}
 const s=Math.sin(t/240-(x+y)/55)*.035;
 if(c>=0&&c<=6){const sp=spriteBola(c);if(sp){const w=r*2*(1+s),h=r*2*(1-s);g.drawImage(sp,x-w*.5,y+r-h,w,h);
  const k=(t-(x+y)*2.2+9000)%2800;
  if(c!==6&&k<320){const q=Math.sin(k/320*Math.PI),a=r*.34*q,px=x-r*.38*(1+s),py=y+r-r*1.4*(1-s);
   g.fillStyle='#fff';g.globalAlpha=q;g.beginPath();
   g.moveTo(px,py-a);g.lineTo(px+a*.25,py-a*.25);g.lineTo(px+a,py);g.lineTo(px+a*.25,py+a*.25);g.lineTo(px,py+a);g.lineTo(px-a*.25,py+a*.25);g.lineTo(px-a,py);g.lineTo(px-a*.25,py-a*.25);g.fill();g.globalAlpha=1}
  return}}
 g.save();g.translate(x,y+r);g.scale(1+s,1-s);ball(g,0,-r,c,r);
 const k=(t-(x+y)*2.2+9000)%2800;
 if(c!==6&&k<320){const q=Math.sin(k/320*Math.PI),a=r*.34*q,px=-r*.38,py=-r*1.4;g.fillStyle='#fff';g.globalAlpha=q;g.beginPath();
  g.moveTo(px,py-a);g.lineTo(px+a*.25,py-a*.25);g.lineTo(px+a,py);g.lineTo(px+a*.25,py+a*.25);g.lineTo(px,py+a);g.lineTo(px-a*.25,py+a*.25);g.lineTo(px-a,py);g.lineTo(px-a*.25,py-a*.25);g.fill()}
 g.restore()}
// bola meluncur: ekor komet, bayangan susulan, melar searah gerak, percikan mengorbit
function flyBall(g,s,t){if(CALM){ball(g,s.x,s.y,s.c);return}
 const a=Math.atan2(s.vy,s.vx),col=(C[s.c]||C[5])[0];
 g.save();g.translate(s.x,s.y);g.rotate(a);
 const gr=g.createLinearGradient(-86,0,0,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,col);
 g.fillStyle=gr;g.beginPath();g.moveTo(-86,0);g.lineTo(0,-R*.9);g.lineTo(0,R*.9);g.fill();g.restore();
 for(let i=3;i>0;i--){g.globalAlpha=.34-i*.08;ball(g,s.x-s.vx*i*2.2,s.y-s.vy*i*2.2,s.c,R*(1-i*.13))}g.globalAlpha=1;
 g.save();g.translate(s.x,s.y);g.rotate(a);g.scale(1.16,.88);g.rotate(t/55);ball(g,0,0,s.c);g.restore();
 g.fillStyle='#fff4dc';for(let i=0;i<3;i++){const q=t/70+i*2.1;g.beginPath();g.arc(s.x+Math.cos(q)*(R+6),s.y+Math.sin(q)*(R+6),2.4,0,7);g.fill()}}
/* gambar karakter anime chibi, berpusat di (0,0), kira-kira 76x76 */
/* Sirna: laser menghanguskan baris teratas papan sendiri (papan naik satu baris), lalu mengacak kombinasi terbesar lawan */
function laserTop(b){if(!b.g.length)return;const y=pos(b,0,0).y,d=Math.random()<.5?-1:1;
 b.g[0].forEach((v,c)=>{if(v!==null)b.pops.push({...pos(b,0,c),c:v>=6?5:v,t:0})});
 b.g.shift();b.parity^=1;if(!CALM)b.dshift=RH;
 for(const[r,c]of floating(b)){const p=pos(b,r,c);b.falls.push({x:p.x,y:p.y,c:b.g[r][c],vx:Math.random()*4-2,vy:-rnd(3)});b.g[r][c]=null}
 while(b.g.length&&b.g[b.g.length-1].every(v=>v===null))b.g.pop();
 if(CALM)return;const rr=Math.random;b.flash=400;b.fx.push({vx:0,vy:0,t:0,k:'laser',x:0,y,life:520,d,c:'#ff1744'});
 for(let i=0;i<20;i++){const x=d>0?i*16:W-i*16;b.fx.push({vx:(rr()-.5)*3,vy:-1-rr()*3,t:-i*18,k:'spark',x,y,life:420,c:i%2?'#ff5a36':'#ffd1c2'})}}
function bestCluster(b){let best=[];const seen=new Set();
 each(b,(v,r,c)=>{if(v>=6||seen.has(r+','+c))return;const g=group(b,r,c,v);g.forEach(([y,x])=>seen.add(y+','+x));if(g.length>best.length)best=g});return best}
/* Sirna muncul di papan lawan, berjalan ke kombinasi terbesar, lalu mengacak warnanya saat tiba */
function sirVisit(b,cells,real){if(!cells.length)return;
 if(CALM){if(real)scrambleCells(b,cells);return}
 const ps=cells.map(([y,x])=>pos(b,y,x)),cx=ps.reduce((a,p)=>a+p.x,0)/ps.length,cy=ps.reduce((a,p)=>a+p.y,0)/ps.length;
 const tp=ps.reduce((m,p)=>Math.hypot(p.x-cx,p.y-cy)<Math.hypot(m.x-cx,m.y-cy)?p:m);
 b.sir={t:0,go:900,end:1900,x0:tp.x<W/2?W+36:-36,y0:tp.y-50,tx:tp.x,ty:tp.y,cells,real,done:false}}
function scrambleBest(b){sirVisit(b,bestCluster(b),true)}
function scrambleCells(b,cells){cells=cells.filter(([y,x])=>b.g[y]&&b.g[y][x]!=null&&b.g[y][x]<6);if(!cells.length)return;
 const nc=Math.max(2,b.colors),segs=[];
 cells.forEach(([y,x],i)=>{const p=pos(b,y,x);
  for(let k=0;k<i;k++){const[y2,x2]=cells[k];if(neigh(b,y,x).some(([a,c])=>a===y2&&c===x2)){const q=pos(b,y2,x2);segs.push([p.x,p.y,q.x,q.y]);break}}
  const old=b.g[y][x],opts=[];for(let q=0;q<nc;q++)if(q!==old)opts.push(q);opts.sort(()=>Math.random()-.5);
  /* pilih warna yang tidak membentuk kombinasi 3+ dengan bola di sekitarnya */
  let n=opts[0],bz=99;for(const q of opts){b.g[y][x]=q;const z=group(b,y,x,q).length;if(z<bz){bz=z;n=q;if(z<3)break}}b.g[y][x]=n;
  if(b.sir)segs.push([b.sir.tx,b.sir.ty-6,p.x,p.y]);
  if(!CALM){b.fx.push({vx:0,vy:0,t:-i*30,k:'ring',x:p.x,y:p.y,life:480,r:30,c:'#ff4d4d'});for(let q=0;q<4;q++)b.fx.push({vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*3,t:-i*30,k:'dot',x:p.x,y:p.y,life:500,r:2+Math.random()*2,c:q%2?'#ff4d4d':'#ffd1c2'})}});
 b.flash=300;if(!CALM)b.fx.push({vx:0,vy:0,t:0,k:'zap',x:0,y:0,life:700,segs})}
function drawSir(g,b){const s=b.sir,p=Math.min(1,s.t/s.go),e=1-(1-p)**3,arr=s.t>=s.go;
 const x=s.x0+(s.tx-s.x0)*e,y=s.y0+(s.ty-s.y0)*e-(arr?0:Math.abs(Math.sin(p*Math.PI*4))*6)-(arr?4:0);
 const a=Math.min(1,s.t/200,(s.end-s.t)/400);
 g.save();g.globalAlpha=Math.max(0,a);
 if(arr){const k=Math.min(1,(s.t-s.go)/300);g.strokeStyle='rgba(255,23,68,'+(.7*(1-k))+')';g.lineWidth=3;g.beginPath();g.arc(x,y,16+k*40,0,7);g.stroke()}
 g.translate(x,y);g.scale(.62,.62);drawChar(g,14,s.t,arr?-14:0,arr?0:(s.tx>s.x0?1:-1));g.restore()}
function laserFx(b){const add=o=>b.fx.push({vx:0,vy:0,t:0,...o});add({k:'ring',x:SX,y:SY-20,life:520,r:130,c:'#ff1744'});add({k:'ring',x:SX,y:SY-20,life:760,r:190,c:'#ffd1c2'})}
const SK_PAL=['#4fd68a','#ff8fb8','#d9a066','#ffc53d','#8fd8ff','#ffe277','#9fe6ff','#ff5e3a','#b06cf0','#34d399','#ff5c8a','#ffd166','#ff9a2e','#ff5c8a','#ff1744','#4ade80'];
const _SK_RGB={};const hexRgb_=h=>_SK_RGB[h]||(_SK_RGB[h]=((n)=>((n>>16)+','+(n>>8&255)+','+(n&255)))(parseInt(h.slice(1),16)));
/* efek animasi layar permainan player saat skill aktif (baik milik player maupun lawan) */
function drawSkillScreenFx(g,t){
 if(!me||state!=='play')return;
 const hexRgb=hexRgb_;
 // A. Aura tepi berkelanjutan selama efek skill sedang berlangsung
 const activeMine=[];
 if(ai){
  for(const[k,def]of[['wobble',0],['frozen',4],['dark',5],['love',13]]){if(ai[k]>0)activeMine.push({k,id:ai.src&&ai.src[k]!=null?ai.src[k]:def,rem:ai[k]})}
  if(ai.terror>0)activeMine.push({k:'terror',id:14,rem:ai.terror});
  if(ai.skFx&&ai.skFx.id===15)activeMine.push({k:'petrify',id:15,rem:ai.skFx.dur-ai.skFx.t});
 }
 const activeFoe=[];
 for(const[k,def]of[['wobble',0],['frozen',4],['dark',5],['love',13]]){if(me[k]>0)activeFoe.push({k,id:me.src&&me.src[k]!=null?me.src[k]:def,rem:me[k]})}
 if(me.skFx&&!me.skFx.mine&&me.skFx.id===15)activeFoe.push({k:'petrify',id:15,rem:me.skFx.dur-me.skFx.t});

 const drawBorderGlow=(col,strength,mine,phase)=>{
  const rgb=hexRgb(col),p=CALM?.7:.68+.32*Math.sin(t/(mine?180:120)+phase);
  const a=Math.min(.85,strength*p);
  if(a<=.01)return;
  g.save();
  // vignette tepi lembut agar tengah papan tetap jelas terbaca
  const vg=g.createRadialGradient(W/2,H*.46,H*.22,W/2,H*.46,H*.68);
  vg.addColorStop(0,'rgba('+rgb+',0)');
  vg.addColorStop(.68,'rgba('+rgb+','+(.08*a)+')');
  vg.addColorStop(1,'rgba('+rgb+','+(.42*a)+')');
  g.fillStyle=vg;g.fillRect(0,0,W,H);
  // garis bingkai neon di sekeliling arena
  g.lineWidth=mine?5:6;
  g.strokeStyle='rgba('+rgb+','+(.75*a)+')';
  g.strokeRect(2.5,2.5,W-5,H-5);
  if(!CALM){
   g.lineWidth=2;
   g.strokeStyle='rgba(255,250,220,'+(.55*a)+')';
   g.setLineDash(mine?[18,14]:[10,10]);
   g.lineDashOffset=mine?-t/16:t/12;
   g.strokeRect(6,6,W-12,H-12);
   g.setLineDash([]);
   // kilauan sudut
   const cw=26;
   g.strokeStyle='rgba(255,250,220,'+(.85*a)+')';
   g.lineWidth=3;
   for(const[cx,cy,dx,dy]of[[3,3,1,1],[W-3,3,-1,1],[3,H-3,1,-1],[W-3,H-3,-1,-1]]){
    g.beginPath();g.moveTo(cx+dx*cw,cy);g.lineTo(cx,cy);g.lineTo(cx,cy+dy*cw);g.stroke();
   }
  }
  g.restore();
 };

 // gambar aura berkelanjutan milik player (hijau-emas / warna skill)
 if(activeMine.length){
  const e=activeMine[0],fade=Math.min(1,e.rem/450);
  drawBorderGlow(SK_PAL[e.id]||'#35c28f',.65*fade,true,0);
  if(!CALM){
   g.save();g.globalAlpha=.7*fade;
   const col=SK_PAL[e.id]||'#ffe277';
   for(let i=0;i<10;i++){
    const side=i%2===0?14:W-14,y=(H-20)-((t*.09+i*57)%H);
    g.fillStyle=i%3===0?'#fff4dc':col;
    star4(g,side+Math.sin(t/260+i)*7,y,3+(i%3)*1.2,t/240+i);
   }
   g.restore();
  }
 }

 // gambar aura berkelanjutan saat lawan menyerang player
 if(activeFoe.length){
  const e=activeFoe[0],fade=Math.min(1,e.rem/450);
  drawBorderGlow(e.k==='petrify'?'#4ade80':e.k==='love'?'#ff5c8a':e.k==='frozen'?'#9fd4ff':e.k==='dark'?'#c084fc':'#ef4f5f',.85*fade,false,1.5);
  if(!CALM){
   g.save();g.globalAlpha=.75*fade;
   if(e.k==='petrify'){
    // gelombang energi sisik ular hijau-emas merayap di sisi kiri & kanan
    for(const sx of[0,W]){
     const dir=sx===0?1:-1;
     g.strokeStyle='rgba(74,222,128,.72)';g.lineWidth=3;
     g.beginPath();
     for(let y=0;y<=H;y+=12){const x=sx+dir*(10+Math.sin(y/28-t/140)*7);if(y===0)g.moveTo(x,y);else g.lineTo(x,y)}
     g.stroke();
     g.strokeStyle='rgba(250,204,21,.55)';g.lineWidth=1.5;
     g.beginPath();
     for(let y=0;y<=H;y+=12){const x=sx+dir*(16+Math.cos(y/24-t/170)*5);if(y===0)g.moveTo(x,y);else g.lineTo(x,y)}
     g.stroke();
    }
   }else if(e.k==='wobble'){
    // garis tebasan angin/listrik di pinggir layar
    for(let i=0;i<6;i++){
     const y=((t*.22+i*92)%H),sx=i%2===0?0:W,dx=i%2===0?1:-1;
     g.strokeStyle=i%2?'rgba(79,214,138,.65)':'rgba(255,209,102,.65)';g.lineWidth=2.5;
     g.beginPath();g.moveTo(sx,y);g.quadraticCurveTo(sx+dx*24,y+12,sx+dx*8,y+28);g.stroke();
    }
   }else if(e.k==='love'){
    // hati kecil mengambang di tepi layar
    for(let i=0;i<8;i++){
     const sx=i%2===0?18:W-18,y=H-((t*.07+i*70)%H);
     heart(g,sx+Math.sin(t/220+i)*8,y,5+(i%2)*2,i%2?'rgba(255,92,138,.75)':'rgba(255,194,212,.8)');
    }
   }
   g.restore();
  }
 }

 // B. Ledakan animasi layar penuh sesaat ketika skill baru diaktifkan (mine & lawan)
 const fx=me.skFx;
 if(!fx||CALM)return;
 const p=Math.min(1,fx.t/fx.dur),inA=Math.min(1,fx.t/140),outA=Math.max(0,1-Math.max(0,(p-.55)/.45)),a=inA*outA;
 const col=SK_PAL[fx.id]||'#ffc53d',rgb=hexRgb(col);
 g.save();
 // kilatan pembuka yang lembut (tidak membutakan)
 if(fx.t<260){
  const fl=(1-fx.t/260)*(fx.mine?.26:.32);
  g.fillStyle=fx.mine?'rgba('+rgb+','+fl+')':'rgba(239,79,95,'+fl+')';
  g.fillRect(0,0,W,H);
 }
 // gelombang kejut cincin dari pelontar (player) atau dari atas tengah (lawan)
 const ox=SX,oy=fx.mine?SY:44;
 for(let r=0;r<2;r++){
  const rp=Math.max(0,Math.min(1,(fx.t-r*130)/700));
  if(rp>0&&rp<1){
   g.globalAlpha=(1-rp)*.75;
   g.strokeStyle=r===0?'#fff4dc':col;
   g.lineWidth=6*(1-rp)+1.5;
   g.beginPath();g.arc(ox,oy,18+rp*360,0,7);g.stroke();
  }
 }
 // berkas cahaya diagonal dari sudut (player: ke atas emas/hijau; lawan: menebas dari atas merah/ungu)
 g.globalAlpha=a*.35;
 for(let i=0;i<6;i++){
  const ang=fx.mine?(-Math.PI/2+(i-2.5)*.22):(Math.PI/2+(i-2.5)*.22);
  const spread=.045;
  const gr=g.createLinearGradient(ox,oy,ox+Math.cos(ang)*520,oy+Math.sin(ang)*520);
  gr.addColorStop(0,'rgba('+rgb+',.9)');
  gr.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=gr;
  g.beginPath();
  g.moveTo(ox,oy);
  g.lineTo(ox+Math.cos(ang-spread)*540,oy+Math.sin(ang-spread)*540);
  g.lineTo(ox+Math.cos(ang+spread)*540,oy+Math.sin(ang+spread)*540);
  g.closePath();g.fill();
 }
 // efek garis kecepatan (speed lines) di pinggir kiri & kanan
 g.globalAlpha=a*.6;
 for(let i=0;i<14;i++){
  const left=i%2===0,x0=left?0:W,dir=left?1:-1;
  const yy=((fx.t*(fx.mine?-.28:.32)+i*43)%H+H)%H;
  const len=18+((i*17)%30);
  g.strokeStyle=i%3===0?'#fff4dc':col;
  g.lineWidth=2+(i%2);
  g.beginPath();g.moveTo(x0,yy);g.lineTo(x0+dir*len,yy);g.stroke();
 }
 // khusus skill Medusa (15): sepasang mata ratu ular menyala di atas layar korban
 if(fx.id===15&&!fx.mine&&fx.t<1100){
  const ea=Math.min(1,fx.t/180)*Math.max(0,1-(fx.t-450)/650);
  g.globalAlpha=ea*.92;
  for(const dx of[-34,34]){
   const ex=SX+dx,ey=54;
   const eg=g.createRadialGradient(ex,ey,2,ex,ey,26);
   eg.addColorStop(0,'rgba(74,222,128,.9)');eg.addColorStop(1,'rgba(74,222,128,0)');
   g.fillStyle=eg;g.beginPath();g.arc(ex,ey,26,0,7);g.fill();
   g.fillStyle='#052e16';g.beginPath();g.ellipse(ex,ey,14,7.5,dx<0?.18:-.18,0,7);g.fill();
   g.fillStyle='#4ade80';g.beginPath();g.ellipse(ex,ey,11,5.5,dx<0?.18:-.18,0,7);g.fill();
   g.fillStyle='#052e16';g.beginPath();g.ellipse(ex,ey,2.5,5.2,0,0,7);g.fill();
   g.fillStyle='#fef08a';g.beginPath();g.arc(ex-2.5,ey-2,1.7,0,7);g.fill();
  }
 }
 // pita cahaya vertikal di pinggir atas/bawah dengan simbol status
 g.globalAlpha=a;
 const barH=4;
 const barG=g.createLinearGradient(0,0,W,0);
 barG.addColorStop(0,'rgba('+rgb+',0)');
 barG.addColorStop(.5,fx.mine?'#fff4dc':col);
 barG.addColorStop(1,'rgba('+rgb+',0)');
 g.fillStyle=barG;
 g.fillRect(0,0,W,barH);g.fillRect(0,H-barH,W,barH);
 // partikel bintang/percikan terarah
 for(let i=0;i<16;i++){
  const side=i%2===0?1:0,px=side?10+((i*13)%34):W-10-((i*13)%34);
  const py=fx.mine?(H-p*(H+30)+((i*37)%120)):(p*(H+30)-((i*37)%120));
  if(py<-10||py>H+10)continue;
  g.fillStyle=i%3===0?'#fff4dc':col;
  star4(g,px,py,3.2+(i%3)*1.4,fx.t/150+i);
 }
 g.restore();
}
function drawMedusa(g,t,arm,look){
 const E=(x,y,rx,ry,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fill()};
 const P=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 const L=(c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();f();g.stroke()};
 const blink=!CALM&&(t+1600)%3600>3480,shot=arm<0?1:0,fl=CALM?.85:.75+.25*Math.sin(t/190),sw=CALM?0:Math.sin(t/420)*2.5;
 // 1. Aura ratu zamrud & lingkaran rune emas berputar halus
 const ag=g.createRadialGradient(0,-4,8,0,-2,41);
 ag.addColorStop(0,'rgba(74,222,128,'+(.26+.1*fl+shot*.15)+')');
 ag.addColorStop(.55,'rgba(16,185,129,'+(.14+.06*fl)+')');
 ag.addColorStop(1,'rgba(74,222,128,0)');
 g.fillStyle=ag;g.beginPath();g.arc(0,-2,41,0,7);g.fill();
 g.save();g.rotate(CALM?0:t/2600);g.strokeStyle='rgba(250,204,21,'+(.32+.2*fl)+')';g.lineWidth=1.1;g.setLineDash([4,5]);g.beginPath();g.arc(0,-4,34,0,7);g.stroke();g.setLineDash([]);g.restore();
 // 2. Jubah ratu tipis berkibar di belakang bahu
 g.save();g.globalAlpha=.88;
 P('#1e1b4b',-15,5,-27-sw*.6,28,-16,35,0,34,16,35,27+sw*.6,28,15,5);
 P('#0d9488',-12,7,-22-sw*.4,27,0,32,22+sw*.4,27,12,7);
 g.restore();
 // 3. Rambut ular ratu yang megah & anggun (9 ular berlapis + pola sisik emas)
 const nSnake=9;
 for(let i=0;i<nSnake;i++){
  const u=i/(nSnake-1);
  const baseAng=-Math.PI*.96+u*Math.PI*.92;
  const dist=i%2?32:28;
  const bx=Math.cos(baseAng)*12,by=-12+Math.sin(baseAng)*12;
  const sway=CALM?0:Math.sin(t/280+i*.95)*4.5;
  const tx=Math.cos(baseAng)*dist+sway*(i%2?1:-1)*.45;
  const ty=-14+Math.sin(baseAng)*(dist-3)+Math.cos(t/340+i)*2.5;
  const cx=(bx+tx)/2+sway*.85,cy=(by+ty)/2-5;
  const col=i%3===0?'#14532d':i%3===1?'#15803d':'#0f766e';
  const hi=i%3===0?'#4ade80':i%3===1?'#22c55e':'#2dd4bf';
  // bayangan & badan ular
  L('#052e16',7.4,()=>{g.moveTo(bx,by);g.quadraticCurveTo(cx,cy,tx,ty)});
  L(col,5,()=>{g.moveTo(bx,by);g.quadraticCurveTo(cx,cy,tx,ty)});
  L(hi,1.8,()=>{g.moveTo(bx+Math.cos(baseAng)*4,by+Math.sin(baseAng)*4);g.quadraticCurveTo(cx,cy-1,tx,ty)});
  // aksen emas kecil seperti perhiasan di tengah tubuh ular terluar
  if(i===0||i===nSnake-1||i===2||i===6)E(cx,cy,1.6,1.6,'#facc15');
  // kepala ular anggun
  const hang=Math.atan2(ty-cy,tx-cx);
  E(tx,ty,4.5,3,col,hang);
  E(tx+Math.cos(hang)*1.2,ty+Math.sin(hang)*1.2-.6,2.1,1.3,hi,hang);
  // mata ular emas menyala
  E(tx+Math.cos(hang)*1.6,ty+Math.sin(hang)*1.6-.9,1.1,1.1,'#fef08a');
  // lidah merah bercabang
  if(!CALM&&Math.sin(t/190+i*2.1)>.7){
   const lx=tx+Math.cos(hang)*5,ly=ty+Math.sin(hang)*5;
   L('#fb7185',1,()=>{g.moveTo(tx,ty);g.lineTo(lx,ly);g.lineTo(lx+Math.cos(hang+.55)*2.4,ly+Math.sin(hang+.55)*2.4);g.moveTo(lx,ly);g.lineTo(lx+Math.cos(hang-.55)*2.4,ly+Math.sin(hang-.55)*2.4)});
  }
 }
 // 4. Kerah tinggi ratu (regal collar) berlapis emas
 P('#3b0764',-17,-2,-19,8,-11,13,11,13,19,8,17,-2,10,5,-10,5);
 L('#facc15',1.8,()=>{g.moveTo(-17,-2);g.lineTo(-19,8);g.lineTo(-11,13);g.moveTo(17,-2);g.lineTo(19,8);g.lineTo(11,13)});
 E(-15,3,1.6,1.6,'#4ade80');E(15,3,1.6,1.6,'#4ade80');
 // 5. Gaun ratu ungu-kerajaan & panel zamrud dengan bordir emas
 const dg=g.createLinearGradient(0,6,0,34);dg.addColorStop(0,'#4c1d95');dg.addColorStop(1,'#1e1b4b');
 P(dg,-14,7,14,7,23,34,-23,34);
 const pg=g.createLinearGradient(0,6,0,34);pg.addColorStop(0,'#14b8a6');pg.addColorStop(.55,'#0f766e');pg.addColorStop(1,'#064e3b');
 P(pg,-8,7,8,7,13,34,-13,34);
 // bordir emas & sabuk permata
 L('#facc15',1.6,()=>{g.moveTo(-8,7);g.lineTo(-13,34);g.moveTo(8,7);g.lineTo(13,34);g.moveTo(-14,20);g.quadraticCurveTo(0,24,14,20)});
 L('#fde047',1.4,()=>{g.moveTo(-21,32);g.lineTo(21,32)});
 // kalung & bros ular emas berpermata zamrud
 L('#facc15',2.2,()=>g.arc(0,8,6.5,.2,Math.PI-.2));
 E(0,14,3.4,4.2,'#052e16');E(0,14,2.4,3.2,'#4ade80');E(-.8,12.8,.9,1,'#fef9c3');
 // 6. Lengan halus dengan gelang emas ular
 L('#dcebd0',5.4,()=>{g.moveTo(-11,10);g.lineTo(-19,17-arm*.25);g.moveTo(11,10);g.lineTo(21,9+arm)});
 L('#facc15',2,()=>{g.moveTo(-15.5,12.5);g.lineTo(-13,15.5);g.moveTo(15.5,8.5+arm*.45);g.lineTo(18,11.5+arm*.45)});
 E(-19,17-arm*.25,2.9,2.9,'#e2f0d9');E(21,9+arm,3.1,3.1,'#e2f0d9');
 if(shot){E(21,9+arm,7.5,7.5,'rgba(74,222,128,.48)');star4(g,21,9+arm,7,t/140)}
 // 7. Rambut samping zamrud gelap membingkai wajah agar tampak lebih anggun
 P('#064e3b',-17,-14,-21,6,-15,12,-11,4);
 P('#064e3b',17,-14,21,6,15,12,11,4);
 // 8. Wajah ratu pucat-giok bergradasi lembut & dagu tirus
 const fg=g.createRadialGradient(-3,-10,2,0,-6,18);
 fg.addColorStop(0,'#f2faea');fg.addColorStop(.68,'#d7e8ca');fg.addColorStop(1,'#b5cfa6');
 g.fillStyle=fg;g.beginPath();g.moveTo(-15.5,-10);g.quadraticCurveTo(-16,6,0,10);g.quadraticCurveTo(16,6,15.5,-10);g.quadraticCurveTo(15,-22,0,-22);g.quadraticCurveTo(-15,-22,-15.5,-10);g.closePath();g.fill();
 // rona pipi lembut
 E(-9.5,-1,3.5,1.8,'rgba(244,114,182,.26)');E(9.5,-1,3.5,1.8,'rgba(244,114,182,.26)');
 // anting emas panjang berpermata zamrud
 L('#facc15',1.3,()=>{g.moveTo(-16,-4);g.lineTo(-17,3);g.moveTo(16,-4);g.lineTo(17,3)});
 E(-17,4.2,2.1,2.8,'#4ade80');E(17,4.2,2.1,2.8,'#4ade80');
 // 9. Poni zamrud halus di dahi (bawah mahkota)
 P('#065f46',-15,-12,-11,-20,0,-15,11,-20,15,-12,9,-14,0,-11,-9,-14);
 // 10. Mahkota ratu emas agung berpermata zamrud & kecubung
 const cg=g.createLinearGradient(0,-35,0,-16);cg.addColorStop(0,'#fef08a');cg.addColorStop(.5,'#facc15');cg.addColorStop(1,'#ca8a04');
 P(cg,-14,-17,-12,-28,-7,-21,-4,-31,0,-36,4,-31,7,-21,12,-28,14,-17,11,-14,-11,-14);
 L('#a16207',1,()=>{g.moveTo(-14,-17);g.lineTo(-12,-28);g.lineTo(-7,-21);g.lineTo(-4,-31);g.lineTo(0,-36);g.lineTo(4,-31);g.lineTo(7,-21);g.lineTo(12,-28);g.lineTo(14,-17);g.closePath()});
 L('#fef9c3',1.3,()=>{g.moveTo(-10,-15.8);g.lineTo(10,-15.8)});
 E(0,-24,3,4.2,'#052e16');E(0,-24,2.1,3.2,'#4ade80');E(-.8,-25.4,.8,1,'#fef9c3');
 E(-8,-19.5,1.5,2,'#c084fc');E(8,-19.5,1.5,2,'#c084fc');
 E(0,-36,1.8,1.8,'#fef08a');E(-12,-28.5,1.3,1.3,'#fde047');E(12,-28.5,1.3,1.3,'#fde047');
 // 11. Mata ratu hipnotis dengan bulu mata lentik & alis rapi
 const lx=look*1.4;
 for(const x of[-5.8,5.8]){
  const dir=x<0?-1:1;
  if(blink){L('#14532d',2,()=>{g.moveTo(x-4.2,-5.5);g.quadraticCurveTo(x,-3.8,x+4.2,-5.5)})}
  else{
   // halo hijau hipnotis
   E(x+lx,-5.5,6+shot*2.6,4+shot*1.6,'rgba(74,222,128,'+(.22*fl+.25*shot)+')');
   // sklera & iris zamrud berlapis
   E(x+lx,-5.5,4.3,2.9,'#f8fafc');
   E(x+lx,-5.5,2.9,2.8,'#15803d');
   E(x+lx,-5.5,2.1,2.2,'#4ade80');
   E(x+lx,-5.5,.95,2.3,'#052e16');
   E(x+lx-1,-6.6,1.05,1.05,'#ffffff');
   E(x+lx+.9,-4.5,.55,.55,'#fef08a');
   // eyeliner sayap & bulu mata lentik
   L('#052e16',1.8,()=>{g.moveTo(x-4.6,-6.2);g.quadraticCurveTo(x,-8.6,x+4.6,-6.2)});
   L('#052e16',1.4,()=>{g.moveTo(x+dir*4.3,-6.3);g.lineTo(x+dir*6.1,-7.8)});
  }
  // alis tegas melengkung
  L('#064e3b',1.5,()=>{g.moveTo(x-4.6,-9.6);g.quadraticCurveTo(x,-11.7,x+4.6,-9.8)});
 }
 // 12. Hidung halus & bibir merah-mawar dengan senyum ratu
 L('rgba(100,116,139,.38)',.9,()=>{g.moveTo(-.6,-2.8);g.lineTo(.4,-1.2)});
 L('#9d174d',1.5,()=>{g.moveTo(-3.2,2.6);g.quadraticCurveTo(0,4.8,3.2,2.6)});
 E(0,3.2,2.1,.7,'rgba(244,114,182,.45)');
 // 13. Partikel kilau emas-zamrud mengorbit lembut
 if(!CALM)for(let i=0;i<5;i++){
  const q=t/950*(i%2?-1:1)+i*1.257,rx=31+(i%2)*4,ry=27+(i%3)*3;
  g.fillStyle=i%2?'#fde047':'#86efac';
  star4(g,Math.cos(q)*rx,-4+Math.sin(q)*ry,2.2+1.2*Math.sin(t/150+i*1.7),q);
 }
}
function drawSirna(g,t,arm,look){
 const E=(x,y,rx,ry,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fill()};
 const P=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 const L=(c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();f();g.stroke()};
 const blink=!CALM&&(t+2100)%3600>3500,sway=CALM?0:Math.sin(t/340)*2.5,fl=CALM?.8:.75+.25*Math.sin(t/210),shot=arm<0?1:0;
 E(0,0,36,36,'rgba(255,23,68,'+(.1+.07*fl)+')');
 // jubah lebar dengan ujung compang-camping
 P('#1a1325',-31,33,-24,2,-15,-22,0,-31,15,-22,24,2,31,33,22+sway,28,14,35,6+sway,29,-3,36,-12,29,-21-sway,35);
 P('#2a2040',-14,-20,0,-27,14,-20,18,6,6,30,-6,30,-18,6);
 L('#3a2c57',1.4,()=>{g.moveTo(-9,2);g.lineTo(-12,28);g.moveTo(9,2);g.lineTo(12,28)});
 // lingkaran kosong di dada
 L('#7a1a33',1.5,()=>g.arc(0,17,5,0,7));
 // lengan jubah
 E(-25,15+sway*.4,6,10,'#231a35',.25);E(25,15-sway*.4,6,10,'#231a35',-.25);
 // tudung dan wajah gelap
 E(0,-9,21,23,'#1a1325');P('#1a1325',-17,-24,0,-38+sway*.3,17,-24,12,-12,-12,-12);
 E(0,-7,13.5,15.5,'#06040a');
 // mata merah laser
 const lx=look*2.5;
 if(blink){L('#ff1744',1.6,()=>{g.moveTo(-9+lx,-6);g.lineTo(-3+lx,-6);g.moveTo(3+lx,-6);g.lineTo(9+lx,-6)})}
 else{for(const x of[-6,6]){E(x+lx,-6,7.5+shot*3,5+shot*2,'rgba(255,23,68,'+(.18*fl+.1*shot)+')');E(x+lx,-6,4,2.2+shot*.8,'#ff1744',x<0?.15:-.15);E(x+lx,-6,1.9,1,'#fff')}
  if(shot)L('rgba(255,60,60,.65)',1.6,()=>{g.moveTo(lx-6,-6);g.lineTo(lx-38,-8);g.moveTo(lx+6,-6);g.lineTo(lx+38,-8)})}
}
function drawSimba(g,t,arm,look){
 const E=(x,y,rx,ry,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fill()};
 const P=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 const L=(c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();f();g.stroke()};
 const blink=!CALM&&(t+1400)%3200>3060,sway=CALM?0:Math.sin(t/300)*3,or='#ff9a2e',od='#d9680b',cr='#ffeccf',ink='#2a1c33',pk='#ffb3c1';
 E(0,0,36,36,'rgba(255,154,46,'+(.14+.08*Math.sin(t/220))+')');
 // ekor lebat
 L(od,15,()=>{g.moveTo(22,24);g.quadraticCurveTo(48,28,36+sway,-6)});L(or,11,()=>{g.moveTo(22,24);g.quadraticCurveTo(48,28,36+sway,-6)});
 E(36+sway,-8,7,8,or);E(36+sway,-11,3.5,4,cr);
 // telinga
 P(or,-21,-16,-18,-40,-3,-26);P(pk,-17,-21,-15,-33,-8,-26);P(or,25,-16,22,-40,7,-26);P(pk,21,-21,19,-33,12,-26);
 // badan gendut + bulu dada
 E(2,17,28,19,or);E(2,22,18,12,cr);
 L(od,2.4,()=>{for(const[x,y]of[[-26,10],[-27,17],[-25,24]]){g.moveTo(x,y);g.lineTo(x+8,y+2)}for(const[x,y]of[[30,10],[31,17],[29,24]]){g.moveTo(x,y);g.lineTo(x-8,y+2)}});
 P(cr,-16,6,-11,15,-6,8,-1,17,4,8,9,17,14,8,19,15,22,6,12,0,-12,0);
 for(const x of[-12,16]){E(x,34,9,4.5,or);E(x,35,5.5,2.5,cr)}
 // lengan; cakar keluar saat lengan terangkat
 L(or,10,()=>{g.moveTo(-21,12);g.lineTo(-30,19-arm*.3)});E(-30,19-arm*.3,5.5,5.5,or);E(-30,20-arm*.3,2.6,2,pk);
 L(or,10,()=>{g.moveTo(25,12);g.lineTo(34,9+arm)});E(34,9+arm,6,6,or);E(34,10+arm,2.8,2.2,pk);
 if(arm<-6)for(const dx of[-3.6,0,3.6])P('#fff',34+dx-1.5,4+arm,34+dx+1.5,4+arm,34+dx,-6+arm);
 // kepala lebar berpipi bulu
 E(2,-9,25,20,or);
 for(const d of[-1,1]){const x0=2+d*23;P(or,x0,-8,x0+d*10,-6,x0+d*5,-1,x0+d*11,4,x0,6)}
 L(od,2.4,()=>{for(const x of[-5,2,9]){g.moveTo(x,-28);g.lineTo(x,x===2?-19:-21)}});
 E(2,1,11,7.5,cr);
 for(const x of[-8,12]){
  if(blink){L(ink,2,()=>{g.moveTo(x-5,-8);g.quadraticCurveTo(x,-4,x+5,-8)});continue}
  E(x,-8,5.6,6.6,'#fff');const px=x+Math.sin(look)*1.4,py=-7.5-Math.cos(look)*.8;
  E(px,py,4,5.2,'#2fa84f');E(px,py+.4,1.7,4.4,ink);E(px-1.5,py-2.2,1.6,1.8,'#fff');
  L(ink,2.2,()=>{g.moveTo(x-6,-13);g.quadraticCurveTo(x,-15.5,x+6,-13)})}
 for(const x of[-11,15])E(x,3,3.6,2,'rgba(255,110,130,.45)');
 P('#ff7f96',-1.5,-1,5.5,-1,2,2.6);
 L(ink,1.4,()=>{g.moveTo(2,2.6);g.lineTo(2,4.5);g.moveTo(-3,5.5);g.quadraticCurveTo(-.5,8,2,4.5);g.quadraticCurveTo(4.5,8,7,5.5)});
 L('rgba(255,255,255,.85)',1.1,()=>{for(const[y,dy]of[[0,-2],[3,1],[6,4]]){g.moveTo(-12,y);g.lineTo(-27,y+dy);g.moveTo(16,y);g.lineTo(31,y+dy)}});
 P(or,-7,-27,-3,-36,1,-28,5,-37,9,-28,13,-34,13,-25)}
/* ---------- sprite karakter pixelated anime 60fps mulus, tenang & unik tiap karakter (gaya Bust-A-Move '99) ---------- */
const PIXEL_CHARS=true;
const PIX_CHAR=Array.from({length:16},(_,i)=>{const im=new Image();im.onload=()=>{if(typeof draw==='function'&&!document.hidden&&typeof me!=='undefined')draw(performance.now())};im.src='assets/chars/char-'+i+'.png?v=1.1.6';return im});
const PIX_GLOW=['rgba(79,214,138,','rgba(255,143,184,','rgba(217,160,102,','rgba(255,154,46,','rgba(160,140,255,','rgba(255,226,119,','rgba(150,225,255,','rgba(255,110,60,','rgba(190,90,255,','rgba(90,210,160,','rgba(255,110,150,','rgba(255,200,80,','rgba(255,170,70,','rgba(255,110,160,','rgba(255,40,70,','rgba(74,222,128,'];
/* profil kepribadian & koreografi otentik per karakter (mood: cool | eerie | fierce | steady | graceful | agile | perky) */
const CHAR_ANIM=[
 {ms:190,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'ninja',mood:'agile',fx:'leaf'},         // 0 Cika: ninja fokus & gesit
 {ms:205,seq:[0,0,1,2,1,0,0,3,3,0,0,0],st:'witch',mood:'perky',fx:'petal'},        // 1 Momo: penyihir periang manis
 {ms:190,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'archer',mood:'agile',fx:'wind'},        // 2 Tupi: pemanah sigap
 {ms:205,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'hero',mood:'fierce',fx:'ember'},        // 3 Oyen: pendekar gagah mantap
 {ms:240,seq:[0,0,0,1,2,1,0,0,0,3,3,0],st:'scholar',mood:'cool',fx:'rune'},        // 4 Wira: cendekia dingin & tenang
 {ms:195,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'idol',mood:'perky',fx:'star'},          // 5 Lili: idola panggung periang
 {ms:230,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'float_ice',mood:'cool',fx:'snow'},      // 6 Yuki: ratu salju anggun melayang
 {ms:220,seq:[0,0,1,0,2,0,0,0,3,3,0,0],st:'heavy_fire',mood:'fierce',fx:'fire'},   // 7 Raka: jenderal api gagah & kokoh
 {ms:245,seq:[0,0,0,1,0,2,0,0,0,3,3,0],st:'shadow',mood:'cool',fx:'shadow'},       // 8 Noir: raja bayangan dingin & elegan
 {ms:220,seq:[0,0,1,0,2,0,0,0,3,3,0,0],st:'waddle',mood:'steady',fx:'shield'},     // 9 Kuro: kura-kura ramah & kokoh
 {ms:210,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'dancer',mood:'graceful',fx:'spark'},    // 10 Dara: penari lemah gemulai
 {ms:250,seq:[0,0,0,1,0,2,0,0,0,3,3,0],st:'regal',mood:'cool',fx:'royal'},         // 11 Ratri: ratu pasar malam agung
 {ms:215,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'jelly',mood:'perky',fx:'meow'},         // 12 Simba: kucing gembul lucu
 {ms:180,seq:[0,1,2,1,0,1,2,1,0,3,3,0],st:'hover_wing',mood:'perky',fx:'heart'},   // 13 Cupid: malaikat ceria terbang
 {ms:225,seq:[0,0,1,0,2,0,0,0,3,3,0,0],st:'ghost',mood:'eerie',fx:'laser'},        // 14 Sirna: penjubah melayang dingin
 {ms:220,seq:[0,0,1,2,1,0,0,0,3,3,0,0],st:'serpent',mood:'cool',fx:'emerald'}      // 15 Medusa: ratu ular dingin & licik
];
/* ---------- Layer-2: VFX atribut independen (api, es, kembang api, sihir, laser) di titik jangkar tiap frame ---------- */
const _ax=px=>-42+px*.65625,_ay=py=>-46+py*.65625;
function drawPixFlame(g,x,y,sc,ang,t,hot){
 g.save();g.translate(x,y);if(ang)g.rotate(ang);
 const ph=t*.014,sw1=Math.sin(ph)*1.7*sc,sw2=Math.cos(ph*1.37)*1.4*sc,h1=(13.5+Math.sin(ph*1.9)*2.4)*sc,w1=(6.2+Math.cos(ph*1.5)*.7)*sc;
 // cahaya hangat lembut di sekitar api
 g.globalAlpha=.28+(hot?.14:0)+Math.sin(ph*1.3)*.06;
 g.fillStyle='#ff7a18';g.beginPath();g.arc(sw1*.3,-h1*.45,w1*1.9,0,7);g.fill();
 // lidah api luar merah-oranye
 g.globalAlpha=.95;g.fillStyle='#ef4444';
 g.beginPath();g.moveTo(-w1,0);g.quadraticCurveTo(-w1*1.1,-h1*.5,sw1,-h1*1.18);g.quadraticCurveTo(w1*1.1,-h1*.5,w1,0);g.quadraticCurveTo(0,w1*.45,-w1,0);g.fill();
 // lidah api tengah oranye terang
 g.fillStyle='#ff8a1f';
 g.beginPath();g.moveTo(-w1*.78,0);g.quadraticCurveTo(-w1*.85,-h1*.45,sw2,-h1*.96);g.quadraticCurveTo(w1*.85,-h1*.45,w1*.78,0);g.quadraticCurveTo(0,w1*.35,-w1*.78,0);g.fill();
 // inti kuning cerah
 g.fillStyle='#ffe26a';
 g.beginPath();g.moveTo(-w1*.48,0);g.quadraticCurveTo(-w1*.5,-h1*.35,-sw2*.5,-h1*.65);g.quadraticCurveTo(w1*.5,-h1*.35,w1*.48,0);g.fill();
 // pusat putih panas
 g.fillStyle='#fffbe6';g.beginPath();g.ellipse(0,-h1*.18,w1*.26,h1*.22,0,0,7);g.fill();
 // bara kecil naik mandiri
 const n=hot?4:2;
 for(let i=0;i<n;i++){const p=((t*.0015+i/n)%1),ex=Math.sin(ph+i*2.4)*(w1*.8+p*3),ey=-h1*.6-p*14*sc;
  g.globalAlpha=(1-p)*.95;g.fillStyle=i%2?'#ffe277':'#ff6b2b';const sz=Math.max(1.2,(2.2-p*1.2)*sc);g.fillRect(ex-sz*.5,ey-sz*.5,sz,sz)}
 g.restore();
}
function drawSparkler(g,x,y,sc,t,burst){
 g.save();g.translate(x,y);
 const st=t*.02,n=burst?11:7;
 g.globalAlpha=.32;g.fillStyle='#ffe277';g.beginPath();g.arc(0,0,(burst?10:5.2)*sc,0,7);g.fill();
 g.globalAlpha=.95;
 for(let i=0;i<n;i++){
  const seed=i*2.399+Math.floor(t/65)*1.17,ang=seed+Math.sin(st+i)*.35;
  const p=((t*.0045+i/n)%1),r=(burst?4+p*16:2+p*7.5)*sc;
  const px=Math.cos(ang)*r,py=Math.sin(ang)*r+(burst?p*p*4*sc:0);
  g.strokeStyle=burst?(i%4===0?'#fff':i%4===1?'#ffe277':i%4===2?'#ff6b6b':'#67e8f9'):(i%2?'#fffbe6':'#ffc53d');
  g.lineWidth=burst?1.5:1.1;g.globalAlpha=(1-p)*.95;
  g.beginPath();g.moveTo(px*.45,py*.45);g.lineTo(px,py);g.stroke();
  g.fillStyle='#fff';g.fillRect(px-.8,py-.8,1.6,1.6);
 }
 g.globalAlpha=1;g.fillStyle='#fffbe6';star4(g,0,0,(burst?5.2:3.2)*sc,st*.5);
 g.restore();
}
function drawIceCluster(g,x,y,sc,t,burst){
 g.save();g.translate(x,y);
 const q=t*.0022;
 // halo dingin transparan (tidak pernah menempel buram)
 g.globalAlpha=.26+Math.sin(t*.006)*.06;g.fillStyle='#7dd3fc';g.beginPath();g.arc(0,0,(burst?11:6.5)*sc,0,7);g.fill();
 g.globalAlpha=.95;flake(g,0,Math.sin(t*.005)*1.4,4.4*sc,q,'#e0f7ff',1.3);
 if(burst){
  for(let i=0;i<5;i++){
   const p=((t*.0028+i*.2)%1),ang=-.55+i*.28+Math.sin(t*.004+i)*.08,dist=(3+p*21)*sc;
   const px=Math.cos(ang)*dist,py=Math.sin(ang)*dist,sz=(3.6-p*1.6)*sc;
   g.save();g.translate(px,py);g.rotate(ang);g.globalAlpha=Math.sin(p*Math.PI)*.95;
   g.fillStyle=i%2?'#e0f7ff':'#67e8f9';
   g.beginPath();g.moveTo(sz*1.4,0);g.lineTo(0,-sz*.55);g.lineTo(-sz,0);g.lineTo(0,sz*.55);g.closePath();g.fill();
   g.restore();
  }
 }else{
  for(let i=0;i<2;i++){const a=q*1.6+i*3.14;g.globalAlpha=.75;g.fillStyle='#fff';star4(g,Math.cos(a)*7*sc,Math.sin(a)*5*sc,1.9*sc,a)}
 }
 g.restore();
}
function drawAttrFx(g,id,fi,t,md,extra){
 const mBoost=extra&&extra.meter>=70?1.18:1;
 const isAtk=fi===4||fi===5,isFear=fi===6||fi===7;
 if(id===7){
  // Raka: api tombak hidup mandiri di ujung tombak emas (semua 8 frame!)
  const anc=[[99,58,1,0],[99,58,1,0],[99,58,1.04,0],[99,58,1.12,0],[91,70,1.25,.85],[95,66,1.5,1.22],[97,67,.58,.45],[97,65,.46,.35]][fi];
  drawPixFlame(g,_ax(anc[0]),_ay(anc[1]),anc[2]*(isFear?1:mBoost),anc[3],t,isAtk||mBoost>1);
 }else if(id===6){
  // Yuki: kristal es melayang terpisah di atas telapak tangan & semburan es tajam tanpa noda pink
  if(fi===3){drawIceCluster(g,_ax(98),_ay(54),1.05,t,false)}
  else if(fi===4){drawIceCluster(g,_ax(30),_ay(60),.78,t,false);drawIceCluster(g,_ax(100),_ay(56),.88,t+600,false)}
  else if(fi===5){drawIceCluster(g,_ax(95),_ay(70),1.15,t,true)}
  else if(!isFear){const tw=Math.max(0,Math.sin(t*.0032));if(tw>.4){g.globalAlpha=(tw-.4)*1.3;g.fillStyle='#e0f7ff';star4(g,_ax(64),_ay(16),3.6*tw,t*.002);g.globalAlpha=1}}
 }else if(id===10){
  // Dara: kembang api meletik terus-menerus di ujung lidi, meledak meriah saat F5, dan berasap tipis saat panik
  if(fi<=3){drawSparkler(g,_ax(31),_ay(94),1.0*mBoost,t,false)}
  else if(fi===4){drawSparkler(g,_ax(19),_ay(100),1.25,t,false)}
  else if(fi===5){drawSparkler(g,_ax(95),_ay(36),1.3,t,true)}
  else{const x=_ax(fi===6?35:38),y=_ay(fi===6?58:60);for(let i=0;i<2;i++){const p=((t*.0012+i*.5)%1);g.globalAlpha=(1-p)*.45;g.fillStyle='#cbd5e1';g.beginPath();g.arc(x+Math.sin(t*.005+i)*2.5,y-p*11,1.6+p*2.4,0,7);g.fill()}g.globalAlpha=1}
 }else if(id===11){
  // Ratri: kilau permata mahkota saat idle & api kerajaan emas menari mandiri di telapak tangan saat attack
  if(fi===4){drawPixFlame(g,_ax(94),_ay(64),.95,0,t,true)}
  else if(fi===5){drawPixFlame(g,_ax(102),_ay(60),1.15,.32,t,true)}
  else if(!isFear){const tw=Math.max(0,Math.sin(t*.0028));if(tw>.55){g.globalAlpha=(tw-.55)*2;g.fillStyle='#fff4dc';star4(g,_ax(66),_ay(26),3.5*tw,t*.002);g.globalAlpha=1}}
 }else if(id===5){
  // Lili: bintang ujung tongkat selalu berkilau mandiri di setiap frame
  const anc=[[28,54,.85],[28,54,.85],[28,54,.9],[114,24,1.1],[96,30,1.25],[106,38,1.35],[34,56,.45],[34,56,.4]][fi];
  const x=_ax(anc[0]),y=_ay(anc[1]),s=anc[2],tw=.5+.5*Math.sin(t*.009);
  g.globalAlpha=.3*s;g.fillStyle='#ffe277';g.beginPath();g.arc(x,y,5.5*s,0,7);g.fill();
  g.globalAlpha=.9;g.fillStyle='#fffbe6';star4(g,x,y,(2.5+2.2*tw)*s,t*.003);
  if(isAtk||fi===3){for(let i=0;i<3;i++){const a=t*.004+i*2.094,r=(7+Math.sin(t*.008+i)*2)*s;g.fillStyle=i%2?'#ff9fb7':'#ffe277';star4(g,x+Math.cos(a)*r,y+Math.sin(a)*r,2*s,a)}}
  g.globalAlpha=1;
 }else if(id===4){
  // Wira: kilatan kacamata anime di F3 & semburan kristal es mandiri di F4/F5
  if(fi===3){const tw=.5+.5*Math.sin(t*.01);g.globalAlpha=.95;g.fillStyle='#fff';star4(g,_ax(92),_ay(43),2.6+2.6*tw,0);g.globalAlpha=1}
  else if(fi===4){drawIceCluster(g,_ax(60),_ay(88),.85,t,false)}
  else if(fi===5){drawIceCluster(g,_ax(106),_ay(70),1.05,t,true)}
 }else if(id===3){
  // Oyen: kilau berjalan di bilah pedang emas & percikan tebasan api saat attack
  if(fi<=3){
   const cyc=(t*.00065)%1;
   if(cyc<.45){const u=cyc/.45,p1=fi===3?[84,83,116,46]:[82,87,110,108];
    const gx=_ax(p1[0]+(p1[2]-p1[0])*u),gy=_ay(p1[1]+(p1[3]-p1[1])*u);
    g.globalAlpha=Math.sin(u*Math.PI)*.95;g.fillStyle='#fffbe6';star4(g,gx,gy,3.4,u*2);g.globalAlpha=1}
  }else if(isAtk){
   const x=_ax(fi===4?112:110),y=_ay(fi===4?48:74);
   for(let i=0;i<4;i++){const p=((t*.003+i*.25)%1),a=-.8+i*.5;g.globalAlpha=(1-p)*.95;g.fillStyle=i%2?'#ffe277':'#ff8a1f';star4(g,x+Math.cos(a)*p*12,y+Math.sin(a)*p*12-p*5,2.6*(1-p*.4),t*.01+i)}
   g.globalAlpha=1;
  }
 }else if(id===1){
  // Momo: bintang persik melayang di F3 & pusaran sihir hidup di F4/F5
  if(fi===3){const x=_ax(96),y=_ay(52)+Math.sin(t*.006)*1.5;g.globalAlpha=.9;g.fillStyle='#ff9fd1';star4(g,x,y,3.6,t*.003);g.fillStyle='#fff';star4(g,x,y,1.8,-t*.003);g.globalAlpha=1}
  else if(isAtk){
   const pts=fi===4?[[68,86],[87,81]]:[[92,82],[104,68]];
   for(let j=0;j<pts.length;j++){const x=_ax(pts[j][0]),y=_ay(pts[j][1]),r=5+Math.sin(t*.012+j)*1.5;
    g.globalAlpha=.35;g.fillStyle='#ff7ac6';g.beginPath();g.arc(x,y,r,0,7);g.fill();
    g.globalAlpha=.95;g.fillStyle='#fff';star4(g,x+Math.cos(t*.007+j*2)*r,y+Math.sin(t*.007+j*2)*r,2.2,t*.005)}
   g.globalAlpha=1;
  }
 }else if(id===0){
  // Cika: kilau ujung kunai & pusaran daun/angin saat attack
  if(fi===3){const tw=.5+.5*Math.sin(t*.009);g.globalAlpha=.85;g.fillStyle='#fff';star4(g,_ax(33),_ay(79),2.5*tw+1,0);g.globalAlpha=1}
  else if(isAtk){
   const x=_ax(fi===4?108:112),y=_ay(fi===4?92:86);
   for(let i=0;i<3;i++){const a=t*.008+i*2.094,r=6+Math.sin(t*.01+i)*2;g.save();g.globalAlpha=.85;g.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);g.rotate(a+1.2);g.fillStyle='#4fd68a';g.beginPath();g.ellipse(0,0,3.2,1.5,0,0,7);g.fill();g.restore()}
  }
 }else if(id===2){
  // Tupi: kilau busur di F3 & cincin angin pada ujung panah saat F4/F5
  if(fi===3){const tw=.5+.5*Math.sin(t*.008);g.globalAlpha=.8;g.fillStyle='#ffe277';star4(g,_ax(95),_ay(24),2.4*tw+1,0);g.globalAlpha=1}
  else if(isAtk){
   const x=_ax(114),y=_ay(72),p=(t*.0035)%1;
   g.globalAlpha=(1-p)*.9;g.strokeStyle='#ffe277';g.lineWidth=1.4;g.beginPath();g.ellipse(x+p*6,y,2+p*3,5+p*4,0,0,7);g.stroke();
   g.fillStyle='#fff';star4(g,x,y,2.8,t*.008);g.globalAlpha=1;
  }
 }else if(id===8){
  // Noir: kilatan mata merah di F3 & kabut bayangan hidup di tangan saat F4/F5
  if(fi===3){const tw=.5+.5*Math.sin(t*.01);g.globalAlpha=.95;g.fillStyle='#ff3b5c';star4(g,_ax(73),_ay(47),3.2+2.4*tw,0);g.fillStyle='#fff';star4(g,_ax(73),_ay(47),1.8,0);g.globalAlpha=1}
  else if(isAtk){
   const x=_ax(fi===4?87:98),y=_ay(fi===4?81:76);
   for(let i=0;i<4;i++){const a=t*.005+i*1.57,r=5+Math.sin(t*.009+i)*2.5;g.globalAlpha=.8;g.fillStyle=i%2?'#a855f7':'#e11d48';g.beginPath();g.arc(x+Math.cos(a)*r,y+Math.sin(a)*r,2.2,0,7);g.fill()}
   g.globalAlpha=1;
  }
 }else if(id===9){
  // Kuro: kilau logam tameng berkala saat idle & gelombang kejut emas saat F5
  if(fi<=3){const cyc=(t*.00055)%1;if(cyc<.32){const u=cyc/.32;g.globalAlpha=Math.sin(u*Math.PI)*.85;g.fillStyle='#fffbe6';star4(g,_ax(98),_ay(76-6+u*12),3,u*2);g.globalAlpha=1}}
  else if(fi===5){const p=(t*.0038)%1,x=_ax(106),y=_ay(76);g.globalAlpha=(1-p)*.9;g.strokeStyle='#ffe277';g.lineWidth=1.8;g.beginPath();g.arc(x,y,5+p*12,-1.1,1.1);g.stroke();g.globalAlpha=1}
 }else if(id===12){
  // Simba: kilau ceria di cakar lambaian F3 & kilatan cakaran di F5
  if(fi===3){const tw=.5+.5*Math.sin(t*.009);g.globalAlpha=.85;g.fillStyle='#ffe277';star4(g,_ax(106),_ay(55),2.4+1.8*tw,t*.003);g.globalAlpha=1}
  else if(fi===5){const p=(t*.004)%1,x=_ax(104),y=_ay(74);g.globalAlpha=(1-p)*.9;g.strokeStyle='#fff4dc';g.lineWidth=1.5;for(let i=-1;i<=1;i++){g.beginPath();g.moveTo(x-4,y+i*4-4);g.lineTo(x+4+p*6,y+i*4+4+p*4);g.stroke()}g.globalAlpha=1}
 }else if(id===13){
  // Cupid: kilau halo emas mengorbit lembut & hati pink melayang naik mandiri saat attack
  if(!isFear){const a=t*.0026,hx=_ax(62)+Math.cos(a)*11,hy=_ay(14)+Math.sin(a)*2.6;g.globalAlpha=.85;g.fillStyle='#fffbe6';star4(g,hx,hy,2.4,a);g.globalAlpha=1}
  if(fi===4){const tw=.5+.5*Math.sin(t*.012);g.globalAlpha=.5+.4*tw;heart(g,_ax(108),_ay(92),2.6+tw,'#ff5c93');g.globalAlpha=1}
  else if(fi===5){for(let i=0;i<3;i++){const p=((t*.0016+i*.333)%1);g.globalAlpha=Math.sin(p*Math.PI)*.95;heart(g,_ax(104)+Math.sin(t*.005+i*2)*4+p*5,_ay(76)-p*16,2.2*(1-p*.3),'#ff5c93')}g.globalAlpha=1}
 }else if(id===14){
  // Sirna: mata merah berdenyut hidup mandiri, percikan charge di F4, & inti laser bergetar menyala di F5
  if(fi<=3){const tw=.5+.5*Math.sin(t*.0055);g.globalAlpha=.28+.24*tw;g.fillStyle='#ff2a4d';g.beginPath();g.arc(_ax(62),_ay(42),3.2,0,7);g.arc(_ax(78),_ay(42),3.2,0,7);g.fill();g.globalAlpha=1}
  else if(fi===4){const tw=.5+.5*Math.sin(t*.018);for(const[ex,ey]of[[62,46],[76,47]]){const x=_ax(ex),y=_ay(ey);g.globalAlpha=.9;g.fillStyle='#ff2a4d';star4(g,x,y,4+2.5*tw,t*.01);g.fillStyle='#fff';g.beginPath();g.arc(x,y,1.6,0,7);g.fill()}g.globalAlpha=1}
  else if(fi===5){
   const pulse=.75+.25*Math.sin(t*.035);
   for(const[x1,y1,x2,y2]of[[58,46,110,68],[74,46,122,62]]){
    g.globalAlpha=.85*pulse;g.strokeStyle='#ff2a4d';g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.moveTo(_ax(x1),_ay(y1));g.lineTo(_ax(x2),_ay(y2));g.stroke();
    g.strokeStyle='#fffbe6';g.lineWidth=1.2;g.beginPath();g.moveTo(_ax(x1),_ay(y1));g.lineTo(_ax(x2),_ay(y2));g.stroke();
   }
   for(let i=0;i<3;i++){const p=((t*.004+i*.33)%1);g.globalAlpha=1-p;g.fillStyle=i%2?'#ffe277':'#ff2a4d';g.fillRect(_ax(108+p*16),_ay(64)+(i-1)*4,2,2)}
   g.globalAlpha=1;
  }
 }else if(id===15){
  // Medusa: kilau mata zamrud hidup mandiri & sinar tatapan pembatuan berputar saat F4/F5
  if(fi<=3){const tw=.5+.5*Math.sin(t*.005);g.globalAlpha=.25+.2*tw;g.fillStyle='#4ade80';g.beginPath();g.arc(_ax(54),_ay(47),3,0,7);g.arc(_ax(68),_ay(47),3,0,7);g.fill();g.globalAlpha=1}
  else if(fi===4){const tw=.5+.5*Math.sin(t*.015);for(const[ex,ey]of[[54,52],[68,52]]){g.globalAlpha=.9;g.fillStyle='#4ade80';star4(g,_ax(ex),_ay(ey),3.8+2*tw,t*.008);g.fillStyle='#fff';g.beginPath();g.arc(_ax(ex),_ay(ey),1.5,0,7);g.fill()}g.globalAlpha=1}
  else if(fi===5){
   const q=t*.009;
   for(const[ex,ey]of[[54,50],[68,50]]){const x=_ax(ex),y=_ay(ey);g.globalAlpha=.95;g.fillStyle='#4ade80';star4(g,x,y,7.2,q);g.fillStyle='#ecfdf5';star4(g,x,y,4,-q*1.3)}
   g.globalAlpha=1;
  }
 }
}
function drawCharFx(g,cfg,t,md,joy){
 const active=md==='attack'||md==='win'||joy;
 if(!active)return;
 const fx=cfg.fx,al=.78,boost=md==='attack'?1.18:1,nMax=3;
 if(fx==='star'||fx==='royal'){
  for(let i=0;i<4;i++){const q=t*.0008*(i%2?-1:1)+i*1.57,rad=(34+(i%2)*3)*boost,tw=.55+.45*Math.sin(t*.006+i*2.1);
   g.globalAlpha=al*(.6+.4*tw);g.fillStyle=fx==='royal'?(i%2?'#ffe277':'#fff4dc'):(i%3===0?'#fff':i%3===1?'#ffe277':'#ff9fb7');
   star4(g,Math.cos(q)*rad,Math.sin(q)*rad*.88,2+1.8*tw,q*1.5)}
 }else if(fx==='snow'||fx==='rune'){
  for(let i=0;i<3;i++){const q=t*.00065*(i%2?-1:1)+i*2.094+.4,rad=(34+(i%2)*3)*boost;
   g.globalAlpha=al*(.6+.4*Math.sin(t*.005+i*1.9));
   flake(g,Math.cos(q)*rad,Math.sin(q)*rad*.9,3.2,q+t*.0008,fx==='rune'?(i%2?'#c4b5fd':'#93c5fd'):(i%2?'#dff4ff':'#ffffff'),1.2)}
 }else if(fx==='leaf'||fx==='wind'){
  const col=fx==='leaf'?'#4fd68a':'#ffd166';
  for(let i=0;i<3;i++){const q=t*.0018+i*2.094,r=32*boost,x=Math.cos(q)*r,y=Math.sin(q)*r*.75;
   g.save();g.globalAlpha=al;g.translate(x,y);g.rotate(q+1.2);g.fillStyle=col;g.beginPath();g.ellipse(0,0,3.8,1.9,0,0,7);g.fill();g.restore()}
 }else if(fx==='petal'||fx==='heart'){
  for(let i=0;i<nMax;i++){const p=((t*.0005+i/nMax)%1),x=Math.sin(t*.0025+i*2.4)*24,y=22-p*56;
   g.globalAlpha=Math.sin(p*Math.PI)*al;
   if(fx==='heart'){heart(g,x,y,2.8,'#ff6fa3')}
   else{g.save();g.translate(x,y);g.rotate(t*.002+i);g.fillStyle='#ffb3d1';g.beginPath();g.ellipse(0,0,3.2,1.9,0,0,7);g.fill();g.restore()}}
 }else if(fx==='ember'||fx==='fire'||fx==='laser'||fx==='spark'){
  const c1=fx==='laser'?'#ff2e55':fx==='spark'?'#ffe277':'#ff8a1f',c2=fx==='laser'?'#ff99aa':'#fff4dc';
  for(let i=0;i<nMax;i++){const p=((t*.0007+i/nMax)%1),x=(i-nMax/2+.5)*15+Math.sin(t*.004+i*2.2)*5,y=22-p*56;
   g.globalAlpha=Math.sin(p*Math.PI)*al;g.fillStyle=i%2?c1:c2;
   if(fx==='spark')star4(g,x,y,2.4*(1-p*.4),t*.006+i);
   else{g.beginPath();g.arc(x,y,2.1*(1-p*.5),0,7);g.fill()}}
 }else if(fx==='shadow'||fx==='emerald'){
  const c1=fx==='emerald'?'#4ade80':'#9333ea',c2=fx==='emerald'?'#bbf7d0':'#e11d48';
  for(let i=0;i<3;i++){const q=t*.0012*(i%2?-1:1)+i*2.094,r=31*boost,x=Math.cos(q)*r,y=Math.sin(q)*r*.85;
   g.globalAlpha=al*(.55+.45*Math.sin(t*.005+i));g.fillStyle=i%2?c1:c2;g.beginPath();g.arc(x,y,2.3,0,7);g.fill()}
 }else if(fx==='shield'||fx==='meow'){
  const q=t*.0016;g.globalAlpha=al;g.fillStyle=fx==='shield'?'#ffe277':'#ffb347';
  star4(g,Math.cos(q)*30,-10+Math.sin(q*2)*8,3,q*1.8);
 }
 g.globalAlpha=1;
}
function drawChar(g,id,t,arm,look,noGlow,pose,extra){
 const sp=PIXEL_CHARS&&PIX_CHAR[id];
 if(!sp||!sp.complete||!sp.naturalWidth)return drawCharClassic(g,id,t,arm,look);
 const frames=Math.round(sp.naturalWidth/sp.naturalHeight);
 const md=pose||(arm<-5?'attack':'idle');
 const cfg=CHAR_ANIM[id]||CHAR_ANIM[0];

 g.save();
 // aura lembut di belakang karakter (dilewati untuk siluet terkunci)
 const gl=!noGlow&&PIX_GLOW[id];
 if(gl){const pulse=CALM||!t?0:Math.sin(t*.003)*.02,a=(md==='attack'?.32:id>=6&&id<=8?.20:.13)+pulse;
  g.fillStyle=gl+a.toFixed(3)+')';g.beginPath();g.ellipse(0,0,id>=6&&id<=8?38:35,id>=6&&id<=8?38:35,0,0,7);g.fill()}

 g.imageSmoothingEnabled=false;
 if(frames>=8){
  let fi=0,dx=0,dy=0,sx=1,sy=1,rot=0;
  const anim=!CALM&&t>0;
  const lk=Number.isFinite(look)?Math.max(-1.2,Math.min(1.2,look)):0;
  const shotT=(extra&&extra.shotT>0)?extra.shotT:0;
  const joyT=(extra&&extra.joyT>0)?extra.joyT:0;

  if(md==='idle1'){fi=0}
  else if(md==='idle2'){fi=2}
  else if(md==='attack'){
   // Gaya Bust-A-Move '99 sejati: 1x Charge mulus (F4) -> 1x Release mantap & TAHAN pose (F5) tanpa bolak-balik gelisah!
   if(anim){
    const m=cfg.mood,chgMs=(m==='agile'||m==='perky')?280:340;
    const el=(extra&&extra.atkEl!=null)?extra.atkEl:(extra&&extra.atkT>0?Math.max(0,2200-extra.atkT):420);
    if(el<chgMs){
     fi=4;
     const u=Math.min(1,el/chgMs),e=1-(1-u)*(1-u);
     if(m==='cool'||m==='eerie'){
      dx=-.5*e;dy=(cfg.st==='float_ice'||cfg.st==='ghost'?-1.8:0);sx=1+.008*e;sy=1-.008*e;
     }else if(m==='fierce'||m==='steady'){
      dx=-.9*e;dy=.5*e;sx=1+.02*e;sy=1-.02*e;rot=-.02*e;
     }else{
      dx=-.9*e;dy=.6*e;sx=1+.024*e;sy=1-.024*e;rot=-.025*e;
     }
    }else{
     fi=5;
     const ru=Math.min(1,(el-chgMs)/240),snap=1-(1-ru)*(1-ru)*(1-ru),kick=Math.sin(Math.min(1,ru)*Math.PI);
     const floatY=(cfg.st==='float_ice'||cfg.st==='ghost'||cfg.st==='hover_wing')?(-2+Math.sin(t*.0032)*1.2):0;
     if(m==='cool'){
      // Dingin & elegan (Wira, Yuki, Noir, Ratri, Medusa): maju tipis berwibawa lalu TAHAN stabil tanpa squash kartun
      dx=1.4*snap;dy=floatY;rot=.014*snap;
     }else if(m==='eerie'){
      // Sirna: melayang stabil menembak laser dengan getaran energi halus
      dx=.8*snap+Math.sin(t*.06)*.35;dy=floatY-.5;
     }else if(m==='fierce'||m==='steady'){
      // Oyen, Raka, Kuro: dorongan kuat mantap sekali lalu kuda-kuda kokoh
      dx=2.0*snap+.5*kick;dy=-.6*kick;sx=1+.02*kick;sy=1-.01*kick;rot=.028*snap;
     }else if(m==='graceful'){
      // Dara: ayunan kembang api anggun tanpa loncatan kasar
      dx=1.4*snap;dy=-.8*kick;rot=.032*snap;
     }else{
      // Cika, Tupi, Momo, Lili, Simba, Cupid: lincah/ceria tapi tetap terkendali & mulus
      dx=1.8*snap+.6*kick;dy=floatY-1.1*kick;sx=1+.025*kick;sy=1-.015*kick;rot=.032*snap;
     }
    }
   }else{fi=5}
  }else if(md==='scared'){
   if(anim){
    fi=6+(((t/120)|0)&1);
    const cool=cfg.mood==='cool'||cfg.mood==='eerie';
    dx=Math.sin(t*.040)*(cool?1.4:1.9);
    dy=cool?0:(-Math.abs(Math.sin(t*.019))*.9+.4);
    rot=Math.sin(t*.026)*(cool?.018:.030);
   }else{fi=6}
  }else if(md==='win'){
   // Selebrasi menang sesuai sifat karakter (karakter dingin/garang TIDAK lompat-lompat seperti kelinci!)
   if(anim){
    const m=cfg.mood;
    if(m==='cool'){
     fi=3;dy=(cfg.st==='float_ice'?-2.2+Math.sin(t*.0032)*1.6:0);sx=1+Math.sin(t*.003)*.008;sy=1-Math.sin(t*.003)*.008;
    }else if(m==='eerie'){
     fi=3;dy=-2.8+Math.sin(t*.0038)*1.8;rot=Math.sin(t*.002)*.015;
    }else if(m==='fierce'){
     fi=3;const b=Math.sin(t*.0045);sx=1+b*.014;sy=1-b*.014;
    }else if(m==='graceful'){
     fi=3;const w=t*.004;dx=Math.sin(w)*1.4;dy=-Math.abs(Math.sin(w*2))*1.2;rot=Math.sin(w)*.032;
    }else if(m==='steady'){
     fi=3;const w=t*.006,hop=Math.abs(Math.sin(w));dy=-hop*2.4;rot=Math.sin(w*.5)*.025;
    }else{
     const w=t*.0068,hop=Math.abs(Math.sin(w)),land=Math.max(0,1-hop*3.2);
     fi=hop>.4?5:3;dy=-hop*(m==='perky'?5.4:4.2);sx=1+land*.04-hop*.022;sy=1-land*.038+hop*.032;rot=Math.sin(w*.5)*.035;
    }
   }else{fi=3}
  }else{
   // IDLE terkunci fase (phase-locked) dengan tempo frame sprite agar 100% mulus & sinkron seperti Bust-A-Move '99
   const seq=cfg.seq;
   fi=anim?seq[((t/cfg.ms)|0)%seq.length]:0;
   if(anim){
    const w=(t/(cfg.ms*4))*6.283185,s1=Math.sin(w),c1=Math.cos(w),s2=Math.sin(w*2),b2=Math.abs(s1);
    switch(cfg.st){
     case'ninja':dy=-b2*.6;sx=1+.011*(1-b2);sy=1-.011*(1-b2);rot=.010+s1*.009;break;
     case'witch':dx=s1*.75;dy=s2*.35;sx=1+.011*c1;sy=1-.011*c1;rot=s1*.018;break;
     case'archer':dy=-b2*.7;sx=1+.011*(1-b2);sy=1-.011*(1-b2);rot=s1*.010;break;
     case'hero':sx=1+.013*s1;sy=1-.013*s1;break;
     case'scholar':sx=1+.006*c1;sy=1-.006*c1;break;
     case'idol':dx=s1*.95;dy=-Math.abs(s2)*.7;sx=1+.012*(1-Math.abs(s2));sy=1-.011*(1-Math.abs(s2));rot=s1*.022;break;
     case'float_ice':dy=-1.8+s1*1.5;dx=Math.cos(w*.5)*.55;rot=Math.sin(w*.5)*.012;break;
     case'heavy_fire':sx=1+.014*s1;sy=1-.014*s1;break;
     case'shadow':sx=1+.007*s1;sy=1-.007*s1;rot=Math.sin(w*.5)*.008;break;
     case'waddle':dx=s1*.65;dy=-Math.abs(c1)*.45;sx=1+.011*b2;sy=1-.011*b2;rot=s1*.020;break;
     case'dancer':dx=s1*.9;dy=-.45*s2;sx=1+.009*c1;sy=1-.009*c1;rot=Math.sin(w+.55)*.024;break;
     case'regal':sx=1+.006*s1;sy=1-.006*s1;break;
     case'jelly':dy=-b2*.55;sx=1+.019*c1;sy=1-.019*c1;rot=s1*.014;break;
     case'hover_wing':dy=-2.2+s1*1.9;dx=Math.sin(w*.5)*.75;rot=Math.sin(w*.5)*.018;break;
     case'ghost':dy=-1.8+s1*1.5;dx=Math.cos(w*.5)*.6;rot=Math.sin(w*.5)*.012;break;
     case'serpent':dx=s1*.65;sx=1+.007*c1;sy=1-.007*c1;rot=-s1*.016;break;
    }
    const m=cfg.mood;
    // condong bidikan super halus hanya untuk karakter aktif (karakter dingin tetap tegak berwibawa)
    rot+=lk*(m==='cool'||m==='eerie'?.008:.018);
    // reaksi menembak sesuai sifat karakter
    if(shotT>0){
     const u=1-shotT/220,k=Math.sin(u*Math.PI);
     if(m==='cool'||m==='eerie'){dy-=.45*k;sy+=.01*k}
     else{dy-=1.1*k;sy+=.022*k;sx-=.015*k;rot+=lk*.018*k}
    }else if(joyT>0){
     // reaksi kombo besar sesuai sifat: karakter dingin/garang tampilkan pose keren F3 tanpa loncat-loncat!
     const u=1-Math.min(1,joyT/700),hop=Math.sin(u*Math.PI);
     fi=3;
     if(m==='cool'||m==='fierce'){sx+=.008*hop;sy-=.008*hop}
     else if(m==='eerie'){dy-=2.0*hop}
     else if(m==='graceful'){dx+=Math.sin(u*3.14)*1.2;dy-=1.2*hop}
     else if(m==='steady'){dy-=2.0*hop}
     else{dy-=hop*(m==='perky'?4.4:3.2);sx-=.02*hop;sy+=.028*hop}
    }
   }
  }
  // bayangan lantai dinamis lembut
  if(!noGlow&&t>0){
   const lift=Math.max(0,-dy),shS=Math.max(.65,1-lift*.03);
   g.fillStyle='rgba(8,14,34,.28)';g.beginPath();g.ellipse(dx*.5,38,20*shS,4*shS,0,0,7);g.fill();
  }
  g.translate(dx,38+dy);
  if(rot)g.rotate(rot);
  if(sx!==1||sy!==1)g.scale(sx,sy);
  g.translate(0,-38);
  g.drawImage(sp,fi*128,0,128,128,-42,-46,84,84);
  // Layer-2: atribut hidup mandiri (api, es, kembang api, bintang, laser, dll.) tepat di titik jangkar frame
  if(!noGlow)drawAttrFx(g,id,fi,anim?t:500,md,extra);
  // tetesan keringat saat panik & kilau kecil saat kombo besar
  if(!noGlow&&anim&&md==='scared'){
   for(let i=0;i<2;i++){const p=((t*.0022+i*.5)%1),side=i?-1:1,sx2=side*(21+p*12),sy2=-28-p*8+p*p*16;
    g.globalAlpha=1-p;g.fillStyle='#93c5fd';g.beginPath();g.ellipse(sx2,sy2,2,3.1,side*.5,0,7);g.fill()}
   g.globalAlpha=1;
  }else if(!noGlow&&anim&&joyT>0&&md==='idle'){
   const u=1-Math.min(1,joyT/700);
   for(let i=0;i<2;i++){const q=u*4+i*3.14,r=22+u*12;g.globalAlpha=(1-u)*.9;g.fillStyle=i?'#ffe277':'#fff';star4(g,Math.cos(q)*r,-14+Math.sin(q)*r*.6,3*(1-u*.4),q)}
   g.globalAlpha=1;
  }
 }else if(frames>=4){
  const idleStep=(CALM||!t)?0:((t/340)|0)&1,atkStep=(CALM||!t)?0:((t/150)|0)&1,fearStep=(CALM||!t)?0:((t/95)|0)&1,winStep=(CALM||!t)?0:((t/260)|0)&1;
  let fi=0,dx=0,dy=0;
  if(md==='idle1'){fi=0}
  else if(md==='idle2'){fi=1}
  else if(md==='attack'){fi=2;dx=atkStep?1.5:0;dy=atkStep?-1:0}
  else if(md==='scared'){fi=3;dx=fearStep?-2:2}
  else if(md==='win'){fi=winStep?2:1;dy=winStep?-5:0}
  else{fi=idleStep}
  g.drawImage(sp,fi*128,0,128,128,-42+dx,-46+dy,84,84);
 }else{
  g.drawImage(sp,-41,-44,82,82);
 }
 g.restore();
 // partikel aura lembut (tenang saat idle, mekar saat skill/kombo/menang)
 if(t>0&&!noGlow&&!CALM&&cfg.fx)drawCharFx(g,cfg,t,md,!!(extra&&extra.joyT>0));
}
function drawCharClassic(g,id,t,arm,look){
 if(id===12)return drawSimba(g,t,arm,look);
 if(id===14)return drawSirna(g,t,arm,look);
 if(id===15)return drawMedusa(g,t,arm,look);
 const E=(x,y,rx,ry,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fill()};
 const P=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 const L=(c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();f();g.stroke()};
 const blink=!CALM&&(t+id*700)%3200>3060,sway=CALM?0:Math.sin(t/300)*3,skin='#ffdcc4',ink='#2a1c33';
 // rambut, bayangan rambut, warna mata, baju, aksen
 const[h,hd,iris,cl,ac]=[['#4fd68a','#238a58','#c2410c','#f2f0e6','#238a58'],['#ff8fb8','#cf4f82','#7c3aed','#ff6f91','#fff4dc'],
  ['#b8652f','#7d3f17','#15803d','#f2c14e','#7d3f17'],['#ff9a2e','#c4620c','#b91c1c','#2b3f70','#ef4f5f'],
  ['#cfd3ee','#8a8fbc','#6d28d9','#5b3a94','#ffc53d'],['#ffe277','#d9a521','#1d6fd6','#5aa9ff','#fff4dc'],
  ['#bfeaff','#6fb6dc','#0e7490','#e8f6ff','#6fd3ff'],['#ff4d3d','#a81f18','#b45309','#3a1418','#ffc53d'],['#7c5cd6','#3d2a75','#e11d48','#1c1430','#e11d48'],['#2c8a6b','#145540','#d97706','#7a4a1f','#e8c872'],['#f43f5e','#9f1239','#0ea5e9','#ffd166','#22d3ee'],['#2a4fd6','#12256e','#f59e0b','#b91c5c','#ffd166'],null,['#ffd45c','#d99a1c','#e11d63','#fff7f0','#ff5c8a']][id];
 const boy=id===3||id===4||id===7||id===8||id===9;
 const GL=['rgba(79,214,138,','rgba(255,143,184,','rgba(217,160,102,','rgba(255,154,46,','rgba(160,140,255,','rgba(255,226,119,','rgba(150,225,255,','rgba(255,110,60,','rgba(190,90,255,','rgba(90,210,160,','rgba(255,110,150,','rgba(255,200,80,',null,'rgba(255,110,160,'];
 if(id>=6&&id<=8)E(0,0,38,38,GL[id]+(.22+.1*Math.sin(t/180))+')');else E(0,0,36,36,GL[id]+(.14+.08*Math.sin(t/220))+')');
 // rambut belakang
 if(id===13){for(const d of[-1,1]){const x=2+d*24,f=CALM?0:Math.sin(t/180)*.12*d;E(x+d*6,4,13,7,'#fff',-d*(.6)+f);E(x+d*5,11,10,5,'#ffe3ec',-d*.25+f);E(x+d*2,17,7,4,'#fff',d*.1+f)}
  for(const[x,y]of[[-17,-12],[21,-12],[-19,-1],[23,-1],[-15,8],[19,8]])E(x,y,7,7,h)}
 if(id===0)for(const d of[-1,1])P(h,2+d*14,-24,2+d*34,-16+sway*d,2+d*31,14+sway,2+d*24,2,2+d*19,-8);
 if(id===1){for(const d of[-1,1]){E(2+d*17,-28,9,9,h);E(2+d*17,-28,4,4,hd)}E(2,-8,23,21,hd)}
 if(id===2)P(h,-10,-26,-30,-30+sway,-36,-8+sway,-28,14+sway,-26,-6,-14,-10);
 if(id===10)for(const d of[-1,1])P(h,2+d*12,-26,2+d*31,-36+sway*d,2+d*35,-10+sway,2+d*20,-14);
 if(id===5||id===6||id===11)P(h,-14,-26,18,-26,27+sway,24,14,16,2,26,-10,16,-23+sway,24);
 if(id===9){E(2,15,22,14,'#7a4a1f');L('#4a2c10',1.6,()=>{g.moveTo(-8,5);g.lineTo(-4,24);g.moveTo(2,3);g.lineTo(2,26);g.moveTo(12,5);g.lineTo(8,24)})}
 if(id===4||id===7||id===8||id===11)P(ac,-13,6,15,6,24+sway,31,-22+sway,31);
 // kaki, badan, lengan
 for(const x of[-5,8]){L(boy?'#20263f':skin,6,()=>{g.moveTo(x,20);g.lineTo(x,29)});E(x+1,31,6,3.5,ink)}
 L(cl,6,()=>{g.moveTo(-5,9);g.lineTo(-15,18-arm*.3);g.moveTo(9,9);g.lineTo(23,7+arm)});E(-15,18-arm*.3,3,3,skin);E(24,7+arm,3.2,3.2,skin);
 if(boy)P(cl,-9,5,13,5,12,23,-8,23);else P(cl,-7,5,11,5,17,24,-13,24);
 P(ac,-5,5,9,5,2,13);
 // kepala
 E(2,-9,19,18,skin);
 // mata besar
 for(const x of[-6,11]){
  if(blink){L(ink,2,()=>{g.moveTo(x-5,-7);g.quadraticCurveTo(x,-3,x+5,-7)});continue}
  E(x,-7,5,boy?5.5:6.8,'#fff');const px=x+Math.sin(look)*1.4,py=-6.5-Math.cos(look)*.8;
  E(px,py,3.6,boy?4.3:5.4,iris);E(px,py+.6,1.8,2.6,ink);E(px-1.4,py-2,1.6,1.8,'#fff');E(px+1.4,py+2,.8,.8,'#fff');
  L(ink,2.2,()=>{g.moveTo(x-5.5,boy?-11:-11.5);g.quadraticCurveTo(x,boy?-13:-15.5,x+5.5,boy?-11:-11.5)})}
 for(const x of[-11,16])E(x,0,3.5,1.8,'rgba(255,110,130,.45)');
 if(id===3)P('#fff',-1,1,7,1,3,5.5);else L(ink,1.6,()=>g.arc(3,0,3,.4,2.7));
 // poni
 if(id===3||id===7)P(h,-19,-8,-24,-22,-14,-22,-15,-36,-4,-28,3,-40,9,-28,21,-35,19,-22,28,-20,22,-8,15,-19,11,-13,5,-21,-1,-13,-7,-20,-13,-13);
 else if(id===4||id===8||id===9)P(h,-19,-2,-19,-20,-8,-29,8,-30,21,-22,24,-5,18,-15,13,-6,8,-18,-4,-13,-12,-16);
 else P(h,-19,-3,-20,-18,-10,-27,4,-30,17,-25,23,-14,23,-3,18,-14,13,-11,9,-19,3,-12,-3,-19,-8,-12,-13,-15);
 L('rgba(255,255,255,.55)',2.5,()=>g.arc(1,-13,13,4,4.7));
 // ciri khas
 if(id===13){for(const[x,y]of[[-12,-23],[-3,-27],[7,-28],[16,-23]])E(x,y,5.5,5.5,h);
  L('#ffe277',2.6,()=>g.ellipse(2,-37,11,3.6,0,0,7));
  const by=7+arm;L('#a0522d',2.6,()=>{g.moveTo(25,by-14);g.quadraticCurveTo(39,by,25,by+14)});L('#fff4dc',1,()=>{g.moveTo(25,by-14);g.lineTo(25,by+14)});
  L('#fff4dc',1.8,()=>{g.moveTo(17,by);g.lineTo(38,by)});heart(g,40,by,4.5,'#ff3d71');heart(g,2,12,3.5,'#ff5c8a')}
 if(id===6)P('#fff',-12,-25,-10,-38,-4,-30,2,-41,8,-30,14,-38,16,-25);
 if(id===7){for(const d of[-1,1])P('#ffc53d',2+d*9,-28,2+d*21,-41,2+d*17,-23);L('#7a1a10',1.6,()=>{g.moveTo(14,-2);g.lineTo(20,3)})}
 if(id===8){P('#ffc53d',-9,-27,-9,-40,-3,-33,2,-42,7,-33,13,-40,13,-27);E(11,-7,6,6,'#14101f');L('#14101f',2,()=>{g.moveTo(-17,-16);g.lineTo(21,-3)})}
 if(id===0)for(const x of[-13,17])E(x,-23,3.5,3.5,'#ffc53d');
 if(id===2){E(-12,-24,4,4,'#ef4f5f');L('#fff',1.4,()=>{g.moveTo(14,-1);g.lineTo(19,1)})}
 if(id===3){L(ac,4,()=>{g.moveTo(-17,-18);g.quadraticCurveTo(2,-25,21,-18)});P(ac,-17,-18,-31,-20+sway,-28,-11+sway)}
 if(id===4)L('#ffc53d',1.6,()=>{g.rect(-12,-13,12,11);g.rect(5,-13,12,11);g.moveTo(0,-9);g.lineTo(5,-9)});
 if(id===9){g.fillStyle='#7a4a1f';g.beginPath();g.arc(2,-27,14,Math.PI,0);g.fill();L('#4a2c10',1.5,()=>{g.moveTo(-8,-29);g.lineTo(-4,-39);g.moveTo(2,-41);g.lineTo(2,-28);g.moveTo(12,-29);g.lineTo(8,-39)})}
 if(id===10){for(let i=0;i<8;i++){const q=i*Math.PI/4;L('#ffd166',1.6,()=>{g.moveTo(-14+Math.cos(q)*3,-27+Math.sin(q)*3);g.lineTo(-14+Math.cos(q)*9,-27+Math.sin(q)*9)})}E(-14,-27,2,2,'#22d3ee')}
 if(id===11){P('#ffd166',-12,-26,-11,-39,-5,-32,2,-42,9,-32,15,-39,16,-26);E(2,-31,2.2,2.2,'#ef4f5f')}
 if(id===5){g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const q=i*Math.PI/5-Math.PI/2,r=i%2?2.5:6;g.lineTo(15+Math.cos(q)*r,-22+Math.sin(q)*r)}g.fill()}
 if(id===5||id===8||id===11){const n=CALM?4:8;for(let i=0;i<n;i++){const q=(CALM?0:t/800*(i%2?-1:1))+i*(6.283/n),rad=32+(i%3)*4,tw=CALM?.8:.5+.5*Math.sin(t/100+i*2.3);
  g.fillStyle=i%3===0?'#fff':i%3===1?'#ffe277':'hsl('+((i*55+t/6)%360|0)+',100%,78%)';star4(g,Math.cos(q)*rad,Math.sin(q)*rad*.9,2.5+5*tw,q*2)}
  if(!CALM){const k=Math.sin(t/260);if(k>.6){g.fillStyle='#fff';star4(g,12,-14,12*(k-.4),0)}}}
 if(id===4||id===6||id===9||id===11){const n=id===11?3:5;for(let i=0;i<n;i++){const q=(CALM?0:t/1400*(i%2?-1:1))+i*(6.283/n)+.5,rad=(id===11?38:35)+(i%2)*4,tw=CALM?.8:.6+.4*Math.sin(t/160+i*1.7);
  g.globalAlpha=.55+.4*tw;flake(g,Math.cos(q)*rad,Math.sin(q)*rad*.92,3.2+2.6*tw,q+(CALM?0:t/900),i%2?'#dff4ff':'#ffffff',1.4)}g.globalAlpha=1}}
function mascot(g,b,t,look){g.save();g.translate(SX-108,DEK_Y+4);
 if(b.aura>0){const a=Math.min(1,b.aura/500),gr=g.createRadialGradient(0,0,8,0,0,48);gr.addColorStop(0,'rgba(255,230,110,'+.75*a+')');gr.addColorStop(1,'rgba(53,194,143,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,48,0,7);g.fill();
  if(!CALM){g.strokeStyle='rgba(255,244,168,'+a+')';g.lineWidth=2.5;const st=((t/120)|0)*120;for(let i=0;i<8;i++){const x=-34+i*10,y=30-(st/5+i*29)%72;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-12);g.stroke()}}}
 const o=outcome(b);
 const attacking=b.atkT>0;
 const scared=(o<0||b.hurtT>0||b.flash>0||b.frozen>0||b.wobble>0||b.dark>0||b.love>0||b.terror>0||overflowSoon(b));
 const pose=o>0?'win':o<0?'scared':attacking?'attack':scared?'scared':'idle';
 if(o>0&&!CALM){const st=((t/200)|0)*200;for(let i=0;i<4;i++){const q=st/300+i*1.57;g.fillStyle='#ffe277';g.beginPath();g.arc(Math.cos(q)*32,-4+Math.sin(q)*28,2.6,0,7);g.fill()}}
 drawChar(g,b.ch,t,attacking?-14:scared?8:0,scared?0:look,false,pose,b);
 if(o<0&&!CALM)for(const x of[-6,11]){const q=(((t/160)|0)*160/500+x)%1;g.fillStyle='#9fd4ff';g.beginPath();g.ellipse(x,-1+q*18,1.8,2.6,0,0,7);g.fill()}
 g.restore()}
/* ---------- latar papan beranimasi: bintang berkelip, bokeh sprite-cache, sorot cahaya, lampu tenda ---------- */
const BG_STARS=Array.from({length:30},(_,i)=>({x:(i*97.3)%W,y:24+(i*61.7)%(DEAD-60),star:i%6===0,r:.7+(i%3)*.35,ph:i*1.7,i}));
const bokehCache=[];
function spriteBokeh(idx){if(bokehCache[idx])return bokehCache[idx];
 const s=document.createElement('canvas');s.width=s.height=48;const g=s.getContext('2d'),c=PAL[idx];
 const gr=g.createRadialGradient(24,24,1,24,24,24);gr.addColorStop(0,c);gr.addColorStop(1,c+'00');
 g.fillStyle=gr;g.fillRect(0,0,48,48);return(bokehCache[idx]=s)}
function getBgBase(){if(bgBaseCv)return bgBaseCv;
 const s=document.createElement('canvas');s.width=W;s.height=H;const g=s.getContext('2d',{alpha:false});
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0c1630');bg.addColorStop(1,'#2a2458');g.fillStyle=bg;g.fillRect(0,0,W,H);
 for(let i=0;i<8;i++){g.fillStyle=i%2?'#2b3f70':'#3a2d66';g.beginPath();g.moveTo(i*40,DEAD+40);g.lineTo(i*40+20,DEAD+22);g.lineTo(i*40+40,DEAD+40);g.lineTo(i*40+40,H);g.lineTo(i*40,H);g.fill()}
 return(bgBaseCv=s)}
function bgAnim(g,t,mini){
 g.save();
 g.fillStyle='#fff4dc';
 for(let i=0;i<BG_STARS.length;i++){const st=BG_STARS[i];
  g.globalAlpha=CALM?.3:.14+.34*(.5+.5*Math.sin(t/650+st.ph));
  if(st.star)star4(g,st.x,st.y,2.6+(CALM?0:1.2*Math.sin(t/500+st.i)),CALM?0:t/900+st.i);
  else{g.beginPath();g.arc(st.x,st.y,st.r,0,7);g.fill()}}
 g.globalAlpha=1;
 if(!CALM&&!mini){
  const bm=g._beamGrad||(()=>{const gr=g.createLinearGradient(0,DEAD+30,0,30);gr.addColorStop(0,'rgba(255,236,170,.085)');gr.addColorStop(1,'rgba(255,236,170,0)');return(g._beamGrad=gr)})();
  g.fillStyle=bm;
  for(let j=0;j<2;j++){const ox=j?W*.82:W*.18,y0=DEAD+30,ang=Math.sin(t/2800+j*2.4)*.32+(j?-.22:.22),tx=ox+Math.tan(ang)*DEAD,ty=y0-DEAD,wd=30;
   g.beginPath();g.moveTo(ox-5,y0);g.lineTo(ox+5,y0);g.lineTo(tx+wd,ty);g.lineTo(tx-wd,ty);g.closePath();g.fill()}
  for(let i=0;i<9;i++){const r=11+(i*7)%17,sp=.011+(i%4)*.006,y=H+30-((t*sp+i*83)%(H+60)),x=(i*131.7)%W+Math.sin(t/2600+i*1.3)*16;
   g.globalAlpha=.13+.05*Math.sin(t/900+i);g.drawImage(spriteBokeh(i&3),x-r,y-r,r*2,r*2)}}
 g.restore()}
function tentLights(g,t){g.save();
 for(let i=0;i<8;i++)for(let k=0;k<2;k++){const x=i*40+(k?0:20),y=DEAD+(k?40:22),c=PAL[(i+k*2)&3],a=CALM?.9:.5+.5*Math.sin(t/260+i*1.4+k*2.2);
  g.fillStyle=c;g.globalAlpha=a*.3;g.beginPath();g.arc(x,y,k?4:6,0,7);g.fill();g.globalAlpha=a;g.beginPath();g.arc(x,y,k?1.3:2,0,7);g.fill()}
 g.restore()}
function scene(g,b,t,mini){
 g.save();
 if(b.shake>0&&!CALM){const q=Math.min(1,b.shake/500)*7;g.fillStyle='#0c1630';g.fillRect(0,0,W,H);g.translate((Math.random()-.5)*q*2,(Math.random()-.5)*q*2)}
 g.drawImage(getBgBase(),0,0,W,H);bgAnim(g,t,mini);
 tentLights(g,t);
 if(b.pow>0&&!CALM){const el=POW-b.pow;if(el<1100){g.fillStyle='rgba(8,0,8,'+.6*Math.min(1,el/150)*(1-el/1100)+')';g.fillRect(0,0,W,H)}}
 g.save();g.translate(0,b.dshift);g.fillStyle='#46331f';g.fillRect(0,-200,W,b.drop+200);g.fillStyle='#c9873f';g.fillRect(0,b.drop-3,W,5);g.restore();
 g.setLineDash([6,7]);g.strokeStyle=overflowSoon(b)?'#ef4f5f':'rgba(255,197,61,.5)';g.lineWidth=2;g.beginPath();g.moveTo(0,DEAD+4);g.lineTo(W,DEAD+4);g.stroke();g.setLineDash([]);
 g.save();g.translate(0,b.dshift);
 each(b,(v,r,c)=>{const p=pos(b,r,c),q=b.pend[r+','+c];
  if(q){if(q.t<0)return;if(q.t<q.dur){const e=q.t/q.dur,y0=q.top?-R*2:H+R,y=y0+(p.y-y0)*(1-(1-e)**3),x=p.x+Math.sin(e*9)*(1-e)*8,dir=q.top?-1:1;
   for(let i=3;i>0;i--){g.globalAlpha=.32-i*.08;ball(g,x,y+dir*i*10,v,R*(1-i*.1))}g.globalAlpha=1;ball(g,x,y,v);return}}
  if(b.hit&&b.hit.t<320){const dx=p.x-b.hit.x,dy=p.y-b.hit.y,d=Math.hypot(dx,dy)||1,a=7*Math.max(0,1-d/120)*Math.sin(b.hit.t/320*Math.PI);p.x+=dx/d*a;p.y+=dy/d*a}
  if(b.qk&&b.qk.length)for(const q of b.qk){if(q.t<0)continue;const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy);if(d>=q.rad)continue;const e=(1-d/q.rad)**1.4*(1-q.t/q.dur)*q.amp;p.x+=Math.sin(q.t/21+r*2.3+c*1.7)*e;p.y+=Math.cos(q.t/17+r*1.9-c*2.1)*e*.8}
  if(b.dark>0&&v<6){g.fillStyle='#4a4f6e';g.beginPath();g.arc(p.x,p.y,R-.5,0,7);g.fill();if(Math.sin(t/300+r*2+c)>.93)ball(g,p.x,p.y,v);
   if(!CALM&&!mini){const ph=Math.sin(t/130+r*3.1+c*1.7);if(ph>.45){g.fillStyle='hsl('+((t/4+r*47+c*61)%360|0)+',100%,82%)';star4(g,p.x+Math.sin(r*5+c)*6,p.y+Math.cos(c*3+r)*6,R*.62*(ph-.3),t/260)}}}
  else if(mini)ball(g,p.x,p.y,v);
  else idleBall(g,p.x,p.y,v,t)});g.restore();
 for(const f of b.falls)ball(g,f.x,f.y,f.c);
 for(const p of b.pops){const k=p.t/280;g.strokeStyle=C[p.c][0];g.globalAlpha=1-k;g.lineWidth=4;g.beginPath();g.arc(p.x,p.y,R*(.6+k),0,7);g.stroke();g.globalAlpha=1}
 if(b.shot&&b!==me)flyBall(g,b.shot,t);
 if(b.dark>0&&!CALM){const f=Math.min(1,b.dark/400);g.save();g.globalAlpha=f;
  for(let j=0;j<2;j++){const x=((t/5+j*190)%(W+260))-130;g.fillStyle='rgba(255,255,255,'+(.09+.05*j)+')';g.beginPath();g.moveTo(x,0);g.lineTo(x+46,0);g.lineTo(x-70,DEAD);g.lineTo(x-116,DEAD);g.fill()}
  const cnt=mini?12:34;
  for(let i=0;i<cnt;i++){const sp=.03+(i%5)*.012,x=(i*97.3)%W,y=(t*sp*3+i*41)%(DEAD+20)-10,tw=.5+.5*Math.sin(t/90+i*1.9);
   g.fillStyle=i%4===0?'#fff':'hsl('+((i*53+t/7)%360|0)+',100%,78%)';star4(g,x,y,2+6*tw,t/320+i)}
  g.restore()}
 if(b.frozen>0)frost(g,b,t,mini)
 if(b.glare>0){g.fillStyle='rgba(255,250,220,'+Math.min(.55,b.glare/700*.55)+')';g.fillRect(0,0,W,H)}
 if(b.flash>0){g.fillStyle='rgba(239,79,95,'+b.flash/900+')';g.fillRect(0,0,W,H)}
 g.restore()}
function frost(g,b,t,mini){if(CALM){g.fillStyle='rgba(150,220,255,.3)';g.fillRect(0,0,W,H);return}
 const fin=Math.min(1,b.fz/700),f=fin*Math.min(1,b.frozen/500),ease=1-(1-fin)**3;g.save();g.globalAlpha=f;
 g.fillStyle='rgba(150,215,255,.16)';g.fillRect(0,0,W,H);
 const v=g._frVig||(()=>{const gr=g.createRadialGradient(W/2,H*.5,H*.2,W/2,H*.5,H*.72);gr.addColorStop(0,'rgba(220,244,255,0)');gr.addColorStop(1,'rgba(214,240,255,.55)');return(g._frVig=gr)})();
 g.fillStyle=v;g.fillRect(0,0,W,H);
 const x=((t/9)%(W+320))-160;g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.moveTo(x,0);g.lineTo(x+50,0);g.lineTo(x-90,H);g.lineTo(x-140,H);g.fill();
 const icGr=g._frIc||(()=>{const gr=g.createLinearGradient(0,0,0,46);gr.addColorStop(0,'rgba(240,250,255,.9)');gr.addColorStop(1,'rgba(150,210,255,.2)');return(g._frIc=gr)})();
 g.fillStyle=icGr;g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1;
 for(let i=0;i<11;i++){const ix=i*(W/10)+(i%2?8:-4),len=(18+((i*37)%28))*(.25+.75*ease);
  g.beginPath();g.moveTo(ix-7,0);g.lineTo(ix+7,0);g.lineTo(ix+1,len);g.fill();g.beginPath();g.moveTo(ix-2,1);g.lineTo(ix+.5,len*.8);g.stroke()}
 const fn=mini?10:28;
 for(let i=0;i<fn;i++){const sp=.018+(i%6)*.006,fx=(i*61.7)%W+Math.sin(t/900+i)*16,fy=(t*sp*3+i*53)%(H+24)-12,r=2.5+(i%4)*1.6;g.globalAlpha=f*(.5+.4*Math.sin(t/400+i));
  if(r<4){g.fillStyle='#f4fbff';g.beginPath();g.arc(fx,fy,r*.6,0,7);g.fill()}else flake(g,fx,fy,r,t/1200*(i%2?1:-1)+i,'#f4fbff')}
 g.globalAlpha=f;for(let i=0;i<7;i++){const tw=Math.max(0,Math.sin(t/260+i*2.1));g.fillStyle='#fff';star4(g,(i*127.1)%W,(i*71.3)%DEAD,1.5+6*tw,t/700+i)}
 g.restore()}
function overflowSoon(b){for(let r=b.g.length-1;r>=0;r--){const row=b.g[r];if(!row)continue;for(let c=0;c<row.length;c++)if(row[c]!==null)return b.drop+R+r*RH+R>DEAD-RH}return false}
const spin=()=>CALM?0:Math.sin(clock/110)*1.2;
function loveHearts(g,b,t){if(!(b.love>0))return;for(let i=0;i<5;i++){const q=(CALM?0:t/260)+i*1.257;heart(g,SX+Math.cos(q)*44,SY-12+Math.sin(q)*24,6,i%2?'#ff5c8a':'#ffb3c9')}}
let isWideDuel=false;
function draw(t){
 const k=cv.width/W;ctx.setTransform(k,0,0,k,0,0);
 const boom=cutin&&cutin.mine&&cutin.id!==7?Math.max(0,cutin.t-1100):0;
 if(!CALM&&state==='play'&&(me.flash>0||boom)){const q=Math.max(me.flash,boom)/60;ctx.translate((Math.random()-.5)*q,(Math.random()-.5)*q)}
 scene(ctx,me,t,false);
 // garis bidik (digabung 1 draw call)
 if(state==='play'&&!me.shot&&!(me.lock>0)&&!(me.love>0)&&!(me.wobble>0)){const s={x:SX,y:SY,vx:Math.sin(angle)*LAJU,vy:-Math.cos(angle)*LAJU};ctx.fillStyle=C[me.cur][0];ctx.beginPath();
  for(let i=1;i<90;i++){advance(me,s);if(hits(me,s.x,s.y))break;if(i>2&&i%2===0){ctx.moveTo(s.x+2.5,s.y);ctx.arc(s.x,s.y,2.5,0,7)}}ctx.fill()}
 // pelontar bambu
 cannon(ctx,me,me.love>0?spin():aimNow());
 if(!me.shot)idleBall(ctx,SX,SY,me.cur,t);mascot(ctx,me,t,aimNow());loveHearts(ctx,me,t);if(ai){orbEnergi(ctx,t);labelDek(ctx,'ENERGI',ORB.x)}drawFx(ctx,me);if(me.shot)flyBall(ctx,me.shot,t);
 slotTukar(ctx,t);
 // lampu gantung
 for(let i=0;i<9;i++){ctx.fillStyle=(i+(t/500|0))%3?'#ffc53d':'#fff4dc';ctx.beginPath();ctx.arc(i*40,3+(i%2)*3,3,0,7);ctx.fill()}
 drawStack(ctx,me,t);
 if(boom){ctx.fillStyle='rgba(255,230,110,'+boom/1100+')';ctx.fillRect(0,0,W,H)}
 drawSkillScreenFx(ctx,t);
 skillHud(ctx,t);ctx.textAlign='center';
 if(mode==='endless'&&run&&state!=='over'){ctx.fillStyle='#ffc53d';ctx.fillRect(0,0,W*Math.min(1,run.prog/run.goal),4);
  if(run.mods.length){ctx.font='800 11px Nunito,sans-serif';ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeStyle='#14213d';const tx=run.mods.map(k=>MODS[k].n).join(' · ');ctx.strokeText(tx,8,DEAD-8);ctx.fillStyle='#ff9fb7';ctx.fillText(tx,8,DEAD-8);ctx.textAlign='center'}}
 if(fin)drawFin(ctx,t);
 if(state==='play'&&(cdT>0||cdG>0)){const go=cdT<=0,ph=go?3:Math.min(2,Math.floor((CD_N-cdT)/CD_STEP)),k=go?1-cdG/CD_STEP:((CD_N-cdT)%CD_STEP)/CD_STEP,txt=['3','2','READY','GO!'][ph],sc=CALM?1:(go?1+Math.sin(Math.min(1,k*3)*Math.PI/2)*.25:1.5-.5*Math.min(1,k*4));
  ctx.save();ctx.globalAlpha=go?Math.max(0,Math.min(1,cdG/300)):1;if(!go){ctx.fillStyle='rgba(10,16,40,.35)';ctx.fillRect(0,0,W,H)}
  ctx.translate(W/2,H*.4);ctx.scale(sc,sc);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(ph===2?'64px':'96px')+' "Lilita One",sans-serif';ctx.lineWidth=10;ctx.lineJoin='round';ctx.strokeStyle='#14213d';ctx.strokeText(txt,0,0);ctx.fillStyle=go?'#6dff8f':ph===2?'#fff4dc':'#ffc53d';ctx.fillText(txt,0,0);ctx.restore()}
 if(bannerT>0&&!(cdT>0)){ctx.font='26px "Lilita One",sans-serif';ctx.lineWidth=6;ctx.lineJoin='round';ctx.strokeStyle='#14213d';ctx.strokeText(banner,W/2,DEAD-60);ctx.fillStyle='#ffc53d';ctx.fillText(banner,W/2,DEAD-60)}
 if(ai){const mini=!isWideDuel;cctx.setTransform(cpuCv.width/W,0,0,cpuCv.width/W,0,0);scene(cctx,ai,t,mini);cannon(cctx,ai,ai.shot?ai.ang:ai.love>0?spin():0);mascot(cctx,ai,t,0);if(!ai.shot)(mini?ball(cctx,SX,SY,ai.cur):idleBall(cctx,SX,SY,ai.cur,t));loveHearts(cctx,ai,t);drawFx(cctx,ai);drawStack(cctx,ai,t);if((fin&&outcome(ai)<0)||ai.dead){cctx.fillStyle='rgba(10,16,40,.5)';cctx.fillRect(0,0,W,H)}}
 drawCrossFx(t);
 meters()}

/* ---------- loop & input ---------- */
const STEP=1000/60;
let prev=0,acc=0;
function lateCheck(){if(state!=='play')return;
 if(mode==='duel')for(const b of(NET?[me]:[me,ai]))if(b&&!b.dead&&!b.shot&&empty(b))refillBoard(b,b===me);
 for(const b of[me,ai]){if(!b||!(b.chkT>0))continue;if((b.chkT-=STEP)>0)continue;b.chkT=0;
  if(Object.values(b.pend||{}).some(q=>q.t<q.dur)){b.chkT=32;continue}
  if(b===me){if(NET){if(!me.dead&&overflow(me))netOut()}else if(mode==='endless'&&run){if(overflow(me))hurt(me)}else if(ai&&overflow(me))return end(false)}
  else if(!NET&&overflow(ai))return end(true)}}
function frame(t){acc+=Math.min(100,t-prev);prev=t;
 let steps=0;
 while(acc>=STEP&&steps++<4){acc-=STEP;if(state==='play')clock+=STEP;
  if(state==='play'&&cdT>0){cdT=Math.max(0,cdT-STEP);const ph=Math.min(2,Math.floor((CD_N-cdT)/CD_STEP));if(ph!==cdPh){cdPh=ph;cdBeep(ph)}if(cdT===0){cdG=CD_STEP;cdBeep(3);bannerT=1100}}
  else if(state==='play'){if(cdG>0)cdG-=STEP;if(keys.ArrowLeft)angle-=.022;if(keys.ArrowRight)angle+=.022;angle=Math.max(-1.35,Math.min(1.35,angle));
   me.waktu+=STEP;step(me,true,STEP);autoFire(me,STEP);if(ai&&state==='play'&&me.meter>=100)useSkill(me,ai);if(ai&&state==='play'){for(const b of(NET&&NET.bd?Object.values(NET.bd):[ai]))if(!b.dead)step(b,false,STEP);if(state==='play'&&!NET)cpuTurn(STEP)}
   if(NET&&(netT+=STEP)>2000){netT=0;netSnap()}
   lateCheck();
   music(STEP);bannerT-=STEP;if(cutin)cutin.t-=STEP;if(crossFx.length)compact(crossFx,p=>(p.t+=STEP)<p.dur)}
  else if(state==='over'){stepFin();for(const b of[me,ai])if(b){compact(b.falls,f=>(f.vy+=.5,f.x+=f.vx,(f.y+=f.vy)<H+R));compact(b.pops,p=>(p.t+=STEP)<280)}bannerT-=STEP;if(cutin)cutin.t-=STEP;if(crossFx.length){crossFx.length=0;if(fxOv)fxOv.hidden=true}}
  else if(state==='menu'){menuMusic()}}
 if(!document.hidden&&state!=='menu')draw(t);else if(!document.hidden)meters();requestAnimationFrame(frame)}
function resize(){resetBolaCache();const s=cv.parentElement,k=Math.min(s.clientWidth/W,s.clientHeight/H),touch=matchMedia('(pointer:coarse)').matches,dpr=Math.min(touch?1.75:2,devicePixelRatio||1);
 cv.style.width=W*k+'px';cv.style.height=H*k+'px';cv.width=Math.round(W*k*dpr);cv.height=Math.round(H*k*dpr);
 isWideDuel=matchMedia('(min-width:760px)').matches;cpuCv.width=isWideDuel?cv.width:160;cpuCv.height=isWideDuel?cv.height:260;cpuCv.style.width=isWideDuel?cv.style.width:'';cpuCv.style.height=isWideDuel?cv.style.height:''}
new ResizeObserver(()=>requestAnimationFrame(resize)).observe(cv.parentElement);
function aim(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
 angle=Math.max(-1.35,Math.min(1.35,Math.atan2(x-SX,Math.max(8,SY-y))))}
let down=false;
/* ketuk bola berikutnya = tukar */
const kenaTukar=e=>{const r=cv.getBoundingClientRect();return Math.hypot((e.clientX-r.left)*W/r.width-TUKAR.x,(e.clientY-r.top)*H/r.height-(TUKAR.y+5))<TUKAR.r+7};
cv.addEventListener('pointerdown',e=>{if(kenaTukar(e)){swap();return}down=true;cv.setPointerCapture(e.pointerId);aim(e)});
cv.addEventListener('pointermove',e=>{cv.style.cursor=e.pointerType==='mouse'&&kenaTukar(e)?'pointer':'';if(down||e.pointerType==='mouse'&&!kenaTukar(e))aim(e)});
cv.addEventListener('pointerup',e=>{if(down){down=false;aim(e);shoot()}});
cv.addEventListener('pointercancel',()=>down=false);
addEventListener('keydown',e=>{if(e.key==='p'||e.key==='Escape')return pause();if(state!=='play')return;
 if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();keys[e.key]=true;
 if(/^[1-6]$/.test(e.key)&&run)useSk(Object.keys(SKILLS)[e.key-1]);if(e.key===' '&&!e.repeat)shoot();if(e.key==='ArrowUp'&&!e.repeat)swap()});
addEventListener('keyup',e=>keys[e.key]=false);
addEventListener('blur',()=>keys={});
/* saat kembali ke halaman (mis. dari WhatsApp), segarkan koneksi server ruangan otomatis */
let hidAt=0;
const netResume=()=>{const n=NET;if(!n)return;const away=hidAt&&Date.now()-hidAt>2500;hidAt=0;
 if(n.host)setTimeout(()=>{if(NET===n&&n.hub)n.hub.poke(!!away);hostTick()},150);else if(n.poke)n.poke(!!away)};
for(const ev of['pageshow','focus','online'])addEventListener(ev,e=>{if(!document.hidden){resetBolaCache();if(NET){if(e&&e.persisted&&!hidAt)hidAt=1;netResume()}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(NET&&!hidAt)hidAt=Date.now()}else{resetBolaCache();netResume()}});
cv.addEventListener('contextrestored',resetBolaCache);
cpuCv.addEventListener('contextrestored',resetBolaCache);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'&&!NET)pause()});
addEventListener('pagehide',e=>{if(NET&&!e.persisted)netLeave()});
$('bSkill').onclick=e=>{showRun();e.target.blur()};$('bPause').onclick=e=>{pause();e.target.blur()};
home();randomRows(me,4);me.cur=rnd(4);me.next=rnd(4);resize();
{const rm=(new URLSearchParams(location.search).get('room')||'').toUpperCase();if(/^[A-Z0-9]{4}$/.test(rm)){netMenu();const i=$('rc');if(i)i.value=rm;setSt('Kode ruangan '+rm+' sudah terisi — ketuk Gabung!')}}
requestAnimationFrame(t=>{prev=t;frame(t)});

/* ---------- App & Capacitor Bridge Hook ---------- */
window.LPM_APP = {
  getState: () => state,
  isBusy: () => state === 'play' || Boolean(NET),
  isHome: () => state === 'menu' && $('menu') && $('menu').classList.contains('home') && !$('menu').hidden,
  showMenu: (html, cls) => showMenu(html, cls),
  home: () => home(),
  pauseIfPlaying: () => { if (state === 'play' && !NET) pause(); },
  suspendAudio: () => { try { if (ac && ac.state === 'running') ac.suspend(); } catch (e) {} },
  resumeAudio: () => { try { if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {} },
  handleBack: () => {
    if (state === 'play') { pause(); return true; }
    if (state === 'pause') { pause(); return true; }
    if (state === 'menu' && $('menu') && $('menu').classList.contains('home') && !$('menu').hidden) {
      return false;
    }
    home();
    return true;
  }
};
