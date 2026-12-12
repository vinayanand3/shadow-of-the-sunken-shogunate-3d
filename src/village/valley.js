import * as T from './vendor/three.module.min.js';
import {group,mesh,V,limb,box,paint,unlit} from './art.js';

// Static scenery uses a separate seed, so planting a slope cannot move a lamp.
export function valley(parent,hd,index,arena,level){
  let seed=317+index;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ridge=new T.SphereGeometry(1,19,12);
  const p=ridge.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const fold=1+.13*Math.sin(x*11+z*5+y)+.072*Math.cos(z*19+y*4)+.05*Math.sin(x*31+y*6);
    p.setXYZ(i,x*fold*(1-.25*y)+y*.1,y+.063*Math.cos(x*11+z*7),z*fold);
  }
  ridge.computeVertexNormals();
  const stone=hd.stone.clone();
  stone.color.setHex(index===3?0x627478:0x87928d);
  stone.specular.setHex(0x111924);stone.shininess=8;
  stone.flatShading=true;
  const uv=ridge.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5,uv.getY(i)*3);
  const twist=paint(0x362b32);
  const mist=paint(index===4?0x464958:0x274055);
  const foil=[0x162b37,0x1d4347,0x31615a].map(c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));
  // Irregular sprays of pine needles with a curved, spreading crown.
  function spray(){
    const vertices=[],faces=[],uv=[];
    for(let i=0;i<124;i++){
      const a=i*2.3999,r=Math.sqrt(next()),x=r*Math.cos(a),z=r*Math.sin(a);
      const y=.28*(1-r)+next()*.1,b=a+.58*(next()-.5);
      const h=.13+next()*.28,k=vertices.length/3;
      vertices.push(x-.12*Math.sin(b),y,z+.12*Math.cos(b),x+.12*Math.sin(b),y,z-.12*Math.cos(b),
        x+h*Math.cos(b),y-.1+next()*.2,z+h*Math.sin(b));
      uv.push(0,0,1,0,.5,1);faces.push(k,k+1,k+2);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(faces);geo.computeVertexNormals();return geo;
  }
  const needles=spray();
  function pine(x,y,z,size){
    const g=group(parent,x,y,z);g.rotation.y=next()*6.28;g.scale.setScalar(size);
    let prev=V(0,-.36,0);
    for(let i=0;i<8;i++){
      const pos=V(.41*Math.sin(i*.7)+i*.083,.87+i*.55,Math.cos(i*.75)*.27);
      limb(g,twist,prev,pos,.189-i*.019,.17-i*.019);
      const a=i*2.4,r=(8-i)*.245,tip=pos.clone().add(V(Math.cos(a)*r,.41,r*Math.sin(a)));
      limb(g,twist,pos,tip,.095-i*.009,.022);
      for(let j=0;j<3;j++){
        const q=tip.clone().add(V(.49*Math.cos(j*2),j*.146,.53*Math.sin(j*2)));
        const w=(1.38-i*.079)*(1-j*.16);
        mesh(g,needles,foil[j],q.x,q.y,q.z,w,.82,w*.83).rotation.y=next()*5;
      }
      prev=pos;
    }
  }
  function rock(x,z,w,h,mat=stone){
    const o=mesh(parent,ridge,mat,x,-1,z,w,h,w*.78);
    o.rotation.y=next()*6.28;
  }
  const gilt=unlit(0xffba61);
  for(const s of [-1,1]){
    if(index===3){
      // Vault ribs, hanging roots, and the submerged remains of old alcoves.
      for(let i=0;i<10;i++){
        const z=18-i*7;
        for(let j=0;j<6;j++){
          const x=s*(10+next()*5);
          limb(parent,stone,V(x,11.3,z+next()*2),V(x+.33,6+next()*4.7,z),.24+next()*.42,.022);
        }
        const arc=t=>V(s*(15.3-5.4*(1-Math.cos(t))),5.7+5.54*Math.sin(t),z);
        for(let j=0;j<9;j++)limb(parent,hd.granite,arc(j*.1745),arc((j+1)*.1745),.45,.45,8);
        rock(s*16.7,z-3,2.4,2+next()*4);
      }
      continue;
    }
    for(let i=0;i<20;i++){
      const x=s*((index===1?19:32)+next()*11),z=31-i*5;
      rock(x,z,5+next()*6,8+next()*19,mist);
    }
    for(let j=0;j<7;j++){
      const z=arena-16-next()*8,x=s*(8+j*3.3);
      const h=level+3+next()*8;
      rock(x,z,4.5,h);
      if(j%2===0)pine(x,h-1.7,z,1+next());
    }
    for(let i=0;i<9;i++){
      const z=19-i*7.6,x=s*([31,15,25,0,26][index]+next()*2.5);
      const h=3+next()*7+(index===4?6:0);
      rock(x,z,3.2+next(),h);
      if(i%2===0)pine(x,h-1.66,z,.88+next()*.54);
    }
    if(index===0){
      for(const [x,z,w,h] of [[6.5,9,1.9,1.46],[6,3,1.92,1.52],[9,-2,2,1.63],[11,-27,2.5,3.1]]){
        rock(x*s,z,w,h);
        for(let k=0;k<5;k++)rock(x*s+(next()-.5)*3,z+(next()-.5)*3,.52+next(),.53+next()*.63);
      }
      pine(6.6*s,.19,9,s<0?1.18:.75);
      pine(10.7*s,1.52,-27,1.36);
      // Floating memorial lights gather in the quiet water beside Bellbridge.
      for(let j=0;j<15;j++){
        const x=s*(2.7+next()*4),z=next()*14-2;
        box(parent,hd.timber,x,-.62,z,.36,.09,.36);
        box(parent,j%3?gilt:hd.window,x,-.45,z,.2,.29,.2);
        box(parent,twist,x,-.299,z,.23,.026,.23);
      }
    }
    if(index===2||index===4){
      for(let i=0;i<5;i++){
        const z=14-i*13;
        pine(s*(index===4?17.5:16.8),-.2,z,1.45+i*.23);
      }
    }
  }
}
