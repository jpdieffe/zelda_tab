// Use the emulator's mixer so powers follow its volume and reach phone audio.
export function playPowerSound(mixer,kind){
 const ctx=mixer?.audioCtx;if(!ctx||!mixer.gain)return false;
 const now=ctx.currentTime;
 const tone=(when,hz,end,duration,type,volume)=>{
  const osc=ctx.createOscillator(),gain=ctx.createGain(),start=now+when;
  osc.type=type;osc.frequency.setValueAtTime(hz,start);osc.frequency.exponentialRampToValueAtTime(end,start+duration);
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+.018);gain.gain.exponentialRampToValueAtTime(.001,start+duration);
  osc.connect(gain);gain.connect(mixer.gain);osc.start(start);osc.stop(start+duration+.02);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
 };
 if(kind==='swarm'){
  for(let i=0;i<12;i++)tone(i*.08,220*2**((i%7)/7),660*2**((i%5)/5),.28,'triangle',.055);
 }else if(kind==='rainbow'){
  tone(0,180,1800,.95,'sine',.13);
  for(const [i,hz]of [523.25,659.25,783.99,1046.5,1318.51,1567.98,2093].entries())tone(.05+i*.105,hz,hz*1.006,.48,'triangle',.12);
  for(const hz of [523.25,659.25,783.99,1046.5])tone(.8,hz,hz, .6,'sine',.07);
 }else if(kind==='crunch'){
  tone(0,85,42,.35,'sawtooth',.1);tone(.36,210,28,.28,'sawtooth',.2);tone(.36,63,25,.4,'triangle',.2);
 }
 return true;
}
