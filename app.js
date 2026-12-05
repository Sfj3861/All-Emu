const systems = [
 {id:'nes',name:'Nintendo Entertainment System',short:'NES / Famicom',gen:'3ª generación · 1983',icon:'🕹️',color:'#f36d83',ext:['nes','unf','unif','fds']},
 {id:'snes',name:'Super Nintendo',short:'SNES / Super Famicom',gen:'4ª generación · 1990',icon:'🎮',color:'#a78bfa',ext:['sfc','smc','fig','swc']},
 {id:'gb',name:'Game Boy',short:'Game Boy / Color',gen:'4ª generación · 1989',icon:'🟩',color:'#7dd3a7',ext:['gb','gbc']},
 {id:'gba',name:'Game Boy Advance',short:'GBA',gen:'6ª generación · 2001',icon:'🔷',color:'#64a5ff',ext:['gba']},
 {id:'n64',name:'Nintendo 64',short:'N64',gen:'5ª generación · 1996',icon:'🧊',color:'#f7a85c',ext:['n64','z64','v64']},
 {id:'nds',name:'Nintendo DS',short:'DS / DS Lite',gen:'7ª generación · 2004',icon:'📖',color:'#67d9d1',ext:['nds']},
 {id:'3ds',name:'Nintendo 3DS',short:'3DS / 2DS',gen:'8ª generación · 2011',icon:'🟥',color:'#f38da9',ext:['3ds','cci','cxi','3dsx','cia']}
];
let selected = systems[0];
let currentObjectUrl = null;
const systemsEl = document.querySelector('#systems');
const gameEl = document.querySelector('#game');
const fileInput = document.querySelector('#rom-file');
function renderSystems(){
 systemsEl.innerHTML = systems.map(s=>`<button class="system-card ${selected.id===s.id?'active':''}" data-id="${s.id}" style="--glow:${s.color}"><span class="system-icon">${s.icon}</span><strong>${s.name}</strong><small>${s.short}</small><span class="gen">${s.gen}</span></button>`).join('');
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
function detectSystem(file){
 const ext=file.name.split('.').pop().toLowerCase();
 return systems.find(s=>s.ext.includes(ext));
}
fileInput.addEventListener('change',()=>{
 const file=fileInput.files?.[0]; if(!file)return;
 const detected=detectSystem(file);
 if(detected)selectSystem(detected.id);
 document.querySelector('#file-name').textContent=file.name;
 if(!detected){
  document.querySelector('#engine-status').textContent='Formato no reconocido';
  gameEl.innerHTML='<div class="empty-state"><h3>Formato no reconocido</h3><p>Elige una ROM compatible con uno de los sistemas disponibles.</p></div>';return;
 }
 bootGame(file,detected);
});
function bootGame(file,system){
 if(currentObjectUrl)URL.revokeObjectURL(currentObjectUrl);
 currentObjectUrl=URL.createObjectURL(file);
 document.querySelector('#engine-status').textContent='Iniciando motor…';
 document.querySelector('#control-hint').textContent='Perfil de controles: '+system.short+' · Pantalla táctil y mando';
 gameEl.innerHTML='<div id="game-container" style="width:100%;min-height:390px"></div>';
 // EmulatorJS is loaded on demand; ROM bytes remain local in this browser tab.
 window.EJS_player='#game-container';
 window.EJS_core=system.id;
 window.EJS_gameName=file.name.replace(/\.[^.]+$/,'');
 window.EJS_gameUrl=currentObjectUrl;
 window.EJS_pathtodata='https://cdn.emulatorjs.org/stable/data/';
 window.EJS_startOnLoaded=true;
 window.EJS_color='#8170f4';
 // Per-system profiles power EmulatorJS keyboard, gamepad and touchscreen controls.
 window.EJS_controlScheme=system.id==='3ds'?'nds':system.id;
 window.EJS_Buttons={gamepad:true,fullscreen:true,volume:true,settings:true,saveState:true,loadState:true,quickSave:true,quickLoad:true};
 window.EJS_VirtualGamepadSettings={};
 window.EJS_onGameStart=()=>{document.querySelector('#engine-status').textContent='Emulador en ejecución';};
 window.EJS_onLoad=()=>{document.querySelector('#engine-status').textContent='Motor cargado';};
 window.EJS_ready=()=>{document.querySelector('#engine-status').textContent='Emulador preparado';};
 const old=document.querySelector('script[data-emulatorjs]');
 if(old)old.remove();
 const script=document.createElement('script');
 script.src='https://cdn.emulatorjs.org/stable/data/loader.js';
 script.dataset.emulatorjs='true';
 script.onerror=()=>{document.querySelector('#engine-status').textContent='No se pudo cargar el motor';gameEl.innerHTML='<div class="empty-state"><h3>Error al cargar EmulatorJS</h3><p>Comprueba tu conexión y vuelve a seleccionar el juego.</p></div>';};
 document.body.appendChild(script);
}
renderSystems();
