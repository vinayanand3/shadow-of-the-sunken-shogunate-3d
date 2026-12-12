import {deckAt,distance} from './campaign.js';

const roles={
  sentinel:[4,1.35,.88],scout:[2,2.8,.61],ronin:[4,2.15,.68],
  monk:[3,1.52,.94],archer:[2,1.45,1.2],tengu:[4,2.85,.71]
};
const patterns=[
  ['sweep','charge','sweep','pulse'],
  ['pulse','pulse','charge','quake'],
  ['charge','sweep','charge','storm'],
  ['storm','pulse','quake','storm'],
  ['charge','storm','sweep','quake','charge']
];
export function spawn(region,index,world,save){
  const list=[...region.patrols,['boss',0,region.arena]];
  return list.flatMap(([role,x,z],i)=>{
    const boss=role==='boss',id=index+'-'+i;
    if(boss?save.cleared>index:save.defeated.includes(id))return [];
    const [hp,speed,wind]=boss?[12+index*3,2.04+index*.22,.92]:roles[role];
    return [{id,x,z,y:deckAt(world.floors,x,z).y,home:{x,z},hp,max:hp,speed,wind,role,boss,
      cooldown:.65,alert:0,stun:0,flash:0,timer:0,turn:0,phase:1,facing:Math.PI,active:false}];
  });
}

