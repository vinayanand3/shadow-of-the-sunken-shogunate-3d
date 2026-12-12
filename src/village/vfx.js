import * as T from './vendor/three.module.min.js';
import {clone} from './vendor/SkeletonUtils.js';
import {V,group,glowTexture} from './art.js';

const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false};
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const fractures=`
varying vec2 uv0;
uniform float age;
uniform vec3 heat;
vec2 cell(vec2 p){
  return .16+.68*fract(sin(vec2(dot(p,vec2(43.3,17.7)),dot(p,vec2(31.7,67.9))))*4823.);
}
void main(){
  float r=length(uv0);
  if(r>1.)discard;
  vec2 p=uv0*5.6+.064*sin(uv0.yx*39.)+.017*sin(uv0*137.);
  vec2 f=fract(p);
  float a=10.,b=10.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 o=vec2(float(i),float(j));
    vec2 v=o+cell(floor(p)+o)-f;
    float d=dot(v,v);
    b=min(b,max(a,d));a=min(a,d);
  }
  float gap=b-a;
  float fade=(1.-smoothstep(.63,1.,r))*(1.-smoothstep(.24,1.,age))*
    (1.-smoothstep(age*3.5,age*3.5+.12,r));
  vec3 fire=heat*(.8*exp(-gap*11.)+.18*exp(-gap*3.))+vec3(1.,.69,.34)*exp(-gap*64.);
  gl_FragColor=vec4(fire,fade);
}`;
// Bake clipped decal triangles only on nearby deck surfaces.
function scar(parent){
  const geo=new T.BufferGeometry(),uniforms={age:{value:1},heat:{value:new T.Color()}};
  const mat=new T.ShaderMaterial({...additive,uniforms,side:T.DoubleSide,fragmentShader:fractures,
    vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'});
  const mark=new T.Mesh(geo,mat);
  parent.add(mark);mark.visible=false;mark.frustumCulled=false;
  const pos=new T.BufferAttribute(new Float32Array(6*64*3),3);
  const uv=new T.BufferAttribute(new Float32Array(6*64*2),2);
  geo.setAttribute('position',pos);geo.setAttribute('uv',uv);
  return {
    show(p,r,floors,hero){
      let n=0;
      for(const f of floors){
        if(f.water||Math.abs(f.y-p.y)>1.75||n+6>pos.count)continue;
        const l=Math.max(f.x-f.w/2,p.x-r),h=Math.min(f.x+f.w/2,p.x+r);
        const b=Math.max(f.z-f.d/2,p.z-r),t=Math.min(f.z+f.d/2,p.z+r);
        if(l>=h||b>=t)continue;
        for(const [x,z] of [[l,b],[l,t],[h,t],[l,b],[h,t],[h,b]]){
          pos.setXYZ(n,x,(f.y||0)+.077,z);uv.setXY(n++,(x-p.x)/r,(z-p.z)/r);
        }
      }
      uniforms.heat.value.setHex(hero?0xffbf46:0xff430d);
      pos.needsUpdate=uv.needsUpdate=true;geo.setDrawRange(0,n);
      uniforms.age.value=0;mark.visible=true;
    },
    tick(dt){if(mark.visible)mark.visible=(uniforms.age.value+=dt*1.14)<1;}
  };
}

function echo(parent,ren){
  const copy=clone(ren.root),pairs=[];
  const mat=new T.MeshBasicMaterial({...additive,color:0x68e8ff});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying float rim;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz))),2.);
    `);
    shader.fragmentShader='varying float rim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.48+1.55*rim;
      #include <opaque_fragment>
    `);
  };
  copy.traverse(o=>{
    if(o.isBone)pairs.push([o,ren.rig[o.name]]);
    if(o.isSkinnedMesh)o.material=mat;
    else if(o.isMesh)o.visible=false;
  });
  parent.add(copy);copy.visible=false;
  const streaks=group(parent);
  for(let j=0;j<3;j++){
    const s=new T.Mesh(new T.CylinderGeometry(.003,.022,1,6),mat);
    s.position.set((j-1)*.19,0,.16*j);streaks.add(s);
  }
  let life=0;
  return {
    take(){
      for(const [a,b] of pairs){a.position.copy(b.position);a.quaternion.copy(b.quaternion);}
      copy.position.copy(ren.root.position);copy.quaternion.copy(ren.root.quaternion);
      life=.23;
    },
    tick(dt){
      life=Math.max(0,life-dt);copy.visible=streaks.visible=life>0;
      if(!life)return;
      mat.opacity=life*.76;
      const delta=ren.root.position.clone().sub(copy.position);
      streaks.position.copy(copy.position).addScaledVector(delta,.5);streaks.position.y+=.82;
      streaks.scale.y=Math.min(3.8,delta.length());
      streaks.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
    }
  };
}

