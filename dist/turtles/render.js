import {ROLES,TURTLES,STAGES,NAMES} from './game.js?v=20261129-1';
const rounded=(c,x,y,w,h,r=8)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function ellipse(c,color,x,y,rx,ry){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function line(c,color,width,...p){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.stroke();}
function text(c,value,x,y,size=16,color='#f9f5d8',align='left'){c.font=`800 ${size}px system-ui`;c.textAlign=align;c.fillStyle=color;c.fillText(value,x,y);}
function background(c,s){
  const theme=STAGES[s.stage].theme;
  const sky=c.createLinearGradient(0,0,0,540);sky.addColorStop(0,theme==='street'||theme==='roof'?'#152938':'#141d2f');sky.addColorStop(1,'#294851');c.fillStyle=sky;c.fillRect(0,0,960,540);
  if(theme==='street'||theme==='roof'){
    ellipse(c,'#e6daaa',800,85,32,32);ellipse(c,'#152938',787,76,30,30);
    for(let i=0;i<15;i++){const h=70+(i*47)%130,x=i*72-20;rect(c,i%2?'#213b46':'#1b323e',x,245-h,64,h);rect(c,'#213b46',x+25,233-h,6,15);for(let row=0;row<6;row++)for(let col=0;col<3;col++){if((i+row+col)%3)rect(c,(i+row)%3?'#57736a':'#cbad67',x+10+col*18,255-h+row*21,6,9);}}
    rect(c,'#162b35',0,225,960,42);rect(c,'#587170',0,264,960,6);
    if(theme==='street'){
      for(let i=0;i<5;i++){rect(c,i%2?'#334d4e':'#3e5350',i*210,130,200,130);rect(c,'#182f38',i*210+14,180,170,80);for(let j=0;j<5;j++)rect(c,'#37535a',i*210+20,188+j*13,158,3);rect(c,'#192d33',i*210+8,140,184,30);text(c,['PIZZA','NYC SUBWAY','ARCADE','OPEN LATE','TURTLE POWER'][i],i*210+100,161,14,i%2?'#88c6b0':'#ecd18b','center');}
      line(c,'#8b9c83',5,60,258,60,95,95,95);ellipse(c,'#f0de91',95,99,14,5);
    }else{rect(c,'#3c5558',60,200,150,65);rect(c,'#72948b',50,197,170,8);for(let i=0;i<4;i++)line(c,'#243f46',6,85+i*32,212,85+i*32,253);line(c,'#68958e',3,450,260,450,170,680,170,680,260);}
  }else{
    for(let i=0;i<12;i++)for(let j=0;j<6;j++)rect(c,(i+j)%2?'#253e46':'#29434a',i*88-(j%2)*44,60+j*36,85,33);
    if(theme==='sewer'){
      for(const x of [140,480,820]){c.fillStyle='#0a252c';c.beginPath();c.arc(x,205,58,Math.PI,0);c.lineTo(x+58,270);c.lineTo(x-58,270);c.fill();line(c,'#759083',7,x-60,265,x-60,207);line(c,'#759083',7,x+60,265,x+60,207);for(let n=-2;n<=2;n++)line(c,'#4b6966',6,x+n*20,163+Math.abs(n)*10,x+n*20,267);}
      line(c,'#809878',22,0,100,340,100,340,142);line(c,'#3a6a60',12,0,100,340,100,340,142);
    }else{
      for(let i=0;i<4;i++){rect(c,'#111f30',60+i*245,115,175,120);rect(c,'#537e82',66+i*245,121,163,7);rect(c,'#335468',76+i*245,146,142,48);for(let k=0;k<4;k++)rect(c,k%2?'#79d9c0':'#cd77cc',85+i*245+k*32,158,20,5);line(c,'#80bbb6',3,86+i*245,184,110+i*245,165,134+i*245,181,155+i*245,163,204+i*245,181);}
      rect(c,'#526f6b',0,253,960,12);for(let i=0;i<28;i++)rect(c,i%2?'#c1b76c':'#172e37',i*36,255,24,7);
    }
  }
  rect(c,theme==='sewer'?'#365b59':'#354953',0,270,960,270);
  for(let y=285;y<540;y+=55){line(c,'#456069',1,0,y,960,y);for(let x=(y%2)*60;x<960;x+=120)line(c,'#405962',1,x,y,x+10,y+55);}
  if(theme==='street'){for(let x=0;x<960;x+=160)rect(c,'#b5b88c',x+15,501,90,5);ellipse(c,'#253c44',450,405,60,17);for(let x=-35;x<=35;x+=14)line(c,'#688080',2,450+x,398,450+x,412);}
  if(theme==='sewer'){rect(c,'#203f47',0,493,960,47);for(let i=0;i<24;i++)line(c,'#548e80',2,(i*49+s.time*22)%1000-25,508+(i%3)*10,(i*49+s.time*22)%1000,508+(i%3)*10);}
  if(theme==='tech'){ellipse(c,'#56727c',480,392,165,60);ellipse(c,'#304a59',480,392,150,51);line(c,'#70b7ae',3,345,392,615,392);}
}
function turtle(c,role,walk,swing){
  const color=TURTLES[role].color,step=Math.sin(walk)*5;
  ellipse(c,'#1a342c',-8,-32,24,30);ellipse(c,'#546844',-10,-34,20,26);
  line(c,'#75a755',13,-9,-15,-13+step,-1);line(c,'#8dbd62',13,9,-15,13-step,-1);
  ellipse(c,'#70a54b',1,-36,21,27);ellipse(c,'#d5bf72',5,-36,14,22);
  line(c,'#a28a4c',2,-7,-38,18,-38);line(c,'#a28a4c',2,-6,-27,17,-27);line(c,'#a28a4c',2,5,-55,5,-17);
  line(c,'#76523f',7,-17,-20,19,-20);ellipse(c,'#dcc27b',2,-20,5,5);
  line(c,'#78ae54',12,-12,-45,-25,-30);line(c,'#8fc261',12,17,-45,swing?43:30,swing?-43:-29);
  line(c,color,5,-26,-34,-22,-30);line(c,color,5,swing?38:25,swing?-43:-34,swing?42:29,swing?-42:-29);
  ellipse(c,'#8abd5a',4,-65,23,18);ellipse(c,'#9ecc6e',13,-59,18,10);
  line(c,color,11,-16,-68,25,-68);line(c,color,5,-17,-68,-30,-60);line(c,color,4,-18,-67,-32,-73);
  ellipse(c,'#fff7d9',5,-69,6,4);ellipse(c,'#fff7d9',20,-69,5,4);ellipse(c,'#172a27',8,-69,2,3);ellipse(c,'#172a27',23,-69,2,3);
  line(c,'#39553b',2,10,-56,24,-57);
  if(role==='michelle'){line(c,'#352b26',7,swing?-12:29,swing?-41:-76,swing?68:34,swing?-41:7);line(c,'#d6a362',4,swing?-12:29,swing?-41:-76,swing?68:34,swing?-41:7);}
  else if(role==='jj'){line(c,'#e6ece1',5,swing?39:27,swing?-41:-35,swing?80:52,swing?-47:-75);line(c,'#d6ad5c',4,swing?38:25,swing?-48:-39,swing?42:34,swing?-34:-34);line(c,'#dce6de',4,-25,-30,-41,-64);line(c,'#b39a5d',4,-31,-30,-20,-36);}
  else{for(const [x,y]of [[swing?43:28,swing?-43:-29],[-25,-30]]){line(c,'#e0e6dc',3,x,y,x+20,y-17);line(c,'#b5c3bd',3,x+2,y-9,x+8,y-5,x+15,y-4,x+18,y-10);}}
}
function villain(c,kind,walk,swing){
  const step=Math.sin(walk)*5;
  if(kind==='mouser'){
    line(c,'#879e9e',9,-10,-16,-15+step,0);line(c,'#a7b9b0',9,10,-16,16-step,0);ellipse(c,'#a8bab6',0,-29,24,21);ellipse(c,'#d5dcd1',12,-40,27,19);rect(c,'#172c36',13,-40,28,16);line(c,'#ece9c7',3,16,-39,19,-32,23,-39,27,-32,31,-39,35,-32);ellipse(c,'#f4695c',10,-47,6,4);return;
  }
  const foot=kind==='foot',shredder=kind==='shredder',bebop=kind==='bebop',rock=kind==='rocksteady',krang=kind==='krang';
  const body=foot?'#9474b1':shredder?'#87939f':bebop?'#b46b52':rock?'#8e9d98':'#c9a17b';
  if(shredder){c.fillStyle='#725d9b';c.beginPath();c.moveTo(-18,-62);c.lineTo(-39,0);c.lineTo(19,-10);c.lineTo(18,-62);c.fill();}
  line(c,foot?'#705b8e':'#5b696d',15,-12,-18,-15+step,0);line(c,foot?'#705b8e':'#697b7d',15,12,-18,16-step,0);
  ellipse(c,body,0,-38,foot?21:29,28);
  line(c,body,foot?13:18,-18,-49,-29,-24);line(c,body,foot?13:18,20,-49,swing?48:33,swing?-47:-25);
  if(bebop){rect(c,'#6b3540',-25,-54,12,36);rect(c,'#6b3540',15,-54,12,36);line(c,'#e2c27c',4,-12,-54,0,-40,13,-54);}
  if(rock){rect(c,'#586e44',-24,-53,48,29);rect(c,'#cbb487',-20,-20,40,9);}
  if(krang){ellipse(c,'#aa6589',0,-35,19,17);ellipse(c,'#eea5bd',0,-35,16,13);line(c,'#ac577c',2,-10,-39,-3,-42,0,-35,8,-41,12,-34);ellipse(c,'#252b46',-5,-34,2,2);ellipse(c,'#252b46',6,-34,2,2);}
  ellipse(c,body,3,-69,foot?17:22,18);
  if(foot){line(c,'#27263c',10,-9,-71,20,-71);ellipse(c,'#e8e5aa',10,-71,7,2);rect(c,'#b7a0cc',-6,-63,20,11);line(c,'#31293f',6,-20,-22,20,-22);line(c,'#d8dcd4',4,30,-28,53,-64);}
  if(bebop){ellipse(c,'#d39276',20,-65,14,9);line(c,'#e8ddab',5,12,-59,16,-68);line(c,'#e8ddab',5,27,-60,29,-68);line(c,'#7b4b91',10,-7,-86,9,-91,17,-85);line(c,'#293949',9,-10,-74,20,-74);line(c,'#b4d7da',2,-6,-76,6,-72);}
  if(rock){ellipse(c,'#a7b7ad',19,-65,15,10);c.fillStyle='#e8ddbf';c.beginPath();c.moveTo(21,-72);c.lineTo(28,-94);c.lineTo(34,-70);c.fill();ellipse(c,'#283438',9,-76,3,3);}
  if(shredder){c.fillStyle='#bdc9cc';c.beginPath();c.moveTo(-16,-70);c.lineTo(-8,-92);c.lineTo(8,-86);c.lineTo(21,-91);c.lineTo(25,-66);c.fill();rect(c,'#293244',-10,-74,31,7);ellipse(c,'#f17875',11,-71,7,2);rect(c,'#9daeb3',-8,-64,29,13);for(const x of [-28,-19,20,29])line(c,'#dce6df',4,x,-49,x+2,-65);}
  if(krang){ellipse(c,'#c2a68d',2,-67,15,17);line(c,'#513d4b',5,-7,-71,14,-71);ellipse(c,'#e8797e',10,-71,3,2);}
}
function actor(c,p,s,enemy=false){
  if(p.hp<=0)return;
  const scale=enemy&&p.boss?1.4:1;
  c.save();c.translate(p.x,p.y);ellipse(c,'#071c2466',0,4,28*scale,8*scale);
  if(!enemy){c.strokeStyle=TURTLES[p.role].color;c.lineWidth=3;c.beginPath();c.ellipse(0,4,29,9,0,0,Math.PI*2);c.stroke();}
  if(enemy&&p.windup>0){ellipse(c,'#ee774d66',0,1,45*scale,14);text(c,'!',0,-105*scale,25,'#ffd58b','center');}
  c.scale((p.face||1)*scale,scale);
  // Invulnerability is a steady outline, never a disappearing/blinking sprite.
  if(!enemy&&p.invulnerable>0){c.shadowColor=TURTLES[p.role].color;c.shadowBlur=13;}
  if(enemy&&p.hit>0){c.shadowColor='#ffe8a0';c.shadowBlur=15;}
  if(!enemy&&!p.connected)c.globalAlpha=.6;
  const kind=enemy?p.kind:s.disguise;if(kind)villain(c,kind,p.walk,p.attack>0||p.windup>0);else turtle(c,p.role,p.walk,p.attack>0);
  c.restore();
  if(!enemy){const color=TURTLES[p.role].color;rounded(c,p.x-37,p.y-112,74,22,7);c.fillStyle='#10242fea';c.fill();text(c,TURTLES[p.role].name,p.x,p.y-96,12,color,'center');if(!p.connected)text(c,'JOIN TO PLAY',p.x,p.y+25,9,'#c1cecb','center');}
  else if(!p.boss&&p.hp<p.maxHp){rect(c,'#142732',p.x-22,p.y-100,44,5);rect(c,'#df9b87',p.x-22,p.y-100,44*p.hp/p.maxHp,5);}
}
function effect(c,f){
  const t=1-f.life/f.total;c.save();c.globalAlpha=Math.min(1,f.life*5);
  if(f.type==='heart'){text(c,'♥',f.x,f.y-70-t*60,38,'#ff9bc0','center');}
  else if(f.type==='magic'||f.type==='poof'){for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ellipse(c,i%2?'#d2adff':'#f0de9b',f.x+Math.cos(a)*t*70,f.y-35+Math.sin(a)*t*60,5*(1-t)+1,5*(1-t)+1);}}
  else{const color=f.type==='enemy-swing'||f.type==='hurt'?'#ff9e82':'#f5efa5';for(let i=0;i<7;i++){const a=i*Math.PI*2/7;line(c,color,3,f.x+Math.cos(a)*9,f.y+Math.sin(a)*9,f.x+Math.cos(a)*(20+t*28),f.y+Math.sin(a)*(20+t*28));}}
  c.restore();
}
export function render(canvas,s){
  const c=canvas.getContext('2d');c.clearRect(0,0,960,540);if(!s){rect(c,'#122930',0,0,960,540);text(c,'Waiting for the team…',480,270,30,'#d9ed89','center');return;}
  background(c,s);
  const actors=[...Object.values(s.players).map(p=>({p,enemy:false})),...s.enemies.map(p=>({p,enemy:true}))].sort((a,b)=>a.p.y-b.p.y);
  for(const a of actors)actor(c,a.p,s,a.enemy);
  for(const f of s.effects)effect(c,f);
  rect(c,'#0d202cf2',0,0,960,58);
  for(let i=0;i<ROLES.length;i++){
    const r=ROLES[i],p=s.players[r],x=18+i*224,info=TURTLES[r];
    text(c,info.name.toUpperCase()+' / '+info.turtle.toUpperCase(),x,19,11,info.color);rect(c,'#34515b',x,27,148,10);rect(c,info.color,x,27,148*p.hp/p.maxHp,10);
    text(c,r==='dad'?p.hp+' HP':'∞ LIVES',x+158,37,11,info.color);
    if(p.respawn>0)text(c,'BACK IN A MOMENT!',x,51,9,'#f8dcad');
  }
  text(c,'SCORE '+String(s.score).padStart(5,'0'),939,25,15,'#e7ef9e','right');text(c,`LEVEL ${s.stage+1} · FIGHT ${s.arena+1}/3`,939,45,11,'#b6c9c8','right');
  rounded(c,14,67,340,31,7);c.fillStyle='#10242edb';c.fill();text(c,STAGES[s.stage].name.toUpperCase(),28,88,14,'#e5dfaf');
  if(s.disguise)text(c,'DISGUISE: '+NAMES[s.disguise].toUpperCase(),940,87,12,'#d8baf7','right');
  const boss=s.enemies.find(e=>e.boss&&e.hp>0);
  if(boss){rounded(c,305,107,350,42,8);c.fillStyle='#162732ee';c.fill();text(c,NAMES[boss.kind].toUpperCase(),480,124,12,'#ffc6a6','center');rect(c,'#503c47',321,132,318,7);rect(c,'#f19378',321,132,318*boss.hp/boss.maxHp,7);}
  if(s.clearTime>0&&!s.won){text(c,'GO →',860+Math.sin(s.time*4)*6,230,33,'#e3f79b','center');}
  if(s.noticeTime>0){rounded(c,125,501,710,29,8);c.fillStyle='#122833ed';c.fill();text(c,s.notice,480,521,13,'#e8edc9','center');}
  if(s.paused||s.over||s.won){
    rect(c,'#081925b8',0,58,960,443);rounded(c,185,185,590,170,20);c.fillStyle='#1c323ef5';c.fill();
    text(c,s.won?'COWABUNGA!':s.over?'DAD NEEDS A HAND!':'PIZZA BREAK',480,244,34,'#dfefa5','center');
    text(c,s.won?'You saved New York together.':s.over?'Michelle: tap Heal Team to get Dad back up.':'Dad can tap Resume when everyone is ready.',480,282,17,'#d7e1d6','center');
    text(c,s.won?'Dad can start another adventure below.':s.over?'Or Dad can tap Retry fight.':'Your adventure is safe.',480,314,14,'#aec3c4','center');
  }
}
