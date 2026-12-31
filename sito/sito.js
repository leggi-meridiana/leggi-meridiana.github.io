'use strict';
/* Meridiana fuori da Claude. Lo stesso giornale, con tre differenze:
   i dati arrivano in un file solo (chiaro oppure chiuso a chiave), «Adesso» legge i comunicati ufficiali, le domande passano all'AI di chi legge. */
self.SITO=(()=>{
const MODO=document.documentElement.dataset.modo,CH='meridiana-chiave';let tutto=null,impronta='',adesso=[],installa=null;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),da64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const dentro=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;

/* ---------- versione chiusa: la parola apre i dati, e resta solo su questo telefono ---------- */
let K=null;
async function deriva(parola,k){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(parola),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64(k.sale),iterations:k.giri},base,256))}
const apri=async(raw,buf)=>{const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);const u=new Uint8Array(buf);
  const z=await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12));return JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())};
function chiedi(buf){return new Promise(ok=>{const d=document.createElement('dialog');d.id='porta';d.setAttribute('aria-label','Apri Meridiana');
  d.innerHTML=`<form><svg viewBox="0 0 28 28" width="64" height="64" aria-hidden="true"><path d="M3 20a11 11 0 0 1 22 0" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M1 20h26" stroke="currentColor" stroke-width="1.2"/><circle cx="19.5" cy="10.6" r="4" fill="var(--sole)"/></svg><h1>Meridiana</h1><p>Questa copia è chiusa a chiave. La parola si scrive una volta sola.</p><input type="text" name="username" value="meridiana" autocomplete="username" hidden><input type="password" id="parola" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Parola" placeholder="La tua parola"><p class="err" role="alert"></p><button class="btn pieno grosso">Apri</button></form>`;
  document.body.append(d);d.addEventListener('cancel',e=>e.preventDefault());d.showModal();const i=d.querySelector('#parola'),b=d.querySelector('button'),er=d.querySelector('.err');
  d.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();if(!i.value.trim())return;b.disabled=true;b.textContent='Apro…';er.textContent='';
    try{const k=await(await fetch('dati/chiave.json')).json(),raw=await deriva(i.value.trim().toLowerCase(),k),x=await apri(raw,buf);K=raw;try{localStorage.setItem(CH,da64(raw))}catch{}d.close();d.remove();ok(x)}
    catch(x){er.textContent=x?.name==='OperationError'?'Non è questa. Controlla le lettere e riprova.':'Non riesco ad aprire. Controlla la connessione e riprova.';b.disabled=false;b.textContent='Apri';i.select()}})})}

/* ---------- l'edizione, tutta insieme: mai mezza vecchia e mezza nuova ---------- */
const segnoDi=x=>x.edizione.scritta+'|'+x.mercati.fatto;
async function leggiTutto(chiediPure){const r=await fetch('dati/tutto.'+(MODO==='chiuso'?'bin':'json'),{cache:'no-cache'});if(!r.ok)throw 0;
  if(MODO!=='chiuso')return r.json();const buf=await r.arrayBuffer();if(!K){const s=(()=>{try{return localStorage.getItem(CH)}catch{return null}})();if(s)K=b64(s)}
  if(K)try{return await apri(K,buf)}catch(e){if(!chiediPure)throw e;K=null}
  if(!chiediPure)throw 0;return chiedi(buf)}
let prima;const leggi=n=>(prima??=leggiTutto(true).then(x=>{impronta=segnoDi(x);return tutto=x})).then(x=>x[n]??null);
let ultimoSguardo=Date.now(),pronta=null;
async function novita(){if(Date.now()-ultimoSguardo<3*6e4)return;ultimoSguardo=Date.now();try{const x=await leggiTutto(false);if(segnoDi(x)!==impronta){pronta=x;metti()}}catch{}}
/* si cambia edizione solo quando chi legge è sulla prima pagina, mai a metà di un pezzo */
function metti(){if(!pronta||rotta()[0]!=='oggi'||$('#scelte').open||!$('#chat #foglio').hidden)return;const x=pronta;pronta=null;impronta=segnoDi(x);tutto=x;Object.keys(MK).forEach(k=>delete MK[k]);
  for(const k in x)D[k]=x[k];D.orologio??={};D.mercati.mercati.forEach(m=>MK[m.k]=m);mostra(true);if(scrollY<400)scrollTo(0,0)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){novita();cercaAdesso()}});
addEventListener('hashchange',()=>setTimeout(metti));

/* ---------- adesso: comunicati ufficiali, solo titolo, fonte e collegamento ---------- */
let guardato=0;
async function cercaAdesso(forza){if(!forza&&Date.now()-guardato<5*6e4)return;guardato=Date.now();try{const r=await fetch('dati/adesso.json',{cache:'no-cache'});adesso=(await r.json()).voci||[]}catch{}aggiornaAdesso()}
const quanto=t=>{const m=Math.round((Date.now()-Date.parse(t))/6e4);return m<0?'':m<60?`${Math.max(1,m)} minuti fa`:m<1440?(h=>h===1?'un’ora fa':`${h} ore fa`)(Math.round(m/60)):m<2880?'ieri':dCorta(t.slice(0,10))};
function adessoHtml(){const v=adesso.filter(x=>Date.now()-Date.parse(x.t)<4*864e5),mie=v.filter(x=>x.zone.some(z=>S.zone.includes(z))),l=(mie.length>2?mie:v).slice(0,5);
  if(!l.length)return '';return `<div class="sez"><h2>Appena pubblicato</h2></div><ul class="adesso">${l.map(n=>`<li><a href="${esc(urlOk(n.u))}" target="_blank" rel="noopener"><b ${n.l?`lang="${esc(n.l)}"`:''}>${esc(n.n)}</b></a><p class="sotto">${esc(n.f)}, ${esc(quanto(n.t))}</p></li>`).join('')}</ul><p class="sotto">Direttamente da banche centrali, istituti di statistica e istituzioni.</p>`}

