import {crescent} from './crescent.js';
import {spectacle} from './vfx.js';
import {bake,group,box,unlit} from './art.js';
import {regions,saveKey,readSave,fresh,distance} from './campaign.js';
import {letters} from './letters.js';
import {Journey} from './journey.js';
import {enemyModel,effects} from './actors.js';
import {sound} from './sound.js';
import {loadHD} from './hd.js';
import * as T from './vendor/three.module.min.js';
import {V} from './art.js';
import {buildVillage} from './village.js';
import {weather} from './weather.js';
import {plant} from './trees.js';
import {createRen} from './ren.js';
import {dress} from './study-materials.js?v=study1';

const $=q=>document.querySelector(q);
const panel=$('#panel'),marker=$('#marker');
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
$('#game').append(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.055,190);
function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2100000/innerWidth/innerHeight)));
  renderer.setSize(innerWidth,innerHeight);
}
resize();addEventListener('resize',resize);
scene.fog=new T.FogExp2(0x213f67,.034);
const ambient=new T.HemisphereLight(0xa4cbff,0x827391,1.37);scene.add(ambient);
const moon=new T.DirectionalLight(0xa1caff,2.32);moon.position.set(5,9,-7);scene.add(moon);
const hd=await loadHD().catch(error=>{
  $('section p').textContent='Could not load the HD artwork. Reload to try again.';
  throw error;
});

