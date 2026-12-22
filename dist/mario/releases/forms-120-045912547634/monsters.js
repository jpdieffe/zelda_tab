import {player,sceneKey} from './engine.js';
import {M} from './memory.js';
import {tileAt} from './weapons.js';
import {BY_KEY} from './copy-forms/forms.js';
import {drawMonster} from './monster-art.js';

export const MONSTERS={
  slime: {name:'Goo Eye',     hint:'Bounces',        color:'#acfa58',w:9,h:8, speed:1.2,jump:3.6,copy:'enemy-39'},
  bat:   {name:'Fang Bat',    hint:'Swoops',         color:'#d99aff',w:8,h:7, speed:1.5,copy:'enemy-4c'},
  squid: {name:'UFO Squid',   hint:'Dives at Dad',   color:'#5ef6ee',w:9,h:8, speed:1.1,copy:'enemy-62'},
  dog:   {name:'Rocket Pup',  hint:'Blasts across',  color:'#ffad52',w:10,h:7,speed:2.9,copy:'enemy-3b'},
  boot:  {name:'Spring Boot', hint:'Jumps high',     color:'#ff828d',w:8,h:9, speed:1.4,jump:5.3,copy:'shoe'},
  wheel: {name:'Buzz Wheel',  hint:'Rolls fast',     color:'#ffda59',w:9,h:9, speed:2.1,jump:0,copy:'enemy-68'},
  cube:  {name:'Ice Chomp',   hint:'Drops on you',   color:'#91ceff',w:9,h:9, speed:0,jump:4,copy:'enemy-32'},
  king:  {name:'Jelly King',  hint:'Giant · 3 hits', color:'#ff95cf',w:16,h:16,speed:.85,jump:4.2,copy:'enemy-4b'}
};
export const SWARMS={
  stampede:{name:'Stampede',count:12,gap:12,kinds:['wheel','boot','slime']},
  air:{name:'Air Raid',count:16,gap:9,kinds:['bat','squid','dog']},
  rain:{name:'Monster Rain',count:18,gap:8,kinds:['cube','slime','boot']},
  chaos:{name:'Total Chaos',count:32,gap:6,kinds:Object.keys(MONSTERS)}
};
export const LIMIT=48;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

