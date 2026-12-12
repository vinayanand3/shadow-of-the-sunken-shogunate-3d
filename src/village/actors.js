import {ribbon} from './moonfall.js';
import * as T from './vendor/three.module.min.js';
import {group,box,cyl,oval,mesh,limb,unlit,V} from './art.js';
import {createRen} from './ren.js';
const gold=0xe7b967,iron=0x20273d;
// Distinct silhouettes echo the bridge, temple, wings, loom and sun crest.
function guardian(layer,rig,index){
  const relic=group(rig.HandR,-.016,.083,0);
  const ember=unlit(0xff632a),trail=ribbon(layer,true);
  ember.color.multiplyScalar(2.4);
  cyl(relic,iron,0,.36,0,.032,.025,1.16);
  for(const y of [-.19,.124,.65,.93])cyl(relic,gold,0,y,0,.046,.046,.052);
  if(index===0){
    for(let j=0;j<6;j++)cyl(relic,j%2?iron:0x534256,0,.68+j*.076,0,.137,.142,.08,8);
    for(let j=0;j<4;j++)cyl(relic,gold,0,.65+j*.16,0,.149,.149,.023,12);
    cyl(relic,iron,0,1.156,0,.103,.143,.05,12);
    cyl(relic,ember,0,1.184,0,.061,.073,.012,12);
    for(let j=0;j<8;j++){
      const a=(j+.5)*Math.PI/4;
      const inset=box(relic,j%2?gold:ember,.134*Math.sin(a),.89,.134*Math.cos(a),.023,.43,.012);
      inset.rotation.y=a;
    }
  }else if(index===1||index===3){
    for(let i=0;i<3;i++){
      const halo=mesh(relic,new T.TorusGeometry(.176,.015,6,28),i?gold:ember,0,.974,0);
      halo.rotation.y=i*1.047;
    }
    oval(relic,ember,0,.974,0,.076,.092,.076);
    if(index===3)for(let j=-1;j<=1;j++)limb(relic,gold,V(0,.75,0),V(j*.21,1.29,0),.053,.002);
  }else{
    const n=index===2?5:1;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*.14;
      limb(relic,0x92a2bc,V(0,.46,0),V(x,1.2-.56*Math.abs(x),0),index===2?.071:.095,.002);
      limb(relic,ember,V(.063,.48,0),V(x,1.2-.56*Math.abs(x),0),.019,.003);
    }
    box(relic,gold,0,.45,0,.38,.05,.1);
  }
  return (e,dt)=>{
    const u=e.timer?1-e.timer/e.duration:e.swipe?1-e.swipe/.36:0;
    const eased=u*u*(3-2*u);
    const swing=e.timer?eased:e.swipe?1-eased:0;
    const a=[.5,1.2,.25,1.43,.83][index];
    rig.ArmR.rotation.set(Math.PI+.37+swing*1.65,-a*swing,.34+Math.sin(u*Math.PI)*.35,'ZXY');
    rig.ForearmR.rotation.x=.83-.49*swing;
    relic.rotation.set(1.53,.2,1.07-.55*swing,'XZY');
    trail(relic,!!e.swipe&&e.hp>0,dt,false);
  };
}
export async function enemyModel(layer,hd,e,index){
  const style=e.boss?['warden','abbot','matron','weaver','lord'][index]:e.role;
  const heavy=['warden','sentinel','lord'].includes(style);
  const kasa=['monk','abbot','archer','weaver','ronin'].includes(style);
  const profile=heavy?'guard':kasa?'pilgrim':'scout';
  const model=await createRen(layer,hd,{...e,profile}),{rig,root}=model;
  const colors={scout:0x283450,sentinel:0x434f65,monk:0xb46e28,archer:0x377173,ronin:0x944729,tengu:0x82264f,
    warden:0x365475,abbot:0xe1a237,matron:0xe93c65,weaver:0x41dbca,lord:0xb0152b};
  const dye=colors[style],scale=e.boss?[1.43,1.31,1.18,1.4,1.49][index]:1.06;
  root.scale.setScalar(scale);
  const mats=[];
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const m=o.material;
    if(m.map===hd.linen.map||m.map===hd.pants.map||m.map===hd.scarf.map){
      m.color.setHex(dye).multiplyScalar(2.1);m.emissive.setHex(0);
    }
    if(m.name==='Silk'||m.name==='Kumihimo')m.color.setHex(dye);
    if(m.name==='Night lacquer')m.color.setHex(dye).multiplyScalar(.48);
    mats.push([m,m.emissive.clone()]);
  });
  const relic=e.boss?guardian(layer,rig,index):null;
  let fall=0,recoil=0,stagger=0;
  root.position.set(e.x,e.y,e.z);root.rotation.y=e.facing;
  const last=V(e.x,e.y,e.z);
  const head=rig.Head,body=rig.Spine;
  if(kasa){
    const rim=style==='weaver'?0x376b70:0x936039;
    const straw=new T.LatheGeometry([[.003,.382],[.052,.364],[.176,.29],[.276,.231],[.338,.211],[.353,.22]].map(a=>new T.Vector2(...a)),42);
    const strawMat=new T.MeshPhongMaterial({color:rim,side:T.DoubleSide,shininess:11,specular:0x41372a});
    mesh(head,straw,strawMat,0,0,0);
    mesh(head,new T.TorusGeometry(.35,.007,4,44),gold,0,.217,0).rotation.x=Math.PI/2;
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      limb(head,0x513128,V(.025*Math.cos(a),.377,.025*Math.sin(a)),V(.318*Math.cos(a),.219,.318*Math.sin(a)),.004,.003);
    }
  }
  if(heavy){
    for(const sign of [-1,1]){
      const eye=oval(head,unlit(e.boss?0xffca76:0xff8678),sign*.036,.14,-.116,.014,.003,.004);
      eye.rotation.z=sign*.18;
    }
    mesh(body,new T.TorusGeometry(.056,.008,6,32),gold,0,.29,-.174);
  }
  if(style==='tengu'||style==='matron')for(const s of [-1,1])for(let i=0;i<6;i++)
    limb(body,i%2?iron:dye,V(s*.18,.26,.12),V(s*(.91-.079*i),.78-.162*i,.33),.101,.003);
  if(style==='weaver'||style==='abbot')for(let j=0;j<9;j++){
    oval(body,unlit(dye),.48*Math.sin(j*.699),.52+.48*Math.cos(j*.699),.22,.044,.044,.044);
  }
  const warn=mesh(layer,new T.RingGeometry(.91,1,56),new T.MeshBasicMaterial({
    color:0xffb633,transparent:true,opacity:.93,side:T.DoubleSide,depthWrite:false}),0,0,0);
  warn.rotation.x=-Math.PI/2;
  const bar=group(layer);
  box(bar,unlit(0x1b1020),0,0,0,1.25,.09,.006);
  const life=box(bar,unlit(0xff5f49),0,0,.01,1.2,.055,.009);
  const signal=box(bar,unlit(0xffd163),0,.26,0,.18,.18,.018);signal.rotation.z=.785;
  return (clock,dt,camera)=>{
    if(!e.hp)fall=Math.min(1,fall+dt/(e.boss?1.15:.48));
    root.visible=model.shadow.visible=fall<1;

    warn.visible=e.timer>0&&e.hp>0;

    bar.visible=!e.boss&&e.hp>0&&(e.alert>0||e.hp<e.max);
    if(!root.visible){model.hideFeet();relic?.(e,dt);return;}
    const speed=dt?Math.min(5,last.distanceTo(V(e.x,e.y,e.z))/dt):0;
    last.set(e.x,e.y,e.z);
    if(!dt||last.distanceTo(root.position)>6)root.position.copy(last);
    else root.position.lerp(last,1-Math.exp(-dt*(speed>3?19:28)));
    const delta=e.facing-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*15));
    model.animate(clock,dt,speed,false,false,{floor:e.y,wind:e.timer>0?1-e.timer/e.duration:0,attack:e.swipe});
    const impact=Math.max(0,1-Math.abs(e.flash-.062)*12);
    recoil=T.MathUtils.damp(recoil,fall?0:impact,24,dt);
    body.rotation.x+=recoil*.24;
    body.rotation.z+=recoil*(e.turn%2?.09:-.09);
    rig.Head.rotation.x+=recoil*.13;
    stagger=T.MathUtils.damp(stagger,e.stun?1:0,14,dt);
    body.rotation.x-=stagger*.55;
    if(fall){
      root.rotation.x=-1.48*T.MathUtils.smoothstep(fall,0,.75);
      root.position.y+=.22*Math.sin(fall*Math.PI)-.35*T.MathUtils.smoothstep(fall,.67,1);
      root.scale.setScalar(scale*(1-T.MathUtils.smoothstep(fall,.74,1)));

    }
    relic?.(e,dt);
    for(const [mat,c] of mats){
      mat.emissive.copy(c).addScalar(.12*recoil);
      mat.emissive.r+=fall*fall;
    }
    bar.position.set(e.x,e.y+scale*2.15,e.z);bar.quaternion.copy(camera.quaternion);
    life.scale.x=1.2*e.hp/e.max;life.position.x=(life.scale.x-1.2)*.5;
    signal.visible=warn.visible;
    if(warn.visible){
      warn.position.set(e.target.x,e.target.y+.067,e.target.z);
      warn.scale.setScalar(e.radius);
      warn.material.color.setHex(e.timer<.37?0xff4531:0xffbd32);
    }
  };
}

