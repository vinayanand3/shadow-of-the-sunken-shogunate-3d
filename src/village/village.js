import {turned} from './hd.js';
import * as T from './vendor/three.module.min.js';
import {group,box,cyl,mesh,oval,limb,rand,V,paint,unlit,glowTexture} from './art.js';

export function buildVillage(scene,hd){
  const root=group(scene),floors=[],posts=[],bells=[],lamps=[];
  const cedar=hd.timber,dark=paint(0x171926,true),brass=paint(0xa08a59,false,45);
  const slate=paint(0x27374e,true,30),trim=paint(0x435774,true);
  const boards=[0xffffff,0xe5dcde,0xe1d9d7,0xccc7cd].map(tint=>{
    const m=hd.timber.clone();m.color.setHex(tint);m.specular.setHex(0x414459);return m;
  });
  const pick=a=>a[Math.floor(rand()*a.length)];
  const glow=glowTexture(),fire=unlit(0xf1a35a),cream=unlit(0xffd597);
  const lightMat=new T.SpriteMaterial({map:glow,color:0xff7020,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.66});
  function halo(parent,x,y,z,size){
    const sprite=new T.Sprite(lightMat);parent.add(sprite);sprite.position.set(x,y,z);
    sprite.scale.set(size,size,1);return sprite;
  }
  function lantern(p,x,y,z,size=1){
    const g=group(p,x,y,z);g.scale.setScalar(size);
    turned(g,hd.paper,[[75,27],[80,36],[90,46],[107,54],[135,56],[190,56],
      [217,53],[237,42],[248,30],[250,22]],.0045,163,63);
    for(const s of [-1,1]){
      cyl(g,hd.base,0,s*.416,0,.14,.14,.068,20);
      cyl(g,brass,0,s*.45,0,.13,.13,.012,20);
    }
    root.updateWorldMatrix(true,false);
    const pos=g.getWorldPosition(V());lamps.push(pos);
    halo(scene,...pos.toArray(),size*3.4);
  }
  function post(x,z,r){posts.push({x,z,r});}
  function roof(p,y,w,d,rise){
    // Sloping tiled planes with swept corners and raised ceramic ribs.
    const height=(u,v)=>y+rise*((1-v)**2+.26*Math.pow(Math.abs(u),4)*v);
    for(const s of [-1,1]){
      const point=(u,v)=>V(u*(w*.38+w*.12*v),height(u,v),s*v*d*.5);
      const pos=[],uv=[],idx=[],n=Math.ceil(w/.28);
      for(let j=0;j<=5;j++)for(let i=0;i<=n;i++){
        const u=2*i/n-1,v=j/5,a=point(u,v);
        pos.push(...a.toArray());uv.push(i/n*2,1-v);
        const k=j*(n+1)+i;
        if(j&&i)idx.push(k,k-1,k-n-2,k,k-n-2,k-n-1);
        if(j&&i%4===0)limb(p,trim,point(u,v-.2),a,.024,.028,5);
        if(j===5&&i){
          const b=point(u-2/n,v);
          limb(p,slate,b,a,.096);
          const lip=box(p,hd.eave,(a.x+b.x)/2,(a.y+b.y)/2,a.z,.001+a.x-b.x,.154,.22);
          lip.rotation.z=Math.atan2(a.y-b.y,a.x-b.x);
          limb(p,cedar,b.add(V(0,-.18,0)),a.add(V(0,-.18,0)),.105);
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
      mesh(p,geo,hd.roof,0,0,0);
    }
    box(p,trim,0,y+rise,0,w*.82,.21,.27);
    for(const s of [-1,1])box(p,slate,s*w*.4,y+rise+.09,0,.35,.38,.35);
  }
  function house(x,z,w,levels=1,angle=0){
    const g=group(root,x,levels===1?-2.58:-2.02,z);g.rotation.y=angle;
    for(let l=0;l<levels;l++){
      const a=w-l*.79,y=l*2.86;
      box(g,dark,0,y+1.57,0,a,3.14,a*.76);
      for(let k=0;k<10;k++)box(g,cedar,0,y+.15+k*.31,0,a+.023,.294,a*.767);
      for(const s of [-1,1]){
        const face=group(g,0,y,s*a*.388);
        for(let i=-1;i<=1;i++){
          const fx=i*a*.29;
          box(face,rand()<.23?fire:rand()<.29?cream:slate,fx,2.05,0,a*.21,1.25,.05);
          for(let j=-2;j<=2;j++)box(face,dark,fx+j*a*.051,2.05,0,.052,1.34,.1);
          for(let j=-1;j<=1;j++)box(face,dark,fx,2.05+j*.61,0,a*.22,.075,.11);
        }
        for(const edge of [-1,1])box(g,hd.post,s*a*.49,y+1.5,edge*a*.38,.19,3,.21);
        box(g,dark,s*a*.5,y+1.5,0,.1,3,a*.76);
        box(g,dark,0,y+1.25,s*a*.4,a,.19,.2);
      }
      roof(g,y+3,a+1.6,a*.76+1.65,1.43);
    }
    if(levels>=3)cyl(g,brass,0,levels*2.86+2.36,0,.02,.15,2.6);
  }
  function platform(x,z,w,d){
    floors.push({x,z,w,d});
    box(root,hd.coping,x,-.4,z,w,.78,d);
    const geo=new T.PlaneGeometry(w,d);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2.7,uv.getY(i)*d/2.6);
    mesh(root,geo,hd.stone,x,0,z).rotation.x=-Math.PI/2;
  }
  function bridge(x,z,length,width,across=false,gap=false){
    const g=group(root,x,0,z);if(across)g.rotation.y=Math.PI/2;
    const segment=(offset,len)=>floors.push({x:x+(across?offset:0),z:z+(across?0:offset),w:across?len:width,d:across?width:len});
    if(gap){segment(-length/4-.5,length/2-1);segment(length/4+.5,length/2-1);}
    else segment(0,length);
    for(let i=0;i<length*2;i++){
      const f=i*.5-length/2+.25;if(gap&&Math.abs(f)<1)continue;
      box(g,pick(boards),0,-.11,f,width,.22,.487);
      for(const s of [-1,1]){
        box(g,dark,s*(width/2-.24),.008,f,.044,.015,.048);
        box(g,cedar,s*(width/2-.18),-.32,f,.28,.3,.51);
      }
    }
    for(let i=0;i<=length;i+=2){
      const f=i-length/2;
      for(const s of [-1,1]){
        const a=s*(width/2-.1);
        box(g,hd.post,a,-.36,f,.2,2.62,.2);
        box(g,dark,a,.96,f,.26,.12,.26);box(g,brass,a,.87,f,.212,.06,.212);
        if(i<length&&!(gap&&Math.abs(f+1)<2)){
          for(const h of [.38,.75])box(g,hd.rail,a,h,f+1,2,.12,.13).rotation.y=Math.PI/2;
          for(const j of [.5,1,1.5])box(g,hd.post,a,j===1?.39:.19,f+j,.085,j===1?.74:.38,.085);
          box(g,dark,a,.83,f+1,.16,.05,2);
        }
        if(i%8===0||i===length)lantern(g,a,1.32,f,.83);
      }
    }
  }
  function gate(x,z,w){
    const p=group(root,x,0,z);
    for(const s of [-1,1]){
      const px=s*w/2;
      post(x+px,z,.3);
      cyl(p,hd.post,px,2.05,0,.21,.26,4.1);
      cyl(p,hd.base,px,.29,0,.31,.34,.58);
      for(const h of [.6,3.1,3.56])cyl(p,brass,px,h,0,.268,.268,.065);
      cyl(p,dark,px*.74,3.05,0,.018,.018,.64);
      lantern(p,px*.74,2.46,0,1.16);
    }
    if(x===0){
      roof(p,4.22,w+3,4.2,1.35);
      for(const s of [-1,1]){
        for(let k=0;k<3;k++)
          box(p,hd.timber,s*w/2,3.58+.14*k,0,.6+k*.34,.13,.59+k*.19);
      }
    }
    const rope=t=>V(w*t,2.93+t*t*1.28,.17);
    for(let i=-12;i<12;i++)limb(p,0xac814f,rope(i/24),rope((i+1)/24),.029);
    for(let i=-2;i<=2;i++){
      const a=rope(i*.115);
      for(let j=0;j<3;j++)box(p,0xf6e4c8,a.x+(j%2)*.048,a.y-.047-j*.09,.18,.09,.13,.016).rotation.z=-.46;
    }
    box(p,cedar,0,3.32,0,w+1.4,.24,.31);
    box(p,cedar,0,4,0,w+2,.27,.39);
    box(p,dark,0,3.69,.22,.56,.86,.09);
    box(p,brass,0,3.7,.28,.23,.23,.04).rotation.z=.785;
    if(x!==0)for(let i=-8;i<8;i++){
      const pt=n=>V(n*(w+2.85)/16,4.22+.44*(n/8)**4,0);
      limb(p,dark,pt(i),pt(i+1),.234,.234,8);
    }
  }
  function bell(x,z,label){
    const p=group(root,x,0,z);
    for(const s of [-1,1]){
      box(p,hd.post,s*1.55,1.68,0,.28,3.36,.31);
      box(p,hd.granite,s*1.55,.22,0,.51,.44,.54);post(x+s*1.55,z,.22);
      lantern(p,s*1.56,2.34,.44,.76);
    }
    box(p,dark,0,3,0,4.2,.34,.47);roof(p,3.43,5.2,3.6,1.38);
    const moving=group(scene,x,2.92,z);
    cyl(moving,hd.timber,0,-.18,0,.063,.063,.36);
    const hoop=new T.TorusGeometry(.12,.038,10,22);
    mesh(moving,hoop,brass,0,-.32,0);
    turned(moving,hd.bronze,[[88,1],[91,29],[100,49],[110,61],[138,67],
      [142,69],[146,67],[210,71],[215,77],[220,76],[237,78],[244,81],[254,84],
      [258,85],[261,79],[255,74]],.0079,44,90);
    cyl(moving,dark,0,-1.62,0,.588,.59,.018,32);
    oval(moving,brass,0,-1.72,0,.085,.098,.085);
    const aura=halo(scene,x,1.95,z+.6,3);aura.visible=false;
    bells.push({x,z,label,moving,aura,lit:false});post(x,z,.51);
  }
  platform(0,18,10,10);bridge(0,5,16,4);gate(0,6.6,4.9);
  platform(0,-8,10,10);bell(0,-10,'Bellbridge');
  for(const s of [-1,1]){
    bridge(11*s,-8,12,3.6,true,true);
    platform(21*s,-8,8,10);bell(21*s,-10,s<0?'Blossom Court':'Lantern Pier');
    gate(21*s,-4.2,5);
  }

  // The distant aqueduct is masonry with an open arch profile.
  // Project the original full stoneArch painting onto both vertical faces.
  const outline=new T.Shape();
  outline.moveTo(0,0);outline.lineTo(0,214);outline.lineTo(529,214);
  outline.lineTo(529,0);outline.lineTo(418,0);
  for(let i=0;i<=32;i++){
    const a=i*Math.PI/32;
    outline.lineTo(264+154*Math.cos(a),125*Math.sin(a));
  }
  outline.closePath();
  const arch=new T.ExtrudeGeometry(outline,{depth:50,bevelEnabled:false});
  const {position,uv}=arch.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/529,position.getY(i)/214);
  // bake() uses indexed geometries for all static surfaces.
  arch.setIndex(Array.from({length:position.count},(_,i)=>i));
  for(const s of [-1,1]){
    const ruin=group(root,s*33,-1.25,-13);
    ruin.rotation.y=-s*1.07;
    for(let i=-1;i<=2;i++){
      const x=i*12.16;
      mesh(ruin,arch,hd.arch,x,0,0,.023,.034,.023);
      box(ruin,hd.coping,x+6.08,7.16,.57,12.16,.47,1.36);
    }
  }
  house(-2,-30,9,4);house(-10,-22,7,2,.23);house(14,-21,7,2,-.32);
  for(const s of [-1,1]){
    house(s*11,6,6,2,-s*.56);house(s*12,0,5,1,-s*.32);
    house(s*18,8,7,3,-s*.66);house(s*10,20,6,2,-s*2.5);
    house(s*22,21,7,2,.3);house(s*28,-16,7,3,-s*.95);
    house(s*26,1,5,1,2.6);house(s*6,30,8,2,.12);
    house(s*21,-25,6,2,.4);
  }
  for(const s of [-1,1]){
    const x=s*3.62,z=14.27;
    const g=group(root,x,0,z);post(x,z,.34);
    // Stacked granite plinth, tapered shaft and swept roof from stoneLantern.
    const block=(y,top,bottom,h)=>cyl(g,hd.granite,0,y,0,top,bottom,h,4).rotation.y=Math.PI/4;
    block(.09,.51,.56,.18);block(.235,.35,.49,.11);
    block(.4,.215,.35,.22);block(.595,.37,.215,.18);
    block(.735,.48,.37,.105);block(.83,.49,.49,.09);
    box(g,hd.window,0,1.045,0,.43,.37,.43);
    for(const a of [-1,1])for(const b of [-1,1])
      box(g,hd.granite,a*.215,1.045,b*.215,.086,.39,.086);
    block(1.28,.645,.53,.10);block(1.36,.34,.64,.07);block(1.46,.119,.34,.13);
    oval(g,hd.granite,0,1.61,0,.108,.116,.108);block(1.731,.008,.075,.08);
    lamps.push(V(x,1.05,z));halo(scene,x,1.05,z,2.7);
  }
  return {root,posts,floors,bells,lamps,post};
}
