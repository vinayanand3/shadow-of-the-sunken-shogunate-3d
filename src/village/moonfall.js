import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {V,group} from './art.js';

const up=V(0,1,0),Q=()=>new T.Quaternion();
const smooth=T.MathUtils.smoothstep;
const socket=V(-.144,.211,-.196),stowed=Q().setFromUnitVectors(up,V(-.309,-.53,.79).normalize());

// Solve in Spine space. Keep the palm on the prop even as the torso twists.
function reach(rig,target,axis,key='R',weight=1){
  const sign=key==='R'?1:-1;
  const a=rig['Arm'+key],b=rig['Forearm'+key],c=rig['Hand'+key];
  const upper=b.position.length(),lower=c.position.length()+.083;
  const line=target.clone().sub(a.position);
  const d=T.MathUtils.clamp(line.length(),.09,upper+lower-.001);
  line.normalize();
  const pole=V(.83*sign,-.85,.6);
  pole.addScaledVector(line,-line.dot(pole)).normalize();
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  const elbow=line.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
  const fore=line.clone().multiplyScalar(d).sub(elbow).normalize();
  // Avoid a roll discontinuity as the upper arm passes through vertical.
  const normal=V().crossVectors(line,pole).normalize().multiplyScalar(sign);
  function rotation(y,z){
    const x=V().crossVectors(y,z).normalize();
    return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)));
  }
  const upperQ=rotation(elbow.normalize(),normal),foreQ=rotation(fore,normal);
  const handQ=rotation(fore,axis);
  const rest=weight<1?[a,b,c].map(o=>o.quaternion.clone()):null;
  a.quaternion.copy(upperQ);
  b.quaternion.copy(upperQ).invert().multiply(foreQ);
  c.quaternion.copy(foreQ).invert().multiply(handQ);
  if(rest)[a,b,c].forEach((o,i)=>o.quaternion.slerp(rest[i],1-weight));
  return a.position.clone().addScaledVector(line,d).add(V(-sign*.016,0,0).applyQuaternion(handQ));
}

