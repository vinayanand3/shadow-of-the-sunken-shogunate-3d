import * as T from './vendor/three.module.min.js';
import {loadHD} from './hd.js?v=silk1';
import {createRen} from './ren.js?v=silk1';

async function show(){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  const canvas=renderer.domElement;
  document.body.append(canvas);
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  scene.add(new T.HemisphereLight(0xfff6eb,0xc4b9af,1.42));
  function light(color,intensity,x,y,z){
    const lamp=new T.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z);scene.add(lamp);
  }
  light(0xffe7cf,2.25,-3,4,-4);
  light(0xffd295,3,2,3,3);
  light(0xbddaff,.85,3,1,-2);
  const ren=await createRen(scene,await loadHD());
  document.querySelector('#status').remove();
  let angle=.25,mode=0,spin=false,zoom=1,drag=null;
  const size=()=>{
    renderer.setSize(innerWidth,innerHeight);
    const aspect=innerWidth/innerHeight;
    camera.top=Math.max(1.19,aspect<.8?1.48:.75/aspect)/zoom;
    camera.bottom=-camera.top;
    camera.right=camera.top*aspect;camera.left=-camera.right;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize',size);size();
  function select(id,i){
    [...document.getElementById(id).children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  }
  function buttons(id,fn){
    [...document.getElementById(id).children].forEach((b,i)=>b.onclick=()=>{select(id,i);fn(i);});
  }
  buttons('poses',i=>mode=i);
  buttons('views',i=>{
    spin=i===3;
    if(!spin)angle=[.25,Math.PI,.18][i];
    zoom=i===2?2.65:1;size();
  });
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);drag=e.clientX;spin=false;select('views',-1);
  };
  canvas.onpointermove=e=>{
    if(drag===null)return;
    angle+=(e.clientX-drag)*.012;drag=e.clientX;
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.82,3.5);size();};
  let last=performance.now(),time=0;
  for(let i=0;i<36;i++)ren.animate(0,1/60,0,false,false,{sheathed:true});
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
    if(spin)angle+=dt*.55;
    ren.root.rotation.y=angle;
    const y=.91+.67*T.MathUtils.smoothstep(zoom,1,2.7);
    camera.position.set(0,y+.42,-5);camera.lookAt(0,y,0);
    ren.animate(time,dt,mode===3?4:0,false,false,{sheathed:mode===0,guard:mode===2});
    renderer.render(scene,camera);
  });
}
show().catch(error=>{
  console.error(error);
  document.querySelector('#status').textContent='Could not display Ren. Reload to try again.';
});