export function spectacle(scene,ren,camera){
  const root=group(scene),sparks=[],flares=[],glow=glowTexture();
  const scars=[scar(root),scar(root),scar(root)],ghosts=Array.from({length:4},()=>echo(root,ren));
  const geo=new T.OctahedronGeometry(1);
  for(let i=0;i<96;i++){
    const m=new T.Mesh(geo,new T.MeshBasicMaterial(additive));
    m.visible=false;root.add(m);sparks.push({m,v:V(),age:0});
  }
  for(let i=0;i<8;i++){
    const m=new T.Sprite(new T.SpriteMaterial({...additive,map:glow}));
    root.add(m);m.visible=false;flares.push(m);
  }
  let next=0,flash=0,slot=0,echoTime=0,ghost=0,shake=0,wide=0,lines=0,stop=0;
  const contacts=[];
  const flashLight=new T.PointLight(0xffab4b,0,5.2,1.7);
  scene.add(flashLight);
  let embers=null,focus=0;
  const speed=document.querySelector('#speed');
  camera.layers.enable(1);root.traverse(o=>o.layers.set(1));
  function burst(p,color,count){
    const m=flares[flash++%flares.length];
    m.visible=true;m.material.color.setHex(color);m.material.opacity=1;
    m.position.set(p.x,p.y+.99,p.z);m.scale.setScalar(count*.135);
    m.material.color.multiplyScalar(2.4);
    flashLight.color.setHex(color);flashLight.intensity=10;
    flashLight.position.copy(m.position);
    flashLight.position.lerp(camera.position,.07);
    for(let j=0;j<count;j++){
      const s=sparks[next++%sparks.length],a=Math.random()*6.283,r=1+Math.random()*5;
      s.v.set(Math.cos(a)*r,Math.random()*7-1.3,Math.sin(a)*r);
      s.m.position.copy(m.position);s.m.material.color.setHex(j%4?color:0xfffbdc).multiplyScalar(3.2);
      s.m.visible=true;s.age=.21+Math.random()*.31;
    }
  }
  return {
    reset(){
      embers=null;contacts.length=0;focus=flashLight.intensity=0;
      stop=shake=wide=lines=echoTime=0;
      for(const m of flares)m.visible=false;
      for(const s of sparks)s.m.visible=false;
      for(const fx of [...ghosts,...scars])fx.tick(1);
    },
    pause(dt){if(!stop)return false;stop=Math.max(0,stop-dt);return true;},
    event(kind,p,r,g){
      const h=g.player;
      const art=kind==='art',hero=art&&p===g.p,slam=kind==='impact'&&r>=4;
      if(kind==='hit'&&h.attack>0&&!h.guard){
        // Preserve the combat simulation, time the visual accent to contact.
        contacts.push({point:V(p.x,p.y+(p.boss?.28:0),p.z),delay:h.art?.14:.127,heavy:h.combo===2||h.art});
        return;
      }
      if(slam||art)scars[slot++%3].show(p,r,g.world.floors,hero);
      if(kind==='hit'||kind==='counter'||kind==='vanish'||art||slam){
        burst(p,slam||art&&!hero?0xff5b1e:0xffbf46,kind==='hit'?14:30);
        shake=Math.max(shake,kind==='hit'?.045:.105);
      }
      if(kind==='vanish'&&p.boss)embers={p:V(p.x,p.y-.56,p.z),time:.79};
      if(kind==='dash'){echoTime=.23;ghost=0;}
      if(motion.matches)return;
      if(kind==='dash'||kind==='counter'||hero)lines=1;
      if(kind==='counter')stop=.044;
    },
    update(dt,g,target,ahead){
      flashLight.intensity*=Math.exp(-dt*16);
      for(let i=contacts.length-1;i>=0;i--){
        const hit=contacts[i];
        if((hit.delay-=dt)>0)continue;
        contacts.splice(i,1);
        burst(hit.point,0xffad36,hit.heavy?40:23);
        if(!motion.matches){
          stop=hit.heavy?.052:.025;
          shake=hit.heavy?.155:.084;
          if(hit.heavy)lines=.79;
        }
      }
      if(embers&&(embers.time-=dt)<=0){
        burst(embers.p,0xff7624,42);
        embers=null;
      }
      const h=g.player,b=g.boss;
      const pull=b?.timer>0&&['pulse','storm','quake'].includes(b.kind)?1:0;
      wide=T.MathUtils.damp(wide,pull,6,dt);
      const art=h.art&&h.attack?Math.sin(Math.PI*h.attack/.66):0;
      const dash=Math.sin(Math.PI*g.dash/.255);
      const cam=motion.matches?0:1;
      const close=g.arena&&g.p.distanceTo(V(b.x,b.y,b.z))<4.2;
      focus=T.MathUtils.damp(focus,close?1:0,5,dt);
      const accent=h.attack&&!h.art?Math.sin(h.attack/.36*Math.PI):0;
      const side=V(-ahead.z,0,ahead.x);
      camera.position.addScaledVector(side,cam*(focus*1.75+accent*.4));
      camera.position.y-=cam*(focus*.79+accent*.24);
      camera.position.addScaledVector(ahead,cam*(focus*.42+accent*.32));
      if(close)target.lerp(V(b.x,b.y+1.13,b.z),.28*focus*cam);
      camera.fov=T.MathUtils.damp(camera.fov,56+cam*(dash*10+wide*6-art*7),16,dt);
      camera.updateProjectionMatrix();
      camera.position.addScaledVector(ahead,cam*(art*1.15-wide*1.5));
      camera.position.addScaledVector(V(-ahead.z,0,ahead.x),cam*(art*1.2+dash*.54));
      camera.position.y+=cam*(wide*1.25-art*.48);
      target.y+=art*.3;
      shake*=Math.exp(-dt*17);
      camera.position.x+=cam*shake*Math.sin(g.clock*146);
      camera.position.y+=cam*shake*Math.cos(g.clock*99);
      speed.style.opacity=.62*lines;lines=Math.max(0,lines-4*dt);
      if(echoTime>0){
        echoTime-=dt;
        if(ghost<4&&echoTime<=.23-.057*ghost)ghosts[ghost++].take();
      }
      for(const fx of [...ghosts,...scars])fx.tick(dt);
      for(const m of flares)if(m.visible)m.visible=(m.material.opacity-=dt*5)>0;
      for(const {m,v,age} of sparks)if(m.visible){
        m.position.addScaledVector(v,dt);v.y-=14*dt;
        m.scale.set(.016,.016,.029*v.length());m.lookAt(m.position.clone().add(v));
        m.visible=(m.material.opacity-=dt/age)>0;
      }
    }
  };
}
