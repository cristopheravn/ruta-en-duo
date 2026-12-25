// ---------- pantalla encendida ----------
let wake=null;
async function pidePantalla(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen');$('wl').textContent='Siempre encendida';$('wl').style.color='#3DDC84';wake.addEventListener('release',()=>{wake=null})}else throw 0}catch(e){$('wl').textContent='Ajusta tu teléfono para que no se bloquee';$('wl').style.color='#FFB020'}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('s-viaje').hidden&&!wake)pidePantalla()});

// ---------- viaje ----------
let entrado=false;
function entrarViaje(){if(entrado){map&&map.resize();return}entrado=true;iniciaMapa();iniciaGPS();iniciaYT();pintaVoz();pinta()}

// ---------- mapa ----------
let map=null,mapOK=false,mk=null,follow=true,zoomF=16.5,gps=null,head=0,lastP=null;
const EMPTY={type:'FeatureCollection',features:[]};
function iniciaMapa(){try{map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:[-70.62,-33.44],zoom:12,pitch:55,maxPitch:70,attributionControl:{compact:true},fadeDuration:0})}catch(e){$('mapmsg').textContent='Este teléfono no puede mostrar el mapa.';return}
 map.on('load',()=>{mapOK=true;map.getStyle().layers.forEach(l=>{try{if(l.type==='fill-extrusion'){map.setPaintProperty(l.id,'fill-extrusion-opacity',.55);map.setPaintProperty(l.id,'fill-extrusion-color','#d7d2ca')}
   if(l.type==='symbol'&&/road|street|highway|transportation_name/.test(l.id)&&l.layout&&l.layout['text-field']){map.setLayoutProperty(l.id,'text-size',['interpolate',['linear'],['zoom'],13,11,17,15]);map.setPaintProperty(l.id,'text-halo-width',2)}
   if(l.type==='line'&&/primary|secondary|trunk|motorway/.test(l.id)&&!/casing|bridge|tunnel/.test(l.id))map.setPaintProperty(l.id,'line-color','#fde293')}catch(e){}});
  map.addSource('rt',{type:'geojson',data:EMPTY});map.addSource('fin',{type:'geojson',data:EMPTY});
  map.addLayer({id:'rt-c',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#1a56c4','line-width':11}});
  map.addLayer({id:'rt',type:'line',source:'rt',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#4C9BFF','line-width':7}});
  map.addLayer({id:'fin',type:'circle',source:'fin',paint:{'circle-radius':9,'circle-color':'#FF4E45','circle-stroke-color':'#fff','circle-stroke-width':3}});
  if(leg)dibuja()});
 map.on('dragstart',()=>{follow=false;$('centrar').hidden=false});
 const el=document.createElement('div');el.innerHTML='<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="#4C9BFF33"/><path d="M22 7 L33 33 L22 27 L11 33 Z" fill="#fff" stroke="#1a56c4" stroke-width="3" stroke-linejoin="round"/></svg>';
 mk=new maplibregl.Marker({element:el,rotationAlignment:'map',pitchAlignment:'map'})}
function camara(){if(!map||!gps||!follow)return;map.easeTo({center:[gps.lng,gps.lat],bearing:leg?head:map.getBearing(),pitch:55,zoom:zoomF,duration:900})}
$('centrar').onclick=()=>{follow=true;$('centrar').hidden=true;camara()};
$('bmas').onclick=()=>{zoomF=Math.min(19,zoomF+1);if(follow)camara();else map&&map.zoomIn()};
$('bmenos').onclick=()=>{zoomF=Math.max(11,zoomF-1);if(follow)camara();else map&&map.zoomOut()};
$('bgrande').onclick=()=>{const g=$('mapbox').classList.toggle('grande');$('bgrande').setAttribute('aria-label',g?'Achicar mapa':'Agrandar mapa');setTimeout(()=>{map&&map.resize();camara()},320)};

// ---------- GPS ----------
const hav=(a,b)=>{const R=6371000,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r,x=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))};
const rumbo=(a,b)=>{const r=Math.PI/180,y=Math.sin((b.lng-a.lng)*r)*Math.cos(b.lat*r),x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lng-a.lng)*r);return(Math.atan2(y,x)/r+360)%360};
function iniciaGPS(){if(!navigator.geolocation){$('mapmsg').textContent='Este teléfono no permite usar la ubicación.';return}
 navigator.geolocation.watchPosition(p=>{const c=p.coords,n={lat:c.latitude,lng:c.longitude};
  if(c.heading!=null&&!isNaN(c.heading)&&(c.speed||0)>1.5)head=c.heading;else if(lastP&&hav(lastP,n)>6)head=rumbo(lastP,n);
  if(!lastP||hav(lastP,n)>6)lastP=n;gps=n;$('mapmsg').hidden=true;
  if(mk){mk.setLngLat([n.lng,n.lat]).setRotation(head);if(!mk._map&&map)mk.addTo(map)}
  camara();navTick()},
 er=>{$('mapmsg').hidden=false;$('mapmsg').textContent=er.code===1?'Permite el acceso a la ubicación para esta página en la configuración del navegador.':'No se pudo obtener la ubicación. Revisa que el GPS esté activado.'},
 {enableHighAccuracy:true,maximumAge:0,timeout:20000})}
