import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

let seed = 228;
export const rand=()=> (seed = seed*16807%2147483647)/2147483647;
export const V=(...v)=>new T.Vector3(...v);
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
const materials=new Map();
export function paint(color,grain=false,shine=8){
  const key=[color,grain,shine].join();
  if(!materials.has(key)){
    let map=null;
    if(grain){
      const c=document.createElement('canvas');c.width=512;c.height=128;
      const ctx=c.getContext('2d');ctx.fillStyle='#eee';ctx.fillRect(0,0,512,128);
      for(let i=0;i<2000;i++){
        ctx.fillStyle=rand()>.5?'#150b1825':'#ffffff39';
        ctx.fillRect(rand()*560-48,rand()*128,rand()*86,.3+rand()*2);
      }
      map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    }
    materials.set(key,new T.MeshPhongMaterial({color,map,shininess:26,specular:new T.Color(shine/255,shine/255,shine/255),flatShading:true}));
  }
  return materials.get(key);
}
export const unlit=color=>new T.MeshBasicMaterial({color});
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8);
export function mesh(p,geo,mat,x,y,z,w=1,h=1,d=1){
  const m=new T.Mesh(geo,mat.isMaterial?mat:paint(mat));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m;
}
export const box=(p,mat,x,y,z,w,h,d)=>mesh(p,cube,mat,x,y,z,w,h,d);
export const oval=(p,mat,x,y,z,w,h,d)=>mesh(p,ball,mat,x,y,z,w,h,d);
export const cyl=(p,mat,x,y,z,a,b,h,n=12)=>mesh(p,new T.CylinderGeometry(a,b,h,n),mat,x,y,z);
export function limb(p,mat,a,b,r,s=r,n=7){
  const v=b.clone().sub(a),m=cyl(p,mat,...a.clone().lerp(b,.5).toArray(),s,r,v.length(),n);
  m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return m;
}
// Bake fixed scenery once, leaving actors and lights independent.
export function bake(root){
  const batches=new Map();root.updateMatrixWorld();
  root.traverse(m=>{
    if(!m.isMesh)return;
    if(!batches.has(m.material))batches.set(m.material,[]);
    const geo=m.geometry.clone().applyMatrix4(m.matrixWorld);
    batches.get(m.material).push(geo);
  });
  root.clear();
  for(const [mat,list] of batches)root.add(new T.Mesh(mergeGeometries(list),mat));
}
export function glowTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  ['#fffffff0','#ffffff54','#ffffff1f','#ffffff09','#ffffff00'].forEach((s,i)=>g.addColorStop(i/4,s));
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