export function ribbon(scene,enemy=false){
  const n=12,history=[],geo=new T.BufferGeometry(),faces=[];
  const vertices=new T.BufferAttribute(new Float32Array(n*6),3);
  const colors=new T.BufferAttribute(new Float32Array(n*6),3);
  for(let i=0;i<n-1;i++){
    const k=2*i;
    faces.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  geo.setAttribute('position',vertices);geo.setAttribute('color',colors);geo.setIndex(faces);
  const strip=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
  strip.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=vColor.r;
      float age=vColor.g;
      vec3 fire=mix(vec3(1.,${enemy?'0.075,0.007':'0.41,0.035'}),vec3(1.,.95,.76),smoothstep(.8,.96,edge));
      outgoingLight=age*(fire*(.09+edge*edge)+vec3(1.,.64,.2)*exp(-abs(edge-.91)*15.));
      #include <opaque_fragment>
    `);
  };
  strip.material.customProgramCacheKey=()=>enemy?'ember':'amber';
  strip.layers.set(1);
  strip.frustumCulled=false;scene.add(strip);
  return (sword,active,dt,art)=>{
    for(const h of history)h.age+=dt;
    if(!dt)history.length=0;
    if(active){
      const tip=sword.localToWorld(V(-.093,1.17,0));
      if(history.length&&tip.distanceTo(history[0].tip)>3.2)history.length=0;
      history.unshift({tip,base:sword.localToWorld(V(-.008,.36,0)),age:0});
    }
    while(history.length>n||history.at(-1)?.age>.143)history.pop();
    strip.visible=history.length>1;
    if(!strip.visible)return;
    history.forEach(({base,tip,age},i)=>{
      const k=i*2,f=(1-age/.143)**2;
      vertices.setXYZ(k,base.x,base.y,base.z);vertices.setXYZ(k+1,tip.x,tip.y,tip.z);
      colors.setXYZ(k,0,f,0);
      colors.setXYZ(k+1,1,f*(art?1.6:1),0);
    });
    geo.setDrawRange(0,6*(history.length-1));
    vertices.needsUpdate=colors.needsUpdate=true;
  };
}

export async function moonfall(scene,rig){
  const {scene:asset}=await new GLTFLoader().loadAsync(new URL('./moonfall.glb',import.meta.url).href);
  const sheath=asset.getObjectByName('Nightfall'),blade=asset.getObjectByName('Moonlight');
  const sword=group(rig.Spine),trail=ribbon(scene);
  sword.add(asset.getObjectByName('Moonfall'),blade);
  rig.Pelvis.add(sheath);sheath.position.copy(socket);sheath.quaternion.copy(stowed);
  const shine=[];
  for(const item of [sheath,sword])item.traverse(m=>{
    if(!m.isMesh)return;
    const {name}=m.material;
    const color=m.material.color.clone();
    if(name==='Gilt')color.setHex(0xad7f45);
    if(name==='Silk'||name==='Braid')color.setHex(0x862733);
    m.material=new T.MeshPhongMaterial({color,side:T.DoubleSide,emissive:color,
      emissiveIntensity:name==='Gilt'?.47:.12,specular:0x776a65,shininess:52});
    if(name==='Moon'||name==='Light')shine.push([m.material,name==='Light'?1.15:.53]);
  });
  let draw=1,blocking=0,support=1;
  return (dt,h,run,swing,air)=>{
    const attack=h.attack>0,art=h.art&&attack;
    const u=attack?1-h.attack/(art?.66:.36):0;
    const returning=art&&u>.5;
    const swingTime=smooth(art?(returning?(u-.5)*2:u*2):u,.055,.8);
    const weight=smooth(u,0,.16)*(1-smooth(u,art?.88:.73,1));
    const speed=attack||h.guard?18:2.1;
    draw=T.MathUtils.clamp(draw+(h.sheathed?-1:1)*dt*speed,0,1);
    blocking=T.MathUtils.damp(blocking,h.guard?1:0,29,dt);
    const wanted=attack||h.guard?1:1-Math.max(run,air);
    support=dt?T.MathUtils.damp(support,wanted,attack||h.guard?47:15,dt):wanted;
    const both=smooth(draw,.67,1)*smooth(support,.04,.95);
    const hand=V(.366+.052*run,-.082+.047*swing,-.269+.27*run);
    const dir=V(.86,-.39+.21*air,.06+.88*run);
    hand.lerp(V(.078,.134+.017*swing,-.409),both);
    dir.lerp(V(.77,.5,-.42),both);
    if(attack){
      const sign=art?(returning?-1:1):h.combo===2?1:-1;
      const arc=(swingTime-.5)*(art?4.8:3.55)*sign;
      const tilt=art?(returning?-.54:.31):[.52,-.24,-.44][h.combo];
      const x=Math.sin(arc)*Math.cos(tilt),y=Math.sin(arc)*Math.sin(tilt),z=-Math.cos(arc);
      hand.lerp(V(.034+.247*x,.265+.346*y,-.498+.145*(1+z)),weight);
      dir.lerp(V(x,y,z),weight);
    }
    hand.lerp(V(.024,.337,-.437),blocking);
    dir.lerp(V(-.81,.58,-.16),blocking).normalize();
    const move=smooth(draw,.28,1);
    const home=rig.Spine.worldToLocal(rig.Pelvis.localToWorld(socket.clone()));
    const carry=rig.Spine.getWorldQuaternion(Q()).invert().multiply(rig.Pelvis.getWorldQuaternion(Q())).multiply(stowed);
    const start=home.clone().addScaledVector(up.clone().applyQuaternion(carry),-.26*smooth(draw,0,.4));
    const target=start.lerp(hand,move);
    target.y+=.12*Math.sin(move*Math.PI);
    target.z-=.2*Math.sin(move*Math.PI);
    sword.quaternion.copy(carry).slerp(Q().setFromUnitVectors(up,dir),move);
    const axis=up.clone().applyQuaternion(sword.quaternion);
    const grip=smooth(draw,0,.21);
    target.lerp(V(.312,-.192,-.105),1-grip);
    // Limit the common hilt pose to the intersection of both reach spheres.
    // The grip offsets are local to the Moonfall mesh, in metres.
    const upper=.045,lower=-.108,span=upper-lower;
    if(both>0){
      const desired=target.clone();
      for(let i=0;i<3;i++){
        for(const [arm,offset] of [[rig.ArmR,0],[rig.ArmL,span]]){
          const center=arm.position.clone().addScaledVector(axis,offset);
          desired.sub(center).clampLength(0,.6).add(center);
        }
      }
      target.lerp(desired,both);
    }
    // Release the right wrist with the fingers. The stowed prop's axis
    // would otherwise turn the resting palm away from the thigh.
    const palm=grip>0?reach(rig,target,axis,'R',grip):target;
    sword.position.copy(home).lerp(palm.addScaledVector(axis,-upper),grip);
    if(both>0){
      const contact=sword.position.clone().addScaledVector(axis,lower);
      // Correct the offset from the hand bone to the curled fingers.
      const saved=[rig.ArmL,rig.ForearmL,rig.HandL].map(o=>o.quaternion.clone());
      const actual=reach(rig,contact,axis,'L');
      [rig.ArmL,rig.ForearmL,rig.HandL].forEach((o,i)=>o.quaternion.copy(saved[i]));
      reach(rig,contact.clone().multiplyScalar(2).sub(actual),axis,'L',both);
    }
    blade.visible=draw>.035;
    blade.scale.y=smooth(draw,0,.56);
    blade.position.y=.176*(1-blade.scale.y);
    for(const [mat,base] of shine)mat.emissiveIntensity=base+weight*2.18+blocking*.58;
    trail(sword,attack&&u>.07&&u<.79&&draw>.6,dt,art);
  };
}
