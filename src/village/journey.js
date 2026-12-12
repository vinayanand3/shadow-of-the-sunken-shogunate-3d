import {regions,deckAt,distance} from './campaign.js';
import {spawn,hero,fight,strike,parry} from './combat.js';
import {V} from './art.js';
import {letters} from './letters.js';

export class Journey{
  constructor(save,world,events){
    this.save=save;this.index=save.region;this.r=regions[this.index];
    this.world=world;this.events=events;this.clock=0;
    this.p=V();this.vel=V();this.dir=V();this.dashDir=V();
    this.checkpoint=save.checkpoint||{x:0,y:0,z:16};
    this.enemies=spawn(this.r,this.index,world,save);
    this.boss=this.enemies.find(e=>e.boss);
    world.bells.forEach((b,i)=>{b.lit=!!(save.bells[this.index]&(1<<i));b.rang=-10;});
    this.respawn();
  }
  get ready(){return this.save.bells[this.index]===7;}
  get arena(){return this.boss?.active&&this.boss.hp>0;}
  get exit(){return {x:0,z:this.r.arena-5,y:this.r.level};}
  get cleared(){return this.index<this.save.cleared;}
  get target(){
    if(this.cleared)return this.exit;
    if(this.ready)return this.boss;
    const pending=this.world.bells.filter(b=>!b.lit);
    if(!this.index)pending.sort((a,b)=>distance(a,this.p)-distance(b,this.p));
    return pending[0];
  }
  get objective(){
    if(this.cleared)return this.index===4?'Return to the valley':'Travel through the north gate';
    if(this.ready)return this.arena?'Break the guardian’s resolve':'Approach '+this.r.boss;
    return this.r.task;
  }
  get nearby(){
    const near=(o,r)=>Math.abs(this.p.y-o.y)<1.35&&distance(this.p,o)<r;
    const note=this.world.notes.find(n=>!this.save.notes.includes(n.id)&&near(n,1.76));
    if(note)return {kind:'note',text:'Read drowned letter',item:note};
    const bell=this.world.bells.find(b=>!b.lit&&near(b,2.65));
    if(bell)return {kind:'bell',text:'Ring '+bell.label,item:bell};
    const link=this.world.rings.find(r=>near(r,2.4));
    if(link)return {kind:'link',text:'Grapple across',item:link};
    if(this.cleared&&near(this.exit,3))return {kind:'exit',text:this.index===4?'Witness dawn':'Enter '+regions[this.index+1].name};
    const rest=this.world.bells.find(b=>b.lit&&near(b,2.18));
    if(rest)return {kind:'rest',text:'Rest at bell',item:rest};
    return null;
  }
  respawn(){
    const {x,y,z}=this.checkpoint;
    this.p.set(x,y,z);this.vel.set(0,0,0);this.dir.set(0,0,0);
    this.vy=this.cool=this.dash=this.angle=0;this.ground=true;this.grapple=null;this.airJump=false;
    this.player=hero(this.save);this.player.iframe=1.5;
    this.floor=y;
    this.events.reset();
  }
  persist(){this.events.persist(this.save);}
  mark(pos){
    this.checkpoint={x:pos.x,y:pos.y,z:pos.z};
    this.save.checkpoint=this.checkpoint;this.persist();
  }
  action(code){
    if(this.grapple)return;
    const h=this.player;
    if(code==='KeyF'&&!h.attack&&!h.guard){
      h.sheathed=!h.sheathed;
      this.effect(h.sheathed?'sheathe':'draw',this.p);
    }
    if(code==='KeyJ')strike(this);
    if(code==='KeyK')parry(this);
    if(code==='KeyQ')strike(this,true);
    if(code==='KeyC')h.sneak=!h.sneak;
    if(code==='Space'&&(this.ground||(this.save.cleared>=1&&!this.airJump))){
      this.airJump=!this.ground;this.vy=7.6;this.ground=false;
      this.effect('jump',this.p);
    }
    if(code==='ShiftLeft'&&!this.cool){
      this.dash=.255;this.cool=this.save.cleared? .81:1.15;
      this.dashDir.copy(this.dir.lengthSq()?this.dir:V(-Math.sin(this.angle),0,-Math.cos(this.angle))).normalize();
      this.vy=Math.max(0,this.vy);h.iframe=Math.max(h.iframe,this.save.cleared?.48:.26);
      this.effect('dash',this.p);
    }
    if(code!=='KeyE'||!this.ground)return;
    const a=this.nearby;if(!a)return;
    const b=a.item;
    if(a.kind==='note'){
      this.save.notes.push(b.id);
      h.max=hero(this.save).max;h.hp=h.max;this.persist();
      this.events.letter(letters[b.id-1]);
    }else if(a.kind==='link'){
      this.grapple={from:this.p.clone(),to:b.to,u:0};this.vel.set(0,0,0);
      this.effect('dash',this.p);
    }else if(a.kind==='exit'){
      if(this.index===4)this.events.ending();else this.events.travel(this.index+1);
    }else{
      if(!b.lit){
        b.lit=true;b.rang=this.clock;
        this.save.bells[this.index]|=1<<this.world.bells.indexOf(b);
        this.events.notice(this.ready?'The guardian’s gate is open':b.label+'  ·  Bell restored');
      }else this.events.notice('Rested  ·  Vitality restored');
      this.effect('bell',b);h.hp=h.max;h.energy=100;
      this.mark({x:b.x,y:b.y,z:b.z+1.65});
    }
  }
  face(angle){this.angle=angle;}
  effect(...params){this.events.effect(...params);}
  phase(){this.events.notice(this.r.boss+'  ·  Final stance');this.effect('art',this.boss,4);}
  defeat(e){
    this.effect('vanish',e,2);
    if(e.boss){
      this.save.cleared=this.index+1;
      this.mark({x:0,y:this.r.level,z:this.r.arena+3});
      this.events.victory();
    }else{
      this.save.defeated.push(e.id);this.persist();
      this.player.hp=Math.min(this.player.max,this.player.hp+1);
    }
  }
  die(){
    this.save.falls++;this.persist();this.events.death();
  }
  retry(){
    this.enemies.forEach(e=>{
      if(!e.hp)return;
      Object.assign(e,e.home,{alert:0,hp:e.max,active:false,timer:0,stun:0,phase:1,turn:0,cooldown:.85});
      e.y=deckAt(this.world.floors,e.x,e.z).y;
    });
    this.respawn();
  }
  step(dt,input){
    this.clock+=dt;
    const {p,vel,world,player:h}=this;
    if(this.grapple){
      const g=this.grapple;
      g.u=Math.min(1,g.u+dt*1.08);
      p.lerpVectors(g.from,g.to,g.u);p.y+=Math.sin(g.u*Math.PI)*3.8;
      this.angle=Math.atan2(g.from.x-g.to.x,g.from.z-g.to.z);
      if(g.u===1){this.grapple=null;this.mark(p);h.iframe=.9;this.vy=0;}
      return;
    }
    this.dir.copy(input).clampLength(0,1);
    if(this.dash>0)vel.copy(this.dashDir).multiplyScalar(16);
    else vel.lerp(this.dir.clone().multiplyScalar(h.sneak?2.6:5.4),1-Math.exp(-dt*17));
    const old=p.clone();
    p.addScaledVector(vel,dt);
    if(vel.length()>.2&&h.attack<.15){
      const a=Math.atan2(-vel.x,-vel.z)-this.angle;
      this.angle+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*20));
    }
    for(const o of world.posts){
      const d=distance(o,p);
      if(d<o.r+.24&&d>0){p.x+=(p.x-o.x)*((o.r+.24)/d-1);p.z+=(p.z-o.z)*((o.r+.24)/d-1);}
    }
    if(!this.index&&p.y<.86){
      if(p.z>-3&&p.z<13&&Math.abs(p.x)<2.6)p.x=clamp(p.x,-1.65,1.65);
      if(Math.abs(p.x)>5&&Math.abs(p.x)<17&&Math.abs(p.z+8)<2.3)p.z=clamp(p.z,-9.46,-6.54);
    }
    const edge=this.r.arena+8;
    if(!this.ready&&p.z<edge+.9){
      p.z=edge+.9;
      if(this.clock>(this.warning||0)){this.events.notice('Restore all three bells to enter');this.warning=this.clock+3;}
    }
    if(this.arena){
      const b=this.boss,d=distance(b,p);
      if(!this.dash&&p.y<b.y+1.2&&d<1.22){
        const a=d>.01?Math.atan2(p.x-b.x,p.z-b.z):b.facing+Math.PI;
        p.x=b.x+1.22*Math.sin(a);p.z=b.z+1.22*Math.cos(a);
      }
      p.x=clamp(p.x,-7.25,7.25);p.z=clamp(p.z,this.r.arena-7.15,edge-.35);
    }
    let f=deckAt(world.floors,p.x,p.z);
    // A higher ledge blocks horizontal motion until Ren has actually risen.
    if(this.index===3&&f&&!f.water&&this.ground&&p.y<0){old.y=p.y=f.y;}
    if(f&&f.y>p.y+.16){
      p.x=old.x;p.z=old.z;f=deckAt(world.floors,p.x,p.z);
      if(this.index===1||this.index===4)this.climbUntil=this.clock+1.5;
    }
    this.cool=Math.max(0,this.cool-dt);this.dash=Math.max(0,this.dash-dt);
    if(!this.dash)this.vy-=21*dt;
    p.y+=this.vy*dt;
    this.ground=!!f&&p.y<=f.y&&old.y>=f.y-.17&&this.vy<=0;
    if(this.ground){p.y=f.y;this.vy=0;this.airJump=false;}
    this.floor=f?.y;
    if(p.y<-.84||p.y<this.checkpoint.y-6&&!f){
      this.save.falls++;this.persist();this.retry();this.events.notice('Returned to the last shrine');return;
    }
    if(!this.index&&this.ground&&Math.abs(p.x)<2&&Math.abs(p.z+8)<1.5&&this.checkpoint.z>0)this.mark({x:0,y:0,z:-8});
    if(this.ready&&!this.cleared&&!this.arena&&p.z<edge-.32&&this.ground){
      this.boss.active=true;this.boss.cooldown=1.1;
      h.hp=h.max;h.energy=100;this.mark({x:0,y:this.r.level,z:edge+1.25});
      this.events.encounter(this.r);return;
    }
    fight(this,dt);
  }
}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
