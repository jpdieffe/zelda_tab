import {hitLane} from './directional-hits.js';
import {animalFor} from './animals.js';

// Travel, width and active area belong to the spell. A passing wave only
// strikes at its moving front. A plume keeps striking along its full length.
function special(shape,speed,size,draw,mode='plume'){
 return {shape,speed,size,draw,mode,pierce:true};
}
export const SPECIALS={
 trex:special('fireball',440,39,meteors,'wave'),
 unicorn:special('rainbow',600,37,rainbow),
 dragon:special('flame',505,44,flames,'fan'),
 tiger:special('bolt',960,36,lightning),
 phoenix:special('feather',490,40,feathers,'fan'),
 gorilla:special('rock',390,40,boulders,'wave'),
 triceratops:special('horn',650,36,lances,'fan'),
 stegosaurus:special('plate',510,38,plates,'wave'),
 ankylosaurus:special('club',380,42,club,'wave'),
 brachiosaurus:special('leaf',400,38,vines),
 raptor:special('sonic',560,46,sonic,'pulse'),
 pterodactyl:special('cyclone',375,43,cyclone,'wave'),
 mammoth:special('ice',445,36,ice),
 sabertooth:special('fang',720,36,fangs),
 wolf:special('moon',500,40,moons,'wave'),
 bear:special('honey',370,44,honey,'sticky'),
 cobra:special('venom',520,35,venom,'fan'),
 octopus:special('bubble',415,42,bubbles),
 redpanda:special('fireworks',560,42,fireworks),
 crocodile:special('whirlpool',410,40,whirlpool,'wave'),
 scorpion:special('sand',435,41,sand,'fan'),
 kangaroo:special('punch',700,36,punch,'wave'),
 owl:special('blizzard',485,42,blizzard),
 spinosaurus:special('tide',385,42,tide,'wave'),
 parasaurolophus:special('aurora',480,38,aurora),
 pachycephalosaurus:special('quake',455,38,quake),
 carnotaurus:special('lava',410,43,lava),
 dilophosaurus:special('acid',430,42,acid),
 toaster:special('toast',465,42,toastStorm,'fan'),
 washer:special('socks',365,45,sockCyclone,'wave'),
 vacuum:special('bunnies',405,39,dustBunnies,'wave'),
 paper:special('ribbon',605,38,paperRoll),
 duck:special('quack',460,42,quack,'pulse'),
 fan:special('gust',665,45,paperGale,'fan'),
 clock:special('ring',570,40,alarm,'pulse'),
};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const tau=Math.PI*2;
const front=(p,age)=>Math.min(320,p.muzzle+age*p.speed);
// The snout recoils after the two contact poses. Let the back of the
// blast carry on down the lane instead of hanging in front of an idle face.
function trail(p){
 if(p.shape==='flame'||p.shape==='honey')return Math.max(0,p.age-.35)*p.speed;
 if(p.shape==='sonic')return Math.max(0,p.age-.57)*p.speed;
 return 0;
}
export function advanceSpecial(e,p,dt){
 const prev=p.age;
 p.age+=dt;p.life-=dt;
 const end=front(p,p.age),tail=trail(p);
 if(tail>=end){p.life=0;return;}
 p.x=p.origin+p.face*end;
 if(p.life<=0)return;
 const strike=(start,finish,radius)=>hitLane(e,p,start,finish,radius,animalFor(p.animal).damage,radius,-12);
 switch(p.mode){
  case 'pulse':
   for(let i=0;i<4;i++){
    const age=p.age-i*.19;
    if(age<0||age>.64)continue;
    const r=front(p,age);
    strike(age<=dt?0:r-p.speed*dt-18,r+14,Math.min(p.size,30+r*.08));
   }
   break;
  case 'wave':
   strike(prev===0?0:front(p,prev)-74,end+20,p.size);
   break;
  case 'fan':
   strike(tail,Math.min(60,end+12),30);
   if(end>46)strike(Math.max(tail,46),end+18,p.size);
   break;
  case 'sticky':
   // Globs fan beyond the main stream, then sag and pool in place.
   strike(tail,end+10,33);
   for(const g of drips(p,end)){
    const offset=g.y*.55;
    hitLane(e,{...p,y:p.y+offset},g.x-17,g.x+17,17,animalFor(p.animal).damage,34,-12);
   }
   break;
  default:strike(0,end+12,p.size);
 }
}
export function drawSpecial(c,p){
 const reach=p.face*(p.x-p.origin),tail=trail(p),length=Math.max(1,reach-p.muzzle+8-tail);
 c.translate(p.muzzle-8+tail,0);
 c.globalAlpha=clamp(p.life*4);
 c.lineCap='round';c.lineJoin='round';
 p.draw(c,length,p.age,p);
}
function line(c,color,w,points){
 c.beginPath();for(const [x,y]of points)c.lineTo(x,y);
 c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function poly(c,color,points,edge,width=1.5){
 c.beginPath();for(const [x,y]of points)c.lineTo(x,y);c.closePath();
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
 c.fillStyle=color;c.fill();
}
function oval(c,x,y,rx,ry,color,edge,w=1){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
}
function glint(c,x,y,r,color='#fffad8'){
 poly(c,color,[[x-r,y],[x-r*.2,y-r*.2],[x,y-r*1.3],[x+r*.2,y-r*.2],[x+r,y],[x+r*.2,y+r*.2],[x,y+r*1.3],[x-r*.2,y+r*.2]]);
}
function curve(length,fn){
 const points=[];for(let x=0;x<length;x+=3)points.push([x,fn(x)]);
 points.push([length,fn(length)]);return points;
}

// Household specials share the same forward-only collision lanes as the animals.
function toastStorm(c,l,t){
 for(let i=0;i<9;i++){
  const f=(t*1.55+i/9)%1,x=l*f,y=f*(i%3-1)*37-19*Math.sin(f*Math.PI)+f*16;
  const a=t*8+i;
  line(c,'#ff8d36',5,[[x-19,y+2],[x,y]]);
  glint(c,x-15,y+7,3,'#fff599');
  c.save();c.translate(x,y);c.rotate(a);
  const crust=[[-10,12],[-10,-4],[-13,-7],[-12,-12],[-5,-15],[6,-15],[12,-12],[13,-7],[10,-4],[10,12]];
  poly(c,'#ffc868',crust,'#793215',6);poly(c,'#ffdda0',crust,'#f58530',3);
  c.fillStyle='#fff765';c.fillRect(-6,-6,12,10);c.fillStyle='#fff';c.fillRect(-6,-6,12,2);
  c.restore();
 }
}
function sockCyclone(c,l,t,p){
 const base=-p.z;
 for(let i=0;i<11;i++){
  const angle=t*13+i*.8,r=12+i*3.2,x=l-28+Math.sin(angle)*9,y=base-5-i*8;
  oval(c,x,y,r,7,'#8b7dff70',i%2?'#bbdaff':'#ffdeff',2);
  if(i%2)continue;
  c.save();c.translate(x+Math.cos(angle)*r,y+7*Math.sin(angle));c.rotate(angle);
  poly(c,['#ff5792','#fff155','#5af5dc'][i%3],[[-6,-13],[6,-13],[6,1],[13,4],[13,10],[5,12],[-6,8]],'#432267',3);
  line(c,'white',3,[[-5,-9],[5,-9]]);c.restore();
  oval(c,x-r,base-8-(i*17+t*89)%87,5,5,'#8dcaff70','#eafaff',1.5);
 }
}
function dustBunnies(c,l,t,p){
 for(let i=0;i<4;i++){
  const x=l-i*40;if(x<0)break;
  const hop=Math.abs(Math.sin(t*9-i*1.6)),y=-p.z-17-hop*43;
  oval(c,x,-p.z,18-hop*6,4,'#1b183877');
  for(let j=0;j<4;j++)if(x>17+j*8)oval(c,x-24-j*8,y+(j%2-.5)*12,8-j,5-j,'#ddf5ffac');
  for(const s of [-1,1])oval(c,x+s*7-4,y-18,6,14,'#f0e6ff','#604683',2,s*.33-.35);
  for(let j=0;j<7;j++)oval(c,x+Math.cos(j*tau/7)*12,y+Math.sin(j*tau/7)*8,8,8,'#dbc7f7','#604683',2);
  oval(c,x,y,17,13,'#f9edff');
  for(const s of [-1,1])oval(c,x+4+s*6,y,2,4,'#372452');
  oval(c,x+4,y+4,3,2,'#ef71b0');
 }
}
function paperRoll(c,l,t){
 // A continuous, perforated sheet spools off a rolling cardboard core.
 const y=x=>Math.sin(x*.069-t*15)*Math.min(24,x*.52);
 const ribbon=curve(l,y);
 line(c,'#5245c6',22,ribbon);line(c,'#b4d9ff',18,ribbon);line(c,'white',13,ribbon);
 for(let x=(t*180)%27;x<l;x+=27){
  for(const dy of [-6,0,6])line(c,'#868ada',1.5,[[x,y(x)+dy-1],[x,y(x)+dy+1]]);
 }
 oval(c,l,y(l),18,18,'white','#5245c6',3);oval(c,l,y(l),8,8,'#b37651','#805339',2);
 glint(c,l+13*Math.cos(t*18),y(l)+13*Math.sin(t*18),6,'#ffca42');
}
function quack(c,l,t,p){
 for(let i=0;i<4;i++){
  const age=t-i*.19;if(age<0||age>.64)continue;
  const x=age*p.speed,y=10*Math.sin(t*16+i*3);
  oval(c,x,0,20,38,'#12edff32','#0cbbe4',5);oval(c,x,0,17,35,null,'#d3ffff',2);
  for(let j=0;j<7;j++)oval(c,x-9-j*5,Math.cos(t*9+j*5)*30,2+j%4,2+j%4,'#8becfedd','white');
  oval(c,x,y+6,15,10,'#ffe531','#bb6713',2);
  oval(c,x+6,y-5,10,10,'#ffef41','#bb6713',2);
  oval(c,x+16,y-3,6,3,'#ff701a');oval(c,x+9,y-7,1.8,2.5,'#221934');
 }
}
function paperGale(c,l,t){
 for(let i=0;i<8;i++){
  const lane=i-3.5,fly=x=>Math.min(1,x/75)*(lane*10+6*Math.cos(t*11+x/22+i));
  line(c,i%2?'#70ffd1a1':'#e6ffaffa',2.5,curve(l,fly));
  const x=(t*1.85+i*.387)%1*l,y=fly(x);
  poly(c,'#fffde8',[[x-13,y-11],[x+22,y],[x-12,y+10],[x-6,y]],'#2783a8',2.5);
  poly(c,'#7acffe',[[x-6,y],[x+18,y],[x-4,y+6]]);
 }
}
function alarm(c,l,t,p){
 for(let i=0;i<4;i++){
  const age=t-i*.19;if(age<0||age>.64)continue;
  const x=p.speed*age,tilt=Math.sin(age*36)*.45;
  for(const s of [-1,1]){
   const points=[[x-14,s*19],[x+2,s*29],[x-5,s*34],[x+12,s*43]];
   line(c,'#ff3569',7,points);line(c,'#fff37d',3,points);
  }
  c.save();c.translate(x,0);c.rotate(tilt);
  oval(c,0,10,6,6,'#ff6d34','#80304b',2);
  poly(c,'#ffcf32',[[-18,10],[-12,2],[-10,-10],[-4,-15],[4,-15],[10,-10],[12,2],[18,10]],'#8a284e',3);
  line(c,'#fff599',3,[[-13,6],[12,6]]);glint(c,-6,-6,5);c.restore();
 }
}
function flames(c,l,t){
 // Interlocking tongues of red fire grow outward and curl up at the tips.
 for(const [i,color]of ['#97112c','#ed1816','#ff4312','#ff9714','#ffe250','#fffac1'].entries()){
  const width=[44,41,34,26,17,7][i],len=l*(1-i*.067);
  const flank=side=>curve(len,x=>{
   const a=x/len,k=x*.088-t*19+i;
   const flicker=Math.sin(k)*.17+Math.cos(k*1.72)*.11+Math.sin(k*.48)*.15;
   return -a*a*8+side*width*(.11+.89*Math.pow(a,.7))*(.97+flicker);
  });
  poly(c,color,[...flank(-1),[len+14,Math.sin(t*16)*7],...flank(1).reverse()]);
  for(let j=0;j<6;j++){
   const a=(j*.166+t*1.8)%1,x=a*len,y=width*(j%2?1:-1)*(.1+.75*a);
   c.fillStyle=color;c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo(x+10,y-13,x+38*a,y+Math.sin(j+t*10)*15);
   c.quadraticCurveTo(x+14,y,x,y+6);c.fill();
  }
 }
 for(let i=0;i<34;i++){
  const f=(t*1.45+i*.618)%1,x=f*l,y=(i%2?-1:1)*(4+f*(18+i%28))+6*Math.sin(i*7-t*21);
  const r=3+i%8;c.fillStyle=['#ff2412','#ff5608','#ffab1b','#ffed66'][i%4];
  c.beginPath();c.moveTo(Math.max(0,x-r*3),y);c.quadraticCurveTo(x-r,y+r,x+r,y-r);
  c.quadraticCurveTo(x+r*.4,y-r*.6,x+r*2.6,y-r*(1.6+Math.sin(t*19+i)));c.quadraticCurveTo(x,y-r*.6,x-r*3,y);c.fill();
  if(i%3===0)oval(c,x+9,y-8,2,1,'#ffe679');
 }
}
function drips(p,end){
 const globs=[],start=p.muzzle-8+trail(p);
 for(let i=0;i<13;i++){
  const a=(p.age*1.15+i*.413)%1,x=start+(end-start)*a;
  const y=(i%2?-1:1)*(12+39*a)*Math.sin(a*3+i*1.8)+18*a*a;
  globs.push({x,y,r:4+i%7});
 }
 return globs;
}
function honey(c,l,t,p){
 const wobble=x=>Math.sin(x*.051-t*11)*Math.min(13,x*.14)+Math.cos(x*.094-t*8)*4;
 const start=p.muzzle-8+trail(p),globs=drips(p,l+start);
 // Follow the jaw down from the first impact pose into the second.
 const lift=clamp((.2-t)/.09)*8;
 c.translate(-lift,-lift);
 // Start as a thin jet at the snout. Leave the whole splash visible beyond it.
 c.beginPath();c.moveTo(-2,-4);c.quadraticCurveTo(19,-7,34,-77);
 c.lineTo(l+48,-77);c.lineTo(l+48,90);c.lineTo(34,90);
 c.quadraticCurveTo(19,7,-2,4);c.closePath();c.clip();
 for(const [color,width,offset]of [['#87340b',30,1],['#e47806',26,0],['#ffb10c',21,-2],['#ffe460',8,-7]]){
  line(c,color,width,curve(l,x=>wobble(x)+offset));
  for(const g of globs){
   const x=g.x-start,y=wobble(x),r=g.r*width/24;
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+18,y+offset,x+7,g.y+offset*.3);
   c.lineWidth=Math.max(1,r*.85);c.strokeStyle=color;c.stroke();
   oval(c,x+7,g.y+offset*.42,r,r*1.15,color);
  }
 }
 for(let i=0;i<10;i++){
  const x=l*(i+.82)/10,sag=(t*1.3+i*.71)%1,y=wobble(x)+9;
  const d=14+sag*(18+i%3*8),r=4+Math.sin(sag*3)*3;
  line(c,'#b25206',6,[[x,y],[x+1,y+d*.65]]);
  line(c,'#ffbc13',4,[[x,y-2],[x,y+d*.65]]);
  oval(c,x,y+d*.65,r,r*1.28,'#ffb20f','#b24e00',1.5);
  oval(c,x-1,y+d*.65-2,1.5,2,'#fff9a6');
  oval(c,x+3,y-17,5,1.6,'#fff7a8');
 }
}
function sonic(c,l,t,p){
 // A visible oscillating waveform between travelling pressure rings.
 const shift=clamp((t-.33)/.06)*6;
 c.translate(shift,0);
 const wave=curve(l,x=>clamp(x/24)*Math.sin(x*.31-t*27)*(6+19*Math.sin(x*.058-t*15)**4));
 line(c,'#2152a7',6,wave);line(c,'#acfaff',2,wave);
 for(let i=0;i<4;i++){
  const age=t-i*.19;if(age<0||age>.63)continue;
  const x=age*p.speed-trail(p),r=Math.min(52,14+age*p.speed*.26);
  oval(c,x,0,r*.38,r,'#42eaff21','#1649b8',8);
  oval(c,x,0,r*.38,r,'#a6ffff19','#28dffd',5);
  oval(c,x,0,r*.38,r,'#ffffff06','#fff',1.8);
  for(const s of [-1,1])line(c,'#bcfaff',2,[[x+r*.25,s*r*.66],[x+r*.46,s*r*.85],[x+r*.4,s*r],[x+r*.62,s*r*1.16]]);
 }
}