const weatherFX=weather(scene,renderer,camera),audio=sound();
const lights=Array.from({length:5},()=>{
  const l=new T.PointLight(0xff8544,7,5.3,1.7);scene.add(l);return l;
});
const ren=await createRen(scene,hd,null,'ren3').catch(error=>{
  $('section p').textContent='Could not load Ren. Reload to try again.';throw error;
});
dress(ren.root);
const sweep=crescent(scene);
const vfx=spectacle(scene,ren,camera);
let g,layer,actors,fx,gate,mode='loading',last=0,zoom=4.65,clock=0,until=0,damage=0;
let yaw=0,pitch=.105,stickX=0,stickY=0,drag,stickId,cut=0,cutEnd;
const keys=new Set(),forward=()=>V(Math.sin(yaw),0,-Math.cos(yaw));
const persist=s=>{
  try{localStorage.setItem(saveKey,JSON.stringify(s));}
  catch{notice('Storage unavailable. Keep this tab open to continue.');}
};
let existing;
try{existing=readSave(localStorage.getItem(saveKey));}catch{}
function resetInput(){
  keys.clear();stickX=stickY=0;drag=stickId=null;$('#stick div').style.transform='';
}
function notice(s){$('#notice').textContent=s;until=g.clock+2.7;}
function screen(title,body,options,kicker='Shadow of the Sunken Shogunate 3D'){
  mode='panel';resetInput();panel.hidden=false;
  $('#kicker').textContent=kicker;$('h1').textContent=title;
  $('section p').textContent=body;
  const list=$('#actions');list.replaceChildren();
  for(const [name,fn] of options){
    const button=document.createElement('button');
    button.textContent=name;button.disabled=!fn;button.onclick=()=>{audio.wake();fn();};
    list.append(button);
  }
  panel.scrollTop=0;
}
function resume(){mode='playing';panel.hidden=true;last=performance.now();audio.wake();}
function cinematic(duration,done){
  resetInput();mode='cinema';panel.hidden=true;cut=duration;cutEnd=done;
}
function chapter(){
  screen(g.r.name,g.r.story,[['Enter region',resume]],'Chapter '+(g.index+1)+'   ·   '+g.r.watch);
}
function title(){
  const opts=existing?[['Continue · '+g.r.name,resume],['New journey',confirmNew]]:[['Begin journey',()=>{persist(g.save);chapter();}]];
  screen('Shadow of the Sunken Shogunate','A forged order. A drowned village. One night to bring the truth to light.',
    [...opts,['Controls',()=>help(title)]],'The Night of Lanterns     /     3D');
}
function confirmNew(){
  screen('A new night','Replace the current journey, including its letters and checkpoints?',[
    ['Keep progress',menu],['Start over',()=>load(fresh(),chapter)]]);
}
function help(back){
  screen('Field guide','WASD to move. Drag or use ← → to turn. Scroll to zoom. Space jumps, Shift dashes, E interacts.\n\nF draws or sheathes Moonfall. Hold J to draw automatically and chain strikes. Press K as a gold circle turns red to parry. Q spends half the blue bar for a shadow burst. Dash out of danger or jump over a shockwave.\n\nC toggles stealth. Rest unseen away from lights to heal. Sneak close for a silent strike. M opens the map. Esc pauses. On touchscreens use the matching buttons.',[['Back',back]]);
}
function journal(){
  const found=g.save.notes.slice().sort((a,b)=>a-b);
  screen('Drowned Letters','Recovered '+found.length+' of 12. Each three letters add one point of vitality.',[
    ['Back',menu],...found.map(id=>[letters[id-1].numeral,()=>read(letters[id-1],journal)])]);
}
function read(l,back=resume){screen(l.title,l.text,[['Close',back]],'Drowned Letter   ·   '+l.numeral);}
function travel(index){
  if(index>=5){mapMenu();return;}
  if(index>g.save.cleared)return;
  const s={...g.save,region:index,checkpoint:null};
  load(s,()=>index===s.cleared?chapter():resume());
}
function mapMenu(){
  const s=g.save;
  const unlocked=regions.slice(0,s.cleared).map(r=>r.gift).filter(Boolean);
  screen('Hotaru Valley','Choose a region to return to its entrance. The next path opens when its guardian falls.\n\n'+
    (unlocked.length?'Gifts   ·   '+unlocked.join('   /   '):'Find the three bells and reach the Warden.'),[
    ['Resume',resume],...regions.map((r,i)=>[(i<s.cleared?'✓  ':'')+r.name,i<=s.cleared?()=>travel(i):null]),['Journal',journal],['Pause menu',menu]],'Iron Seals   ·   '+Math.min(3,Math.max(0,s.cleared-1))+' / 3');
}
function menu(){
  audio.pause();
  const s=g.save;
  screen('Paused',g.r.name+'   /   '+g.objective+'\n'+(s.cleared?regions[Math.min(s.cleared,4)-1].tip:'Follow the gold marker to each bell.'),[
    ['Resume',resume],['Map',mapMenu],['Letters · '+s.notes.length,journal],['Controls',()=>help(menu)],
    ['Sound '+(s.muted?'off':'on'),()=>{s.muted=!s.muted;audio.mute(s.muted);persist(s);menu();}],
    ['Assist '+(s.assist?'on':'off'),()=>{s.assist=!s.assist;persist(s);menu();}],
    ['Return to checkpoint',()=>{g.retry();resume();}],['New journey',confirmNew]],'Progress saved locally');
}
function ending(){
  weatherFX.dawn.value=1;
  const all=g.save.notes.length===12;
  screen('Daybreak','Kurosawa confesses before the valley. The false lanterns go dark. At the river, Koharu sets a single light afloat for the people who never heard the bells.'+
    (all?'\n\nAmong the twelve letters, Ren finds Aya’s prayer. They knot the extra length of her scarf to the bell rope. This time the whole valley hears it.':'\n\nRecover all twelve letters and return to the summit for Aya’s epilogue.'),
    [['Explore the valley',mapMenu],['Read letters',journal],['New journey',confirmNew]],
    'Dawn   ·   '+g.save.notes.length+' / 12 letters   ·   '+g.save.falls+' falls');
}
function victory(){
  audio.cue('win');
  cinematic(1.45,()=>{
    if(g.index===4){
      screen('The last order',g.r.defeat,[['Witness dawn',()=>cinematic(3,ending)]],g.r.boss);
      return;
    }
    screen(g.r.gift,g.r.defeat+'\n\n'+g.r.tip,[
      ['Enter '+regions[g.index+1].name,()=>travel(g.index+1)],['Stay here',resume],['Map',mapMenu]],'Guardian overcome   ·   '+g.r.boss);
  });
}
const events={
  persist,notice,travel,victory,ending,letter:read,
  reset(){resetInput();yaw=0;pitch=.105;damage=0;},
  encounter(r){screen(r.boss,'“'+r.quote+'”\n\n'+[
    'Watch the Warden’s circle. Parry when it turns red.',
    'Jump the Abbot’s shockwaves or dash beyond the ring.',
    'Hibari rushes the place where you stood. Move before the flash.',
    'The Weaver calls down light. Get clear of the marked ground.',
    'Kurosawa knows every stance. Watch the ground and save a dash.'
  ][g.index],[['Stand your ground',resume],['Controls',()=>help(resume)]],'Guardian   /   '+r.places.at(-1));},
  death(){screen('Lost to the mist','The bells and letters you found are safe. '+(g.save.assist?'Assist is on.':'Assist gives you more time to parry and reduces boss damage.'),[
    ['Retry',()=>{g.retry();resume();}],['Toggle assist',()=>{g.save.assist=!g.save.assist;persist(g.save);events.death();}],['Map',()=>{g.retry();mapMenu();}]]);},
  effect(kind,p,radius){
    if(kind==='hurt')damage=1;
    vfx.event(kind,p,radius,g);
    audio.cue(kind);fx.burst(kind,p,radius);
  }
};

