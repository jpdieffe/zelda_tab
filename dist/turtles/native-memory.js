import {isBoss} from './boss-info.js';
// Turtles in Time (USA), original ROM SHA-256. Addresses checked against
// Yoshifanatic1/TMNT-IV---Turtles-In-Time-SNES-Disassembly and live SNES states.
export const ROM_SHA256='5b82cdd6f2da56f43680d6a5021faebe2e06036d30602c1a7917aa414cf8b5f4';
export const word=(r,a)=>r[a]|r[a+1]<<8;
export const signed=n=>n&0x8000?n-0x10000:n;
export const put=(r,a,v)=>{r[a]=v&255;r[a+1]=(v>>8)&255;};
export const romOffset=a=>(a>>>16)*0x8000+(a&0x7fff);
// Zero-based native stage IDs: Sewer Surfin' and Neon Night-Riders.
// The scenery scrolls underneath riders; their coordinates stay on screen.
export const ridingStage=level=>level===2||level===7;
function scrollDelta(from,to){
 // Layer 1 also displays effects. Starbase alternates between x=128 and
 // x=3968 during the UFO fight without moving the floor or the players.
 const delta=signed((to-from)&0xffff);
 return Math.abs(delta)<120?delta:0;
}
export function cameraScroll(previous,world){
 if(!previous||previous.level!==world.level||ridingStage(world.level))return {dx:0,dy:0};
 return {dx:scrollDelta(previous.cameraX,world.cameraX),dy:scrollDelta(previous.cameraY,world.cameraY)};
}
export function companionMinY(world,heldLane){
 // Big Apple's street starts at y=144. Never tether Michelle to Dad's lane;
 // native players can also reveal a higher accessible lane later in a stage.
 const lanes=[world.dad?.y,world.jj?.y,heldLane].filter(y=>Number.isFinite(y)&&y>=64&&y<=212);
 return Math.min(world.level===0?144:110,...lanes);
}
export function readWeapon(r,role){
 const slot=role==='dad'?0x5c0:0x6a0;
 // Native weapon collision objects have no visible frame. Their priority and
 // damage become nonzero only during the active part of a sai/sword swing.
 if(!word(r,slot+0x44)||!r[slot+0x49])return null;
 return {x:signed(word(r,slot+8)),y:signed(word(r,slot+12)),z:signed(word(r,slot+16)),range:word(r,slot+0x18),damage:r[slot+0x49]};
}
export function queuePlayerHit(r,slot,source,damage=4){
 const w=readWorld(r),p=slot===0x400?w.dad:slot===0x470?w.jj:null;
 if(!w.active||!p||p.dead||!p.type||p.invulnerable||word(r,slot+0x4e)||word(r,slot+0x5a)||Math.abs(p.z)>12)return false;
 // Native CODE_00DA33 consumes this ordinary punch collision, including
 // knockback, death and life loss. No enemy slot or player HP is overwritten.
 put(r,slot+0x4e,1);put(r,slot+0x4c,word(r,0x8c)===1?0x80:0x40);
 put(r,slot+0x50,source.x<p.x?0:1);put(r,slot+0x52,0);put(r,slot+0x56,damage);put(r,slot+0x58,0x6a0);
 return true;
}
export function stateBlock(state,name,size){
 const marker=new TextEncoder().encode(name+':'+String(size).padStart(6,'0')+':');
 outer:for(let p=0;p<=state.length-size-marker.length;p++){if(state[p]!==marker[0])continue;for(let i=1;i<marker.length;i++)if(state[p+i]!==marker[i])continue outer;return state.subarray(p+marker.length,p+marker.length+size);}
 throw new Error('The original game state is incomplete ('+name+').');
}
export function findMemory(heap,data,excludeStart=-1,excludeSize=0){
 let anchor=0,best=0;for(let i=0;i<=data.length-64;i+=64){const n=new Set(data.subarray(i,i+64)).size;if(n>best){best=n;anchor=i;}}
 if(best<8)throw new Error('Game memory is not ready yet.');
 const result=[];
 for(let pos=heap.indexOf(data[anchor]);pos>=0;pos=heap.indexOf(data[anchor],pos+1)){
  const base=pos-anchor;if(base<0||base+data.length>heap.length||base>=excludeStart&&base<excludeStart+excludeSize)continue;
  let match=true;for(let j=1;j<64;j++)if(heap[pos+j]!==data[anchor+j]){match=false;break;}
  if(match&&data.every((v,i)=>heap[base+i]===v))result.push(base);
 }
 return result;
}
export function readPlayer(r,slot){return {slot,type:word(r,slot+0x14),frame:word(r,slot),x:signed(word(r,slot+8)),y:signed(word(r,slot+12)),z:signed(word(r,slot+16)),state:word(r,slot+0x16),hp:word(r,slot+0x4a),face:word(r,slot+4)&0x20?-1:1,attack:word(r,slot+0x30)&4,invulnerable:word(r,slot+0x6e),dead:!word(r,slot+0x4a)};}
export function readWorld(r){
 const event=word(r,0x70),mode=word(r,0x32);
 // Neon Night-Riders uses events 22/23 for active hoverboard combat.
 const active=mode===6&&([10,24].includes(event)||word(r,0x82)===7&&[22,23].includes(event))&&!word(r,0x6a)&&!word(r,0x1870);
 const enemies=[];
 let bossActive=false;
 for(let slot=0x8d0;slot<0xcc0;slot+=0x70){
  const e=readPlayer(r,slot);e.boss=isBoss(e.type);e.priority=word(r,slot+0x44);e.hit=word(r,slot+0x46);e.cooldown=word(r,slot+0x5a);
  // CODE_039808 draws a flashing stage prompt in an enemy slot. Its
  // collision defaults include HP, but it has no damage handler.
  // Type 4 is a linked visual with a no-op handler (CODE_03AAB2).
  if(e.type===0xc4||e.type===4)continue;
  // Rat King owns the HP; his linked boat owns the collision receiver.
  // Do not expose the hull as another independently damageable enemy.
  if(e.type===0x14c)continue;
  if(e.type===0x14a){
   const hull=word(r,slot+0x40);
   if(hull===slot+0x3f0&&word(r,hull+0x14)===0x14c&&word(r,hull+0x40)===slot){
    const boat=readPlayer(r,hull);e.boss=true;e.hitSlot=hull;e.x=boat.x;e.y=boat.y;e.z=boat.z;e.frame||=boat.frame;
    e.hit=word(r,hull+0x46)||word(r,0x19f8);e.cooldown=Math.max(e.cooldown,word(r,hull+0x5a));
   }
  }
  if(!e.type||(!e.frame&&!e.boss)||!e.hp||e.hp>0x7fff)continue;
  // A boss flying out of view is still fighting, even while untargetable.
  if(e.boss)bossActive=true;
  if(e.x< -32||e.x>288||e.y<40||e.y>256)continue;
  enemies.push(e);
 }
 return {active,bossActive,mode,event,level:word(r,0x82),cameraX:word(r,0x17a0),cameraY:word(r,0x17b0),dad:readPlayer(r,0x400),jj:readPlayer(r,0x470),enemies};
}
export function queueCompanionHit(r,target,source,damage=4){
 const world=readWorld(r),e=world.enemies.find(e=>e.slot===target.slot&&e.type===target.type);
 if(!world.active||!e||e.hit||e.cooldown||!Number.isFinite(source.x)||!Number.isFinite(source.y)||Math.abs(e.x-source.x)>48||Math.abs(e.y-source.y)>18||Math.abs(e.z-(source.z||0))>30)return false;
 if(e.type===0x14a&&(!e.hitSlot||![4,7].includes(e.state)))return false;
 const slot=e.hitSlot||e.slot;
 // CODE_038277 consumes the queued collision. The enemy's own reaction then
 // calls CODE_048572: native damage, death animation, drops and room counts.
 put(r,slot+0x46,1);put(r,slot+0x4e,1);put(r,slot+0x4c,0);
 put(r,slot+0x50,source.face<0?1:0);put(r,slot+0x52,0);
 // CODE_0485A0 subtracts $56 from HP, preserving native deaths and room counts.
 put(r,slot+0x56,Number.isFinite(damage)?Math.max(1,Math.min(e.boss?16:0x7fff,Math.floor(damage))):4);put(r,slot+0x58,0x6a0);put(r,slot+0x6e,0x6a0);
 return true;
}
export function rgb(color){return [(color&31)*255/31,((color>>5)&31)*255/31,((color>>10)&31)*255/31,255];}
export function turtlePalette(rom,type){
 const start=romOffset(0x0992f9+(Math.max(2,Math.min(8,type))/2-1)*32)+2;
 return [[0,0,0,0],...Array.from({length:15},(_,i)=>rgb(word(rom,start+i*2)))];
}
export function turtlePieces(r,rom,slot){
 const raw=word(r,slot);if(!raw)return [];
 const offset=romOffset(0x080000|(raw|0x8000)),count=rom[offset];if(count>40)return [];
 return Array.from({length:count},(_,i)=>{
  const p=offset+1+i*4,prop=rom[p+3],tile=rom[p+2];
  return {x:(rom[p+1]<<24)>>24,y:(rom[p]<<24)>>24,tile:tile+(slot===0x470&&tile<0x60?0x30:0),size:prop&16?16:8,prop};
 });
}
export function enemyPieces(r,slot){
 let pointer=word(r,slot);if(!pointer)return [];
 const flags=r[slot+4]<<1;pointer=(pointer+((flags&128)?0x2000:0)+((flags&64)?0x4000:0))&65535;
 const count=r[pointer];if(count>64)return [];
 return Array.from({length:count},(_,i)=>{const a=pointer+1+i*7,base=r[a+5];let prop=base;if(r[slot+3]&128)prop=(prop&0xf1)|(r[slot+3]&14);return {x:signed(word(r,a)),y:signed(word(r,a+2)),tile:r[a+4]|(prop&1)<<8,prop,size:r[a+6]&1?16:8};});
}
export function rasterSprite(r,vram,pieces,palettes){
 const width=128,height=128,originX=64,originY=96,data=new Uint8ClampedArray(width*height*4);
 const base=(r[0x1e7e]&7)*0x4000,select=((r[0x1e7e]>>3)&3)+1;
 for(const p of [...pieces].reverse()){
  const pal=Array.isArray(palettes[0]?.[0])?palettes[(p.prop>>1)&7]:palettes;
  for(let y=0;y<p.size;y++)for(let x=0;x<p.size;x++){
   const dx=originX+p.x+x,dy=originY+p.y+y;if(dx<0||dx>=width||dy<0||dy>=height)continue;
   const sx=p.prop&64?p.size-1-x:x,sy=p.prop&128?p.size-1-y:y;
   const tile=(p.tile&255)+(sx>>3)+(sy>>3)*16;
   const address=(base+(p.tile&256?select*0x2000:0)+(tile&255)*32+(sy&7)*2)&65535,bit=7-(sx&7);
   const index=((vram[address]>>bit)&1)|(((vram[(address+1)&65535]>>bit)&1)<<1)|(((vram[(address+16)&65535]>>bit)&1)<<2)|(((vram[(address+17)&65535]>>bit)&1)<<3);
   if(index)data.set(pal[index],(dy*width+dx)*4);
  }
 }
 return {data,width,height,originX,originY};
}
export function enemyPalettes(r){return Array.from({length:8},(_,p)=>Array.from({length:16},(_,i)=>i?rgb(word(r,0x3300+p*32+i*2)):[0,0,0,0]));}
