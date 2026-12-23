// Native slots are read afresh every tick. Unspawned ambush units keep their identity.
export const enemyKey=t=>t.ambush?t:t.slot+':'+t.type;

// Sweep the visible part of a forward attack, including any ground covered this tick.
// Let the game's normal collision receiver handle invulnerability, damage and deaths.
export function hitLane(engine,shot,start,end,radius,damage,vertical=radius,levelZ=0){
 for(const t of engine.enemies){
  const distance=shot.face*(t.x-shot.origin),key=enemyKey(t);
  if(!t.hp||t.dead||shot.hits.has(key)||distance<Math.max(0,start)||distance>end||
     Math.abs(t.y-shot.y)>radius||Math.abs((t.z||0)-levelZ)>vertical)continue;
  if(engine.hitEnemy(t,{x:t.x,y:t.y,z:t.z||0,face:shot.face},damage))shot.hits.add(key);
 }
}
