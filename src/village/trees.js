import * as T from './vendor/three.module.min.js';
import {group,rand,limb,V,mesh,paint,bake} from './art.js';

export function plant({root,post},hd){
  const bark=paint(0x352433,true);
  const twig=new T.PlaneGeometry();
  function foliage(){
    const c=document.createElement('canvas');c.width=c.height=128;
    const ctx=c.getContext('2d');
    for(let i=0;i<380;i++){
      const a=rand()*6.28,r=Math.sqrt(rand())*55;
      const x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;
      ctx.fillStyle=['#355563','#193240','#4c706a','#24494d'][i%4];
      ctx.beginPath();ctx.ellipse(x,y,rand()*7+2,rand()*4+2,rand()*3,0,7);ctx.fill();
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.44});
  }
  const pine=foliage();
  function tree(x,z,size,pink){
    const g=group(root,x,0,z);g.scale.setScalar(size);post(x,z,.45*size);
    const trunk=V(.35,1.7,.1);limb(g,bark,V(0,-2,0),trunk,.57,.29);
    for(let j=0;j<7;j++){
      const a=j*2.4,b=V(Math.cos(a)*1.15,2.23+j*.41,Math.sin(a)*1.15);
      const tip=V(b.x*(2.3-j*.23),b.y+.51,b.z*(2.3-j*.23));
      limb(g,bark,trunk,b,.19,.108);limb(g,bark,b,tip,.12,.04);
      for(let k=0;k<5;k++){
        const pos=tip.clone().add(V(rand()*1.7-.85,rand()*.86,rand()*1.7-.85));

        for(let h=0;h<10;h++){
          const o=mesh(g,twig,pink?hd.branch:pine,pos.x+rand()*1.8-.9,pos.y+rand()*.91-.25,pos.z+rand()*1.8-.9,1.48,1.08,1);
          o.rotation.set(rand()*2-1,rand()*Math.PI,rand()*.6);
          if(pink){o.scale.set(.91,1,1);o.rotation.z+=Math.sin(h*2)*1.4;}
        }
      }
    }
  }
  tree(-5.42,13.7,.94,true);tree(7.44,14.5,1.08,false);
  tree(-4.35,-5.4,1.17,true);tree(4.15,-10.95,.93,false);
  for(const s of [-1,1]){
    tree(s*23.9,-5,1.13,s<0);tree(s*18.2,-11.65,1.2,s>0);
    tree(s*8,-15,.96,false);tree(s*15,13,1.67,false);tree(s*5.6,22,.85,true);
    for(let j=0;j<5;j++)tree(s*(6+rand()*26),-31-rand()*5,1.08+rand()*.56,false);
  }
  // Windblown blossom drifts and reeds collect along the stone edges.
  for(let i=0;i<420;i++){
    const x=rand()*9.9-4.95,z=13+rand()*8;
    if(rand()>.32+Math.abs(x)*.14)continue;
    const petal=mesh(root,twig,i%3?0xfc9ba5:0xffcdbd,x,.008,z,.036+rand()*.053,.031,1);
    petal.rotation.set(-Math.PI/2,0,rand()*6);
  }
  for(const s of [-1,1]){
    for(let j=0;j<72;j++){
      const x=s*(2.25+rand()*2.7),z=13+rand()*.41;
      const base=V(x,0,z);
      for(let k=0;k<5;k++)
        limb(root,k%2?0x546f50:0x284943,base,base.clone().add(V(rand()*.36-.18,.08+rand()*.31,rand()*.18)),.028,0,3);
    }
  }
  bake(root);
}
