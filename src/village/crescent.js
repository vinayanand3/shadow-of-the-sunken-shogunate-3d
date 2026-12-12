import * as T from './vendor/three.module.min.js';
import {V} from './art.js';

// Sample the arc analytically so even a short swing stays round at low FPS.
export function crescent(scene){
  const geo=new T.PlaneGeometry(1,1,80,1);
  const uniforms={head:{value:0},tail:{value:0},radius:{value:0},power:{value:0}};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      varying vec2 coord;
      uniform float head,tail,radius;
      void main(){
        coord=uv;
        float angle=mix(tail,head,uv.x);
        float r=radius*(.42+uv.y*.65);
        // A slight bevel gives the arc thickness when seen edge-on.
        vec3 p=vec3(sin(angle)*r,(uv.y-.79)*.31,-cos(angle)*r);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float power;
      void main(){
        float t=coord.x, x=coord.y;
        float flow=smoothstep(0.,.70,t)*(1.-smoothstep(.96,1.,t));
        float f=sin(75.*x-6.*t)+.5*sin(162.*x-15.*t);
        float width=.024+.13*t;
        float d=abs(x-.79+.007*f);
        float flare=exp(-d/width);
        float line=exp(-d*78.);
        float silk=exp(-abs(x-.955+.012*sin(6.*t))*150.);
        float brush=smoothstep(.12,.75,x)*(1.-smoothstep(.7,.94,x))*(.46+.15*f);
        vec3 c=vec3(1.,.39,.033)*(flare*2.4+brush)+vec3(1.,.85,.49)*(line*5.+silk*1.5);
        c+=vec3(1.,.69,.17)*exp(-abs(t-.94)*41.)*smoothstep(.26,.76,x);
        gl_FragColor=vec4(c*power,flow*smoothstep(0.,.07,1.-x));
        #include <colorspace_fragment>
      }`
  });
  const sweep=new T.Mesh(geo,material);
  sweep.frustumCulled=false;sweep.layers.set(1);scene.add(sweep);
  const spill=new T.PointLight(0xffac42,0,4.8,1.6);
  scene.add(spill);
  return (root,h)=>{
    sweep.visible=!!h.attack;
    if(!sweep.visible){spill.intensity=0;return;}
    const u=1-h.attack/(h.art?.66:.36);
    const returning=h.art&&u>.5;
    const t=h.art?(returning?(u-.5)*2:u*2):u;
    const s=T.MathUtils.smoothstep(t,.055,.8);
    const sign=h.art?(returning?-1:1):h.combo===2?1:-1;
    const range=h.art?4.8:3.55;
    const force=T.MathUtils.smoothstep(t,0,.26)*(1-T.MathUtils.smoothstep(t,.67,1));
    const head=(s-.5)*range*sign;
    uniforms.head.value=head;
    uniforms.tail.value=(Math.max(0,s-.81)-.5)*range*sign;
    uniforms.radius.value=h.art?2.86:2.58;
    uniforms.power.value=force*(h.art?1.06:1);
    sweep.position.copy(root.position);sweep.position.y+=1.06;
    sweep.rotation.set(0,root.rotation.y,h.art?(returning?-.54:.31):[.52,-.24,-.44][h.combo],'YXZ');
    spill.position.copy(V(1.36*Math.sin(head),0,-1.36*Math.cos(head)).applyQuaternion(sweep.quaternion)).add(sweep.position);
    spill.intensity=force*(h.art?11:6);
  };
}
