// Run with node tools/campaign-check.mjs. This drives real movement, interaction,
// enemy and save code. Only the texture resources and UI callbacks are stubbed.
import assert from 'node:assert/strict';
import {fresh,regions,readSave,deckAt,distance} from '../src/village/campaign.js';
import {Journey} from '../src/village/journey.js';
import {buildVillage} from '../src/village/village.js';
import * as T from '../src/village/vendor/three.module.min.js';
const context={fillRect(){},createRadialGradient(){return {addColorStop(){}}}};
globalThis.document={createElement(){return {getContext:()=>context}}};
const mat=new T.MeshPhongMaterial({map:new T.Texture({width:200,height:300})});
const hd=new Proxy({},{get:()=>mat});
const routes=[
  [[0,-8,'bell'],[3,-7,'note'],[9,-8],[14,-8,'dash'],[21,-8,'bell'],[23,-6,'note'],[13,-8],[8,-8,'dash'],[-9,-8],[-14,-8,'dash'],[-21,-8,'bell'],[-23,-8,'note'],[-13,-8],[-8,-8,'dash'],[-2.3,-8],[-2.3,-12],[0,-19],[0,-24]],
  [[0,5.3],[0,3.4,'up'],[-5,3.5,'bell'],[-5.86,3.5],[-5.86,-6.7],[-6,-9,'up'],[-7,-10,'note'],[5,-8.4,'bell'],[5.9,-8.4],[5.9,-18.7],[5.9,-22,'up'],[6,-22,'note'],[1,-20.4,'bell'],[.1,-20.4],[.1,-32]],
  [[3,14,'note'],[0,5,'link'],[11,2.6,'bell'],[11.9,2.6],[11.9,-8,'link'],[2,-12,'note'],[-3,-11.7],[-8,-11.7,'dash'],[-10,-11.7,'bell'],[-12,-18,'note'],[-10,-20,'link'],[0,-23,'bell'],[.92,-23],[.92,-34]],
  [[-9,4.6,'bell'],[10,-1,'note'],[8,-2.4,'bell'],[-6,-14.4,'bell'],[-3,-14.4],[2,-25,'note'],[0,-29]],
  [[0,11.25],[0,7,'up'],[0,5.25],[0,2.7,'up'],[0,2.7,'bell'],[.91,2.7],[.91,0,'link'],[-13,-2,'note'],[-11,-7.7],[-11,-10.3,'up'],[-11,-10.3,'bell'],[-10.1,-10.3],[-10.1,-14,'link'],[1,-17.75],[1,-20.3,'up'],[1,-20.3,'bell'],[1.91,-20.3],[2,-29,'note'],[0,-33]]
];
let save=fresh(),victories=0,reads=0,duels=0;
assert.equal(readSave('invalid'),null);
for(const [i,r] of regions.entries()){
  save.region=i;save.checkpoint=null;
  const world=buildVillage(new T.Group(),hd,i);
  const events={
    notice(){},phase(){},reset(){},effect(){},persist(s){assert.deepEqual(readSave(JSON.stringify(s)),s)},
    encounter(){duels++;},death(){throw Error('defeat in '+r.name);},letter(){reads++;},
    victory(){victories++;}
  };
  const g=new Journey(save,world,events);
  assert.equal(g.ready,false);
  for(const o of [...world.bells,...world.notes,...world.rings])assert.equal(o.y,deckAt(world.floors,o.x,o.z).y);
  const tick=(x=0,z=0)=>{
    const dir=new T.Vector3(x,0,z).clampLength(0,1);
    if(g.enemies.some(e=>e.timer>0&&e.timer<.21))g.action('KeyK');
    if(g.enemies.some(e=>e.hp&&(!e.boss||e.active)&&distance(g.p,e)<2.8))g.action('KeyJ');
    g.step(1/90,dir);
  };
  for(const [x,z,action] of routes[i]){
    const goal={x,z};
    const message=()=>r.name+' toward '+[x,z,action]+' from '+g.p.toArray()+' falls '+save.falls;
    if(action==='up')g.action('Space');
    if(action==='dash'){g.angle=Math.atan2(g.p.x-x,g.p.z-z);g.action('ShiftLeft');}
    let n=0;
    for(;n<600;n++){
      if(action==='up'&&n===27)g.action('Space');
      if(distance(g.p,goal)<.16&&g.ground&&!g.dash)break;
      tick((x-g.p.x)*4,(z-g.p.z)*4);
    }
    assert.ok(n<600,message());
    for(let j=0;j<30;j++)tick();
    if(['bell','link','note'].includes(action)){
      assert.equal(g.nearby?.kind,action,message());
      g.action('KeyE');
      for(let j=0;j<95;j++)tick();
    }
  }
  assert.ok(g.arena,r.name);
  for(let j=0;j<2000&&!g.cleared;j++){
    const e=g.boss,d=distance(g.p,e);
    if(d<4&&g.player.energy>=50&&!g.player.attack)g.action('KeyQ');
    if(d>2)tick(e.x-g.p.x,e.z-g.p.z);else tick();
  }
  assert.equal(save.cleared,i+1);
  assert.equal(save.bells[i],7);
  save=readSave(JSON.stringify(save));
  console.log(r.name,'cleared',save.notes.length,'letters',save.falls,'falls');
}
assert.equal(duels,5);assert.equal(victories,5);assert.equal(reads,12);assert.equal(save.falls,0);
console.log('Dawn reached with all letters.');
