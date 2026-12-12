import * as T from './vendor/three.module.min.js';

// Separate the brightest pixels in linear space. Scatter them at two
// resolutions so the edge stays sharp inside a softer amber halo.
export function bloom(renderer){
  if(!renderer.extensions.has('EXT_color_buffer_float')||matchMedia('(pointer:coarse)').matches)
    return (scene,camera)=>{renderer.setRenderTarget(null);renderer.render(scene,camera);};
  const size=new T.Vector2(),view=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2));
  quad.frustumCulled=false;
  const target=depthBuffer=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer});
  const frame=target(true),near=target(false),far=target(false),blur=target(false);
  const gl=renderer.getContext();
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  frame.samples=Array.from(samples).find(n=>n<=4)||0;
  const uniforms={source:{value:null},stepUV:{value:new T.Vector2()},threshold:{value:0},
    inner:{value:near.texture},outer:{value:blur.texture}};
  const pass=body=>new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 v;
      uniform sampler2D source,inner,outer;
      uniform vec2 stepUV;
      uniform float threshold;
      void main(){${body}}`
  });
  const scatter=pass(`
    vec2 a=stepUV,b=vec2(a.x,-a.y);
    vec3 c=texture2D(source,v).rgb*4.;
    c+=texture2D(source,v+a).rgb+texture2D(source,v-a).rgb;
    c+=texture2D(source,v+b).rgb+texture2D(source,v-b).rgb;
    c*=.125;
    float peak=max(max(c.r,c.g),c.b);
    c*=mix(1.,smoothstep(.7,1.7,peak),threshold);
    gl_FragColor=vec4(min(c,vec3(7.)),1.);`);
  const composite=pass(`
    vec3 c=texture2D(source,v).rgb;
    vec3 soft=texture2D(outer,v).rgb;
    vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
    soft+=texture2D(outer,v+dx).rgb+texture2D(outer,v-dx).rgb;
    soft+=texture2D(outer,v+dy).rgb+texture2D(outer,v-dy).rgb;
    c+=.16*texture2D(inner,v).rgb+.094*soft;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  `);
  function draw(from,to,mat,r){
    uniforms.source.value=from.texture;
    uniforms.threshold.value=from===frame?1:0;
    uniforms.stepUV.value.set(r/from.width,r/from.height);
    quad.material=mat;renderer.setRenderTarget(to);renderer.render(quad,view);
  }
  return (scene,camera)=>{
    renderer.getDrawingBufferSize(size);
    frame.setSize(size.x,size.y);
    near.setSize(Math.ceil(size.x/2),Math.ceil(size.y/2));
    for(const t of [far,blur])t.setSize(Math.ceil(size.x/6),Math.ceil(size.y/6));
    renderer.setRenderTarget(frame);renderer.render(scene,camera);
    draw(frame,near,scatter,.75);
    draw(near,far,scatter,1.5);
    draw(far,blur,scatter,1.2);
    draw(frame,null,composite,8);
  };
}
