// Six authored poses: rest, anticipation, wind-up, contact, follow-through, settle.
export const ATTACK_TIMES={melee:[.08,.15,.15,.16,.13,.17],special:[.10,.17,.19,.20,.17,.19]};
export const attackDuration=kind=>ATTACK_TIMES[kind].reduce((a,b)=>a+b,0);
export const attackContact=kind=>ATTACK_TIMES[kind].slice(0,3).reduce((a,b)=>a+b,0);
export function animalFrame({kind='idle',elapsed=0,walk=0}={}){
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