const esperaGPS=ms=>new Promise(ok=>{const t0=Date.now(),i=setInterval(()=>{if(gps||Date.now()-t0>ms){clearInterval(i);ok(gps)}},300)});

// ---------- búsqueda y ruta ----------
let destino=null,leg=null,lastSaid='',offN=0,ultRuta=0,llego=false;
async function buscarDest(){const q=$('dest').value.trim();if(q.length<3)return toast('Escribe al menos 3 letras.');$('bbuscar').disabled=true;$('res').replaceChildren();
 try{const r=await geocodifica(q);if(!r.length)toast('No encontré ese lugar. Prueba con calle, número y comuna.');
  r.forEach(x=>{const b=document.createElement('button');b.textContent=x.dir;b.onclick=()=>irA(x);$('res').appendChild(b)})}catch(e){toast(limpio(e))}$('bbuscar').disabled=false}
$('bbuscar').onclick=buscarDest;$('dest').onkeydown=e=>{if(e.key==='Enter')buscarDest()};
async function irA(x){destino=x;$('res').replaceChildren();$('buscador').hidden=true;$('eta').hidden=false;$('etat').textContent='Calculando ruta…';$('etas').textContent=x.dir;
 if(!gps){toast('Buscando tu ubicación…',8000);await esperaGPS(15000)}if(!gps){toast('No tengo tu ubicación. Activa el GPS.');return salirNav()}
 llego=false;await ruta();follow=true;$('centrar').hidden=true;camara()}
async function ruta(){if(!destino||!gps)return;ultRuta=Date.now();
 try{const q=OSRM+'/route/v1/driving/'+gps.lng.toFixed(6)+','+gps.lat.toFixed(6)+';'+destino.lng.toFixed(6)+','+destino.lat.toFixed(6)+'?overview=full&geometries=geojson&steps=true';
  const r=await (await fetch(q)).json();if(r.code!=='Ok')throw 0;const R=r.routes[0],pts=R.geometry.coordinates,st=[];let k=0;
  R.legs[0].steps.forEach(s=>{const L=s.maneuver.location;let bi=k,bd=1e9;for(let i=k;i<pts.length;i++){const d=(pts[i][0]-L[0])**2+(pts[i][1]-L[1])**2;if(d<bd){bd=d;bi=i}}k=bi;st.push({s,i0:bi})});
  leg={pts,st,dur:R.duration,dist:R.distance};lastSaid='';dibuja();navTick(true)}
 catch(e){toast('No pude calcular la ruta. Reviso de nuevo en un momento.');leg=null}}
function dibuja(){if(!mapOK)return;map.getSource('rt').setData(leg?{type:'Feature',geometry:{type:'LineString',coordinates:leg.pts}}:EMPTY);
 map.getSource('fin').setData(destino&&leg?{type:'Feature',geometry:{type:'Point',coordinates:[destino.lng,destino.lat]}}:EMPTY)}
function salirNav(){destino=null;leg=null;$('nav').hidden=true;$('eta').hidden=true;$('buscador').hidden=false;$('dest').value='';dibuja();speechSynthesis&&speechSynthesis.cancel()}
$('bsalirnav').onclick=salirNav;