function meteors(c,l,t){
 for(let i=4;i>=0;i--){
  const x=l-i*37;if(x<0)continue;
  const y=Math.cos(t*11+i*2)*22;
  poly(c,'#ff5c14',[[x-58,y-28],[x+6,y-17],[x+16,y+15],[x-28,y]],'#b1242c',3);
  oval(c,x,y,19,19,'#ffab21','#ffec65',3);
  poly(c,'#602833',[[x-14,y-7],[x,y-15],[x+14,y-6],[x+9,y+11],[x-10,y+9]]);
  line(c,'#ff761a',3,[[x-11,y-9],[x-2,y+5],[x+9,y-5]]);
 }
}
function rainbow(c,l,t){
 const colors=['#ff396e','#ff8828','#fff565','#5cff86','#50ddff','#7161ff','#f565fe'];
 for(const [i,color]of colors.entries())line(c,color,10,curve(l,x=>(i-3)*9*clamp(.1+x/50)+7*Math.sin(x*.05-t*7)));
 for(let i=0;i<16;i++)glint(c,(i*.618+t*.8)%1*l,Math.cos(i*6.7+t*4)*30,3+i%5);
}
function lightning(c,l,t){
 for(let j=-1;j<=1;j++){
  const points=[[0,0]];
  for(let x=8;x<l+14;x+=13){
   const y=Math.sin(x*.71+Math.floor(t*18)+j)*14+j*clamp(x/80)*23;
   if(x%3===0)line(c,'#99fcff',2,[[x,y],[x-5,y+14*j],[x+13,y+23*j]]);
   points.push([x,y]);
  }
  for(const [w,color]of [[13,'#3938ffac'],[7,'#32dcff'],[3,'white']])line(c,color,w,points);
 }
}
function feathers(c,l,t){
 for(let i=0;i<15;i++){
  const f=(t*1.6+i*.618)%1,x=f*l,y=((i%5)-2)*f*21+Math.sin(f*6+i)*9;
  c.save();c.translate(x,y);c.rotate((i%5-2)*.18);
  poly(c,'#ff5221',[[-42,2],[-9,-9],[16,0],[-5,8],[-12,4],[-13,8]],'#ffcd38',2);
  line(c,'#fff1af',2,[[-38,3],[14,0]]);c.restore();
 }
}
function boulders(c,l,t,p){
 for(let i=3;i>=0;i--){
  const x=l-i*50;if(x<0)continue;
  const y=-p.z-18-42*Math.abs(Math.sin(t*8+i*2.3));
  c.save();c.translate(x,y);c.rotate(t*10+i*2);
  poly(c,'#7754bf',[[-24,-6],[-13,-22],[8,-23],[23,-6],[19,17],[-6,24],[-23,10]],'#41286f',4);
  poly(c,'#c298ff',[[-23,-6],[-12,-21],[7,-22],[15,-10],[-5,-2]]);
  line(c,'#8ffffd',3,[[-19,12],[0,4],[-4,-8],[10,-19]]);c.restore();
  oval(c,x,-p.z,16,3,'#d0ceff92');
 }
}
function lances(c,l,t){
 for(let i=-1;i<=1;i++){
  const x=l*(1-Math.abs(i)*.19),y=i*31;
  const pts=[[0,0],[x-35,y-12],[x+12,y],[x-35,y+12]];
  poly(c,'#5cd887',pts,'#08756e',3);
  poly(c,'#ffff95',[[0,0],[x-35,y-12],[x+12,y]]);
  for(let k=0;k<5;k++){const f=(t*1.7+k*.2)%1;glint(c,x*f,y*f,4);}
 }
}
function plates(c,l,t){
 for(let i=0;i<6;i++){
  const x=l-i*31;if(x<0)break;
  c.save();c.translate(x,Math.sin(t*10+i*2)*22);c.rotate(t*12+i);
  for(let j=0;j<7;j++){c.rotate(tau/7);poly(c,'#f92f91',[[0,0],[4,-18],[20,-19],[14,0]],'#ff9ce5');}
  oval(c,0,0,10,10,'#910d52','#fff',2);c.restore();
 }
}
function club(c,l,t){
 const q=x=>Math.sin(x*.07-t*12)*16;
 line(c,'#5832be',10,curve(l,q));
 for(let x=3;x<l;x+=17)oval(c,x,q(x),9,6,'#562497','#dc99ff',2);
 c.save();c.translate(l,q(l));c.rotate(t*6);
 for(let i=0;i<9;i++){c.rotate(tau/9);poly(c,'#bb99ff',[[17,-9],[42,0],[17,9]],'#4d288a',2);}
 oval(c,0,0,26,26,'#6740cc','#e682ff',4);poly(c,'#daafff',[[0,-19],[16,0],[0,18],[-16,0]]);
 c.restore();
}
function vines(c,l,t){
 for(let k=0;k<3;k++){
  const y=x=>Math.sin(x*.05-t*7+k*2)*clamp(x/70)*33;
  const pts=curve(l,y);line(c,'#025642',10,pts);line(c,'#63d63d',5,pts);
  for(let x=16;x<l;x+=31){
   c.save();c.translate(x,y(x));c.rotate(Math.sin(x+k+t*5)*1.36);
   poly(c,'#b1fd45',[[0,0],[11,-9],[23,-5],[12,3]],'#056325',2);line(c,'#39994b',1,[[0,0],[19,-5]]);c.restore();
  }
 }
}
function cyclone(c,l,t,p){
 for(let i=0;i<16;i++){
  const x=l+Math.sin(t*11+i*.39)*10-i*1.4,y=-p.z-i*6;
  oval(c,x,y,7+i*2.2,5+i*.35,'#8278ff91',i%3?'#abbeff':'#ffffff',2);
  glint(c,x+Math.cos(t*18+i)*(7+i*2),y,4);
 }
 for(let x=0;x<l-34;x+=16)line(c,'#cec7ff',2,[[x,-p.z],[x+5,-p.z-7],[x+11,-p.z-5]]);
}
function ice(c,l,t,p){
 for(let x=0;x<l;x+=17){
  const y=-p.z,h=(52+28*Math.sin(x*18)**2)*clamp((l-x)/25),dx=h*.35;
  poly(c,'#55b6fc',[[x-8,y],[x+dx,y-h],[x+19,y]],'#223dba',2);
  poly(c,'#daffff',[[x-6,y],[x+dx,y-h],[x+5,y-14]]);
  glint(c,x+dx,y-h,4+Math.sin(t*16+x)*2);
 }
}
function fangs(c,l,t){
 for(const side of [-1,1]){
  const y=side*(36+9*Math.cos(t*18));
  line(c,'#c54318',13,[[0,0],[24,y],[l,y]]);
  for(let x=20;x<l;x+=25){
   const h=side*(x%3===0?39:25);
   poly(c,'#fffaac',[[x-12,y],[x+10,y],[x+7,y-h*.65],[x-4,y-h]],'#ff902c',2);
  }
 }
}
function moons(c,l,t){
 for(let i=0;i<4;i++){
  const x=l-54*i;if(x<0)continue;
  c.save();c.translate(x,Math.sin(i*8+t*8)*12);c.rotate(Math.sin(t*7+i)*.4);
  c.beginPath();c.moveTo(-21,-42);c.bezierCurveTo(38,-35,38,35,-21,42);c.quadraticCurveTo(19,0,-21,-42);
  c.fillStyle='#a3beff';c.fill();c.strokeStyle='#f5ffff';c.lineWidth=3;c.stroke();
  glint(c,-6,0,8,'#ddaaff');c.restore();
 }
}
function venom(c,l,t){
 for(const side of [-1,1]){
  const q=x=>side*Math.sin(x*.07-t*12)*(8+22*clamp(x/70));
  line(c,'#035b40',15,curve(l,q));line(c,'#9df226',9,curve(l,q));
  for(let i=0;i<13;i++){
   const x=l*((t+i*.077)%1);oval(c,x,q(x),6,4,'#e5ff78');
  }
  poly(c,'#60ed27',[[l-14,q(l)-12],[l+23,q(l)],[l-14,q(l)+12]],'#143e20',2);
 }
}
function bubbles(c,l,t){
 for(let i=0;i<47;i++){
  const f=(t*.95+i*.618)%1,x=f*l,y=Math.sin(i*56+t*4)*(9+f*34),r=6+i%12;
  oval(c,x,y,r,r,'#067bea9e','#56f7ff',2);
  oval(c,x-r*.34,y-r*.48,r*.32,r*.19,'#e0fcff');
 }
}