async function load(save,done){
  mode='loading';panel.hidden=false;$('#actions').replaceChildren();
  $('h1').textContent=regions[save.region].name;$('section p').textContent='Crossing the valley…';
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(layer){
    scene.remove(layer);
    const shared=new Set(Object.values(hd));
    layer.traverse(o=>{
      if(o.isSkinnedMesh){o.skeleton.dispose();o.material.dispose();}
      else if(o.isMesh&&!o.isSprite&&o.geometry.attributes.position.count>50)o.geometry.dispose();
      if(o.isSprite&&!shared.has(o.material)){o.material.map?.dispose();o.material.dispose();}
    });
  }
  vfx.reset();
  layer=group(scene);
  const world=buildVillage(layer,hd,save.region);
  if(!save.region)plant(world,hd);else bake(world.root);
  g=new Journey(save,world,events);
  audio.mute(save.muted);
  await weatherFX.region(g.r.id);
  ambient.color.setHex(g.r.sky);scene.fog.color.setHex(g.r.fog);
  scene.fog.density=[.034,.052,.033,.047,.031][save.region];
  gate=group(layer,0,g.r.level,g.r.arena+8);
  const veil=unlit(0x88dfff);
  for(let i=-6;i<=6;i++)box(gate,veil,i*.46,1.68,0,.053,3.36,.054);
  fx=effects(layer);
  actors=await Promise.all(g.enemies.map(e=>enemyModel(layer,hd,e,save.region)));
  until=0;clock=0;
  if(done!==title)persist(save);
  done();
  draw(0);
}


