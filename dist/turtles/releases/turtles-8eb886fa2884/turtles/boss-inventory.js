import {BOSSES} from './boss-info.js';
import {getSave,storeBoss} from './native-storage.js';
import {NativeBossDriver} from './native-boss-driver.js';
export class BossInventory{
 constructor(){this.items=new Map();this.encounters=new Map();this.pending=new Set();this.seen=new Map();this.driver=null;this.loading=false;}
 async load(){for(const type of Object.keys(BOSSES)){const item=await getSave('boss:'+type);if(item?.state instanceof Uint8Array&&item.type===Number(type))this.items.set(Number(type),item);}}
 observe(e){
  for(const b of e.bosses.records.values()){
   const id=e.world.level+':'+b.slot+':'+b.type;
   if(!this.seen.has(id))this.seen.set(id,e.time);
   if(e.time-this.seen.get(id)>=1.5&&!this.items.has(b.type)&&b.hp>0&&b.hp<=0x7fff&&!this.encounters.has(id)){
    const p=e.world.enemies.find(p=>p.slot===b.slot&&p.type===b.type);
    if(p?.frame&&p.x>=8&&p.x<=248&&p.state>0)this.encounters.set(id,{type:b.type,slot:b.slot,level:e.world.level,max:b.max,state:new Uint8Array(e.gm.getState())});
   }
   if(b.hp===0&&!this.items.has(b.type)&&this.encounters.has(id)&&!this.pending.has(b.type)){
    const item=this.encounters.get(id);this.pending.add(b.type);
    storeBoss(item).then(()=>{this.items.set(b.type,item);this.encounters.delete(id);e.say(BOSSES[b.type]+' joined Dad’s inventory!',6);}).catch(()=>e.say('Boss collection could not save. Keep this game open and try again.',6)).finally(()=>this.pending.delete(b.type));
   }
  }
 }
 async select(e,type){
  if(this.loading||e.questions.round||!e.world?.active||e.world.dad.dead)return false;
  if(type!==null&&!this.items.has(type))return false;
  this.loading=true;const paused=e.paused;e.pause(true);
  try{this.driver?.stop();this.driver=null;if(type!==null){const driver=new NativeBossDriver(this.items.get(type));try{await driver.start(e);this.driver=driver;}catch(error){driver.stop();throw error;}}e.say(type===null?'Dad is Raphael again.':BOSSES[type]+' ready! Yellow: original attacks. Blue: missile storm.',5);return true;}
  finally{this.loading=false;e.pause(paused);}
 }
 stop(){this.driver?.stop();this.driver=null;this.encounters.clear();this.seen.clear();}
 snapshot(){return {specialCooldown:this.driver?Math.max(0,30-this.driver.specials.records.get(0x400).clock):0,items:[...this.items.keys()].map(type=>({type,name:BOSSES[type]})),selected:this.driver?.item.type??null,loading:this.loading};}
}