export function hero(save){
  const max=8+Math.floor(save.notes.length/3);
  return {hp:max,max,energy:100,iframe:0,guard:0,guardDelay:0,attack:0,sheathed:false,art:false,combo:0,chain:0,sneak:false,heal:0};
}
const toward=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
export function hit(e,amount,game){
  if(e.hp<=0)return;
  e.hp=Math.max(0,e.hp-amount);
  e.flash=.16;
  if(!e.boss){e.stun=.24;e.timer=0;e.alert=5;}
  game.effect('hit',e);
  if(!e.hp)game.defeat(e);
}
export function strike(g,art=false){
  const {player:h,p,enemies,save}=g;
  if(h.attack>0||(art&&h.energy<50))return;
  h.sheathed=false;h.art=art;
  h.attack=art?.66:.36;
  h.combo=h.chain>0?(h.combo+1)%3:0;h.chain=.87;
  const targets=enemies.filter(e=>e.hp>0&&(!e.boss||e.active)&&Math.abs(p.y-e.y)<2.3)
    .sort((a,b)=>distance(p,a)-distance(p,b));
  const range=art?(save.cleared>=2?7:5):2.85;
  g.effect(art?'art':'slash',p,range);
  if(art){h.energy-=50;h.iframe=.71;}
  if(targets.length&&distance(p,targets[0])<range+1)g.face(toward(p,targets[0]));
  for(const e of targets){
    if(distance(e,p)>range)continue;
    const silent=h.sneak&&!e.alert&&!e.boss;
    hit(e,art?4:silent?6:h.combo===2?2:1,g);
    if(!art)h.energy=Math.min(100,h.energy+7);
    if(!art)break;
  }
}
export function parry(g){
  const h=g.player;
  if(h.guardDelay>0)return;
  h.sheathed=false;
  h.guard=g.save.assist?.64:.37;h.guardDelay=.84;
  g.effect('guard',g.p);
}
function windUp(e,g,d){
  const {index,p}=g;
  let kind=e.role==='archer'?'storm':e.role==='monk'?'pulse':e.role==='tengu'?'charge':'sweep';
  if(e.boss){
    const order=patterns[index];
    kind=order[e.turn%order.length];
    if(e.phase>1&&e.turn%3===2)kind=index===1?'pulse':'storm';
  }
  if(d>(kind==='storm'?12:kind==='charge'?8:kind==='pulse'?4.3:3.1))return;
  e.kind=kind;e.turn++;
  e.timer=e.duration=e.wind*(e.phase===2?.8:1)*(g.save.assist?1.25:1);
  const tracked=kind==='storm'||kind==='charge';
  e.target=tracked?{x:p.x,y:p.y,z:p.z}:{x:e.x,y:e.y,z:e.z};
  e.radius=({sweep:3.35,pulse:5,charge:2.4,storm:2.3,quake:6})[kind];
  e.facing=toward(e,p);
  g.effect('warn',e);
}
function resolve(e,g){
  const {player:h,p,save}=g;
  e.swipe=.36;e.cooldown=e.boss?(e.phase===2?.58:1):1.44;
  if(e.kind==='charge'){
    // Keep the marked impact point, stop the attacker short of its center.
    const gap=Math.min(distance(e,e.target),e.boss?1.55:1.07);
    const x=e.target.x+gap*Math.sin(e.facing),z=e.target.z+gap*Math.cos(e.facing);
    const floor=deckAt(g.world.floors,x,z);
    if(floor&&Math.abs(floor.y-e.y)<.8&&(!e.boss||distance({x,z},e.home)<7.8)){
      e.x=x;e.z=z;
    }
  }
  g.effect('impact',e.target,e.radius);
  if(h.iframe>0||distance(p,e.target)>e.radius||Math.abs(p.y-e.y)>1.1)return;
  if(h.guard>0){
    e.stun=1.42;h.energy=Math.min(100,h.energy+32);h.iframe=.42;
    g.effect('counter',p);hit(e,save.cleared>=4?4:2,g);
    return;
  }
  h.hp=Math.max(0,h.hp-(e.boss&&!save.assist?2:1));h.iframe=1.15;
  g.effect('hurt',p);
  if(h.hp===0)g.die();
}
export function fight(g,dt){
  const {p,player:h,world,enemies,save,clock}=g;
  for(const k of ['attack','chain','guard','guardDelay','iframe'])h[k]=Math.max(0,h[k]-dt);
  const light=world.lamps.some(l=>distance(l,p)<3.15&&Math.abs(l.y-p.y)<3.8);
  h.hidden=h.sneak&&!light&&!h.attack;
  let threatened=false;
  for(const e of enemies){
    if(e.hp<=0)continue;
    const d=distance(e,p);
    e.moving=false;e.swipe=Math.max(0,(e.swipe||0)-dt);
    e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);
    if(e.stun)continue;
    if(e.boss){
      if(!e.active)continue;
      if(e.hp<=e.max/2&&e.phase===1){e.phase=2;g.phase(e);}
      e.alert=10;
    }else{
      const sight=h.hidden?1.12:h.sneak?3.2:light?9:6;
      if(d<sight&&Math.abs(e.y-p.y)<1.35)e.alert=3.6;
      else e.alert=Math.max(0,e.alert-dt);
    }
    threatened ||= e.alert>0&&d<9;
    if(e.timer>0){
      e.timer=Math.max(0,e.timer-dt);
      if(!e.timer)resolve(e,g);
      if(h.hp<=0)return;
      continue;
    }
    e.cooldown=Math.max(0,e.cooldown-dt);
    if(e.alert&&!e.cooldown&&Math.abs(e.y-p.y)<1.7)windUp(e,g,d);
    if(e.timer)continue;
    const follow=e.alert>0&&distance(p,e.home)<(e.boss?12:8);
    const goal=follow?p:{x:e.home.x+1.5*Math.sin(clock*.72+e.max),z:e.home.z};
    if(follow&&d>.1)e.facing=toward(e,p);
    if(distance(e,goal)<(follow?1.55:.14))continue;
    e.facing=toward(e,goal);
    const speed=dt*(follow?e.speed:.92);
    const x=e.x-Math.sin(e.facing)*speed,z=e.z-Math.cos(e.facing)*speed;
    const f=deckAt(world.floors,x,z);
    if(f&&Math.abs(f.y-e.y)<.8){
      e.x=x;e.z=z;e.y=f.y;e.moving=true;
    }
  }
  h.energy=Math.min(100,h.energy+dt*(h.hidden?21:threatened?1.6:6));
  h.heal=h.hidden&&!threatened?h.heal+dt:0;
  if(h.heal>1.5){h.hp=Math.min(h.max,h.hp+1);h.heal=0;}
}
