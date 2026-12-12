import {bloom} from './bloom.js';
import * as T from './vendor/three.module.min.js';
import {V,rand,glowTexture} from './art.js';

const noise=`
float hash(vec2 p){return fract(sin(dot(p,vec2(41.23,289.3)))*43758.54);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return noise(p)*.54+noise(p*2.2)*.26+noise(p*5.1)*.13+noise(p*11.)*.07;}
`;
export function weather(scene,renderer,camera){
  const render=bloom(renderer);
  const time={value:0},farMap={value:null},tint={value:V(1,1,1)},dawn={value:0};
  const panoramas=new Map();
  const sky=new T.Mesh(new T.SphereGeometry(150,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{time,farMap,tint,dawn},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D farMap;uniform vec3 tint;uniform float dawn;uniform float time;
    ${noise}
    void main(){
      vec3 d=normalize(ray);float h=max(d.y,0.);
      vec2 p=d.xz/(h+.09)*vec2(1.,3.)+time*.006;
      float n=fbm(p*1.3);
      vec3 c=mix(vec3(.26,.44,.65),vec3(.014,.044,.118),smoothstep(-.07,.55,h));
      float r=distance(d,normalize(vec3(.34,.285,-1.)));
      c+=vec3(.52,.73,.95)*(.27*exp(-r*4.)+.37*exp(-r*14.));
      c=mix(c,vec3(.15,.25,.40)+.36*h,smoothstep(.43,.86,n)*.62);
      float maria=smoothstep(.34,.69,fbm(d.xy*36.)*.82+fbm(d.xy*130.)*.18);
      vec3 moon=mix(vec3(.93,.98,1.),vec3(.49,.63,.82),maria);
      c=mix(c,moon,1.-smoothstep(.077,.080,r));
      float u=atan(d.x,-d.z)*.63662+.39;
      vec4 m=texture2D(farMap,vec2(u,(d.y+.079)*3.48));
      if(d.y<.208)c=mix(c,m.rgb*1.12+vec3(.045,.09,.13),m.a);
      c=mix(c,vec3(.16,.32,.50),1.-smoothstep(-.06,.08,d.y));
      c=mix(c*tint,vec3(1.,.62,.39)+vec3(-.56,.04,.46)*smoothstep(.0,.64,h),dawn*.79);
      gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`
  }));
  sky.renderOrder=-5;scene.add(sky);
  const target=new T.WebGLRenderTarget(768,432),mirror=new T.PerspectiveCamera();
  const water=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShaderMaterial({
    uniforms:{time,reflection:{value:target.texture}},
    vertexShader:`varying vec4 clip;varying vec3 wp;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position=clip;}`,
    fragmentShader:`varying vec4 clip;varying vec3 wp;uniform sampler2D reflection;uniform float time;
    ${noise}
    void main(){
      vec2 p=wp.xz;float t=time*.6;
      float rip=noise(p*vec2(2.,16.)+t)+.6*noise(p*vec2(5.,37.)-t);
      vec2 uv=clip.xy/clip.w*.5+.5;uv.y=1.-uv.y;
      uv+=vec2((noise(p*6.+t)-.5)*.009,(rip-.8)*.073);
      vec3 c=texture2D(reflection,uv).rgb;
      float f=abs(normalize(cameraPosition-wp).y);
      c=c*vec3(.69,.81,.96)*(1.-.75*f)+vec3(.003,.019,.042)*rip;
      c+=vec3(.21,.46,.58)*smoothstep(1.31,1.59,rip);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }));
  water.rotation.x=-Math.PI/2;water.position.y=-.68;scene.add(water);
  const drops=new Float32Array(650*6),leaves=new Float32Array(170*3);
  for(let i=0;i<drops.length;i+=6){
    const x=rand()*32-16,y=rand()*15,z=rand()*32-16;
    drops.set([x,y,z,x+.035,y+.24,z],i);
  }
  for(let i=0;i<leaves.length;i+=3)leaves.set([rand()*32-16,rand()*10,rand()*32-16],i);
  function particles(data,object,material){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(data,3));
    const obj=new object(geo,material);obj.frustumCulled=false;scene.add(obj);return obj;
  }
  const rain=particles(drops,T.LineSegments,new T.LineBasicMaterial({color:0xbbdcff,transparent:true,opacity:.32,depthWrite:false}));
  const petals=particles(leaves,T.Points,new T.PointsMaterial({map:glowTexture(),depthWrite:false,color:0xffacb6,size:.055,transparent:true,opacity:.9}));
  async function region(id){
    if(!panoramas.has(id)){
      const tex=await new T.TextureLoader().loadAsync('./src/assets/hd/'+id+'_parallax_far.png');
      tex.wrapS=T.RepeatWrapping;panoramas.set(id,tex);
    }
    farMap.value=panoramas.get(id);
    tint.value.set(...({sv:[1,1,1],bm:[.72,1.22,.96],cl:[1.6,.76,.86],fc:[.32,.77,.82],sp:[1.45,.67,.62]})[id]);
    rain.material.opacity=({sv:.3,bm:.085,cl:.12,fc:0,sp:.53})[id];
    petals.material.color.setHex(({sv:0xffacb6,bm:0xbeffb1,cl:0xffaa40,fc:0x55ffff,sp:0xe4ecff})[id]);
    dawn.value=0;
  }
  function draw(t,dt){
    const base=Math.max(0,camera.position.y-5);
    time.value=t;
    for(let i=0;i<drops.length;i+=6){
      drops[i+1]=(drops[i+1]+15-14*dt)%15; drops[i+4]=drops[i+1]+.24;
      drops[i]=(drops[i]+48-2*dt)%32-16;drops[i+3]=drops[i]+.035;
    }
    for(let i=0;i<leaves.length;i+=3){
      leaves[i]=(leaves[i]+48+dt*(.63+Math.sin(i+t)))%32-16;
      leaves[i+1]=(leaves[i+1]+10-dt*.52)%10;
    }
    for(const obj of [rain,petals]){
      obj.geometry.attributes.position.needsUpdate=true;
      obj.position.set(camera.position.x,base,camera.position.z);
    }
    mirror.copy(camera);mirror.layers.disable(1);mirror.position.y=2*water.position.y-camera.position.y;
    const dir=camera.getWorldDirection(V());dir.y*=-1;mirror.lookAt(dir.add(mirror.position));
    water.visible=rain.visible=petals.visible=false;
    sky.position.copy(mirror.position);
    renderer.setRenderTarget(target);renderer.render(scene,mirror);
    water.visible=rain.visible=petals.visible=true;
    sky.position.copy(camera.position);
    render(scene,camera);
  };
  return {draw,region,dawn};
}