const canvas=renderer.domElement;
const down=(...codes)=>Number(codes.some(code=>keys.has(code)));
const binds={jump:'Space',dash:'ShiftLeft',ring:'KeyE',pause:'Escape',attack:'KeyJ',guard:'KeyK',art:'KeyQ',sneak:'KeyC',blade:'KeyF'};
function action(code){
  if(mode==='cinema'&&code==='Escape'){cut=0;return;}
  if(mode!=='playing'){
    if(mode==='panel'&&['Escape','Enter','Space'].includes(code)){
      const first=$('#actions button');
      if(code!=='Escape'||first?.textContent==='Resume')first?.click();
    }
    return;
  }
  audio.wake();
  if(code==='Escape')menu();
  else if(code==='KeyM')mapMenu();
  else g.action(code==='ShiftRight'?'ShiftLeft':code);
}
addEventListener('keydown',e=>{
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  if(e.repeat)return;
  if(mode==='playing')keys.add(e.code);
  if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;
  action(e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(mode==='playing')menu();});
for(const [id,code] of Object.entries(binds)){
  const btn=$('#'+id);
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(code);action(code);};
  btn.onlostpointercapture=()=>keys.delete(code);
}
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  if(mode==='playing')zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),2.35,7.5);
},{passive:false});
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};audio.wake();
};
$('#stick').onpointerdown=e=>{stickId=e.pointerId;$('#stick').setPointerCapture(stickId);move(e);};
function move(e){
  if(e.pointerId===stickId){
    const rect=$('#stick').getBoundingClientRect();
    const x=e.clientX-rect.left-53,y=e.clientY-rect.top-53,k=Math.max(34,Math.hypot(x,y));
    stickX=x/k;stickY=-y/k;$('#stick div').style.transform='translate('+stickX*34+'px,'+(-stickY*34)+'px)';
  }else if(e.pointerId===drag?.id){
    yaw+=(e.clientX-drag.x)*.005;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,-.11,.93);
    drag.x=e.clientX;drag.y=e.clientY;
  }
}
addEventListener('pointermove',move);
for(const event of ['pointerup','pointercancel'])addEventListener(event,e=>{
  if(e.pointerId===stickId){stickX=stickY=0;stickId=null;$('#stick div').style.transform='';}
  if(e.pointerId===drag?.id)drag=null;
});
const commands=[['WASD','Move'],['Drag','Look'],['Space','Jump'],['Shift','Dash'],['E','Use'],['F','Blade'],['J','Strike'],['K','Parry'],['Q','Art'],['C','Sneak'],['M','Map'],['Esc','Pause']];
for(const [key,label] of commands){
  const span=document.createElement('span'),kbd=document.createElement('kbd');
  kbd.textContent=key;span.append(kbd,label);$('footer').append(span);
}
function step(dt){
  yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*2.2;
  const ahead=forward(),right=V(-ahead.z,0,ahead.x);
  const input=ahead.multiplyScalar(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+stickY)
    .addScaledVector(right,down('KeyD')-down('KeyA')+stickX);
  if(keys.has('KeyJ')&&!g.player.attack)g.action('KeyJ');
  if(mode==='playing')g.step(dt,input);
}
const ctx=$('#map').getContext('2d');
function minimap(){
  const {p,world}=g;
  ctx.fillStyle='#07101eef';ctx.fillRect(0,0,300,300);
  ctx.save();ctx.translate(150,150);ctx.scale(7,7);ctx.rotate(yaw);ctx.translate(-p.x,-p.z);
  function dot(o,color,r){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(o.x,o.z,r,0,Math.PI*2);ctx.fill();
  }
  for(const f of world.floors){
    if(f.water)continue;
    ctx.fillStyle=f.y>p.y+.4?'#886b54':'#365069';
    ctx.fillRect(f.x-f.w/2,f.z-f.d/2,f.w,f.d);
    ctx.strokeStyle='#90a5b4';ctx.lineWidth=.12;ctx.strokeRect(f.x-f.w/2,f.z-f.d/2,f.w,f.d);
  }
  for(const r of world.rings){
    ctx.strokeStyle='#ffd386';ctx.lineWidth=.25;
    ctx.beginPath();ctx.moveTo(r.x,r.z);ctx.lineTo(r.to.x,r.to.z);ctx.stroke();dot(r,'#ffdc77',.65);
  }
  for(const n of world.notes)if(!g.save.notes.includes(n.id))dot(n,'#ffffff',.51);
  for(const b of world.bells)dot(b,b.lit?'#77e2d4':'#ffbb50',.84);
  for(const e of g.enemies)if(e.hp>0)dot(e,e.alert?'#ff4343':'#dc8181',e.boss?1.05:.56);
  if(g.cleared)dot(g.exit,'#ffce6d',.96);
  ctx.restore();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(150,137);ctx.lineTo(159,160);ctx.lineTo(150,156);ctx.lineTo(141,160);ctx.fill();
}
const slots=['Space','Shift','J','K','Q','C'].map(key=>{
  const cell=$('footer').children[commands.findIndex(c=>c[0]===key)];
  cell.classList.add('slot');return cell;
});
function health(selector,ratio){
  const fill=$(selector),chip=fill.previousElementSibling;
  if(fill.dataset.value===String(ratio))return;
  chip.style.transition=ratio<Number(fill.dataset.value)?'width .45s ease .22s':'none';
  chip.style.width=fill.style.width=100*ratio+'%';fill.dataset.value=ratio;
}
function hud(){
  const {p,world,player:h,save,r}=g;
  const b=g.target,a=g.nearby;
  const touch=matchMedia('(pointer:coarse)').matches;
  $('strong').textContent=r.name;
  health('#hp',h.hp/h.max);
  if(h.attack||h.guard||g.dash)g.combatUntil=g.clock+2;
  const battle=g.arena||g.clock<g.combatUntil||g.enemies.some(e=>e.alert&&e.hp>0);
  $('footer').classList.toggle('battle',!!battle);
  const ready=[1-g.dash/.255,1-g.cool/(save.cleared?.81:1.15),1-h.attack/(h.art?.66:.36),1-h.guardDelay/.84,Math.min(h.energy/50,h.attack?0:1),h.sneak?1:0];
  for(let j=0;j<slots.length;j++){
    const f=T.MathUtils.clamp(ready[j],0,1);
    slots[j].style.setProperty('--ready',100*f+'%');
    slots[j].classList.toggle('ready',f>=1);
  }
  $('#art').classList.toggle('ready',h.energy>=50&&!h.attack);
  const label=h.sheathed?'Draw':'Sheathe';
  if($('#blade').textContent!==label)$('#blade').textContent=label;
  $('#energy').style.width=h.energy+'%';
  $('#dashbar').style.width=100*(1-g.cool/(save.cleared?.81:1.15))+'%';
  const place = p.z <= r.arena+8 ? r.places.length-1 :
    g.index===0 ? (p.z>0?0:p.x<-10?1:p.x>10?3:2) :
    g.index===3 ? (p.z>7?0:p.z>0?1:p.z>-11?2:3) :
    (p.z>6?0:p.z>-6?1:2);
  $('#watch').textContent=r.places[place]+'  ·  '+Math.min(3,Math.max(0,save.cleared-1))+'/3 seals';
  $('.quest span').textContent=g.objective;
  document.querySelectorAll('#bells i').forEach((el,i)=>el.classList.toggle('lit',world.bells[i].lit));
  $('#notice').style.opacity=g.clock<until?1:0;
  $('#status').textContent=h.guard?'Parrying':h.hidden?'Hidden  ·  Recovering':h.sneak?'Sneaking':g.enemies.some(e=>e.alert&&e.hp>0)?'Detected':'';
  $('#boss').hidden=!g.arena;
  if(g.arena){
    $('#boss span').textContent=r.boss+'  ·  '+(g.boss.phase===1?'I':'II');
    health('#resolve',g.boss.hp/g.boss.max);
    $('#stun').style.width=(100*g.boss.stun/1.42)+'%';
  }
  const nearGap=!g.index&&Math.abs(Math.abs(p.x)-11)<3.8&&Math.abs(p.z+8)<2;
  const warning=g.enemies.find(e=>e.hp>0&&e.timer>0&&distance(e.target,p)<e.radius);
  const prompt=warning?(warning.timer<.37?'Parry now':'Incoming  ·  Leave the circle'):
    a?(touch?'Use  ·  ':'[ E ]  ')+a.text:
    g.arena?'':nearGap?'Jump or dash across the gap':
    g.clock<g.climbUntil?'Jump twice to climb':
    g.index===3&&p.y<0?'Mist Step  ·  Walking on water':'';
  $('#prompt').textContent=prompt;
  marker.hidden=!!(g.arena||!b||a?.item===b||g.grapple);
  if(!marker.hidden){
    const delta=V(b.x-p.x,0,b.z-p.z),ahead=forward();
    const projected=V(b.x,b.y+3.55,b.z).project(camera);
    const behind=delta.dot(ahead)<-1;
    const x=behind?(delta.dot(V(-ahead.z,0,ahead.x))>0?.91:-.91):T.MathUtils.clamp(projected.x,-.91,.91);
    marker.style.left=50+x*50+'%';
    marker.style.top=(zoom<3.6&&Math.abs(x)<.19?10:behind?48:T.MathUtils.clamp(50-projected.y*50,21,73))+'%';
    $('#marker span').textContent=Math.ceil(distance(b,p))+' m';
  }
  minimap();
}