/* ---------- domande: prima quello che abbiamo già scritto, poi l'AI di chi legge ---------- */
const AI={claude:['Claude',q=>'https://claude.ai/new?q='+q,'https://claude.ai/new'],chatgpt:['ChatGPT',q=>'https://chatgpt.com/?q='+q,'https://chatgpt.com/']};
const corta=(s,n)=>s.length<=n?s:s.slice(0,n).replace(/\s+\S*$/,'')+'…';
/* gli indirizzi troppo lunghi si perdono: il testo intero resta nel bottone Copia */
function breve(tema,testo,cita){const capo=`Spiegami in italiano ${S.liv==='semplice'?'semplice, come a uno studente':'preciso, da analista'}, in massimo 120 parole. Distingui fatti e ipotesi, niente consigli di investimento.`;
  const dati=tema?.tipo==='storia'?`Sto leggendo: «${tema.nome}». ${tema.s.nuovo} ${pulito(tema.s.semplice[0])}`:tema?.tipo==='mercato'?`Sto guardando: ${tema.nome}, ${ultimo(tema.m)}, ${mossa(tema.m)}. ${rarita(tema.m).t}.`:tema?.tipo==='pagina'?`Sto leggendo la pagina «${tema.nome}».`:`Le notizie di oggi: ${D.edizione.storie.slice(0,5).map(s=>s.titolo).join(' | ')}`;
  const fa=n=>`${cita?`Spiegami questa frase partendo da zero: «${cita}»`:testo}\n\n${corta(dati,n)}\n\n${capo}`;let n=900,x=fa(n);while(encodeURIComponent(x).length>1900&&n>80)x=fa(n-=80);return x}
function risposta(tema,testo){if(tema?.tipo!=='storia')return null;const s=tema.s,p=(s.domande||[]).find(x=>x.d===testo);if(p)return p.r;
  if(testo==='Spiegamelo semplice')return s.semplice.map(pulito).join('\n');
  if(testo==='E quindi?'){const k=Object.keys(s.tocca||{}),mie=k.filter(x=>S.tocca.includes(x));return (mie.length?mie:k.slice(0,3)).map(x=>`${maiu(TOCCA[x][1])}. ${s.tocca[x]}`).join('\n')+(s.quando?`\nLa prossima data è il ${dCorta(s.quando.d)}: ${s.quando.t}`:'')}
  if(testo==='Che cosa potrebbe smentirlo?')return 'Quello che ancora non sappiamo può cambiare la storia.\n'+s.nonsappiamo.join('\n');return null}
const bottoni=(breveTesto,lungo)=>{const id='c'+Math.random().toString(36).slice(2,8);testi[id]=lungo;const o=S.ai==='chatgpt'?['chatgpt','claude']:['claude','chatgpt'];
  return `<div class="ponte">${o.map((k,i)=>`<a class="btn ${i?'':'pieno'}" data-ai="${k}" href="${esc(breveTesto?AI[k][1](encodeURIComponent(breveTesto)):AI[k][2])}" ${breveTesto?'':`data-copia="${id}"`} target="_blank" rel="noopener">${breveTesto?'Chiedi a':'Copia e apri'} ${AI[k][0]}</a>`).join('')}<button class="link" data-copia="${id}">Copia ${breveTesto?'con tutto il pezzo':'e basta'}</button></div>`};
const testi={};
async function copia(id){const t=testi[id];if(!t)return;try{await navigator.clipboard.writeText(t);bolla('','Copiato. Incollalo nella tua AI.')}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();bolla('',ok?'Copiato. Incollalo nella tua AI.':'Non riesco a copiare da qui.')}}
document.addEventListener('click',e=>{const a=e.target.closest('[data-ai]'),c=e.target.closest('[data-copia]');if(a){S.ai=a.dataset.ai;salva()}if(c)copia(c.dataset.copia);
  if(e.target.closest('[data-installa]'))installa?.prompt?.().then?.(()=>{installa=null;mostra(true)})});

/* ---------- metterla fra le app ---------- */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installa=e;if(D.edizione&&rotta()[0]==='oggi')mostra(true)});
const condividi='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Condividi" role="img" style="vertical-align:-3px"><path d="M12 15V4M8.5 7L12 3.5 15.5 7M7 10.5H5.5v10h13v-10H17"/></svg>';
function invito(){if(dentro)return '';if(installa)return `<section class="invito"><h2>Mettila fra le tue app</h2><p>Si apre a schermo intero, anche senza rete.</p><button class="btn pieno" data-installa>Aggiungi Meridiana</button></section>`;
  return ios?`<section class="invito"><h2>Mettila fra le tue app</h2><p>Tocca ${condividi} e poi «Aggiungi alla schermata Home». Si apre a schermo intero, anche senza rete.</p></section>`:''}
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
document.documentElement.classList.toggle('app',dentro);
return {MODO,leggi,novita,cercaAdesso,adessoHtml,breve,risposta,bottoni,invito,ios,dentro,
  fonte:()=>D.mercati?.fonte||'',
  chiudi(){try{localStorage.removeItem(CH);localStorage.removeItem('meridiana-chat')}catch{}location.reload()}}})();
