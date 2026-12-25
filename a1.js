const $=id=>document.getElementById(id);
const OSRM='https://router.project-osrm.org';
const limpio=e=>String(e&&e.message||e).replace(/^Exception:\s*/,'').replace(/^Error:\s*/,'');
let T=null;function toast(t,ms){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(T);T=setTimeout(()=>$('toast').hidden=true,ms||3500)}
function aviso(id,t){$(id).textContent=t||'';$(id).hidden=!t}
function ver(p){['inicio','espera','unir','viaje'].forEach(x=>$('s-'+x).hidden=x!==p);scrollTo(0,0);if(p==='viaje')entrarViaje()}
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>{parar();ver(b.dataset.ir)});

// ---------- conexión directa entre teléfonos (voz + datos) ----------
const PREF='rutaenduo-cvn-';
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turn:openrelay.metered.ca:443?transport=tcp'],username:'openrelayproject',credential:'openrelayproject'}]};
let cod='',V=null,off=0,yo='',peer=null,soyHost=false,conns=[],hostConn=null,mic=null,hablo=true,llamadas=[],reint=null,esperaUnir=null;
try{yo=localStorage.getItem('rd_nom')||''}catch(e){}
$('nom').value=yo;
const cParam=(new URLSearchParams(location.search).get('c')||'').replace(/\D/g,'').slice(0,4);
function nombre(){yo=$('nom').value.trim().slice(0,30);try{localStorage.setItem('rd_nom',yo)}catch(e){}return yo}
function nuevoV(){return{gente:[yo||'Yo'],m:{lista:[],idx:0,sonando:false,pos:0,t:Date.now(),rev:0}}}
function recibe(r){V=r.v;off=r.ahora-Date.now();pinta()}
function difunde(){const msg={k:'v',v:V,ahora:Date.now()};conns.forEach(c=>{try{if(c.open)c.send(msg)}catch(e){}});recibe(msg)}
function parar(){if(!$('s-espera').hidden)cerrarTodo()}

function abrePeer(id){return new Promise((ok,ko)=>{if(!window.Peer)return ko({type:'sinlib'});const p=id?new Peer(id,{config:ICE,debug:0}):new Peer({config:ICE,debug:0});let listo=false;
 const t=setTimeout(()=>{if(!listo){p.destroy();ko({type:'network'})}},12000);
 p.on('open',()=>{listo=true;clearTimeout(t);ok(p)});
 p.on('error',e=>{if(!listo){clearTimeout(t);p.destroy();ko(e)}else errPeer(e)});
 p.on('disconnected',()=>{if(peer===p&&!p.destroyed)setTimeout(()=>{try{p.reconnect()}catch(e){}},1500)});
 p.on('call',atiende)})}
function errPeer(e){if(e.type==='peer-unavailable'){if(esperaUnir){esperaUnir('Ese código no existe o tu pareja cerró la app. Pídele que cree el viaje de nuevo.');esperaUnir=null}else if(!soyHost)pintaVoz2('Tu pareja no está conectada. Reintentando…')}}
const msgRed=e=>e&&e.type==='sinlib'?'No cargó la conexión. Revisa tu internet y recarga.':'Sin internet o la conexión falló. Intenta de nuevo.';

// ----- crear viaje (el que crea es el anfitrión) -----
$('bcrear').onclick=async()=>{if(!nombre())return aviso('e-inicio','Escribe tu nombre.');aviso('e-inicio','');$('bcrear').disabled=true;
 try{let p=null;for(let i=0;i<6&&!p;i++){const c=String(Math.floor(1000+Math.random()*9000));try{p=await abrePeer(PREF+c);cod=c}catch(e){if(e.type!=='unavailable-id')throw e}}
  if(!p)throw{type:'network'};peer=p;soyHost=true;V=nuevoV();
  p.on('connection',c=>{c.on('open',()=>{conns.push(c);difunde()});
   c.on('data',d=>{if(!d||typeof d!=='object')return;if(d.k==='hola'){c.nombre=String(d.n||'Pareja').slice(0,30);if(V.gente.indexOf(c.nombre)<0)V.gente.push(c.nombre);difunde();toast(c.nombre+' se unió al viaje');if(!$('s-espera').hidden)ver('viaje')}else if(d.k==='acc')aplicaAccion(d.a)});
   c.on('close',()=>{conns=conns.filter(x=>x!==c);if(c.nombre&&!conns.some(x=>x.nombre===c.nombre)){V.gente=V.gente.filter(n=>n!==c.nombre);difunde();toast(c.nombre+' se desconectó')}})});
  $('codbox').replaceChildren(...cod.split('').map(d=>{const x=document.createElement('div');x.textContent=d;return x}));pinta();ver('espera');pidePantalla();pideMic()}
 catch(e){aviso('e-inicio',msgRed(e))}$('bcrear').disabled=false};
