'use strict';
const $=q=>document.querySelector(q);
const scenes={
  abend:['Vereinsabend',[20,20,15,15,72,65,20],'ffbc76',false,'Warmes Wandlicht und kleine Lichtinseln auf den Tischen für einen ruhigen Abend.','M19 15A9 9 0 0 1 9 3a9 9 0 1 0 10 12Z'],
  fussball:['Fußball',[10,15,15,0,45,20,10],'ff2145',true,'Die Leuchte über der Lounge bleibt aus. Rotes Seitenlicht und gedimmte Tische begleiten das Spiel.','M3 4h18v13H3zM8 21h8m-4-4v4'],
  polonia:['Polonia',[15,15,15,15,95,55,15],'ff1233',false,'Vereinsrot an der Seitenwand und Weiß über dem Wappen.','M12 2l8 3v6q0 7-8 11Q4 18 4 11V5zM8 11l3 3 5-6'],
  sitzung:['Sitzung',[95,95,60,60,22,0,65],'ffbc76',false,'Zwei Leuchten direkt über den Tischen geben helles Licht für Unterlagen. Lounge und Querweg sind etwas gedimmt.','M3 4q5-2 9 1 4-3 9-1v16q-5-2-9 0-5-2-9 0zM12 5v15'],
  feier:['Feier',[10,10,10,10,100,20,10],'8260ff',false,'Violettes Licht an der Ostwand und Pink an der TV-Wand. Probier auch deine eigene Farbe aus.','M3 21l5-14 9 9zM13 6l1-4m3 6 4-4m-2 8 3-1'],
  reinigung:['Reinigung',[100,100,100,100,100,0,100],'fff4dc',false,'Alle vier Pendelleuchten und das Umfeld auf voller Helligkeit.','M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0']
};
const labels=['1 · Tisch Nord','2 · Tisch Süd','3 · Querweg','4 · Lounge / TV','Indirektes Wandlicht','Tischleuchten','Umgebung'];
const palette={'Warmweiß':'ffbc76','Weiß':'fff4dc','Rot':'ff1233','Blau':'3279ff','Violett':'8260ff'};
const defaults=id=>({id,v:[...scenes[id][1]],color:scenes[id][2],tv:scenes[id][3]});
function read(){
 const p=new URLSearchParams(location.search);
 const a=defaults(Object.hasOwn(scenes,p.get('szene'))?p.get('szene'):'abend');
 const levels=p.get('licht')?.split(',').map(Number);
 // Links aus der Version mit drei Leuchten: Nord galt auch für die Lounge.
 if(levels?.length===6)levels.splice(3,0,levels[0]);
 if(levels?.length===7 && levels.every(n=>Number.isInteger(n)&&n>=0&&n<=100))a.v=levels;
 if(/^[a-f0-9]{6}$/.test(p.get('rgb')||''))a.color=p.get('rgb');
 if(p.has('tv'))a.tv=p.get('tv')==='1';
 return a;
}
let state=read(), layers,frame;
for(const [id,[name,,,,,path]] of Object.entries(scenes)){
 const btn=document.createElement('button');
 btn.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+name;
 btn.dataset.scene=id;btn.onclick=()=>{state=defaults(id);sync()};$('#presets').append(btn);
}
const sliders=labels.map((name,i)=>{
 const el=document.createElement('div');
 el.innerHTML='<div class="bar"><label for="r'+i+'">'+name+'</label><output for="r'+i+'"></output></div><input id="r'+i+'" type="range" min="0" max="100">';
 $('#controls').append(el);
 el.lastChild.oninput=e=>{state.v[i]=Number(e.target.value);sync()};
 return el;
});
for(const [name,value] of Object.entries(palette)){
 const el=document.createElement('button');
 el.style.background='#'+value;el.title=name;el.setAttribute('aria-label',name);el.dataset.rgb=value;
 el.onclick=()=>{state.color=value;sync()};$('#palette').append(el);
}
$('#palette').insertAdjacentHTML('beforeend','<input type="color" id="color" title="Eigene Farbe">');
$('#color').oninput=e=>{state.color=e.target.value.slice(1);sync()};
$('#tv').onchange=e=>{state.tv=e.target.checked;sync()};
$('#reset').onclick=()=>{state=defaults(state.id);sync()};
function sync(){
 const {id,v,color,tv}=state,original=defaults(id);
 const custom=JSON.stringify(original)!==JSON.stringify(state);
 const params=new URLSearchParams({szene:id});
 if(custom){params.set('licht',v.join(','));params.set('rgb',color);params.set('tv',Number(tv))}
 const link=location.pathname+'?'+params;
 clearTimeout(sync.timer); sync.timer=setTimeout(()=>{if(location.pathname+location.search!==link)history.replaceState(null,'',link)},100); sync.link=link;
 for(const btn of $('#presets').children)btn.setAttribute('aria-pressed',btn.dataset.scene===id);
 sliders.forEach((el,i)=>{el.lastChild.value=v[i];el.querySelector('output').value=v[i]+' %'});
 $('#tv').checked=tv;$('#color').value='#'+color;
 $('#color').classList.toggle('custom',!Object.values(palette).includes(color));
 for(const btn of document.querySelectorAll('[data-rgb]'))btn.setAttribute('aria-pressed',btn.dataset.rgb===color);
 $('#title').textContent=scenes[id][0]+(custom?' · angepasst':'');
 $('#description').textContent=custom?'Deine Einstellungen lassen sich als Link teilen. „Zurücksetzen“ stellt die gewählte Szene wieder her.':scenes[id][4];
 cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
}
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false});
const work=document.createElement('canvas');
const w=work.width=canvas.width,h=work.height=canvas.height;
const buffer=ctx.createImageData(w,h);
const capture=work.getContext('2d',{willReadFrequently:true});
async function load(key){
 const img=new Image();img.src=key+'.webp?v=4';await img.decode();
 capture.drawImage(img,0,0,w,h);return capture.getImageData(0,0,w,h).data;
}
// Decode the individual Cycles passes to linear light before changing their intensity.
const linear=Float32Array.from({length:256},(_,i)=>(i/255)**2.2);
const display=Uint8Array.from({length:8192},(_,i)=>Math.min(255,255*(i/3060)**.46));
const rgb=hex=>hex.match(/../g).map(x=>linear[parseInt(x,16)]);
// Bildpositionen der vier Polonia-Leuchten aus scripts/licht/lighting.py (LAMPS).
const marks=[[0.6048,0.4066],[0.5838,0.3157],[0.4023,0.1298],[0.4281,0.3918]];
function draw(){
 if(!layers)return;
 const [n,m,s,lounge,east,west,tables,other,tv,ambient]=layers;
 const {id,color,v}=state;
 const wall=rgb(color),accent=rgb(id==='polonia'?'fff4e6':id==='feier'?'ff186b':color);
 const [N,M,S,G,L,T,O]=v.map(x=>x/100);
 const out=buffer.data;
 for(let ch=0;ch<3;ch++){
  const E=wall[ch]*L*1.6,W=accent[ch]*L*1.6,F=state.tv?1:0;
  for(let i=ch;i<out.length;i+=4){
   const value=N*linear[n[i]]+M*linear[m[i]]+S*linear[s[i]]+G*linear[lounge[i]]+T*linear[tables[i]]+O*linear[other[i]]+E*linear[east[i]]+W*linear[west[i]]+F*linear[tv[i]]+.10*linear[ambient[i]];
   out[i]=display[Math.min(8191,value*4096|0)];
  }
 }
 ctx.putImageData(buffer,0,0);
 marks.forEach(([x,y],i)=>{
  ctx.beginPath();ctx.arc(x*w,y*h+30,17,0,7);ctx.fillStyle='#171717c0';ctx.fill();
  ctx.fillStyle='#ffd29b';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,x*w,y*h+31);
 });
}
sync();
Promise.all(['north','middle','south','lounge','east','west','table','base','tv','ambient'].map(load))
.then(data=>{layers=data;buffer.data.fill(255);draw();$('#loader').hidden=true})
.catch(()=>{$('#loader').innerHTML='Lichtmodell konnte nicht geladen werden. <a href="">Neu laden</a>'});
$('#share').onclick=()=>{
 $('#feedback').textContent='';$('#url').value=location.origin+sync.link;$('dialog').showModal();$('#url').select();
};
$('#close').onclick=()=>$('dialog').close();
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#url').value);$('#feedback').textContent='Link kopiert.'}
 catch{$('#url').select();$('#feedback').textContent='Bitte den markierten Link kopieren.'}
};
function expand(){
 const big=$('#stage').classList.toggle('big');
 $('#expand').textContent=big?'✕':'⛶';
 $('#expand').title=big?'Ansicht schließen':'Ansicht vergrößern';
 $('#expand').setAttribute('aria-label',$('#expand').title);
}
$('#expand').onclick=expand;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#stage').classList.contains('big'))expand()});
