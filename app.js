const systems = [
 {id:'nes',name:'Nintendo Entertainment System',short:'NES / Famicom',gen:'3ª generación · 1983',icon:'🕹️',color:'#f36d83',ext:['nes','unf','unif','fds']},
 {id:'snes',name:'Super Nintendo',short:'SNES / Super Famicom',gen:'4ª generación · 1990',icon:'🎮',color:'#a78bfa',ext:['sfc','smc','fig','swc','gd3','gd7','dx2','bsx']},
 {id:'gb',name:'Game Boy',short:'Game Boy / Color',gen:'4ª generación · 1989',icon:'🟩',color:'#7dd3a7',ext:['gb','gbc']},
 {id:'gba',name:'Game Boy Advance',short:'GBA',gen:'6ª generación · 2001',icon:'🔷',color:'#64a5ff',ext:['gba']},
 {id:'n64',name:'Nintendo 64',short:'N64',gen:'5ª generación · 1996',icon:'🧊',color:'#f7a85c',ext:['n64','z64']},
 {id:'nds',name:'Nintendo DS',short:'DS / DS Lite',gen:'7ª generación · 2004',icon:'📖',color:'#67d9d1',ext:['nds']},
 {id:'3ds',name:'Nintendo 3DS',short:'3DS / 2DS',gen:'8ª generación · 2011',icon:'🟥',color:'#f38da9',ext:['3ds','cci','cxi','cia','app']}
];
const MAX_ARCHIVE_BYTES = 512 * 1024 * 1024;
const MAX_GAME_BYTES = 512 * 1024 * 1024;
const MAX_ARCHIVE_GAMES = 250;
let selected = systems[0];
let currentObjectUrl = null;
let archiveEntries = [];
let zipLoaderPromise = null;
const systemsEl = document.querySelector('#systems');
const gameEl = document.querySelector('#game');
const fileInput = document.querySelector('#rom-file');
const zipInput = document.querySelector('#zip-file');

function renderSystems(){
 systemsEl.innerHTML = systems.map(s=>'<button class="system-card '+(selected.id===s.id?'active':'')+'" data-id="'+s.id+'" style="--glow:'+s.color+'"><span class="system-icon">'+s.icon+'</span><strong>'+s.name+'</strong><small>'+s.short+'</small><span class="gen">'+s.gen+'</span></button>').join('');
 systemsEl.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>selectSystem(btn.dataset.id)));
}
function selectSystem(id){
 selected=systems.find(s=>s.id===id)||systems[0];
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
 archiveEntries.forEach((item,index)=>{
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
 status.textContent=archiveEntries.length+' juego(s) encontrados';
}
function formatBytes(bytes){
 if(!Number.isFinite(bytes)||bytes<=0)return 'Tamaño desconocido';
 const units=['B','KB','MB','GB'];
 let value=bytes,unit=0;
 while(value>=1024&&unit<units.length-1){value/=1024;unit++;}
 return value.toFixed(unit===0?0:1)+' '+units[unit];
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
function makeVirtualGamepad(system){
 if(system.id==='nds'||system.id==='3ds')return {};
 const controls=[
  {type:'dpad',location:'left',left:'50%',right:'50%',joystickInput:false,inputValues:[4,5,6,7]}
 ];
 const addButton=(text,id,value,left,top,location)=>{
  controls.push({type:'button',text,id,location:location||'right',left,top,bold:true,fontSize:18,input_value:value});
 };
 addButton('A','all-emu-a',8,58,56);
 addButton('B','all-emu-b',0,10,88);
 if(['snes','gba'].includes(system.id)){
  addButton('X','all-emu-x',9,10,20);
  addButton('Y','all-emu-y',1,58,0);
  addButton('L','all-emu-l',10,8,8,'top');
  addButton('R','all-emu-r',11,78,8,'top');
 }else if(system.id==='n64'){
  addButton('L','all-emu-l',10,8,8,'top');
  addButton('R','all-emu-r',11,78,8,'top');
  addButton('Z','all-emu-z',12,10,22);
  addButton('C','all-emu-c',13,58,0);
 }
 addButton('Select','all-emu-select',2,-5,0,'center');
 addButton('Start','all-emu-start',3,60,0,'center');
 return controls;
}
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
function bootGame(file,system){
 const needsThreads=system.id==='3ds';
 if(needsThreads&&(!window.crossOriginIsolated||typeof SharedArrayBuffer==='undefined')){
  setStatus('3DS necesita aislamiento de origen');
  showPlayerMessage('Configuración necesaria para Nintendo 3DS','Este navegador o alojamiento no ofrece SharedArrayBuffer. El núcleo 3DS de EmulatorJS necesita EJS_threads y los encabezados COOP/COEP. Los demás sistemas pueden ejecutarse normalmente.');
  document.querySelector('#control-hint').textContent='Nintendo 3DS necesita un servidor compatible con SharedArrayBuffer.';
  return;
 }
 if(currentObjectUrl)URL.revokeObjectURL(currentObjectUrl);
 currentObjectUrl=URL.createObjectURL(file);
 setStatus('Iniciando motor…');
 document.querySelector('#control-hint').textContent='Perfil '+system.short+': cruceta táctil, botones adaptados, teclado y mando físico.';
 gameEl.innerHTML='<div id="game-container" style="width:100%;min-height:390px"></div>';
 window.EJS_player='#game-container';
 window.EJS_core=system.id;
 window.EJS_gameName=file.name.replace(/\.[^.]+$/,'');
 window.EJS_gameUrl=currentObjectUrl;
 window.EJS_pathtodata='https://cdn.emulatorjs.org/stable/data/';
 window.EJS_startOnLoaded=true;
 window.EJS_color='#8170f4';
 window.EJS_threads=needsThreads;
 if(system.id==='3ds')delete window.EJS_controlScheme;
 else window.EJS_controlScheme=system.id;
 window.EJS_VirtualGamepadSettings=makeVirtualGamepad(system);
 setDefaultKeyboardControls();
 window.EJS_Buttons={
  playPause:true,restart:true,mute:true,settings:true,fullscreen:true,
  saveState:true,loadState:true,gamepad:true,volume:true,
  saveSavFiles:true,loadSavFiles:true,quickSave:true,quickLoad:true,
  screenshot:true,exitEmulation:true
 };
 window.EJS_ready=()=>setStatus('Emulador preparado');
 window.EJS_onGameStart=()=>setStatus('Emulador en ejecución');
 window.EJS_onExit=()=>setStatus('Emulador cerrado');
 const old=document.querySelector('script[data-emulatorjs]');
 if(old)old.remove();
 const script=document.createElement('script');
 script.src='https://cdn.emulatorjs.org/stable/data/loader.js';
 script.dataset.emulatorjs='true';
 script.onerror=()=>{
  setStatus('No se pudo cargar el motor');
  showPlayerMessage('Error al cargar EmulatorJS','Comprueba tu conexión y vuelve a seleccionar el juego.');
 };
 document.body.appendChild(script);
}
fileInput.addEventListener('change',()=>{
 const file=fileInput.files&&fileInput.files[0];
 fileInput.value='';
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
 bootGame(file,detected);
});
zipInput.addEventListener('change',()=>{
 const file=zipInput.files&&zipInput.files[0];
 zipInput.value='';
 if(file)importZip(file);
});
renderSystems();