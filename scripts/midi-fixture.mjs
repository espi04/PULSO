export function vlq(value) { const result=[value&127]; while(value=Math.floor(value/128))result.unshift((value&127)|128); return result; }
const u16=n=>[n>>8&255,n&255],u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
const ascii=s=>[...s].map(c=>c.charCodeAt(0));
export function midiFile(tracks, {format=tracks.length===1?0:1,ppqn=480}={}) {
  return new Uint8Array([...ascii('MThd'),...u32(6),...u16(format),...u16(tracks.length),...u16(ppqn),...tracks.flatMap(track=>[...ascii('MTrk'),...u32(track.length),...track])]);
}
export function makeMidi({notes=[],tempos=[{tick:0,us:500000}],bars=2,numerator=4,denominator=4,ppqn=480,channel=9}={}){
  const events=[{tick:0,data:[255,88,4,numerator,Math.log2(denominator),24,8]},...tempos.map(t=>({tick:t.tick,data:[255,81,3,t.us>>16&255,t.us>>8&255,t.us&255]}))];
  for(const n of notes){events.push({tick:n.tick,data:[0x90+(n.channel??channel),n.note,n.velocity??100]});events.push({tick:n.tick+60,data:[0x80+(n.channel??channel),n.note,0]});}
  events.push({tick:bars*numerator*4/denominator*ppqn,data:[255,47,0]});
  events.sort((a,b)=>a.tick-b.tick);let last=0;
  return midiFile([events.flatMap(e=>{const delta=e.tick-last;last=e.tick;return [...vlq(delta),...e.data];})],{ppqn});
}
