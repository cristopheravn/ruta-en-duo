// ---------- voz del GPS (baja la música) ----------
let voz=true;try{voz=localStorage.getItem('rd_voz')!=='0'}catch(e){}
function pintaVoz(){$('bvoz').innerHTML=voz?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>':'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/></svg>';
 $('bvoz').setAttribute('aria-pressed',voz);$('bvoz').setAttribute('aria-label',voz?'Silenciar voz del GPS':'Activar voz del GPS')}
$('bvoz').onclick=()=>{voz=!voz;try{localStorage.setItem('rd_voz',voz?'1':'0')}catch(e){}pintaVoz();if(!voz)speechSynthesis.cancel()};
function di(t){if(!voz||!('speechSynthesis' in window))return;try{const u=new SpeechSynthesisUtterance(t);u.lang='es-CL';u.rate=1;
 u.onstart=()=>baja(true);u.onend=u.onerror=()=>baja(false);speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
let bajada=false;function baja(b){bajada=b;try{if(player&&player.setVolume)player.setVolume(b?25:100)}catch(e){}$('mvol').textContent=b?'Bajó: habla el GPS':'Igual para los dos'}

// ---------- música (YouTube, compartida) ----------
let player=null,ytOK=false,cargado='',ultRev=-1;
function iniciaYT(){window.onYouTubeIframeAPIReady=()=>{player=new YT.Player('ytp',{width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,modestbranding:1},
  events:{onReady:()=>{ytOK=true;aplicaMusica()},onStateChange:e=>{pintaPlay();if(e.data===1)reportaTitulo();if(e.data===0&&V)accion({tipo:'fin',i:V.m.idx})},
   onError:()=>{toast('Ese video no se puede reproducir aquí. Pasando al siguiente.');if(V&&V.m.lista.length>1)accion({tipo:'fin',i:V.m.idx})}}})};
 const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}
function objetivo(m){return m.sonando?m.pos+(Date.now()+off-m.t)/1000:m.pos}
function aplicaMusica(){if(!V)return;const m=V.m;pintaLista();
 const cur=m.lista[m.idx];$('mnada').hidden=!!cur;$('yt').hidden=!cur;$('mtit').textContent=cur?(cur.t||'Cargando título…'):'';
 if(!ytOK||!player)return;
 if(!cur){if(cargado){try{player.stopVideo()}catch(e){}cargado=''}return pintaPlay()}
 const tg=Math.max(0,objetivo(m));
 try{if(cargado!==cur.id){cargado=cur.id;if(m.sonando)player.loadVideoById({videoId:cur.id,startSeconds:tg});else player.cueVideoById({videoId:cur.id,startSeconds:tg})}
  else{const st=player.getPlayerState();if(m.sonando){if(st!==1&&st!==3)player.playVideo();else if(Math.abs(player.getCurrentTime()-tg)>4)player.seekTo(tg,true)}else if(st===1)player.pauseVideo()}
  if(!bajada)player.setVolume(100)}catch(e){}
 pintaPlay()}
function pintaPlay(){const on=V&&V.m.sonando&&V.m.lista.length;$('play').innerHTML=on?'<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>':'<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';$('play').setAttribute('aria-label',on?'Pausar':'Reproducir')}
function pintaLista(){const m=V.m;$('lista').replaceChildren(...m.lista.map((x,i)=>{const b=document.createElement('button');if(i===m.idx)b.className='on';
 const n=document.createElement('span');n.className='n';n.textContent=i+1;const t=document.createElement('span');t.className='tt';t.textContent=x.t||'Video de YouTube';b.append(n,t);b.onclick=()=>{try{player&&player.playVideo&&player.playVideo()}catch(e){}accion({tipo:'ir',i})};return b}))}
function reportaTitulo(){try{const d=player.getVideoData();const cur=V&&V.m.lista[V.m.idx];if(d&&d.title&&cur&&!cur.t&&d.video_id===cur.id){cur.t=d.title;$('mtit').textContent=d.title;pintaLista();accion({tipo:'titulo',id:cur.id,t:d.title})}}catch(e){}}
$('play').onclick=()=>{if(!V||!V.m.lista.length)return toast('Primero agrega un link de YouTube.');const on=V.m.sonando;try{on?player.pauseVideo():player.playVideo()}catch(e){}accion({tipo:on?'pausa':'play'})};
$('bsig').onclick=()=>{if(V&&V.m.lista.length){try{player.playVideo()}catch(e){}accion({tipo:'ir',i:V.m.idx+1})}};
$('bant').onclick=()=>{if(V&&V.m.lista.length){try{player.playVideo()}catch(e){}accion({tipo:'ir',i:V.m.idx-1})}};
$('bagregar').onclick=async()=>{const l=$('link').value.trim(),m=l.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([A-Za-z0-9_-]{11})/);
 if(!m)return toast('Ese link no parece de YouTube.');$('bagregar').disabled=true;try{player&&player.playVideo&&player.playVideo()}catch(e){}await accion({tipo:'agregar',id:m[1]});$('link').value='';$('bagregar').disabled=false;toast('Agregado a la lista.')};
