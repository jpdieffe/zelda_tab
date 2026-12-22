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
 if(kind==='toast'){
  tone(0,160,940,.14,'triangle',.13);
  tone(.08,1479,1479,.44,'sine',.075);
  tone(.095,2200,2210,.28,'sine',.03);
 }else if(kind==='socks'){
  for(let i=0;i<8;i++)tone(i*.09,180+i*28,360+i*57,.15,'sine',.085);
 }else if(kind==='bunnies'){
  tone(0,70,235,.54,'triangle',.1);
  for(let i=0;i<4;i++)tone(.09+i*.14,530,146,.13,'sine',.075);
 }else if(kind==='ribbon'){
  for(let i=0;i<10;i++)tone(i*.074,450+i*45,270,.09,'triangle',.055);
 }else if(kind==='quack'){
  for(let i=0;i<4;i++){
   tone(i*.19,420,192,.14,'sawtooth',.04);
   tone(i*.19,840,384,.14,'triangle',.054);
  }
 }else if(kind==='gust'){
  tone(0,512,1650,.46,'sine',.052);tone(.37,1650,270,.34,'sine',.043);
 }else if(kind==='ring'){
  for(let i=0;i<4;i++)for(const hz of [988,1480])tone(i*.19,hz,hz*.99,.22,'sine',.054);
 }else if(kind==='sonic'){
  // Four pitch sweeps follow the four visible pressure fronts.
  for(let i=0;i<4;i++){
   tone(i*.19,620-i*57,105,.29,'sawtooth',.044);
   tone(i*.19,245-i*23,49,.38,'triangle',.12);
   tone(i*.19+.035,860,330,.20,'sine',.055);
  }
 }else if(kind==='honey'){
  for(let i=0;i<8;i++)tone(.103*i,124+i%3*28,380+i%4*72,.13,'sine',.085);
 }else if(kind==='flame'){
  for(let i=0;i<7;i++)tone(i*.11,94+i%3*21,34,.34,'sawtooth',.042);
 }else if(kind==='swarm'){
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
