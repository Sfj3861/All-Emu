const systems = [
 {id:'nes',name:'Nintendo Entertainment System',short:'NES / Famicom',gen:'3ª generación · 1983',icon:'🕹️',color:'#f36d83',ext:['nes','unf','unif','fds']},
 {id:'snes',name:'Super Nintendo',short:'SNES / Super Famicom',gen:'4ª generación · 1990',icon:'🎮',color:'#a78bfa',ext:['sfc','smc','fig','swc','gd3','gd7','dx2','bsx']},
 {id:'gb',name:'Game Boy',short:'Game Boy / Color',gen:'4ª generación · 1989',icon:'🟩',color:'#7dd3a7',ext:['gb','gbc']},
 {id:'gba',name:'Game Boy Advance',short:'GBA',gen:'6ª generación · 2001',icon:'🔷',color:'#64a5ff',ext:['gba']},
 {id:'n64',name:'Nintendo 64',short:'N64',gen:'5ª generación · 1996',icon:'🧊',color:'#f7a85c',ext:['n64','z64']},
 {id:'nds',name:'Nintendo DS',short:'DS / DS Lite',gen:'7ª generación · 2004',icon:'📖',color:'#67d9d1',ext:['nds']},
 {id:'3ds',name:'Nintendo 3DS',short:'3DS / 2DS',gen:'8ª generación · 2011',icon:'🟥',color:'#f38da9',ext:['3ds','cci','cxi','cia','app']},
 {id:'wii',name:'Nintendo Wii',short:'Wii',gen:'7ª generación · 2006',icon:'🤍',color:'#7dd8ed',available:false,reason:'Este motor web no incluye un núcleo compatible.'},
 {id:'gamecube',name:'Nintendo GameCube',short:'GameCube',gen:'6ª generación · 2001',icon:'🟪',color:'#9b8cff',available:false,reason:'Este motor web no incluye un núcleo compatible.'}
];
const PUBLISHED_ZIP_PATH = './games.zip';
const MAX_ARCHIVE_BYTES = 512 * 1024 * 1024;
const MAX_GAME_BYTES = 512 * 1024 * 1024;
const MAX_ARCHIVE_GAMES = 250;
let selected = systems[0];
let currentObjectUrl = null;
let archiveEntries = [];
let zipLoaderPromise = null;
let currentGameFile = null;
let currentSystem = null;
let sessionId = 0;
const systemsEl = document.querySelector('#systems');
const gameEl = document.querySelector('#game');
const fileInput = document.querySelector('#rom-file');
const zipInput = document.querySelector('#zip-file');
const publishedZipButton = document.querySelector('#published-zip');
const restartButton = document.querySelector('#restart-game');
const closeButton = document.querySelector('#close-game');
const archiveSearch = document.querySelector('#archive-search');