pintaPlay();


(function(){
var FORMA='M549 317A273 273 0 1 0 442.500 771L430.700 743A242.500 242.500 0 1 1 531 341ZM579 349L638 422L625 453L562 375ZM704 498L891 735V243H921V780H887L690 527Z',
V='M262 280L291 270L516.500 740L752 243H785L531 780H503Z',luces=[];
document.querySelectorAll('[data-firma]').forEach(function(c,n){
c.setAttribute('aria-hidden','true');
c.innerHTML='<svg viewBox="75 229 856 566" style="display:block;width:100%;height:auto;overflow:visible"><defs><linearGradient id="fa'+n+'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="620" y2="260" spreadMethod="repeat"><stop offset="0" stop-color="#8d98a3"/><stop offset=".3" stop-color="#a9b2bc"/><stop offset=".44" stop-color="#d5dade"/><stop offset=".5" stop-color="#f7f9fa"/><stop offset=".56" stop-color="#d5dade"/><stop offset=".72" stop-color="#9ea8b2"/><stop offset="1" stop-color="#8d98a3"/></linearGradient><radialGradient id="fb'+n+'" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="260"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'+
['fa','fb'].map(function(g){return '<g fill="url(#'+g+n+')"><path d="'+FORMA+'"/><path d="'+V+'"/></g>'}).join('')+'</svg>';
luces.push([c.querySelector('linearGradient'),c.querySelector('radialGradient')]);});
var m={x:300,y:300},l={x:300,y:300};
function pon(s){luces.forEach(function(z){z[0].setAttribute('gradientTransform','translate('+s.toFixed(1)+' 0)');z[1].setAttribute('gradientTransform','translate('+l.x.toFixed(1)+' '+l.y.toFixed(1)+')')})}
pon(0);
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
addEventListener('pointermove',function(e){m.x=75+856*e.clientX/innerWidth;m.y=229+566*e.clientY/innerHeight},{passive:true});
requestAnimationFrame(function paso(t){l.x+=(m.x-l.x)*.12;l.y+=(m.y-l.y)*.12;pon((t*.14+scrollY*1.2)%729);requestAnimationFrame(paso)});
})();

// ---------- barritas de sonido (tu micrófono y tu pareja) ----------
(function(){
 const st=document.createElement('style');st.textContent='.medidor{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;color:#C9CED6}.medidor span{width:92px;flex:none}.barra{flex:1;height:14px;border-radius:7px;background:#0E1013;border:1px solid #3A4049;overflow:hidden}.barra i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3DDC84,#FFB020 70%,#FF4E45);border-radius:7px;transition:width .08s}';document.head.appendChild(st);
 function fila(txt){const d=document.createElement('div');d.className='medidor';const s=document.createElement('span');s.textContent=txt;const b=document.createElement('div');b.className='barra';const i=document.createElement('i');b.appendChild(i);d.append(s,b);return [d,i]}
 const [f1,b1]=fila('Tu micrófono'),[f2,b2]=fila('Tu pareja');
 $('vozest').before(f1,f2);
 let ctx=null;const medidas=new Map();
 function analiza(stream){if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}
  try{const src=ctx.createMediaStreamSource(stream),an=ctx.createAnalyser();an.fftSize=512;src.connect(an);return {an,buf:new Uint8Array(an.fftSize)}}catch(e){return null}}
 function nivel(m){m.an.getByteTimeDomainData(m.buf);let s=0;for(const v of m.buf){const x=(v-128)/128;s+=x*x}return Math.min(1,Math.sqrt(s/m.buf.length)*4)}
 function obt(stream){if(!stream)return null;if(!medidas.has(stream))medidas.set(stream,analiza(stream));return medidas.get(stream)}
 setInterval(()=>{if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{});
  const m=mic&&hablo?obt(mic):null;b1.style.width=(m?nivel(m)*100:0)+'%';
  const a=document.querySelector('#audios audio');const r=a&&a.srcObject?obt(a.srcObject):null;b2.style.width=(r?nivel(r)*100:0)+'%'},90);
 document.addEventListener('pointerdown',()=>{if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})},{passive:true});
})();