$('bwsp').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent('Únete a mi viaje en Ruta en Dúo: '+location.origin+location.pathname+'?c='+cod+' (código '+cod+')'),'_blank');
$('bsolo').onclick=()=>{pidePantalla();ver('viaje')};

// ----- unirse -----
let codIn='';
function pintaCod(){$('codin').replaceChildren(...[0,1,2,3].map(i=>{const x=document.createElement('div');x.textContent=codIn[i]||'';x.style.borderColor=i===codIn.length?'#FFB020':'#3A4049';return x}));const ok=codIn.length===4;$('bconectar').disabled=!ok;$('bconectar').style.opacity=ok?1:.5}
['1','2','3','4','5','6','7','8','9','','0','⌫'].forEach(t=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-label',t==='⌫'?'Borrar':t||'Vacío');if(!t)b.disabled=true,b.style.visibility='hidden';
 b.onclick=()=>{if(t==='⌫')codIn=codIn.slice(0,-1);else if(codIn.length<4)codIn+=t;pintaCod()};$('teclado').appendChild(b)});
$('bunir').onclick=()=>{if(!nombre())return aviso('e-inicio','Escribe tu nombre.');aviso('e-inicio','');codIn=cParam;pintaCod();aviso('e-unir','');ver('unir')};
function conectaHost(primera){return new Promise((ok,ko)=>{const c=peer.connect(PREF+cod,{reliable:true});let listo=false;
 esperaUnir=m=>{if(!listo){listo=true;ko(m)}};
 const t=setTimeout(()=>{if(!listo){listo=true;esperaUnir=null;try{c.close()}catch(e){}ko('No pude conectar con tu pareja. Revisen que los dos tengan internet.')}},15000);
 c.on('open',()=>{if(listo&&!primera)return;listo=true;clearTimeout(t);esperaUnir=null;hostConn=c;c.send({k:'hola',n:yo});ok()});
 c.on('data',d=>{if(d&&d.k==='v')recibe(d)});
 c.on('close',()=>{if(hostConn===c){hostConn=null;if(cod&&!soyHost){toast('Se cortó la conexión. Reconectando…',5000);pintaVoz2('Reconectando…');reconecta()}}})})}
function reconecta(){clearTimeout(reint);reint=setTimeout(async()=>{if(!cod||soyHost||hostConn)return;try{if(!peer||peer.destroyed)peer=await abrePeer();await conectaHost(false);llamar()}catch(e){reconecta()}},4000)}
$('bconectar').onclick=async()=>{$('bconectar').disabled=true;aviso('e-unir','');
 try{cod=codIn;soyHost=false;if(!peer||peer.destroyed)peer=await abrePeer();await conectaHost(true);pidePantalla();ver('viaje');await pideMic();llamar()}
 catch(e){cod='';aviso('e-unir',typeof e==='string'?e:msgRed(e))}pintaCod()};

function cerrarTodo(){clearTimeout(reint);cod='';V=null;soyHost=false;hostConn=null;conns=[];llamadas.forEach(c=>{try{c.close()}catch(e){}});llamadas=[];$('audios').replaceChildren();
 try{peer&&peer.destroy()}catch(e){}peer=null;if(mic){mic.getTracks().forEach(t=>t.stop());mic=null}}
$('bterminar').onclick=()=>{salirNav();if(player&&player.pauseVideo)try{player.pauseVideo()}catch(e){}cerrarTodo();ver('inicio')};

function pinta(){if(!V)return;const otros=V.gente.filter(n=>n!==yo);$('gente').textContent=otros.length?'Con '+otros.join(', '):'Solo tú por ahora';$('codtxt').textContent=cod?'Código '+cod:'';
 if(!$('s-espera').hidden)$('esperatxt').textContent=otros.length?otros.join(', ')+' se unió':'Esperando a tu pareja…';pintaVoz2();aplicaMusica()}

// ----- voz (micrófono) -----
function silencio(){try{const a=new (window.AudioContext||window.webkitAudioContext)();return a.createMediaStreamDestination().stream}catch(e){return new MediaStream()}}
async function pideMic(){if(mic)return mic;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Este navegador no deja usar el micrófono.',6000);return null}
 try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});mic.getAudioTracks().forEach(t=>t.enabled=hablo);pintaMic();return mic}
 catch(e){toast('Permite el micrófono para esta página para poder hablar.',7000);pintaMic();return null}}
function suena(call,stream){let a=$('aud-'+call.peer);if(!a){a=document.createElement('audio');a.id='aud-'+call.peer;a.autoplay=true;a.setAttribute('playsinline','');$('audios').appendChild(a)}a.srcObject=stream;a.play().catch(()=>{});pintaVoz2()}
function manejaLlamada(call){llamadas=llamadas.filter(c=>c.peer!==call.peer);llamadas.push(call);
 call.on('stream',s=>suena(call,s));
 call.on('close',()=>{llamadas=llamadas.filter(c=>c!==call);const a=$('aud-'+call.peer);a&&a.remove();pintaVoz2()});
 call.on('error',()=>{});
 const pc=call.peerConnection;if(pc)pc.addEventListener('iceconnectionstatechange',()=>{const s=pc.iceConnectionState;if(s==='failed'){pintaVoz2('La voz no pudo conectar por la red del celular. Prueben con otra red.');if(!soyHost)setTimeout(llamar,3000)}else if(s==='disconnected'&&!soyHost)setTimeout(()=>{if(pc.iceConnectionState!=='connected'&&pc.iceConnectionState!=='completed')llamar()},5000);pintaVoz2()})}
