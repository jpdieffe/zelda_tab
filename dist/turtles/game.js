export const ROLES=['dad','jj','michelle'];
export const TURTLES={dad:{name:'Dad',turtle:'Raphael',color:'#f26363',weapon:'sai'},jj:{name:'JJ',turtle:'Leonardo',color:'#6daaff',weapon:'swords'},michelle:{name:'Michelle',turtle:'Donatello',color:'#c69aff',weapon:'staff'}};
export const VILLAINS=['foot','mouser','bebop','rocksteady','krang','shredder'];
export const NAMES={foot:'Foot Soldier',mouser:'Mouser',bebop:'Bebop',rocksteady:'Rocksteady',krang:'Krang',shredder:'Shredder'};
export const STAGES=[
  {name:'Streets of New York',theme:'street',boss:'bebop',line:'Clear the streets. Bebop is blocking the way!'},
  {name:'Sewer Surfin’',theme:'sewer',boss:'rocksteady',line:'Follow the tunnels and stop Rocksteady.'},
  {name:'Rooftop Rumble',theme:'roof',boss:'shredder',line:'Take back the rooftops from the Foot Clan.'},
  {name:'Mouser Factory',theme:'factory',boss:'krang',line:'Shut down Krang’s Mouser factory.'},
  {name:'Technodrome Trouble',theme:'tech',boss:'rocksteady',line:'Break through the Technodrome’s defenses.'},
  {name:'Shredder’s Showdown',theme:'tech',boss:'shredder',line:'One last fight. Bring the whole team!'},
];
export const SAVE_KEY='turtles-family-adventure-v1';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.35);
const blankInput=()=>({x:0,y:0,attack:false,age:0});
export class TurtleGame{
  constructor({random=Math.random,checkpoint=null}={}){
    this.random=random;this.time=0;this.stage=0;this.arena=0;this.score=0;this.paused=false;this.over=false;this.won=false;this.nextId=1;this.effects=[];this.notice='COWABUNGA!';this.noticeTime=3;this.healCooldown=0;this.transformCooldown=0;this.disguise=null;
    this.players=Object.fromEntries(ROLES.map((role,i)=>[role,{role,x:230+i*85,y:330+i*30,hp:100,maxHp:100,connected:role==='dad',face:1,attack:0,attackHit:false,cooldown:0,invulnerable:0,respawn:0,walk:0,ko:0}]));
    this.inputs=Object.fromEntries(ROLES.map(role=>[role,blankInput()]));
    if(validCheckpoint(checkpoint)){this.stage=checkpoint.stage;this.arena=checkpoint.arena;this.score=checkpoint.score;this.disguise=checkpoint.disguise;}
    this.startArena();
  }
  checkpoint(){return {version:1,stage:this.stage,arena:this.arena,score:this.score,disguise:this.disguise,date:Date.now()};}
  startArena(){
    this.enemies=[];this.effects=[];this.clearTime=0;this.over=false;this.won=false;
    this.healCooldown=0;this.transformCooldown=0;
    ROLES.forEach((r,i)=>Object.assign(this.players[r],{x:190+i*85,y:335+i*35,hp:100,attack:0,cooldown:0,respawn:0,invulnerable:1}));
    for(const r of ROLES)this.inputs[r]=blankInput();
    const count=this.arena===2?2:3+this.stage+this.arena;
    for(let i=0;i<count;i++)this.spawn(i%3===1?'mouser':'foot',false,i);
    if(this.arena===2)this.spawn(STAGES[this.stage].boss,true,count);
    this.announce(this.arena===2?NAMES[STAGES[this.stage].boss]+' is here!':STAGES[this.stage].line,4);
  }
  spawn(kind,boss,index){
    const hp=boss?180+this.stage*45:(kind==='mouser'?30:45)+this.stage*5;
    this.enemies.push({id:this.nextId++,kind,boss,x:610+(index%3)*90,y:290+(index%4)*48,hp,maxHp:hp,face:-1,cooldown:.8+index*.25,windup:0,hit:0,walk:0,target:null});
  }
  announce(text,seconds=2){this.notice=text;this.noticeTime=seconds;}
  connect(role,connected){if(!ROLES.includes(role))return;this.players[role].connected=!!connected;this.inputs[role]=blankInput();if(connected){this.players[role].invulnerable=2;this.announce(TURTLES[role].name+' joined the team!');}}
  input(role,data){
    if(!ROLES.includes(role)||!data||!Number.isFinite(data.x)||!Number.isFinite(data.y))return false;
    const x=clamp(data.x,-1,1),y=clamp(data.y,-1,1),len=Math.max(1,Math.hypot(x,y));
    this.inputs[role]={x:x/len,y:y/len,attack:data.attack===true,age:0};return true;
  }
  action(role,type){
    if(!ROLES.includes(role)||!this.players[role].connected||this.paused||this.won)return false;
    if(type==='retry'&&role==='dad'&&this.over){this.startArena();return true;}
    if(type==='heal'&&role==='michelle'&&this.healCooldown<=0){
      for(const r of ['dad','jj']){const p=this.players[r];p.hp=Math.min(p.maxHp,p.hp+55);p.respawn=0;p.invulnerable=Math.max(p.invulnerable,1.5);this.effect('heart',p.x,p.y,1.1);}
      this.over=false;this.healCooldown=6;this.announce('Michelle healed Dad and JJ!');return true;
    }
    if(this.over)return false;
    if(type==='attack'){
      const p=this.players[role];if(p.hp<=0||p.cooldown>0)return false;this.attack(p);return true;
    }
    if(type==='transform'&&role==='michelle'&&this.transformCooldown<=0){
      const choices=VILLAINS.filter(v=>v!==this.disguise);this.disguise=choices[Math.floor(this.random()*choices.length)];this.transformCooldown=3;
      for(const p of Object.values(this.players))this.effect('magic',p.x,p.y,.8);
      this.announce('Team disguise: '+NAMES[this.disguise]+'!',3);return true;
    }
    if(type==='turtles'&&role==='michelle'){this.disguise=null;this.announce('Back to turtle power!');return true;}
    return false;
  }
  effect(type,x,y,life=.35){this.effects.push({id:this.nextId++,type,x,y,life,total:life});}
  attack(p){
    const alive=this.enemies.filter(e=>e.hp>0);let target=alive.sort((a,b)=>dist(p,a)-dist(p,b))[0];
    p.attack=.34;p.attackHit=false;p.cooldown=.56;
    p.lungeX=0;p.lungeY=0;
    if(target){
      p.face=target.x>=p.x?1:-1;
      // Children take a short step toward the closest living enemy before swinging.
      // Do not teleport across the arena or move through an entire group.
      if(p.role!=='dad'){
        const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy)||1,step=Math.min(74,Math.max(0,d-48));
        p.lungeX=dx/d*step/.16;p.lungeY=dy/d*step/.16;
      }
    }
  }
  hurt(p,damage){
    if(p.hp<=0||p.invulnerable>0||!p.connected)return;
    p.hp=Math.max(0,p.hp-damage);p.invulnerable=.85;this.effect('hurt',p.x,p.y);
    if(p.hp===0){p.ko++;p.attack=0;if(p.role==='dad'){this.over=true;this.announce('Dad is down! Michelle can heal him, or retry this fight.',20);}else{p.respawn=1.1;this.effect('magic',p.x,p.y,1.1);}}
  }
  step(seconds){
    const dt=clamp(seconds,0,.05);if(this.paused||this.won)return;
    this.time+=dt;this.noticeTime=Math.max(0,this.noticeTime-dt);this.healCooldown=Math.max(0,this.healCooldown-dt);this.transformCooldown=Math.max(0,this.transformCooldown-dt);
    for(const f of this.effects)f.life-=dt;this.effects=this.effects.filter(f=>f.life>0);
    for(const role of ROLES){
      const p=this.players[role],input=this.inputs[role];input.age+=dt;
      p.invulnerable=Math.max(0,p.invulnerable-dt);p.cooldown=Math.max(0,p.cooldown-dt);
      if(p.respawn>0){p.respawn-=dt;if(p.respawn<=0){p.hp=100;p.invulnerable=2;p.x=clamp(this.players.dad.x+(role==='jj'?65:-65),45,915);p.y=clamp(this.players.dad.y+35,275,475);}continue;}
      if(this.over||!p.connected||p.hp<=0)continue;
      if(input.age>.7){input.x=0;input.y=0;input.attack=false;}
      if(input.attack&&p.cooldown<=0)this.attack(p);
      if(p.attack>0){
        const before=p.attack;p.attack=Math.max(0,p.attack-dt);
        if(before>.18){const move=Math.min(dt,before-.18);p.x+=p.lungeX*move;p.y+=p.lungeY*move;}
        if(!p.attackHit&&p.attack<=.18){
          p.attackHit=true;this.effect('swing',p.x+p.face*35,p.y-25,.2);
          for(const e of this.enemies){if(e.hp<=0||dist(p,e)>97||Math.abs(p.y-e.y)>48)continue;if((e.x-p.x)*p.face< -22)continue;
            e.hp=Math.max(0,e.hp-(p.role==='dad'?28:25));e.hit=.22;e.x=clamp(e.x+p.face*15,40,920);e.windup=0;e.cooldown=Math.max(e.cooldown,.45);this.effect('hit',e.x,e.y-25);
            if(e.hp===0){this.score+=e.boss?500:50;this.effect('poof',e.x,e.y-20,.6);}
          }
        }
      }else{p.x+=input.x*190*dt;p.y+=input.y*125*dt;if(input.x)p.face=Math.sign(input.x);if(input.x||input.y)p.walk+=dt*12;}
      p.x=clamp(p.x,40,920);p.y=clamp(p.y,275,475);
    }
    if(this.over)return;
    const targets=Object.values(this.players).filter(p=>p.connected&&p.hp>0);
    for(const e of this.enemies){
      if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);e.cooldown=Math.max(0,e.cooldown-dt);
      const target=targets.reduce((best,p)=>!best||dist(e,p)<dist(e,best)?p:best,null);if(!target)continue;
      if(e.windup>0){e.windup-=dt;if(e.windup<=0){const p=this.players[e.target];if(p&&dist(e,p)<86)this.hurt(p,e.boss?23:10);this.effect('enemy-swing',e.x+e.face*24,e.y-22,.25);e.cooldown=e.boss?.95:1.25;}continue;}
      if(e.hit>0)continue;e.face=target.x>=e.x?1:-1;
      if(dist(e,target)<65){if(e.cooldown<=0){e.windup=e.boss?.55:.42;e.target=target.role;}}
      else{const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1,speed=e.kind==='mouser'?105:65+this.stage*6;e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt;e.walk+=dt*10;}
    }
    this.enemies=this.enemies.filter(e=>e.hp>0||e.hit>0);
    if(!this.enemies.some(e=>e.hp>0)){
      this.clearTime+=dt;
      if(this.clearTime<dt*2)this.announce(this.stage===5&&this.arena===2?'The city is safe! COWABUNGA!':'Fight cleared! Head right together →',20);
      if(this.stage===5&&this.arena===2){if(this.clearTime>1.5)this.won=true;return;}
      if(this.clearTime>1&&this.players.dad.x>845){
        this.arena++;if(this.arena>2){this.arena=0;this.stage++;}
        this.startArena();this.checkpointChanged=true;
      }
    }
  }
  snapshot(){return {time:this.time,stage:this.stage,arena:this.arena,score:this.score,players:this.players,enemies:this.enemies,effects:this.effects,notice:this.notice,noticeTime:this.noticeTime,healCooldown:this.healCooldown,transformCooldown:this.transformCooldown,disguise:this.disguise,paused:this.paused,over:this.over,won:this.won,clearTime:this.clearTime};}
}
export function validCheckpoint(s){return !!s&&s.version===1&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<STAGES.length&&Number.isInteger(s.arena)&&s.arena>=0&&s.arena<3&&Number.isSafeInteger(s.score)&&s.score>=0&&(s.disguise===null||VILLAINS.includes(s.disguise));}
