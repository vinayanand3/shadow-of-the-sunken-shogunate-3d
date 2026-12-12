import * as T from './vendor/three.module.min.js';
import {loadHD} from './hd.js?v=silk1';
import {createRen} from './ren.js?v=study1';
import {dress} from './study-materials.js?v=study1';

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
  const hd=await loadHD();
  const stages=[new T.Group(),new T.Group()];
  scene.add(...stages);
  const models=await Promise.all(stages.map((stage,i)=>createRen(stage,hd,null,i?'ren3':'ren')));
  dress(models[1].root);
  const labels=document.querySelector('#labels');
  let version=location.hash==='#compare'?2:1;
  document.querySelector('#status').hidden=true;
  let angle=.15,mode=0,spin=false,zoom=1,drag=null;
  const size=()=>{
    renderer.setSize(innerWidth,innerHeight);
    const aspect=innerWidth/innerHeight;
    const compare=version===2;
    const frame=innerWidth<=880?1.54:1.29;
    const halfWidth=(compare?1.72:.82)/Math.min(zoom,2.25);
    camera.top=Math.max(frame/zoom,halfWidth/aspect);
    const distance=compare?Math.min(.95,Math.max(.38,camera.top*aspect*.5)):0;
    stages.forEach((stage,i)=>{
      stage.visible=compare||version===i;
      stage.position.x=i?-distance:distance;
      labels.children[i].style.left=(50-stage.position.x*50/(camera.top*aspect))+'%';
    });
    labels.hidden=!compare;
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
  select('versions',version);
  buttons('versions',i=>{version=i;size();});
  buttons('poses',i=>{
    mode=i;
    if(i===4){angle=0;spin=false;zoom=1;select('views',0);size();}
  });
  buttons('views',i=>{
    spin=i===4;
    if(!spin)angle=[0,Math.PI,.18,-Math.PI/2][i];
    zoom=i===2?2.65:1;size();
  });
  if(version===2)document.querySelector('#poses button:last-child').click();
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
  for(const ren of models)for(let i=0;i<36;i++)ren.animate(0,1/60,0,false,false,{sheathed:true});
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
    if(spin)angle+=dt*.55;
    for(const ren of models){
      ren.root.rotation.y=angle;
      ren.animate(time,dt,mode===3?4:0,false,false,{sheathed:mode===0||mode===4,guard:mode===2,sheet:mode===4});
    }
    const y=.91+.67*T.MathUtils.smoothstep(zoom,1,2.7);
    camera.position.set(0,y+(mode===4?0:.28),-5);camera.lookAt(0,y,0);

    renderer.render(scene,camera);
  });
}
show().catch(error=>{
  console.error(error);
  document.querySelector('#status').hidden=false;
  document.querySelector('#status').textContent='Could not display Ren. Reload to try again.';
});
