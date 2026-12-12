import {isBoss} from './boss-info.js';
import {word,put,signed,romOffset,stateBlock,findMemory,readPlayer,readWorld,enemyPieces,enemyPalettes,rasterSprite,queueCompanionHit} from './native-memory.js';
import {bossBackground} from './boss-background.js';
import {BossBattles} from './boss-battles.js';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// A second native core retains the boss's entire original encounter: multipart
// sprites, animation scripts, projectiles, AI attack selection and hurt states.
// Only inputs/targets and the resulting collisions are bridged to the live game.
export class NativeBossDriver{
 constructor(item){this.item=item;this.attackLeft=0;this.mode='attack';this.targets=new Map();this.sprites=[];this.lastDadHP=null;this.lastBossHP=null;this.clock=0;this.specials=new BossBattles();this.canvasCache=new Map();this.mirror=1;}
 get ram(){return this.gm.Module.HEAPU8.subarray(this.ramPointer,this.ramPointer+131072);}
 get vram(){return this.gm.Module.HEAPU8.subarray(this.vramPointer,this.vramPointer+65536);}
 async start(e){
  this.frame=document.createElement('iframe');this.frame.title='Boss animation';this.frame.tabIndex=-1;this.frame.setAttribute('aria-hidden','true');this.frame.style.cssText='position:fixed;width:512px;height:448px;left:-10000px;top:0;pointer-events:none';this.frame.src=new URL('./native.html',import.meta.url);document.body.append(this.frame);
  const deadline=performance.now()+90000;while(!this.frame.contentWindow?.nativeReady){if(performance.now()>deadline)throw Error('Boss form could not load. Try switching again.');await wait(100);}
  this.gm=this.frame.contentWindow.EJS_emulator.gameManager;this.gm.functions.setKeyboardEnabled(0);
  const al=this.gm.Module.AL?.currentCtx;if(al)al.gain.gain.value=0;
  this.gm.loadState(this.item.state.slice());this.gm.toggleMainLoop(1);await wait(240);this.gm.toggleMainLoop(0);
  const [size,start]=this.gm.functions.saveStateInfo().split('|').map(Number),heap=this.gm.Module.HEAPU8,state=heap.slice(start,start+size);
  const ram=findMemory(heap,stateBlock(state,'RAM',131072),start,size),vram=findMemory(heap,stateBlock(state,'VRA',65536),start,size),rom=findMemory(heap,e.rom);
  if(ram.length!==1||vram.length!==1||rom.length!==1)throw Error('Boss memory could not connect.');
  [this.ramPointer]=ram;[this.vramPointer]=vram;[this.romPointer]=rom;
  // Prevent native HUD sprite indexing from overflowing the original HP range.
  for(const address of [0x029755,0x029770])heap[this.romPointer+romOffset(address)]=0x6b;
  const entry=word(e.rom,romOffset(0x01a549)+this.item.type-2)+1;this.entry=this.romPointer+romOffset(0x030000|entry);this.entryByte=heap[this.entry];
  const r=this.ram,s=this.item.slot;
  for(let slot=0x8d0;slot<0xcc0;slot+=0x70)if(slot!==s&&word(r,slot+0x14)>=0x130&&!isBoss(word(r,slot+0x14))&&word(r,slot+0x40)!==s){for(const offset of [0,0x3f0,0x7e0])r.fill(0,slot+offset,slot+offset+0x70);}
  this.nativeMax=Math.max(1,Math.round(this.item.max*6/50));put(r,s+0x4a,this.nativeMax);this.lastBossHP=this.nativeMax;
  const p=readPlayer(r,s);this.offset={x:128-p.x,y:e.world.dad.y-p.y};this.lastDadHP=e.world.dad.hp;
  this.specials.records.set(0x400,{slot:0x400,type:this.item.type,hp:e.world.dad.hp,max:48,half:false,clock:0,special:null});
  this.ready=true;this.gm.toggleMainLoop(1);this.setRunning(false);
 }
 setRunning(value){if(!this.gm)return;this.gm.Module.HEAPU8[this.entry]=value?this.entryByte:0x6b;}
 action(type){if(!this.ready)return false;if(type==='attack'){this.attackLeft=Math.max(this.attackLeft,3);return true;}if(type==='power'){const b=this.specials.records.get(0x400);if(b.special||b.clock<29.99)return false;b.requested=true;return true;}return false;}
 step(e,dt){
  if(!this.ready)return;this.gm.toggleMainLoop(e.paused||!e.world.active?0:1);if(e.paused||!e.world.active)return;
  const r=this.ram,s=this.item.slot,dad=e.world.dad,data=e.inputs.dad;
  this.attackLeft=Math.max(0,this.attackLeft-dt);if(data.attack)this.action('attack');
  // Read native player damage before repositioning targets for the next frame.
  for(const [slot,target]of this.targets){const hp=word(r,slot+0x4a);if(hp<48){const live=e.enemies.find(t=>t.slot===target.slot&&t.type===target.type);if(live)e.hitEnemy(live,{...live,face:readPlayer(r,s).face},Math.min(16,48-hp));}put(r,slot+0x4a,48);}
  const b=readPlayer(r,s);if(!b.type||!b.hp){this.attackLeft=0;put(r,s+0x4a,this.nativeMax);}
  const recent=performance.now()-data.at<700;
  if(recent&&(data.x||data.y)){
   const x=clamp(dad.x+data.x*95*dt,12,244),y=clamp(dad.y+data.y*70*dt,110,210);if(data.x&&[0x14a,0x152].includes(this.item.type))this.mirror=data.x>0?-1:1;this.offset.x=x-b.x*this.mirror;this.offset.y=y-b.y;
   if(data.x){b.face=Math.sign(data.x);put(r,s+0x42,b.face<0?1:0);put(r,s+4,b.face<0?word(r,s+4)|0x2020:word(r,s+4)&~0x2020);}
  }
  const x=clamp(b.x*this.mirror+this.offset.x,10,246),y=clamp(b.y+this.offset.y,110,212);
  this.offset.x=x-b.x*this.mirror;this.offset.y=y-b.y;
  put(e.ram,dad.slot+8,x);put(e.ram,dad.slot+12,y);put(e.ram,dad.slot+16,clamp(b.z,-90,0));put(e.ram,dad.slot+4,b.face<0?word(e.ram,dad.slot+4)|0x2020:word(e.ram,dad.slot+4)&~0x2020);
  if(this.lastDadHP!==null&&dad.hp<this.lastDadHP){const native=readWorld(r).enemies.find(t=>t.slot===s);if(native)queueCompanionHit(r,native,{...native,face:-b.face},this.lastDadHP-dad.hp);}
  this.lastDadHP=dad.hp;
  const candidates=e.enemies.filter(t=>t.hp>0&&t.x>=0&&t.x<=256).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  this.targets.clear();
  for(const [i,slot]of [0x400,0x470].entries()){
   const target=candidates[i]||candidates[0];put(r,slot+0x4a,48);put(r,slot+0x14,i?2:8);if(!target)put(r,slot+8,-200);
   if(target){this.targets.set(slot,{slot:target.slot,type:target.type});put(r,slot+8,clamp((target.x-this.offset.x)/this.mirror,-24,280));put(r,slot+12,clamp(target.y-this.offset.y,110,212));put(r,slot+16,target.z||0);}
   for(const a of [6,10,0x1c,0x1e,0x20,0x22])put(r,slot+a,0);
  }
  this.setRunning(this.attackLeft>0&&candidates.length>0);
  const special=this.specials.records.get(0x400);special.hp=dad.hp;
  // Same growth, explosion and missile storm as the enemy boss, now hitting foes.
  const charged=special.clock+dt>=30;if(charged&&!special.requested)special.clock=30-dt-.00001;
  this.specials.step(dt,e.world,e.ram,candidates.map(t=>({...t,role:String(t.slot)})),(target,source)=>e.hitEnemy(target,{...target,face:source.x<target.x?1:-1},16),text=>e.say(text.replace('Get ready to dodge!','Dad’s missile storm!'),4));
  if(special.special)special.requested=false;
  this.capture();
 }
 capture(){
  const r=this.ram,palettes=enemyPalettes(r);this.sprites=[];
  for(let slot=0x8d0;slot<0x14a0;slot+=0x70){const p=readPlayer(r,slot);if(!p.type||!p.frame||p.x<-128||p.x>384)continue;const pieces=enemyPieces(r,slot);if(!pieces.length)continue;
   const pixels=rasterSprite(r,this.vram,pieces,palettes);let canvas=this.canvasCache.get(slot);if(!canvas){canvas=document.createElement('canvas');canvas.width=canvas.height=128;this.canvasCache.set(slot,canvas);}canvas.getContext('2d').putImageData(new ImageData(pixels.data,128,128),0,0);this.sprites.push({p,canvas});
  }
  if([0x14a,0x152].includes(this.item.type)){if(!this.background){this.background=document.createElement('canvas');this.background.width=256;this.background.height=224;}this.background.getContext('2d').putImageData(new ImageData(bossBackground(r,this.vram),256,224),0,0);}
 }
 draw(c){if(!this.ready)return;c.save();c.beginPath();c.rect(0,64,512,358);c.clip();c.translate(this.offset.x*2,this.offset.y*2);c.scale(this.mirror,1);if(this.background)c.drawImage(this.background,0,0,512,448);for(const {p,canvas}of this.sprites.sort((a,b)=>a.p.y-b.p.y))c.drawImage(canvas,Math.round(p.x-64)*2,Math.round(p.y+p.z-96)*2,256,256);c.restore();const forms={[this.item.type]:{frames:[this.sprites.find(s=>s.p.slot===this.item.slot)?.canvas].filter(Boolean)}};this.specials.draw(c,forms,{hud:false});}

 stop(){this.ready=false;this.gm?.toggleMainLoop(0);this.frame?.remove();this.frame=null;}
}
