import * as T from './vendor/three.module.min.js';
import {group,box,cyl,oval,mesh,limb,unlit,V} from './art.js';
import {createRen} from './ren.js';
const gold=0xe7b967,iron=0x20273d;
export async function enemyModel(layer,hd,e,index){
  const model=await createRen(layer,hd,e),{rig,root}=model;
  const style=e.boss?['warden','abbot','matron','weaver','lord'][index]:e.role;
  const colors={scout:0x283450,sentinel:0x434f65,monk:0xb46e28,archer:0x377173,ronin:0x944729,tengu:0x82264f,
    warden:0x365475,abbot:0xe1a237,matron:0xe93c65,weaver:0x41dbca,lord:0xb0152b};
  const dye=colors[style],scale=e.boss?[1.43,1.31,1.18,1.4,1.49][index]:1.06;
  root.scale.setScalar(scale);
  const mats=[];
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const m=o.material;
    if(m.map===hd.linen.map||m.map===hd.pants.map||m.map===hd.scarf.map){
      m.map=null;m.color.setHex(dye);m.emissive.setHex(0);
    }
    mats.push([m,m.emissive.clone()]);
  });
  const head=rig.Head,body=rig.Spine;
  const kasa=['monk','abbot','archer','weaver','ronin'].includes(style);
  if(kasa){
    cyl(head,style==='weaver'?0x376b70:0x846242,0,.272,0,.046,.347,.18,24);
    cyl(head,gold,0,.185,0,.35,.35,.015,24);
  }else{
    oval(head,iron,0,.195,.01,.166,.126,.164);
    cyl(head,iron,0,.15,.024,.145,.19,.075);
    if(style!=='scout')for(const s of [-1,1])
      limb(head,gold,V(0,.192,-.168),V(s*.19,.41,-.152),.04,.004);
  }
  box(head,unlit(e.boss?0xffcc55:0xff5353),0,.136,-.128,.132,.018,.021);
  if(e.boss||style==='sentinel'){
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const plate=box(body,i===1?dye:iron,s*(.228+i*.014),.416-i*.055,0,.205,.064,.279);
      plate.rotation.z=-s*.27;
    }
    for(let i=0;i<4;i++)box(body,iron,0,.153+i*.058,-.116,.339,.051,.075);
    box(body,gold,0,.279,-.17,.093,.093,.02).rotation.z=.785;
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
    root.visible=model.shadow.visible=e.hp>0;
    warn.visible=e.timer>0&&e.hp>0;
    bar.visible=e.hp>0&&(e.alert>0||e.hp<e.max);
    if(!root.visible)return;
    root.position.set(e.x,e.y,e.z);root.rotation.y=e.facing;
    model.animate(clock,dt,e.moving?2.6:0,false,false,{floor:e.y,wind:e.timer>0,attack:e.swipe});
    if(e.stun)body.rotation.x=-.89;
    for(const [mat,c] of mats)mat.emissive.copy(c).addScalar(e.flash*2.6);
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
    const ring=mesh(layer,new T.RingGeometry(.88,1,46),mat,0,0,0);ring.visible=false;
    return {ring,life:0};
  });
  let id=0;
  const colors={slash:0xb9eeff,guard:0xffdf85,art:0x5bceff,counter:0xfff8ba,hit:0xffb452,impact:0xff624d,hurt:0xc41525,vanish:0xb092ff,dash:0x5aaaff};
  return {
    burst(kind,p,radius){
      if(!colors[kind])return;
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
