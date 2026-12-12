// A quiet pentatonic score changes register and pulse during a duel.
export function sound(){
  let ctx,master,rain,next=0,bar=0,muted=false;
  function wake(){
    if(!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);
      master.gain.value=muted?0:.65;
      const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      rain=ctx.createGain();rain.gain.value=.039;src.buffer=buffer;src.loop=true;
      filter.frequency.value=1300;src.connect(filter).connect(rain).connect(master);src.start();
    }
    ctx.resume();
  }
  function tone(hz,len=.32,volume=.11,type='sine',delay=0,end=hz){
    if(!ctx||muted)return;
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),a=ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
    o.connect(a).connect(master);a.gain.setValueAtTime(.0001,t);
    a.gain.exponentialRampToValueAtTime(volume,t+.016);a.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.start(t);o.stop(t+len+.02);
  }
  function cue(kind){
    if(kind==='bell'||kind==='win'){
      [1,2.01,2.73,4.11,5.42].forEach((n,i)=>tone((kind==='bell'?196:246)*n,4-i*.7,.22/(i+1)));
    }else if(kind==='draw'||kind==='sheathe'){
      tone(1220,.29,.09,'triangle',0,kind==='draw'?2610:420);
      tone(1810,.38,.047,'sine',.18);
    }else if(kind==='warn')tone(610,.32,.19,'sine',0,1220);
    else if(kind==='counter'||kind==='guard')tone(1360,.44,.15,'triangle');
    else if(kind==='art'||kind==='vanish')tone(148,1.15,.21,'triangle',0,822);
    else if(kind==='hurt'||kind==='impact')tone(119,.45,.38,'triangle',0,31);
    else tone(kind==='hit'?290:490,.16,.115,'triangle',0,70);
  }
  function tick(index,boss){
    if(!ctx||ctx.currentTime<next||muted)return;
    rain.gain.value=index===3?.012:index===4?.06:.038;
    const root=[146.83,164.81,130.81,110,138.59][index];
    const note=[0,7,12,15,10,7,3,0,7,10,19,15,12,10,7,3][bar%16];
    if(bar%4===0)tone(root/2,3.8,.096);
    if(boss)tone(100,.27,.21,'sine',0,38);
    if(boss||bar%4!==3)tone(root*2**(note/12),1.85,.067,'triangle');
    next=ctx.currentTime+(boss?.36:.83);bar++;
  }
  return {wake,cue,tick,pause:()=>ctx?.suspend(),mute(v){muted=v;if(master)master.gain.value=v?0:.65;}};
}
