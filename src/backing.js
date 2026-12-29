/** Audio positions are in source seconds; transport positions are exercise seconds. */
export function backingSegment(session,cycle,duration,{offset=0,ratio=1}={}){
  if(!(ratio>0)||!(duration>0))return null;
  const length=session.end-session.start;
  const cycleStart=session.anchor+(cycle*length-session.offset)/session.rate;
  let at=Math.max(session.anchor,cycleStart);
  let source=(session.start+(at-cycleStart)*session.rate)*ratio+offset;
  const rate=session.rate*ratio;
  if(source<0){at+=-source/rate;source=0;}
  const end=Math.min(cycleStart+length/session.rate,at+(duration-source)/rate);
  return end>at&&source<duration?{at,source,end,rate,duration:(end-at)*rate}:null;
}
export class BackingTrack {
  constructor(audio){this.audio=audio;this.sources=new Set();this.buffer=null;this.options={};this.cycle=0;}
  set(buffer,options={}){this.cancel();this.buffer=buffer;this.options=options;}
  begin(){this.cancel();this.cycle=0;}
  schedule(session,now,to){
    if(!this.buffer||this.options.enabled===false)return;
    const length=session.end-session.start;
    const current=Math.max(0,Math.floor(((now-session.anchor)*session.rate+session.offset)/length));
    this.cycle=Math.max(this.cycle,current);
    while((session.loop||this.cycle===0)&&session.anchor+(this.cycle*length-session.offset)/session.rate<to){
      const part=backingSegment(session,this.cycle++,this.buffer.duration,this.options);
      if(!part||part.end<=now)continue;
      if(part.at<now){part.source+=(now-part.at)*part.rate;part.duration-=(now-part.at)*part.rate;part.at=now;}
      if(part.duration<=0)continue;
      const ctx=this.audio.context,source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=this.buffer;source.playbackRate.value=part.rate;
      gain.gain.value=this.options.volume??.6;source.connect(gain);gain.connect(this.audio.backingOutput);
      source.onended=()=>{this.sources.delete(source);source.disconnect();gain.disconnect();};this.sources.add(source);
      source.start(part.at,part.source,part.duration);source.stop(part.end);
    }
  }
  cancel(){for(const source of this.sources)try{source.stop();}catch{/* Already ended. */}this.sources.clear();}
}
