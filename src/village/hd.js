import * as T from './vendor/three.module.min.js';
import {mesh} from './art.js';

// Read the same atlas entries as worldHD and renHD. Coordinates below are
// local to each entry, in original art pixels, independent of atlas packing.
async function sheet(path,key){
  // Retry a transient decode failure from the network with a fresh image.
  async function decode(retry=false){
    const image=new Image();
    image.src=path+'.png'+(retry?'?retry=1':'');
    try{await image.decode();return image;}
    catch(error){if(retry)throw error;return decode(true);}
  }
  const [image,json]=await Promise.all([decode(),fetch(path+'.json').then(r=>r.json())]);
  return Object.fromEntries(Object.entries(json[key]).map(([id,{rect}])=>[id,{image,rect}]));
}

export async function loadHD(){
  const [tiles,props,parts,normal]=await Promise.all([
    sheet('./src/assets/hd/sv_tiles','tiles'),sheet('./src/assets/hd/sv_props','props'),
    sheet('./src/assets/ren_hd/ren_parts','parts'),new T.TextureLoader().loadAsync('./src/assets/hd/sv_tiles_normal.png')
  ]);
  const atlas={...tiles,...props,...parts};
  function crop(id,region,source){
    const {image,rect:[x,y,W,H]}=atlas[id];
    const [a,b,w,h]=region||[0,0,W,H];
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d').drawImage(source||image,x+a,y+b,w,h,0,0,w,h);
    const map=new T.CanvasTexture(canvas);
    if(!source)map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
    return map;
  }
  function surface(id,region,options={}){
    const map=crop(id,region);
    return new T.MeshPhongMaterial({map,shininess:24,specular:0x222433,...options});
  }
  function masonry(id,region){
    return surface(id,region,{normalMap:crop(id,region,normal.image),normalScale:new T.Vector2(.56,.56),
      specular:0x485875,shininess:38});
  }
  const paper=crop('lanternLit');
  const glow=crop('stoneLantern',[48,103,25,32]);
  const robe=surface('upperarm',[14,14,20,37],{emissive:0x312314});
  const hair=surface('head',[79,48,38,22]);
  return {
    paper:new T.MeshBasicMaterial({map:paper,color:new T.Color(1.72,1.45,1.4)}),
    bronze:surface('templeBell',null,{specular:0x655945,emissive:0x161a14}),
    post:surface('cedarPillar',[43,83,45,258]),
    base:surface('cedarPillar',[44,352,41,40]),
    timber:surface('woodPlatform',[14,10,317,36]),
    rail:surface('bridgeRail',[33,35,202,9]),
    arch:surface('stoneArch',null,{alphaTest:.45,side:T.DoubleSide}),
    stone:masonry('stoneWall',[3,4,213,200]),
    coping:masonry('bridgeDeck',[3,4,522,97]),
    roof:surface('roofEave',[138,43,268,52],{side:T.DoubleSide,specular:0x475b75}),
    eave:surface('roofEave',[267,99,30,19]),
    branch:surface('cherryBranch',null,{side:T.DoubleSide,alphaTest:.48,emissive:0x241220}),
    granite:surface('stoneLantern',[39,247,79,22]),
    window:new T.MeshBasicMaterial({map:glow}),
    robe,hair,linen:surface('torso',[51,53,11,20],{emissive:0x372719}),pants:surface('thigh',[35,29,31,31]),
    leather:surface('arm_fist',[7,32,18,39]),sash:surface('hips',[48,19,34,15]),
    scarf:surface('torso',[32,12,42,18],{side:T.DoubleSide,emissive:0x710005})
  };
}

// Trace a silhouette as [art y, radius in pixels] and project the painted
// front onto both sides. Reversing the U direction at the flanks keeps the
// crest round from the front and hides the seam on the back.
export function turned(parent,mat,profile,scale,originY,centerX){
  const {width,height}=mat.map.image;
  const points=profile.slice().reverse().map(([y,r])=>new T.Vector2(scale*r,scale*(originY-y)));
  const geo=new T.LatheGeometry(points,48);
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    uv.setXY(i,(centerX+position.getX(i)/scale)/width,1-(originY-position.getY(i)/scale)/height);
  }
  return mesh(parent,geo,mat,0,0,0);
}
