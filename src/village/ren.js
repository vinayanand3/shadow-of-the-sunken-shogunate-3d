import {moonfall} from './moonfall.js';
import {clone} from './vendor/SkeletonUtils.js';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {group,mesh,glowTexture} from './art.js';

const tau=2*Math.PI;
const mix=T.MathUtils.lerp;
const clamp=T.MathUtils.clamp;

const files=new Map();
export async function createRen(scene,hd,foe=null,profile=foe?.profile||'ren'){
  const study=profile==='ren3';
  if(!files.has(profile)){
    const url=new URL('./'+profile+'.glb?v=silk1',import.meta.url);
    if(study)url.search='?v=study1';
    files.set(profile,new GLTFLoader().loadAsync(url.href));
  }
  const model=clone((await files.get(profile)).scene);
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
    m.name=source.name;
    if(!foe&&source.name==='Hair'){m.map=null;m.color.setHex(0x211b20);}
    if(!foe&&source.name==='Crimson'){m.color.setHex(0xab6872);m.emissive.setHex(0x300206);}
    if(['Blue steel','Antique gold'].includes(source.name)){
      m.specular.setHex(0x827572);m.shininess=38;
    }
    if(source.name==='Linen'){
      m.color.setHex(0x64779a);m.emissive.setHex(0x050917);
    }
    if(source.name==='Brass'||source.name==='Silver thread'){
      m.specular.setHex(0xffdf96);m.shininess=46;
      m.emissive.copy(source.color).multiplyScalar(.18);
    }
    if(source.name==='Night lacquer'){
      m.specular.setHex(0x7483a3);m.shininess=31;
    }
    if(source.name==='Hakama')m.color.setHex(0x758cba);
    const brocade=['Indigo','Linen','Silk'].includes(source.name);
    if(brocade)m.defines={...m.defines,BROCADE:1};
    m.side=T.DoubleSide;
    m.onBeforeCompile=shader=>{
      if(brocade){
        shader.vertexShader='varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\ncloth=position;');
        shader.fragmentShader='varying vec3 cloth;\n'+shader.fragmentShader;
      }
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        #ifdef BROCADE
          // Repeating scalloped embroidery in bind space follows the skin.
          vec2 p=vec2(cloth.x+.4*cloth.z,cloth.y)*18.;
          float aa=max(.016,fwidth(p.x)+fwidth(p.y));
          float stitch=0.;
          for(int i=0;i<2;i++){
            vec2 q=vec2(fract(p.x+.5*float(i))-.5,fract(p.y+.42*float(i)));
            float d=length(q);
            float ring=abs(fract(d*8.)-.5);
            stitch+=step(d,.52)*(1.-smoothstep(.05,.13+aa,ring));
          }
          outgoingLight*=.92+.46*stitch*(1.-smoothstep(.10,.33,aa));
          outgoingLight+=vec3(.006,.012,.022)*stitch*(1.-smoothstep(.10,.33,aa));
        #endif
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
  let curl=0;
  function fingers(s,L,amount){
    for(let j=0;j<5;j++){
      const key='Digit'+L+j;
      const thumb=j===4;
      pose(rig[key],0,0,s*(thumb?.08+.39*amount:.04+.033*j+.72*amount));
      pose(rig[key+'Tip'],0,0,s*(thumb?.11+.41*amount:.19+.035*j+1.21*amount));
    }
  }
  const costume=foe?null:await moonfall(scene,rig);
  const tails=(foe?[]:[0,1,2]).map(i=>{
    const geo=new T.PlaneGeometry(1,1,4,24);
    const cloth=i?new T.MeshPhongMaterial({color:0x302c40}):hd.scarf.clone();
    cloth.side=T.DoubleSide;
    if(!i){cloth.color.setHex(0xb67480);cloth.emissive.setHex(0x300206);}
    const m=mesh(i?rig.Head:rig.Spine,geo,cloth,0,i?.185:.455,i?.137:.1);
    m.frustumCulled=false;
    return geo;
  });
  const shadow=new T.Mesh(new T.PlaneGeometry(1.28,.95),new T.MeshBasicMaterial({
    map:glowTexture(),color:0x010310,transparent:true,depthWrite:false,opacity:.99
  }));
  shadow.rotation.x=-Math.PI/2;scene.add(shadow);

  // Smooth in local joint space. Keep the right hand's solved grip exact.
  const filters=Object.entries(rig).filter(([key])=>!key.startsWith('Digit')&&!['ArmR','ForearmR','HandR','Pelvis'].includes(key))
    .map(([key,b])=>({b,last:b.quaternion.clone(),rate:key.startsWith('Hem')?15:key==='Head'?21:37}));
  let brace=0,coil=0,stride=foe?Math.abs(foe.home.z*.33)%1:0,run=0,flight=0,lunge=0;
  let impact=0,wasAir=false,follow=0,pace=0;
  const spots=pairs.map(({foot})=>{
    const spot=shadow.clone();spot.material=shadow.material.clone();spot.scale.set(.39,.45,1);
    scene.add(spot);
    return {spot,foot};
  });
  const gait=profile==='guard'?.84:profile==='pilgrim'?.93:1;
  const phaseOffset=foe?foe.home.x*.73+foe.home.z:0;
  function animate(t,dt,speed,air,dash,combat={}){
    if(!dt){run=flight=pace=impact=brace=coil=lunge=follow=0;wasAir=air;}
    if(wasAir&&!air)impact=.105;
    wasAir=air;
    impact*=Math.exp(-dt*11);
    pace=T.MathUtils.damp(pace,dash?0:Math.min(speed/root.scale.y,5.4),19,dt);
    run=T.MathUtils.damp(run,Math.min(pace/2.08,1),20,dt);
    const sprint=T.MathUtils.smoothstep(pace,1.85,5.3);
    const stepLength=mix(1.28,2.72,sprint)*gait;
    const contact=mix(.49,.26,sprint);
    flight=T.MathUtils.damp(flight,Number(air),19,dt);
    lunge=T.MathUtils.damp(lunge,Number(dash),24,dt);
    stride=(stride+pace*dt/stepLength*(1-.82*flight))%1;
    const swing=Math.cos(tau*(stride+.12))*run*(.58+.42*sprint);
    const breath=Math.sin(t*2.42*gait+phaseOffset);
    const attack=combat.attack||0;
    const u=attack?1-attack/(combat.art?.66:.36):0;
    const force=Math.sin(Math.PI*u);
    const side=combat.combo===2?-1:1;
    const turn=side*Math.sin(u*tau);
    brace=T.MathUtils.damp(brace,combat.guard||combat.wind||combat.sneak?1:0,12,dt);
    coil=T.MathUtils.damp(coil,force,23,dt);
    const settle=(1-run)*(.008*breath+.009*Math.sin(t*1.32));
    const height=mix(.901+.004*breath,.892-.041*sprint-(.014+.017*sprint)*Math.cos(2*tau*(stride-contact/2)),run)
      -.118*lunge-.074*brace-.065*coil-impact;
    rig.Pelvis.position.set(.017*(1-run)+.028*swing+settle+.034*turn,height,-.043*coil);
    const twist=.145*swing-(.145+.065*brace)*(1-run)+.12*turn;
    pose(rig.Pelvis,0,twist,.018*swing);
    const lean=.122+(.09+.19*sprint)*run+.42*lunge+.07*brace-.016*breath+impact*1.24;
    follow=T.MathUtils.damp(follow,turn,9,dt);
    pose(rig.Lumbar,-lean*.32,.21*turn-.3*twist,-settle*2);
    const back=lean*.68;
    pose(rig.Spine,-back+.009*breath,-2.1*twist,-.045*swing);
    pose(rig.Head,lean*.84,.95*twist+.048*Math.sin(t*1.42)-.47*turn,.026*swing-.07*turn);
    pose(rig.Ponytail,-.026*Math.sin(t*3.3)+.046*swing-.07*run-.084*lunge+impact*.68,
      .032*Math.cos(t*2.3)+.126*follow,-.05*follow);

    for(const {s,thigh,calf,foot,arm,fore,hand} of pairs){
      // During contact the ankle moves backwards at ground speed. During
      // recovery the heel lifts before the foot swings past the other leg.
      const phase=(stride+(s===1?.5:0))%1;
      const u=clamp((phase-contact)/(1-contact),0,1);
      const lift=Math.sin(Math.PI*u);
      const span=stepLength*contact;
      const forward=phase<contact?span*.5-stepLength*phase:-span*.5*Math.cos(u*Math.PI)-.093*(1+sprint)*Math.sin(tau*u);
      const reach=mix(s*(.123+.063*brace+.097*coil)-.043*coil,forward,run);
      const rise=height-.08-run*lift*lift*(.14+.22*sprint+.14*Math.cos(Math.PI*u));
      const hem=rig[s<0?'HemL':'HemR'];
      pose(hem,-.043-.19*run-.23*lunge-.13*flight+.42*reach+.07*Math.sin(t*3+phaseOffset+s)+.14*s*follow,
        -.21*turn,s*(.016+.048*run+.047*coil));
      const length=clamp(Math.hypot(reach,rise),.16,.8649);
      const bend=Math.acos(clamp((length*length-.445**2-.42**2)/(2*.445*.42),-1,1));
      const hip=Math.atan2(reach,rise)+Math.atan2(.42*Math.sin(bend),.445+.42*Math.cos(bend));
      const liftOff=combat.art?force:0;
      const a=mix(hip,s===1?1.31:.12,Math.max(liftOff,flight));
      const k=mix(bend,s===1?1.36:1.08,Math.max(liftOff,flight));
      if(study)pose(hem,.54*a-.13+.04*follow,-.21*turn,s*(.04+.065*run));
      pose(thigh,a,0,s*mix(.099+.054*brace+.067*coil,.035,run));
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
      const wind=combat.wind?combat.wind:0;
      pose(rig.Spine,-back-.23*cut,side*(wind*.51+.51*Math.cos(u*Math.PI)*Number(attack>0)));
      for(const {s,arm,fore} of pairs){
        pose(arm,combat.wind ? .42+wind*1.18 : .64+cut*.9,side*(attack*4-.8),s*.32);
        pose(fore,combat.guard?1.4:.72);
      }
    }
    if(costume){
      pose(rig.Spine,-back-.16*force-.19*(combat.sneak?brace:0),-2.1*twist+.55*turn,-.045*swing+.12*turn);
      if(attack||combat.guard){
        pose(rig.ArmL,combat.guard?.58:-.22-.5*force,0,-.48-.42*force);
        pose(rig.ForearmL,combat.guard?1.03:.87);
      }

    }
    for(const {b,last,rate} of filters){
      if(dt>0)b.quaternion.copy(last.slerp(b.quaternion,1-Math.exp(-rate*dt)));
      else last.copy(b.quaternion);
    }
    costume?.(dt,combat,run,swing,flight);
    if(combat.sheet){
      for(const [bone,rotation] of rest)bone.quaternion.copy(rotation);
      rig.Pelvis.position.set(0,.945,0);
      for(const {arm,hand,thigh,foot,s} of pairs){
        pose(arm,0,0,s*.41);
        if(study)pose(hand,0,-s*.76,0);
        pose(thigh,0,0,s*.086);
        pose(foot,0,s*.18,s*.086);
      }
    }
    if(study){
      curl=T.MathUtils.damp(curl,combat.sheathed?0:1,18,dt);
      fingers(1,'R',curl);
      fingers(-1,'L',curl*(1-.62*run));
    }
    tails.forEach((geo,i)=>{
      const pos=geo.attributes.position;
      for(let k=0;k<=24;k++){
        const u=k/24,wave=u*7-t*5+i*.81;
        for(let side=0;side<5;side++){
          const w=(side/4-.5)*(i?.033:.122)*(1-.23*u);
          const length=(i===1?.37:i===2?.28:.58)-[0,.05,.028,.072,.019][side]*u**8;
          if(study){
            const wind=run+.09*Math.sin(wave);
            pos.setXYZ(k*5+side,(i===1?-1:1)*u*(i?.056:.22)+w+u*.21*wind,
              -u*length*(.82-.58*run)+.021*u*Math.sin(wave),
              u*(.12+.54*run)+(i?.065:.115)*Math.sin(u*2.6)+w*.36);
            continue;
          }
          pos.setXYZ(k*5+side,u*(-length+.068*Math.cos(wave)+.28*follow),
            u*(.061*Math.sin(wave)-(i===1?.066:i===2?.174:.23)+run*.08)-lean*u*.45+w,
            u*((i?.24:.39)+run*.43+.15*lunge)+w*.35);
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals();
    });
    shadow.position.set(root.position.x,(combat.floor??0)+.035,root.position.z);
    for(const {spot,foot} of spots){
      spot.visible=shadow.visible;
      if(!spot.visible)continue;
      foot.getWorldPosition(spot.position);
      spot.material.opacity=clamp(1.23-3.3*(spot.position.y-shadow.position.y),0,1);
      spot.position.y=shadow.position.y+.002;
    }
  }
  animate(0,0,0,false,false);
  return {root,animate,shadow,rig,hideFeet(){for(const {spot} of spots)spot.visible=false;}};
}