function fireworks(c,l,t){
 const colors=['#ff4385','#ffe45b','#63ffff','#ff7334'];
 for(let i=0;i<8;i++){
  const f=(t*1.45+i*.422)%1,x=(i+.5)*l/8,y=18*Math.sin(i*5),color=colors[i%4];
  if(f<.22){line(c,color,3,[[0,0],[x*f/.22,y]]);continue;}
  const r=5+(f-.22)*41;
  for(let j=0;j<12;j++){
   const a=j*tau/12+i,dx=r*Math.cos(a),dy=r*Math.sin(a);
   line(c,color,2,[[x+dx*.49,y+dy*.49],[x+dx,y+dy]]);
   glint(c,x+dx,y+dy,2.8);
  }
 }
}
function whirlpool(c,l,t,p){
 const x=l-14,y=-p.z-25;
 for(let j=0;j<3;j++){
  const pts=[];
  for(let k=0;k<55;k++){
   const a=k*.145+t*8+j*tau/3;
   pts.push([x+1.32*k*Math.cos(a),y+k*.66*Math.sin(a)]);
  }
  line(c,'#126ebc',16,pts);line(c,'#22d5d8',10,pts);line(c,'#dcffff',3,pts);
  const tip=pts.at(-1);oval(c,...tip,8,5,'#e0ffff');
 }
}
function sand(c,l,t){
 for(let i=0;i<39;i++){
  const f=(t*1.45+i*.384)%1,x=f*l,y=(8+f*39)*Math.sin(f*4+i);
  oval(c,x,y,14+i%12,7+i%13,i%3?'#e3a357a6':'#ffdb89bd');
  line(c,i%2?'#ffeb9d':'#a15830',2,[[x-15,y],[x,y-4],[x+10,y-2]]);
  poly(c,'#683944',[[x,y-6],[x+6,y-3],[x+4,y+3],[x-2,y+1]]);
 }
}
function punch(c,l,t){
 for(let i=0;i<3;i++){
  const x=l-50*i;if(x<0)break;
  c.save();c.translate(x,Math.sin(t*16+i*2)*17);
  for(let j=-1;j<=1;j++)line(c,'#fff3a4',4,[[-55,j*16],[-10,j*16]]);
  c.fillStyle='#b42239';c.fillRect(-36,-15,26,30);
  oval(c,-6,0,28,25,'#ed2748','#7c103c',3);
  oval(c,-6,15,14,10,'#df1936','#7c103c',2);
  oval(c,1,-14,12,6,'#ff9884');glint(c,23,2,12);c.restore();
 }
}
function blizzard(c,l,t){
 for(let j=-3;j<=3;j++)line(c,'#b9eaff99',7,curve(l,x=>j*10+Math.sin(x*.08+j-t*17)*8));
 for(let i=0;i<17;i++){
  const x=l*((t*1.45+i*.617)%1),y=35*Math.sin(i+t*6);
  c.save();c.translate(x,y);c.rotate(t*3+i);
  for(let j=0;j<6;j++){
   c.rotate(tau/6);line(c,'#fff',2,[[0,0],[12,0]]);line(c,'#dbffff',1.6,[[10,-3],[7,0],[10,3]]);
  }
  c.restore();
 }
}
function tide(c,l,t,p){
 const y=-p.z;
 c.save();c.translate(l,y);
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(-l,0);c.bezierCurveTo(-52,-8,-49,-87,-4,-85);
  c.quadraticCurveTo(31,-82,21,-56);c.bezierCurveTo(6,-82,-33,-30,14,0);c.closePath();
  c.fillStyle=['#0053af','#108ce9','#4cebef'][i];c.fill();
  c.strokeStyle='#d1fcff';c.lineWidth=3;c.stroke();c.translate(-14,9);
 }
 c.restore();
 for(let i=0;i<27;i++){
  const a=i*2+t*7;
  oval(c,l-8+Math.sin(a)*27,y-69-Math.cos(a)*15,3+i%5,4,'#e1fcff');
  oval(c,l*((t+i*.634)%1),y-4,11,4,'#c1f5ff');
 }
}
function aurora(c,l,t){
 for(let x=0;x<l;x+=3){
  const y=Math.sin(x*.072-t*7)*17,h=21+Math.sin(t*8+x*.05)*11;
  line(c,'hsla('+(150+x*.73+t*53)+',96%,68%,.8)',4,[[x,y-h],[x,y+h]]);
  if(x%15===0)glint(c,x,y-h,4);
 }
 line(c,'#fff1fb',3,curve(l,x=>Math.sin(x*.072-t*7)*17));
}
function quake(c,l,t,p){
 const y=-p.z;
 for(let x=0;x<l;x+=25){
  const rise=clamp((l-x)/23)*(22+Math.cos(x*13+t*10)*11);
  const pts=[[x-9,y+5],[x-11,y-rise],[x+2,y-rise-12],[x+17,y-rise-4],[x+13,y+5]];
  poly(c,'#594651',pts,'#1b2130',3);
  poly(c,'#dd9961',pts.slice(1,4));line(c,'#ffeb68',3,[[x-8,y],[x+5,y-rise*.58],[x-2,y-rise*.78],[x+8,y-rise]]);
  oval(c,x,y-rise-22,5,4,'#da8562');
 }
}
function lava(c,l,t,p){
 const floor=-p.z-5;
 for(let x=0;x<l;x+=8)oval(c,x,floor,13,9+Math.sin(x+t*14)*4,'#ff5509','#ffbe21');
 for(let i=0;i<22;i++){
  const f=(i*.618+t*1.37)%1,x=(i%7+.4)*l/7,y=floor-4*f*(1-f)*(38+i%5*13);
  line(c,'#ff4510',7,[[x,y],[x-4,y+13]]);
  oval(c,x,y,5+i%6,6+i%6,'#ff9921','#b31e21',2);oval(c,x-1,y-2,4,4,'#fff255');
 }
}
function acid(c,l,t,p){
 for(let i=0;i<15;i++){
  const f=(i*.613+t*1.4)%1,x=(i+.5)*l/15,y=105*f-74;
  const pts=[[-5,0],[5,0],[0,-24]];
  c.save();c.translate(x,y);c.rotate(.2);poly(c,'#adf40e',pts);
  oval(c,0,0,6,9,'#bef421','#45761c',1.5);oval(c,-2,0,2,3,'#fff');c.restore();
  oval(c,x,-p.z,14,4+f*3,'#79d811','#dfff61');
  oval(c,x,-73+Math.sin(t*13+i)*4,17,11,i%2?'#783991':'#a349ab');
 }
}
