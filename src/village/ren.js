import {moonfall} from './moonfall.js';
import {clone} from './vendor/SkeletonUtils.js';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {group,mesh,glowTexture} from './art.js';

const tau=2*Math.PI;
const mix=T.MathUtils.lerp;
const clamp=T.MathUtils.clamp;

let rigFile;
export async function createRen(scene,hd,foe=null){
  rigFile??=new GLTFLoader().loadAsync(new URL('./ren.glb?v=4e6b16f',import.meta.url).href);
  const model=clone((await rigFile).scene);
  const root=group(scene);
  root.add(model);
  const surfaces={Linen:hd.linen,Hakama:hd.pants,Leather:hd.leather,Sash:hd.sash,
    Hair:hd.hair,Crimson:hd.scarf,Binding:hd.robe};
  const rig={};
  model.traverse(obj=>{
    if(obj.isBone)rig[obj.name]=obj;
    if(!obj.isSkinnedMesh)return;
    obj.frustumCulled=false;
    const source=obj.material;
    const m=surfaces[source.name]?.clone()||new T.MeshPhongMaterial({color:source.color,shininess:14,specular:0x171725});
    if(source.name==='Linen')m.color.setHex(0xe2e0ff);
    if(source.name==='Hakama')m.color.setHex(0xbebed4);
    m.side=T.DoubleSide;
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=vec3(.13,.23,.4)*edge*smoothstep(-.45,.8,normal.y+.65*normal.x);
        #include <opaque_fragment>
      `);
    };
    obj.material=m;
  });

  // Preserve the imported bind rotations, including Blender's downward arm
  // and leg axes. All joint angles below are offsets from the rest pose.
  const rest=new Map(Object.values(rig).map(b=>[b,b.quaternion.clone()]));
  const euler=new T.Euler(),q=new T.Quaternion();
  function pose(b,x,y=0,z=0){
    b.quaternion.copy(rest.get(b)).premultiply(q.setFromEuler(euler.set(x,y,z,'ZXY')));
  }
  const pairs=['L','R'].map((key,i)=>({
    s:i?1:-1,thigh:rig['Thigh'+key],calf:rig['Calf'+key],foot:rig['Foot'+key],
    arm:rig['Arm'+key],fore:rig['Forearm'+key],hand:rig['Hand'+key]
  }));
  const costume=foe?null:await moonfall(scene,rig);
  const tails=(foe?[]:[0,1]).map(()=>{
    const geo=new T.PlaneGeometry(1,1,1,24);
    const m=mesh(rig.Spine,geo,hd.scarf,0,.455,.1);
    m.frustumCulled=false;
    return geo;
  });
  const shadow=new T.Mesh(new T.PlaneGeometry(1.28,.95),new T.MeshBasicMaterial({
    map:glowTexture(),color:0x010310,transparent:true,depthWrite:false,opacity:.99
  }));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);

  let brace=0,coil=0,stride=0,run=0,flight=0,lunge=0;
  function animate(t,dt,speed,air,dash,combat={}){
    run=T.MathUtils.damp(run,Math.min(speed/4.6,1),18,dt);
    flight=T.MathUtils.damp(flight,Number(air),19,dt);
    lunge=T.MathUtils.damp(lunge,Number(dash),24,dt);
    stride=(stride+Math.min(speed,5.4)*dt/2.72)%1;
    const swing=Math.cos(tau*(stride+.09))*run;
    const breath=Math.sin(t*2.6+(foe?foe.home.x*.73+foe.home.z:0));
    const attack=combat.attack||0;
    const u=attack?1-attack/(combat.art?.66:.36):0;
    const force=Math.sin(Math.PI*u);
    const side=combat.combo===2?-1:1;
    const turn=side*Math.sin(u*tau);
    brace=T.MathUtils.damp(brace,combat.guard||combat.wind||combat.sneak?1:0,12,dt);
    coil=T.MathUtils.damp(coil,force,23,dt);
    const settle=(1-run)*(.008*breath+.009*Math.sin(t*1.32));
    const height=mix(.892+.003*breath,.856-.034*Math.cos(2*tau*(stride-.13)),run)-.136*lunge-.068*brace-.072*coil;
    rig.Pelvis.position.set(.017*(1-run)+.028*swing+settle+.034*turn,height,-.043*coil);
    const twist=.145*swing-(.145+.065*brace)*(1-run)+.12*turn;
    pose(rig.Pelvis,0,twist,.018*swing);
    const lean=.119+.28*run+.46*lunge+.06*brace-.015*breath;
    pose(rig.Spine,-lean+.009*breath,-2.1*twist,-.045*swing);
    pose(rig.Head,lean*.84,.95*twist+.048*Math.sin(t*1.42)-.47*turn,.026*swing-.07*turn);
    pose(rig.Ponytail,.1*Math.sin(t*3.3)+.18*swing+.25*run,.18*Math.cos(t*2.3));

    for(const {s,thigh,calf,foot,arm,fore,hand} of pairs){
      // During contact the ankle moves backwards at ground speed. During
      // recovery the heel lifts before the foot swings past the other leg.
      const phase=(stride+(s===1?.5:0))%1;
      const u=clamp((phase-.26)/.74,0,1);
      const lift=Math.sin(Math.PI*u);
      const forward=phase<.26?.354-2.72*phase:-.353+.707*(1-Math.cos(u*Math.PI))*.5-.19*Math.sin(tau*u);
      const reach=mix(s*(.123+.063*brace+.097*coil)-.043*coil,forward,run);
      const rise=height-.08-run*lift*lift*(.36+.16*Math.cos(Math.PI*u));
      const length=clamp(Math.hypot(reach,rise),.16,.8649);
      const bend=Math.acos(clamp((length*length-.445**2-.42**2)/(2*.445*.42),-1,1));
      const hip=Math.atan2(reach,rise)+Math.atan2(.42*Math.sin(bend),.445+.42*Math.cos(bend));
      const liftOff=combat.art?force:0;
      const a=mix(hip,s===1?1.31:.12,Math.max(liftOff,flight));
      const k=mix(bend,s===1?1.36:1.08,Math.max(liftOff,flight));
      pose(thigh,a,0,s*mix(.126+.054*brace+.067*coil,.035,run));
      pose(calf,-k);
      pose(foot,k-a-.67*lift*run-.34*flight,s*.12*(1-run),s*.067*(1-run));
      const pump=-s*swing;
      pose(arm,mix(-.24-.29*s+run*(-.11+.29*s)+pump*.89,-.78,lunge),
        s*.12,s*(.23+.08*run+.67*flight));
      pose(fore,.79-.13*s+.034*breath+run*(.59+.18*pump+.13*s)-.45*lunge-.26*flight);
      pose(hand,-.19+.1*pump,0,.11*s);
    }
    if(foe&&(attack||combat.wind)){
      const cut=Math.sin(Math.min(1,attack/.36)*Math.PI);
      const side=combat.combo===1?-1:1;
      pose(rig.Spine,-lean-.23*cut,side*(attack*3-.59)*1.4);
      for(const {s,arm,fore} of pairs){
        pose(arm,combat.wind?1.8:combat.guard?1.06:.64+cut*.9,side*(attack*4-.8),s*.32);
        pose(fore,combat.guard?1.4:.72);
      }
    }
    if(costume){

      pose(rig.Spine,-lean-.16*force-.19*(combat.sneak?brace:0),-2.1*twist+.55*turn,-.045*swing+.12*turn);
      if(attack||combat.guard){
        pose(rig.ArmL,combat.guard?.58:-.22-.5*force,0,-.48-.42*force);
        pose(rig.ForearmL,combat.guard?1.03:.87);
      }
      costume(dt,combat,run,swing,flight);
    }
    tails.forEach((geo,i)=>{
      const pos=geo.attributes.position;
      for(let k=0;k<=24;k++){
        const u=k/24,wave=u*7-t*5+i*.81;
        for(let side=0;side<2;side++){
          const w=(side-.5)*(.105-.059*u);
          pos.setXYZ(k*2+side,-u*(.74-i*.24)+u*.089*Math.cos(wave),
            u*(.095*Math.sin(wave)-.29+run*.08-i*.17)-lean*u*.55+w,
            u*(.4+run*.55)+w*.35);
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    });
    shadow.position.set(root.position.x,(combat.floor??0)+.035,root.position.z);
  }
  animate(0,0,0,false,false);
  return {root,animate,shadow,rig};
}