function renderSystems(){
 systemsEl.innerHTML = systems.map(s=>'<button class="system-card '+(selected.id===s.id?'active':'')+(s.available===false?' unavailable':'')+'" data-id="'+s.id+'" style="--glow:'+s.color+'" '+(s.available===false?'disabled title="'+s.reason+'"':'')+'><span class="system-icon">'+s.icon+'</span><strong>'+s.name+'</strong><small>'+s.short+'</small><span class="gen">'+(s.available===false?'Motor no disponible':s.gen)+'</span></button>').join('');
 systemsEl.querySelectorAll('button:not(:disabled)').forEach(btn=>btn.addEventListener('click',()=>selectSystem(btn.dataset.id)));
}
function selectSystem(id){
 const next=systems.find(s=>s.id===id);
 if(!next||next.available===false)return;
 selected=next;
renderSystems();
 document.querySelector('#player-title').textContent=selected.name;
 document.querySelector('#selected-system').textContent=selected.name;
 document.querySelector('#engine-status').textContent='Sistema seleccionado · Carga un juego';
 document.querySelector('#jugador').scrollIntoView({behavior:'smooth',block:'start'});
}
function detectSystemName(name){
 const cleanName=name.split('/').pop().split('\\').pop();
 const ext=cleanName.includes('.')?cleanName.split('.').pop().toLowerCase():'';
 return systems.find(s=>s.ext.includes(ext));
}
function setStatus(message){
 document.querySelector('#engine-status').textContent=message;
}
function showPlayerMessage(title,message){
 gameEl.innerHTML='<div class="empty-state"><div class="empty-icon">!</div><h3></h3><p></p></div>';
 gameEl.querySelector('h3').textContent=title;
 gameEl.querySelector('p').textContent=message;
}
function loadZipLibrary(){
 if(window.JSZip)return Promise.resolve(window.JSZip);
 if(zipLoaderPromise)return zipLoaderPromise;
 zipLoaderPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
  script.async=true;
  script.onload=()=>window.JSZip?resolve(window.JSZip):reject(new Error('La librería ZIP no se ha inicializado.'));
  script.onerror=()=>reject(new Error('No se pudo descargar el lector ZIP.'));
  document.head.appendChild(script);
 });
 return zipLoaderPromise;
}
function renderArchiveLibrary(){
 const section=document.querySelector('#zip-library');
 const list=document.querySelector('#zip-games');
 const status=document.querySelector('#archive-status');
 list.replaceChildren();
 section.hidden=archiveEntries.length===0;
 if(!archiveEntries.length)return;
 const query=(archiveSearch.value||'').trim().toLocaleLowerCase('es');
 const visible=archiveEntries
  .map((item,index)=>({item,index}))
  .filter(({item})=>!query||item.name.toLocaleLowerCase('es').includes(query)||item.system.name.toLocaleLowerCase('es').includes(query))
  .sort((a,b)=>a.item.name.localeCompare(b.item.name,'es',{sensitivity:'base'}));
 if(!visible.length){
  const empty=document.createElement('p');
  empty.className='archive-empty';
  empty.textContent='No hay juegos que coincidan con la búsqueda.';
  list.appendChild(empty);
 }else visible.forEach(({item,index})=>{
  const button=document.createElement('button');
  button.className='archive-game';
  const name=document.createElement('strong');
  name.textContent=item.name;
  const meta=document.createElement('span');
  meta.textContent=item.system.short+' · '+formatBytes(item.size);
  button.append(name,meta);
  button.addEventListener('click',()=>launchArchiveEntry(index,button));
  list.appendChild(button);
 });
 status.textContent=visible.length+' de '+archiveEntries.length+' juego(s)';
}
function formatBytes(bytes){
 if(!Number.isFinite(bytes)||bytes<=0)return 'Tamaño desconocido';
 const units=['B','KB','MB','GB'];
 let value=bytes,unit=0;
 while(value>=1024&&unit<units.length-1){value/=1024;unit++;}
 return value.toFixed(unit===0?0:1)+' '+units[unit];
}
async function loadPublishedZip(){
 publishedZipButton.disabled=true;
 setStatus('Cargando ZIP publicado…');
 try{
  const response=await fetch(PUBLISHED_ZIP_PATH,{cache:'no-store'});
  if(!response.ok)throw new Error('No se encontró '+PUBLISHED_ZIP_PATH+' (HTTP '+response.status+').');
  const blob=await response.blob();
  const file=new File([blob],'games.zip',{type:'application/zip'});
  await importZip(file);
 }catch(error){
  setStatus('No se pudo cargar el ZIP publicado');
  showPlayerMessage('No se pudo cargar la biblioteca',error.message||'Comprueba que games.zip esté en la carpeta principal del sitio.');
 }finally{publishedZipButton.disabled=false;}
}
async function importZip(file){
 if(file.size>MAX_ARCHIVE_BYTES){
  setStatus('ZIP demasiado grande');
  showPlayerMessage('Archivo demasiado grande','El ZIP supera el límite de 512 MB para importarlo desde el navegador.');
  return;
 }
 setStatus('Leyendo biblioteca ZIP…');
 document.querySelector('#archive-status').textContent='Abriendo '+file.name+'…';
 try{
  const JSZip=await loadZipLibrary();
  const zip=await JSZip.loadAsync(file,{checkCRC32:false});
  const found=[];
  let totalDeclaredSize=0;
  Object.values(zip.files).forEach(entry=>{
   if(entry.dir)return;
   const system=detectSystemName(entry.name);
   if(!system)return;
   const declared=entry._data&&Number(entry._data.uncompressedSize);
   const size=Number.isFinite(declared)&&declared>0?declared:0;
   if(size>MAX_GAME_BYTES)return;
   totalDeclaredSize+=size;
   if(totalDeclaredSize>1024*1024*1024)return;
   if(found.length<MAX_ARCHIVE_GAMES){
    found.push({entry,name:entry.name.split('/').pop().split('\\').pop(),system,size});
   }
  });
  archiveEntries=found;
  renderArchiveLibrary();
  if(!found.length){
   setStatus('No se encontraron juegos compatibles');
   showPlayerMessage('No hay juegos compatibles','El ZIP se ha abierto, pero no contiene archivos reconocidos por los sistemas disponibles.');
   return;
  }
  setStatus('Biblioteca lista · '+found.length+' juego(s)');
  document.querySelector('#zip-library').scrollIntoView({behavior:'smooth',block:'nearest'});
 }catch(error){
  console.error(error);
  archiveEntries=[];
  renderArchiveLibrary();
  setStatus('No se pudo abrir el ZIP');
  showPlayerMessage('No se pudo leer el ZIP',error.message||'Comprueba que el archivo no esté dañado.');
 }
}
async function launchArchiveEntry(index,button){
 const item=archiveEntries[index];
 if(!item)return;
 if(button){button.disabled=true;button.classList.add('loading');}
 setStatus('Extrayendo '+item.name+'…');
 try{
  const blob=await item.entry.async('blob');
  if(blob.size>MAX_GAME_BYTES)throw new Error('El juego supera el límite de 512 MB.');
  const file=new File([blob],item.name,{type:'application/octet-stream'});
  selectSystem(item.system.id);
  document.querySelector('#file-name').textContent=item.name;
  bootGame(file,item.system);
 }catch(error){
  console.error(error);
  setStatus('No se pudo extraer el juego');
  showPlayerMessage('Error al extraer el juego',error.message||'El archivo del ZIP no se pudo leer.');
 }finally{
  if(button){button.disabled=false;button.classList.remove('loading');}
 }
}
// An empty custom layout tells EmulatorJS to use its tested, system-specific touch layout.
function setDefaultKeyboardControls(){
 window.EJS_defaultControls={0:{
  0:{value:'x',value2:'BUTTON_2'},
  1:{value:'s',value2:'BUTTON_4'},
  2:{value:'v',value2:'SELECT'},
  3:{value:'enter',value2:'START'},
  4:{value:'up arrow',value2:'DPAD_UP'},
  5:{value:'down arrow',value2:'DPAD_DOWN'},
  6:{value:'left arrow',value2:'DPAD_LEFT'},
  7:{value:'right arrow',value2:'DPAD_RIGHT'},
  8:{value:'z',value2:'BUTTON_1'},
  9:{value:'a',value2:'BUTTON_3'},
  10:{value:'q',value2:'LEFT_TOP_SHOULDER'},
  11:{value:'e',value2:'RIGHT_TOP_SHOULDER'},
  12:{value:'tab',value2:'LEFT_BOTTOM_SHOULDER'},
  13:{value:'r',value2:'RIGHT_BOTTOM_SHOULDER'}
 },1:{},2:{},3:{}};
}
function createGameId(system,file){
 const source=system.id+'::'+file.name;
 let hash=2166136261;
 for(let i=0;i<source.length;i++){
  hash^=source.charCodeAt(i);
  hash=Math.imul(hash,16777619);
 }
 return (hash>>>0)||1;
}
function setSessionButtons(enabled){
 restartButton.disabled=!enabled;
 closeButton.disabled=!enabled;
}
function showIdlePlayer(title='Tu próxima partida empieza aquí',message='Elige un sistema y carga un juego compatible o importa un ZIP.'){
 gameEl.innerHTML='<div class="empty-state"><div class="empty-icon">▶</div><h3></h3><p></p></div>';
 gameEl.querySelector('h3').textContent=title;
 gameEl.querySelector('p').textContent=message;
}
async function stopCurrentGame(silent=false){
 const token=++sessionId;
 const oldUrl=currentObjectUrl;
 try{
  if(typeof window.EJS_terminate==='function')await Promise.resolve(window.EJS_terminate());
 }catch(error){
  console.warn('EmulatorJS no pudo cerrar limpiamente la sesión anterior:',error);
 }
 const oldScript=document.querySelector('script[data-emulatorjs]');
 if(oldScript)oldScript.remove();
 currentObjectUrl=null;
 if(oldUrl)URL.revokeObjectURL(oldUrl);
 currentGameFile=null;
 currentSystem=null;
 setSessionButtons(false);
 if(!silent){
  showIdlePlayer('Juego cerrado','Selecciona otro juego de la biblioteca o carga un archivo nuevo.');
  setStatus('Jugador preparado · Sin juego');
  document.querySelector('#file-name').textContent='Ningún archivo seleccionado';
 }
 return token;
}
function handleEmulatorExit(token){
 if(token!==sessionId)return;
 const oldUrl=currentObjectUrl;
 currentObjectUrl=null;
 if(oldUrl)URL.revokeObjectURL(oldUrl);
 currentGameFile=null;
 currentSystem=null;
 setSessionButtons(false);
 showIdlePlayer('Emulador cerrado','Puedes seleccionar otro juego cuando quieras.');
 setStatus('Jugador preparado · Sin juego');
 document.querySelector('#file-name').textContent='Ningún archivo seleccionado';
}
async function restartCurrentGame(){
 if(!currentGameFile||!currentSystem)return;
 const file=currentGameFile;
 const system=currentSystem;
 await bootGame(file,system);
}
async function bootGame(file,system){
 const needsThreads=system.id==='3ds';
 if(needsThreads&&(!window.crossOriginIsolated||typeof SharedArrayBuffer==='undefined')){
  setStatus('3DS necesita aislamiento de origen');
  showPlayerMessage('Configuración necesaria para Nintendo 3DS','Este navegador o alojamiento no ofrece SharedArrayBuffer. El núcleo Azahar necesita EJS_threads y los encabezados COOP/COEP. Los demás sistemas pueden ejecutarse normalmente.');
  document.querySelector('#control-hint').textContent='Nintendo 3DS necesita un servidor compatible con SharedArrayBuffer.';
  return;
 }
 const token=await stopCurrentGame(true);
 if(token!==sessionId)return;
 currentGameFile=file;
 currentSystem=system;
 currentObjectUrl=URL.createObjectURL(file);
 setSessionButtons(true);
 setStatus('Iniciando motor…');
 document.querySelector('#control-hint').textContent='Perfil '+system.short+': cruceta táctil, botones adaptados, teclado y mando físico.';
 gameEl.innerHTML='<div id="game-container" style="width:100%;min-height:390px"></div>';
 window.EJS_player='#game-container';
 window.EJS_core=system.id;
 window.EJS_gameName=file.name.replace(/\.[^.]+$/,'');
 window.EJS_gameID=createGameId(system,file);
 window.EJS_gameUrl=currentObjectUrl;
 window.EJS_pathtodata=system.id==='3ds'?'https://cdn.emulatorjs.org/nightly/data/':'https://cdn.emulatorjs.org/stable/data/';
 window.EJS_startOnLoaded=true;
 window.EJS_color='#8170f4';
 window.EJS_threads=needsThreads;
 if(system.id==='3ds')delete window.EJS_controlScheme;
 else window.EJS_controlScheme=system.id==='3ds'?'nds':system.id;
 window.EJS_VirtualGamepadSettings={};
 setDefaultKeyboardControls();
 window.EJS_Buttons={
  playPause:true,restart:true,mute:true,settings:true,fullscreen:true,
  saveState:true,loadState:true,gamepad:true,volume:true,
  saveSavFiles:true,loadSavFiles:true,quickSave:true,quickLoad:true,
  screenshot:true,exitEmulation:true
 };
 window.EJS_ready=()=>{if(token===sessionId)setStatus('Emulador preparado');};
 window.EJS_onGameStart=()=>{if(token===sessionId)setStatus('Emulador en ejecución');};
 window.EJS_onExit=()=>handleEmulatorExit(token);
 const old=document.querySelector('script[data-emulatorjs]');
 if(old)old.remove();
 const script=document.createElement('script');
 script.src='https://cdn.emulatorjs.org/stable/data/loader.js';
 script.dataset.emulatorjs='true';
 script.onerror=()=>{
  if(token!==sessionId)return;
  setStatus('No se pudo cargar el motor');
  showPlayerMessage('Error al cargar EmulatorJS','Comprueba tu conexión y vuelve a seleccionar el juego.');
  setSessionButtons(false);
 };
 document.body.appendChild(script);
}
function handleGameFile(file){
 if(!file)return;
 if(file.name.toLowerCase().endsWith('.zip')){importZip(file);return;}
 const detected=detectSystemName(file.name);
 if(detected)selectSystem(detected.id);
 document.querySelector('#file-name').textContent=file.name;
 if(!detected){
  setStatus('Formato no reconocido');
  showPlayerMessage('Formato no reconocido','Elige un archivo compatible o importa un ZIP con juegos.');
  return;
 }
 bootGame(file,detected).catch(error=>{
  console.error(error);
  setStatus('No se pudo iniciar el juego');
  showPlayerMessage('Error al iniciar el juego',error.message||'Vuelve a intentarlo.');
 });
}
gameEl.addEventListener('dragover',event=>{
 event.preventDefault();
 gameEl.classList.add('drag-active');
});
gameEl.addEventListener('dragleave',event=>{
 if(!gameEl.contains(event.relatedTarget))gameEl.classList.remove('drag-active');
});
gameEl.addEventListener('drop',event=>{
 event.preventDefault();
 gameEl.classList.remove('drag-active');
 const file=event.dataTransfer&&event.dataTransfer.files&&event.dataTransfer.files[0];
 handleGameFile(file);
});
fileInput.addEventListener('change',()=>{
 const file=fileInput.files&&fileInput.files[0];
 fileInput.value='';
 handleGameFile(file);
});
restartButton.addEventListener('click',restartCurrentGame);
closeButton.addEventListener('click',()=>stopCurrentGame(false));
archiveSearch.addEventListener('input',renderArchiveLibrary);
publishedZipButton.addEventListener('click',loadPublishedZip);
zipInput.addEventListener('change',()=>{
 const file=zipInput.files&&zipInput.files[0];
 zipInput.value='';
 if(file)importZip(file);
});
renderSystems();