import * as T from './vendor/three.module.min.js';

// Small seamless maps shared across the study. Store metalness and roughness
// in the same texture, with independent height derivatives for the normals.
function finish(type){
  const n=256, color=[], mr=[], normal=[];
  let seed=9876;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const metal=type==='plate',cloth=type==='twill';
  const heights=new Float32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*Math.PI/128,y=j*Math.PI/128;
    const grain=random()-.5, brush=Math.sin(6*x+2*Math.cos(y))*Math.sin(15*y+Math.sin(4*x));
    const wear=metal&&Math.sin(8*x+13*y+Math.sin(x))>.993&&Math.sin(3*x-5*y)>.73;
    const weave=cloth?Math.sin(64*x)*Math.sin(64*y)*Math.cos(16*(x+y)):0;
    const light=Math.min(255,235+9*brush+grain*28+10*weave+(wear?44:0));
    color.push(light,light,light,255);
    mr.push(255,(cloth?214:metal?104:162)+grain*43+brush*18,metal?78:0,255);
    heights[j*n+i]=grain*(metal?9:18)+weave*14+(wear?18:0);
  }
  const h=(x,y)=>heights[(y&255)*n+(x&255)];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)
    normal.push(128+h(i-1,j)-h(i+1,j),128+h(i,j-1)-h(i,j+1),255,255);
  function map(bytes,srgb=false){
    const t=new T.DataTexture(new Uint8Array(bytes),n,n);
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.needsUpdate=true;
    return t;
  }
  const packed=map(mr);
  return {map:map(color,true),roughnessMap:packed,metalnessMap:packed,normalMap:map(normal),metalness:1,roughness:1};
}
const maps=new Map();
export function dress(root){
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const name=o.material.name;
    const type=['Blue steel','Tempered','Night lacquer','Brass','Antique gold','Oxide'].includes(name)?'plate':
      ['Leather','Chestnut','Binding'].includes(name)?'leather':
      ['Indigo','Hakama','Linen','Charcoal twill','Silk','Obi weave','Crimson folds','Garnet'].includes(name)?'twill':null;
    if(!type)return;
    if(!maps.has(type))maps.set(type,finish(type));
    const tones={'Blue steel':0x505467,Tempered:0x464757,'Night lacquer':0x393b4b,
      Hakama:0x38343b,Linen:0x37333b,Leather:0x634335,Binding:0x66493a,Chestnut:0x865e47,Brass:0xedbf7b,Oxide:0xb69362,
      'Charcoal twill':0x32303b,Garnet:0x993b43,'Crimson folds':0x7c2a36};
    o.material=new T.MeshStandardMaterial({name,color:tones[name]??o.material.color,side:T.DoubleSide,...maps.get(type)});
  });
}
