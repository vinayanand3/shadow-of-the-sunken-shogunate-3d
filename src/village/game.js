import {loadHD} from './hd.js';
import * as T from './vendor/three.module.min.js';
import {V} from './art.js';
import {buildVillage} from './village.js';
import {weather} from './weather.js';
import {plant} from './trees.js';
import {createRen} from './ren.js';

const $=q=>document.querySelector(q);
const panel=$('#panel'),button=$('section button'),marker=$('#marker');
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
scene.add(new T.HemisphereLight(0xa4cbff,0x827391,1.37));
const moon=new T.DirectionalLight(0xa1caff,2.32);moon.position.set(5,9,-7);scene.add(moon);
const hd=await loadHD().catch(error=>{
  $('section p').textContent='Could not load the HD artwork. Reload to try again.';
  throw error;
});
const world=buildVillage(scene,hd);plant(world,hd);
const render=weather(scene,renderer,camera);
const lights=Array.from({length:5},()=>{
  const l=new T.PointLight(0xff8544,7,5.3,1.7);scene.add(l);return l;
});
const ren=await createRen(scene,hd).catch(error=>{
  $('section p').textContent='Could not load Ren. Reload to try again.';
  throw error;
});
const p=ren.root.position,checkpoint=V(),velocity=V(),keys=new Set();
let yaw=0,pitch=.105,vy=0,ground=true,cool=0,dash=0,clock=0,mode='playing',messageEnd=0;
let stickX=0,stickY=0,drag,stickId,audio;
const forward=()=>V(Math.sin(yaw),0,-Math.cos(yaw));
const dir=V(),dashDir=V();
function respawn(){
  p.copy(checkpoint);velocity.set(0,0,0);ground=true;vy=dash=cool=0;
  yaw=ren.root.rotation.y=0;pitch=.105;
}
function restart(){
  checkpoint.set(0,0,16);
  world.bells.forEach(b=>{b.aura.visible=b.lit=false;b.moving.rotation.z=0;});
  document.querySelectorAll('#bells i').forEach(el=>el.classList.remove('lit'));
  respawn();resume();
}
function resetInput(){
  keys.clear();stickX=stickY=0;drag=stickId=null;$('#stick div').style.transform='';
}
function menu(end=false){
  mode=end?'end':'pause';audio?.suspend();resetInput();panel.hidden=false;
  $('h1').textContent=end?'The village awakens':'Paused';
  $('section p').textContent=end?'All three bells echo across the water.':'Sunken Village  ·  Bellbridge';
  button.hidden=false;button.textContent=end?'Play again':'Resume';
}
function resume(){audio?.resume();mode='playing';panel.hidden=true;last=performance.now();}
button.onclick=()=>mode==='end'?restart():resume();
function notice(s){$('#notice').textContent=s;messageEnd=clock+2.25;}
function listen(){
  if(!audio&&window.AudioContext){
    audio=new AudioContext();
    const buffer=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const rain=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
    rain.buffer=buffer;rain.loop=true;filter.type='lowpass';filter.frequency.value=1450;
    volume.gain.value=.042;
    rain.connect(filter).connect(volume).connect(audio.destination);rain.start();
  }
  if(audio?.state==='suspended')audio.resume();
}
function chime(freq){
  if(!audio)return;
  [1,2.01,2.73,4.11,5.42].forEach((n,i)=>{
    const osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime;
    osc.frequency.value=n*freq;osc.connect(amp).connect(audio.destination);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.18/(1+i),t+.02);
    amp.gain.exponentialRampToValueAtTime(.0001,t+5-i*.7);osc.start(t);osc.stop(t+5);
  });
}
const distance=b=>Math.hypot(b.x-p.x,b.z-p.z);
function nearest(){return world.bells.filter(b=>!b.lit).sort((a,b)=>distance(a)-distance(b))[0];}
function action(code){
  if(mode==='playing')listen();
  if(code==='Escape'&&mode!=='end'){mode==='pause'?resume():menu();return;}
  if(mode!=='playing')return;
  if(code==='Space'&&ground){vy=7.5;ground=false;}
  if(code==='ShiftLeft'&&!cool){
    dash=.255;cool=1.15;
    dashDir.copy(dir.lengthSq()?dir:V(-Math.sin(ren.root.rotation.y),0,-Math.cos(ren.root.rotation.y))).normalize();vy=Math.max(vy,0);
  }
  if(code==='KeyE'){
    const b=nearest();if(!b||distance(b)>2.5||!ground)return;
    b.lit=b.aura.visible=true;b.rang=clock;
    const count=world.bells.filter(b=>b.lit).length;
    chime([164,196,246][count-1]);notice(b.label+'  ·  Bell restored');
    document.querySelectorAll('#bells i')[count-1].classList.add('lit');
    checkpoint.set(b.x,0,b.z+2);
  }
}
addEventListener('keydown',e=>{
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  keys.add(e.code);if(!e.repeat)action(e.code==='ShiftRight'?'ShiftLeft':e.code);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(mode==='playing')menu();});
for(const [id,code] of Object.entries({jump:'Space',dash:'ShiftLeft',ring:'KeyE',pause:'Escape'}))
  $('#'+id).onpointerdown=()=>action(code);
