import {word,put,romOffset,readPlayer,stateBlock,enemyPieces,enemyPalettes,rasterSprite,rgb} from './native-memory.js';
// Match CODE_028004's collision initialization. State zero then runs each
// soldier's original AI, animation, weapon, damage and death routines.
export function spawnNativeSoldier(r,rom,unit){
 const free=[];for(let slot=0x8d0;slot<0xcc0;slot+=0x70)if(!word(r,slot+0x14)&&!word(r,slot+0x3f0+0x14)&&!word(r,slot+0x7e0+0x14))free.push(slot);
 // Reserve room for the stage's own enemies and boss projectiles.
 if(free.length<3)return null;
 const slot=free.at(-1),type=unit.type,table=romOffset(0x02c08b)+type*4;
 r.fill(0,slot,slot+0x70);
 for(const [offset,value]of [[0x14,type],[8,unit.x],[12,unit.y],[0x12,unit.y],[0x44,rom[table]],[0x4a,rom[table+1]],[0x18,rom[table+3]],[0x5c,rom[table+6]&127]])put(r,slot+offset,value);
 r[slot+0x49]=rom[table+2];r[slot+0x1b]=rom[table+4];r[slot+0x1a]=rom[table+5];r[slot+0x48]=rom[table+7];
 put(r,slot+0x32,0);put(r,slot+0x42,unit.face<0?1:0);put(r,slot+4,unit.face<0?0x2020:0);
 unit.nativeSlot=slot;unit.nativeAge=0;return slot;
}
export function syncNativeSoldier(r,unit,dt){
 if(!unit.nativeSlot)return false;unit.nativeAge=(unit.nativeAge||0)+dt;
 const p=readPlayer(r,unit.nativeSlot);
 if(p.type!==unit.type){unit.hp=0;unit.fade=0;unit.retired=true;return true;}
 if(unit.nativeAge>.1&&!p.hp){unit.hp=0;unit.fade=0;return true;}
 Object.assign(unit,{x:p.x,y:p.y,z:p.z,face:p.face,hp:p.hp||unit.hp});return true;
}
export class NativeReinforcementArt{
 constructor(rom,state,live){
  this.reference=stateBlock(state,'RAM',131072).slice();this.vram=stateBlock(state,'VRA',65536).slice();this.live=live;this.canvases=new Map();this.slots=[];
  this.palettes=enemyPalettes(this.reference);
  for(const [palette,address]of [[3,0x0983b4],[4,0x0983d4],[5,0x0983f4]])this.palettes[palette]=Array.from({length:16},(_,i)=>i?rgb(word(rom,romOffset(address)+i*2)):[0,0,0,0]);
  // Suppress only promoted soldiers' OAM submissions. Their full native AI,
  // collisions and animations continue. Composite their original shared art
  // because some boss arenas replace the Foot Soldier palettes/VRAM.
  const hook=romOffset(0x0092fb),start=romOffset(0x01fe80);
  if(![0xe0,0xe0,4,0x90,0xf6].every((v,i)=>rom[hook+i]===v)||!rom.subarray(start,start+202).every(v=>v===255))throw Error('Unsupported original enemy drawing routine.');
  const code=[0xe0,0xe0,4,0xb0,4,0x5c,5,0x92,0];for(let i=0;i<27;i++)code.push(0xe0,255,255,0xd0,2,0x18,0x6b);code.push(0x5c,0,0x93,0);live.set(code,start);live.set([0x5c,0x80,0xfe,1,0xea],hook);this.table=start+9;
 }
 sync(r,waves){
  this.slots=[];for(const wave of waves)for(const unit of wave.units)if(unit.nativeSlot&&!unit.retired&&word(r,unit.nativeSlot+0x14)===unit.type)for(const offset of [0,0x3f0,0x7e0])this.slots.push(unit.nativeSlot+offset);
  this.slots=[...new Set(this.slots)];for(let i=0;i<27;i++)put(this.live,this.table+i*7+1,this.slots[i]??0xffff);
 }
 draw(c,r){
  const actors=this.slots.map(slot=>readPlayer(r,slot)).filter(p=>p.type&&p.frame).sort((a,b)=>a.y-b.y);
  for(const p of actors){this.reference.set(r.subarray(p.slot,p.slot+0x70),p.slot);const pixels=rasterSprite(this.reference,this.vram,enemyPieces(this.reference,p.slot),this.palettes);let canvas=this.canvases.get(p.slot);if(!canvas){canvas=document.createElement('canvas');canvas.width=canvas.height=128;this.canvases.set(p.slot,canvas);}canvas.getContext('2d').putImageData(new ImageData(pixels.data,128,128),0,0);c.drawImage(canvas,Math.round(p.x-64)*2,Math.round(p.y+p.z-96)*2,256,256);}
 }
}
