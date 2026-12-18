// Six authored poses: rest, anticipation, wind-up, contact, follow-through, settle.
export const ATTACK_TIMES={melee:[.08,.15,.15,.16,.13,.17],special:[.10,.17,.19,.20,.17,.19]};
export const attackDuration=kind=>ATTACK_TIMES[kind].reduce((a,b)=>a+b,0);
export const attackContact=kind=>ATTACK_TIMES[kind].slice(0,3).reduce((a,b)=>a+b,0);
// Five short sequences drawn from each creature's authored poses. The
// first pose hits immediately. Later frames follow through into the next move.
export const COMBO=[
 {name:'Strike',duration:.20,frames:[9,10,11,6]},
 {name:'Sweep',duration:.22,frames:[8,9,10,7]},
 {name:'Rise',duration:.24,frames:[13,14,15,16,11]},
 {name:'Dive',duration:.22,frames:[8,10,9,11]},
 {name:'Slam',duration:.34,frames:[15,16,8,9,10,11]},
];
export function comboAttack(animal,level,combo){
 return {kind:'melee',animal,level,combo,elapsed:0,duration:COMBO[combo-1].duration};
}
export function animalFrame({kind='idle',elapsed=0,walk=0,combo}={}){
 if(kind==='melee'&&combo){
  const {frames,duration}=COMBO[combo-1];
  return frames[Math.min(frames.length-1,Math.floor(elapsed/duration*frames.length))];
 }
 if(kind==='melee'||kind==='special'){
  let end=0;const times=ATTACK_TIMES[kind];
  for(let i=0;i<times.length;i++){end+=times[i];if(elapsed<end)return (kind==='melee'?6:12)+i;}
  return (kind==='melee'?6:12)+5;
 }
 return kind==='walk'?Math.floor(Math.max(0,walk)*10)%6:0;
}
export function newAnimalAttack(kind,animal,level){return {kind,animal,level,elapsed:0,duration:attackDuration(kind)};}
export function animationEffect(kind,type){
 const builtIn=type==='crunch'?.36:type==='rainbow'?.08:.18;
 return {windup:Math.max(0,attackContact(kind)-builtIn),action:kind};
}