async function atiende(call){const s=(await pideMic())||silencio();call.answer(s);manejaLlamada(call)}
async function llamar(){if(!peer||soyHost||!cod)return;llamadas.forEach(c=>{try{c.close()}catch(e){}});const s=(await pideMic())||silencio();try{const call=peer.call(PREF+cod,s);if(call)manejaLlamada(call)}catch(e){}}
function vozConectada(){return llamadas.some(c=>{const pc=c.peerConnection;return pc&&/connected|completed/.test(pc.iceConnectionState)})}
function pintaVoz2(t){if(!$('vozest'))return;const ok=vozConectada();$('vozest').textContent=t||(ok?'Voz conectada · hablen normal':(!cod?'Crea o únete a un viaje para hablar':(soyHost&&!conns.length?'Esperando a tu pareja para la voz…':'Conectando voz…')));$('vozest').style.color=ok?'#3DDC84':'#C9CED6'}
function pintaMic(){const b=$('bmic');if(!b)return;b.className='mic '+(hablo&&mic?'on':'off');b.setAttribute('aria-pressed',String(hablo&&!!mic));
 $('bmict').textContent=!mic?'Activar micrófono':hablo?'Micrófono abierto':'Silenciado · toca para hablar'}
$('bmic').onclick=async()=>{document.querySelectorAll('#audios audio').forEach(a=>a.play().catch(()=>{}));if(!mic){hablo=true;await pideMic();if(mic&&!soyHost&&cod)llamar();return pintaMic()}hablo=!hablo;mic.getAudioTracks().forEach(t=>t.enabled=hablo);pintaMic()};
document.addEventListener('pointerdown',()=>document.querySelectorAll('#audios audio').forEach(a=>{if(a.paused)a.play().catch(()=>{})}),{passive:true});
pintaMic();

// ----- acciones de música (las aplica el anfitrión) -----
function aplicaAccion(a){if(!V)V=nuevoV();const m=V.m,ahora=Date.now(),posA=m.sonando?m.pos+(ahora-m.t)/1000:m.pos;a=a||{};
 if(a.tipo==='agregar'){const id=String(a.id||'');if(!/^[A-Za-z0-9_-]{11}$/.test(id))return toast('Ese link no parece de YouTube.');if(m.lista.length>=80)return toast('La lista ya tiene 80 canciones.');m.lista.push({id,t:''});if(m.lista.length===1){m.idx=0;m.pos=0;m.t=ahora;m.sonando=true}}
 else if(a.tipo==='titulo'){m.lista.forEach(x=>{if(x.id===a.id&&!x.t)x.t=String(a.t||'').slice(0,120)})}
 else if(a.tipo==='play'){m.pos=posA;m.t=ahora;m.sonando=true}
 else if(a.tipo==='pausa'){m.pos=posA;m.t=ahora;m.sonando=false}
 else if(a.tipo==='ir'){if(!m.lista.length)return;const i=Number(a.i);m.idx=((i%m.lista.length)+m.lista.length)%m.lista.length;m.pos=0;m.t=ahora;m.sonando=true}
 else if(a.tipo==='fin'){if(Number(a.i)!==m.idx||!m.lista.length)return;m.idx=(m.idx+1)%m.lista.length;m.pos=0;m.t=ahora;m.sonando=true}
 else if(a.tipo==='quitar'){const q=Number(a.i);if(q>=0&&q<m.lista.length){m.lista.splice(q,1);if(q<m.idx)m.idx--;else if(q===m.idx){m.pos=0;m.t=ahora}if(m.idx>=m.lista.length)m.idx=0;if(!m.lista.length)m.sonando=false}}
 m.rev++;difunde()}
function accion(a){if(!cod||soyHost)return aplicaAccion(a);if(hostConn&&hostConn.open){try{hostConn.send({k:'acc',a})}catch(e){}}else toast('Sin conexión con tu pareja. Reconectando…')}

// ----- búsqueda de destino (OpenStreetMap) -----
async function geocodifica(q){let u='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=cl&accept-language=es&q='+encodeURIComponent(q);
 if(gps)u+='&viewbox='+(gps.lng-.6)+','+(gps.lat+.6)+','+(gps.lng+.6)+','+(gps.lat-.6);
 const r=await(await fetch(u)).json();return r.map(x=>({dir:String(x.display_name).replace(/, Chile$/,'').replace(/, \d{7}/,'').split(', ').slice(0,4).join(', '),lat:+x.lat,lng:+x.lon}))}