const canvas=renderer.domElement;
let zoom=5.1;
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  if(mode==='playing')zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),2.35,7.5);
},{passive:false});
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};listen();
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
const down=(...codes)=>Number(codes.some(code=>keys.has(code)));
const floorAt=(x,z)=>world.floors.find(f=>Math.abs(x-f.x)<=f.w/2&&Math.abs(z-f.z)<=f.d/2);
function step(dt){
  clock+=dt;
  yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*2.2;
  const ahead=forward(),right=V(-ahead.z,0,ahead.x);
  dir.copy(ahead).multiplyScalar(down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+stickY)
     .addScaledVector(right,down('KeyD')-down('KeyA')+stickX).clampLength(0,1);
  if(dash>0)velocity.copy(dashDir).multiplyScalar(16);
  else velocity.lerp(dir.clone().multiplyScalar(5.4),1-Math.exp(-dt*17));
  p.addScaledVector(velocity,dt);
  if(velocity.length()>.2){
    const angle=Math.atan2(-velocity.x,-velocity.z)-ren.root.rotation.y;
    ren.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*20));
  }
  for(const o of world.posts){
    const d=distance(o);
    if(d<o.r+.24&&d>0){p.x+=(p.x-o.x)*((o.r+.24)/d-1);p.z+=(p.z-o.z)*((o.r+.24)/d-1);}
  }
  // Keep feet inside the bridge rails until the player clears them.
  if(p.y<.86){
    if(p.z>-3&&p.z<13&&Math.abs(p.x)<2.6)p.x=T.MathUtils.clamp(p.x,-1.65,1.65);
    if(Math.abs(p.x)>5&&Math.abs(p.x)<17&&Math.abs(p.z+8)<2.3)p.z=T.MathUtils.clamp(p.z,-9.46,-6.54);
  }
  dash=Math.max(0,dash-dt);cool=Math.max(0,cool-dt);
  if(!dash)vy-=21*dt;
  p.y+=vy*dt;
  const floor=floorAt(p.x,p.z);
  ground=!!floor&&p.y<=0&&p.y>-.32&&vy<=0;
  if(ground){p.y=vy=0;if(floor.w>=8&&Math.abs(p.x-floor.x)<3&&Math.abs(p.z-floor.z)<3)checkpoint.set(floor.x,0,floor.z);}
  if(p.y<-.83){respawn();resetInput();notice('Returned to dry ground');}
  ren.shadow.visible=!!floor;
  ren.animate(clock,dt,velocity.length(),!ground,dash>0);
}
function updateView(){
  const ahead=forward(),target=p.clone().add(V(0,1.05+.52*T.MathUtils.smoothstep(zoom,2.35,5.1),0));
  const dist=zoom*Math.cos(pitch);
  camera.position.copy(target).addScaledVector(ahead,-dist);
  camera.position.y+=zoom*Math.sin(pitch);
  // Lift the view over the rails on the two broken crossings.
  const crossing=T.MathUtils.smoothstep(Math.abs(p.x),3,8)*(1-T.MathUtils.smoothstep(Math.abs(p.x),15,20));
  camera.position.y+=crossing*1.85;
  // Shorten the camera boom if a trunk or shrine pillar blocks Ren.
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
  camera.lookAt(target);camera.updateMatrixWorld();
  world.lamps.sort((a,b)=>a.distanceToSquared(p)-b.distanceToSquared(p));
  lights.forEach((l,i)=>{l.position.copy(world.lamps[i]);l.intensity=7+Math.sin(clock*5+i)*.32;});
  for(const b of world.bells)if(b.lit){
    const age=clock-b.rang;b.moving.rotation.z=.42*Math.exp(-age*1.7)*Math.sin(age*6);
  }
  $('#energy').style.width=(100*(1-cool/1.15))+'%';
  $('#notice').style.opacity=clock<messageEnd?1:0;
  const b=nearest();
  marker.hidden=!b;$('#prompt').textContent='';
  if(!b){if(clock-world.bells.reduce((n,b)=>Math.max(n,b.rang),0)>2.25)menu(true);return;}
  const v=V(b.x,3.95,b.z).project(camera),d=distance(b);
  const delta=V(b.x-p.x,0,b.z-p.z);
  const behind=delta.dot(ahead)<-1;
  const x=behind?(delta.dot(V(-ahead.z,0,ahead.x))>0?.91:-.91):T.MathUtils.clamp(v.x,-.91,.91);
  marker.style.left=(50+x*50)+'%';
  const aboveHead=zoom<3.6&&Math.abs(x)<.19;
  marker.style.top=(aboveHead?10:behind?48:T.MathUtils.clamp(50-v.y*50,20,73))+'%';
  $('#marker span').textContent=Math.ceil(d)+' m';
  if(ground&&Math.abs(Math.abs(p.x)-11)<3.8&&Math.abs(p.z+8)<2)
    $('#prompt').textContent='Jump or dash across the gap';
  if(d<2.5&&ground){marker.hidden=true;$('#prompt').textContent=matchMedia('(pointer:coarse)').matches?'Tap Ring':'[ E ]  Ring bell';}
}
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);if(mode!=='playing')return;
  const dt=Math.min(.07,(now-last)*.001);last=now;
  for(let left=dt;left>0;left-=1/90)step(Math.min(left,1/90));
  updateView();render(clock,dt);
}
restart();requestAnimationFrame(frame);