export function effects(layer){
  const pool=Array.from({length:18},()=>{
    const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false});
    const ring=mesh(layer,new T.RingGeometry(.88,1,46),mat,0,0,0);ring.layers.set(1);ring.visible=false;
    return {ring,life:0};
  });
  let id=0;
  const colors={slash:0xb9eeff,guard:0xffdf85,art:0x5bceff,counter:0xfff8ba,hit:0xffb452,impact:0xff624d,hurt:0xc41525,vanish:0xb092ff,dash:0x5aaaff};
  return {
    burst(kind,p,radius){
      if(!colors[kind]||kind==='slash')return;
      const slot=pool[id++%pool.length],{ring}=slot;
      slot.life=slot.duration=kind==='art'?.49:.27;slot.radius=radius||1.28;
      ring.material.color.setHex(colors[kind]);
      ring.position.set(p.x,p.y+(kind==='impact'?.09:.91),p.z);
      ring.rotation.set(-Math.PI/2+(kind==='slash'?.31:kind==='guard'?1.1:0),0,0);
      ring.visible=true;
    },
    draw(dt){
      for(const slot of pool)if(slot.life>0){
        slot.life=Math.max(0,slot.life-dt);
        const u=slot.life/slot.duration;
        slot.ring.scale.setScalar(slot.radius*(1-.74*u));
        slot.ring.material.opacity=u;slot.ring.visible=u>0;
      }
    }
  };
}
