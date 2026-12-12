// Read the runtime GLBs through the game's own loader. No GPU is required.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {GLTFLoader} from '../src/village/vendor/GLTFLoader.js';
import {Vector3} from '../src/village/vendor/three.module.min.js';

const joints=['Pelvis','Lumbar','Spine','Head','Ponytail'];
for(const side of ['L','R']){
  for(const part of ['Hem','Thigh','Calf','Foot','Arm','Forearm','Hand'])joints.push(part+side);
}
for(const name of ['ren','guard','pilgrim','scout']){
  const file=await readFile(new URL('../src/village/'+name+'.glb',import.meta.url));
  const glb=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
  const root=glb.scene;
  for(const joint of joints)assert.ok(root.getObjectByName(joint)?.isBone,name+' missing '+joint);
  const point=new Vector3();
  let count=0;
  root.updateMatrixWorld(true);
  root.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    const {skinIndex,skinWeight,position}=m.geometry.attributes;
    for(let i=0;i<position.count;i++){
      let weight=0;
      for(let j=0;j<4;j++){
        const w=skinWeight.getComponent(i,j);
        assert.ok(w>=0&&w<=1&&skinIndex.getComponent(i,j)<m.skeleton.bones.length);
        weight+=w;
      }
      assert.ok(Math.abs(weight-1)<.0001,name+' has an unbound vertex');
      point.fromBufferAttribute(position,i);
      assert.ok(Number.isFinite(point.lengthSq())&&point.length()<2.2);
      count++;
    }
  });
  assert.ok(count>0);
  console.log(name,joints.length,'joints,',count,'weighted vertices');
}