function draw(dt){
  const {world,p,player:h}=g;
  clock+=dt;
  const intro=mode==='cinema';
  if(intro){
    // Finish the last pose while the simulation is paused for the camera.
    h.attack=Math.max(0,h.attack-dt);h.guard=Math.max(0,h.guard-dt);
  }
  if(intro&&g.index===4&&cutEnd===ending)weatherFX.dawn.value=1-cut/3;
  const ahead=forward(),target=p.clone().add(V(0,1.05+.52*T.MathUtils.smoothstep(zoom,2.35,5.1),0));
  const dist=zoom*Math.cos(pitch);
  camera.position.copy(target).addScaledVector(ahead,-dist);
  camera.position.y+=zoom*Math.sin(pitch);
  const crossing=!g.index?T.MathUtils.smoothstep(Math.abs(p.x),3,8)*(1-T.MathUtils.smoothstep(Math.abs(p.x),15,20)):0;
  camera.position.y+=crossing*1.85+(g.arena?1.95:g.index?1.08:0);
  vfx.update(dt,g,target,ahead);
  const boom=camera.position.clone().sub(target),length=boom.length();
  boom.normalize();
  let clear=length;
  for(const o of world.posts){
    const offset=V(o.x-p.x,0,o.z-p.z);
    const along=offset.dot(boom)/(boom.x**2+boom.z**2);
    if(along<.85||along>length+.4)continue;
    const lateral=Math.abs(offset.x*boom.z-offset.z*boom.x)/Math.hypot(boom.x,boom.z);
    if(lateral<o.r+.22)clear=Math.min(clear,Math.max(1.3,along-o.r-.27));
  }
  camera.position.copy(target).addScaledVector(boom,clear);
  if(intro){
    target.set(0,g.r.level+1,g.r.arena);
    camera.position.set(Math.sin(clock*.62)*5,g.r.level+4.5,g.r.arena+6.6);
  }
  camera.lookAt(target);camera.updateMatrixWorld();
  world.lamps.sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p));
  lights.forEach((l,i)=>{l.position.copy(world.lamps[i]);l.intensity=7+Math.sin(clock*5+i)*.32;});
  for(const b of world.bells){
    b.aura.visible=b.lit;
    if(b.lit){
      const age=g.clock-b.rang;b.moving.rotation.z=.42*Math.exp(-age*1.7)*Math.sin(age*6);
    }
  }
  for(const n of world.notes){
    n.object.visible=!g.save.notes.includes(n.id);
    n.object.rotation.y=clock*1.8;n.object.position.y=n.y+.97+.16*Math.sin(clock*3);
  }
  gate.visible=!g.ready;
  ren.root.position.copy(p);
  const delta=g.angle-ren.root.rotation.y;
  const response=h.attack?34:g.dash?27:19;
  ren.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(dt?1-Math.exp(-dt*response):1);
  if(h.attack&&!h.art){
    const drive=Math.sin(Math.PI*(1-h.attack/.36))**2;
    ren.root.position.addScaledVector(V(-Math.sin(g.angle),0,-Math.cos(g.angle)),drive*.19);
  }
  if(h.art&&h.attack){
    const t=1-h.attack/.66;
    ren.root.position.y+=.79*Math.sin(Math.PI*t);
    ren.root.position.addScaledVector(V(-Math.sin(g.angle),0,-Math.cos(g.angle)),.44*Math.sin(Math.PI*t)**2);
  }
  ren.shadow.visible=g.floor!=null&&!g.grapple;
  ren.animate(clock,dt,g.vel.length(),!g.ground||!!g.grapple,g.dash>0,{...h,floor:g.floor});

  sweep(ren.root,h);
  for(const drawEnemy of actors)drawEnemy(clock,dt,camera);
  damage=Math.max(0,damage-dt*2);$('#wound').style.opacity=damage;
  moon.intensity=2.32+weatherFX.dawn.value*1.1+(g.index===4&&clock%8<.13?3.8:0);
  fx.draw(dt);hud();weatherFX.draw(clock,dt);
}
function frame(now){
  requestAnimationFrame(frame);
  if(!g||mode==='loading')return;
  const dt=Math.min(.075,Math.max(0,(now-last)*.001));last=now;
  if(mode==='panel'||vfx.pause(dt))return;
  if(mode==='cinema'){
    cut-=dt;if(cut<=0){cutEnd();return;}
  }else{
    for(let left=dt;left>0&&mode==='playing';left-=1/90)step(Math.min(left,1/90));
    audio.tick(g.index,g.arena);
  }
  draw(dt);
}
await load(existing||fresh(),title);
requestAnimationFrame(frame);