const SIDE={left:'a la izquierda',right:'a la derecha','slight left':'levemente a la izquierda','slight right':'levemente a la derecha','sharp left':'fuerte a la izquierda','sharp right':'fuerte a la derecha',straight:'recto',uturn:'en U'};
function instr(s){const m=s.maneuver||{},t=m.type,md=m.modifier||'',n=s.name?(' por '+s.name):'',en=s.name?(' en '+s.name):'';
 if(t==='depart')return'Sal'+(md&&md!=='straight'?' '+(SIDE[md]||''):'')+n;
 if(t==='arrive')return'Llegas a tu destino'+(md==='left'?', a la izquierda':md==='right'?', a la derecha':'');
 if(t==='roundabout'||t==='rotary'||t==='roundabout turn')return'En la rotonda, toma la '+(m.exit?m.exit+'ª ':'')+'salida'+n;
 if(t==='exit roundabout'||t==='exit rotary')return'Sal de la rotonda'+n;
 if(md==='uturn')return'Da la vuelta en U'+n;
 if(t==='merge')return'Incorpórate'+n;
 if(t==='on ramp')return'Toma la entrada'+n;
 if(t==='off ramp')return'Toma la salida'+(md?' '+(SIDE[md]||''):'')+n;
 if(t==='fork')return'En la bifurcación, mantente '+(/left/.test(md)?'a la izquierda':'a la derecha')+n;
 if(t==='end of road')return'Al final de la calle, gira '+(SIDE[md]||'')+en;
 if(t==='continue'||t==='new name'||md==='straight')return'Sigue derecho'+n;
 return'Gira '+(SIDE[md]||'')+en}
function flecha(s){const m=s.maneuver||{},t=m.type,md=m.modifier||'straight';
 if(t==='arrive')return'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4c-8 0-14 6-14 14 0 10 14 26 14 26s14-16 14-26c0-8-6-14-14-14z" fill="#fff"/><circle cx="24" cy="18" r="5" fill="#1F6F43"/></svg>';
 if(/roundabout|rotary/.test(t))return'<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="22" r="8"/><path d="M24 44V30M30 16l8-8M32 8h6v6"/></svg>';
 const r={straight:0,'slight right':35,right:90,'sharp right':135,uturn:180,'sharp left':-135,left:-90,'slight left':-35}[md]||0;
 return'<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate('+r+'deg)"><path d="M24 40V10M12 22l12-12 12 12"/></svg>'}
const kmT=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':(Math.max(10,Math.round(m/10)*10))+' m';
const durT=s=>{const m=Math.round(s/60);return m<60?Math.max(1,m)+' min':Math.floor(m/60)+' h '+(m%60)+' min'};
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function navTick(force){if(!leg||!gps)return;const P=leg.pts,pt=i=>({lat:P[i][1],lng:P[i][0]});
 let bi=0,bd=1e9;for(let i=0;i<P.length;i++){const d=hav(gps,pt(i));if(d<bd){bd=d;bi=i}}
 if(bd>60){if(++offN>=2&&Date.now()-ultRuta>15000){offN=0;ruta();return}}else offN=0;
 let k=0;for(let j=0;j<leg.st.length;j++)if(leg.st[j].i0<=bi)k=j;const nx=leg.st[Math.min(k+1,leg.st.length-1)];
 let dm=0;for(let i=bi;i<nx.i0&&i<P.length-1;i++)dm+=hav(pt(i),pt(i+1));
 let rem=0;for(let i=bi;i<P.length-1;i++)rem+=hav(pt(i),pt(i+1));
 if(P.length>bi+3)head=rumbo(pt(bi),pt(Math.min(bi+3,P.length-1)));
 const tx=instr(nx.s);$('nav').hidden=false;$('navi').innerHTML=flecha(nx.s);$('navd').textContent=rem<30?'Llegaste':kmT(dm);$('navt').textContent=rem<30?destino.dir:tx;
 const secs=leg.dur*(leg.dist?rem/leg.dist:1);$('etat').textContent=durT(secs)+' · llegan '+hm(Date.now()+secs*1000);$('etas').textContent=kmT(rem)+' · '+destino.dir;
 if(rem<30){if(!llego){llego=true;di('Llegaste a tu destino')}return}
 const key=nx.i0+'|'+(dm<180?'n':'f');if(key!==lastSaid&&(dm<180||force)){lastSaid=key;di((dm>=180?'En '+kmT(dm).replace(' km',' kilómetros').replace(' m',' metros')+', ':'')+tx)}}