// Dad's encounters live in this room only. Never allocate a native enemy slot
// or write the extra monsters to the family's saved adventure.
export class MonsterWaves {
  constructor(kids){
    this.kids=kids;
    this.engine=kids.engine;
    this.serial=0;
    this.clear();
  }
  clear(){
    this.active=[];
    this.pending=[];
    this.scene=null;
    this.time=0;
  }
  get count(){return this.active.length+this.pending.length;}
  available(){return this.kids.playable()&&!this.kids.levelPowers.ended();}
  spawn(key){
    const wave=Object.hasOwn(SWARMS,key)?SWARMS[key]:null;
    if(!wave&&!Object.hasOwn(MONSTERS,key))return false;
    const count=wave?.count??1;
    if(!this.available()||this.count+count>LIMIT)return false;
    this.scene=sceneKey(this.engine.nes[0]);
    for(let i=0;i<count;i++){
      const kind=wave?wave.kinds[i%wave.kinds.length]:key;
      this.pending.push({kind,at:this.time+i*(wave?.gap??0),index:i,rain:key==='rain',both:key==='air'||key==='chaos'});
    }
    this.pending.sort((a,b)=>a.at-b.at);
    return true;
  }
  enter({kind,index,rain,both},p){
    const spec=MONSTERS[kind],id=++this.serial;
    const dx=p.x+8-p.cameraX;
    // Singles enter from the far side. Alternate sides for aerial and mixed waves.
    let dir=dx<128?-1:1;
    if(both&&index%2&&dx>60&&dx<196)dir=-dir;
    const edge=dir===1?spec.w:256-spec.w;
    let x=edge,y=84+(index*29)%52;
    if(kind==='bat')y=92+(index*23)%52;
    if(kind==='squid')y=40+(index*19)%52;
    if(kind==='dog')y=clamp(p.y+24-p.cameraY-index%3*20,50,178);
    if(rain||kind==='cube'){
      x=rain?18+(index*83)%220:clamp(dx,16,240);
      y=spec.h;
      if(p.y+32-p.cameraY<70&&Math.abs(dx-x)<54)x=dx<128?190:66;
    }
    const m={
      key:'monster:'+id,virtual:true,kind,form:BY_KEY.get(spec.copy),
      x:x+p.cameraX,y:y+p.cameraY,base:y+p.cameraY,dir,vy:0,
      age:0,flash:0,hp:kind==='king'?3:1
    };
    this.active.push(m);
    this.kids.burst(m.x,m.y,spec.color,6);
  }
  targets(){return this.active.filter(m=>!m.flash);}
  hit(m){
    const index=this.active.indexOf(m);
    if(index<0||m.flash)return false;
    const spec=MONSTERS[m.kind];
    this.kids.burst(m.x,m.y,spec.color,14);
    this.engine.weapons.sound(m.x,m.y,M.Sound_QLevel1,8);
    if(--m.hp>0){m.flash=24;m.vy=-3;return true;}
    this.active.splice(index,1);
    this.kids.stats.hits++;
    return true;
  }
  ground(m,spec,nes){
    const {w,h,speed,jump}=spec;
    const solid=(x,y)=>tileAt(nes,x,y)?.solid;
    const next=m.x+speed*m.dir;
    if(speed&&(solid(next+w*m.dir,m.y+h-2)||solid(next+w*m.dir,m.y))){
      if(m.vy>=0)m.vy=-4.5;
    }else m.x=next;
    m.vy=Math.min(4,m.vy+.18);
    const bottom=m.y+h+m.vy;
    if(m.vy>=0&&(solid(m.x-w+2,bottom)||solid(m.x+w-2,bottom))){
      m.y=Math.floor(bottom/16)*16-h;
      m.vy=-jump;
    }else m.y+=m.vy;
  }
  move(m,spec,p,nes){
    const t=m.age;
    switch(m.kind){
      case 'bat':
        m.x+=m.dir*spec.speed;
        m.y=m.base+Math.sin(t*.065)*42;
        break;
      case 'dog':
        m.x+=m.dir*spec.speed;
        m.y=m.base+Math.sin(t*.16)*5;
        break;
      case 'squid':
        if(t<52){
          m.x+=m.dir*spec.speed;
          m.y=m.base+Math.sin(t*.15)*8;
        }else{
          if(t===52){
            const dx=p.x+8-m.x,dy=p.y+24-m.y,speed=2.35/Math.max(1,Math.hypot(dx,dy));
            m.vx=dx*speed;m.vy=dy*speed;
          }
          m.x+=m.vx;m.y+=m.vy;
        }
        break;
      case 'cube':
        // Shake above the landing spot, then slam down and spring back up.
        if(t<38)m.y=m.base+Math.round(Math.sin(t)*2);
        else if(m.vy<0)m.y+=m.vy;
        else this.ground(m,spec,nes);
        break;
      default:this.ground(m,spec,nes);
    }
  }
  contact(m,p,mem){
    if(m.flash)return;
    const jet=this.kids.jet;
    if(jet.active){
      if(Math.hypot(jet.x-m.x,jet.y-m.y)<36)this.hit(m);
      return;
    }
    const feet=p.y+32,forms=this.engine.forms;
    if(p.x+14<=m.left||p.x+2>=m.right||feet<=m.top||feet-p.height>=m.bottom)return;
    if(mem[0x553]||forms.form.invulnerable||forms.shell||forms.slam||forms.dashTime>0){
      this.hit(m);
    }else if(p.vy>0&&feet<=m.y+2){
      this.hit(m);
      mem[M.Player_YVel]=(-56)&255;
      mem[M.Player_InAir]=1;
    }else if(m.age>24)forms.queueHurt();
  }
  step(){
    if(!this.count||this.engine.paused)return;
    const nes=this.engine.nes[0];
    if(this.kids.levelPowers.ended()||sceneKey(nes)!==this.scene){this.clear();return;}
    if(!this.kids.playable())return;
    const p=player(nes);
    while(this.pending[0]?.at<=this.time&&this.active.length<16)this.enter(this.pending.shift(),p);
    this.time++;
    // Hits can remove an actor immediately, including during a stomp.
    for(const m of [...this.active]){
      const spec=MONSTERS[m.kind];
      m.age++;
      if(m.flash)m.flash--;
      this.move(m,spec,p,nes);
      m.left=m.x-spec.w;m.right=m.x+spec.w;m.top=m.y-spec.h;m.bottom=m.y+spec.h;
      if(m.age>540||m.right<p.cameraX-8||m.left>p.cameraX+264||m.bottom<p.cameraY-8||m.top>p.cameraY+216){
        this.active.splice(this.active.indexOf(m),1);
        continue;
      }
      this.contact(m,p,nes.cpu.mem);
    }
  }
  draw(ctx){
    for(const m of this.active){
      if(m.flash%6>=3)continue;
      drawMonster(ctx,m.kind,Math.round(m.x),Math.round(m.y),m.age,m.dir,m.hp);
    }
  }
}
