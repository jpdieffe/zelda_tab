// The same knotted dough is used for the ride, boss, wheel and flying snacks.
// Re-stroking just the crossing gives the rope an over-and-under twist.
const salt=[[-40,-8],[-37,-20],[-24,-27],[-16,-24],[-8,-16],[0,-7],[12,5],[25,14],[35,4],[40,-12],[32,-24],[22,-27],[13,-21],[-12,5],[-26,13],[-34,5],[-12,22],[4,23],[17,20]];
function oval(c,x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}
function rope(c,over,red){
 const colors=red?['#470924','#a00826','#f51c2c','#ff5637','#ffab67']:['#4c1d1a','#963914','#e77a17','#ffb634','#ffe994'];
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const [i,width]of [20,16,13,7,2.6].entries()){
  c.save();c.translate(0,[1,1,0,-2,-4][i]);c.beginPath();
  if(over){
   c.moveTo(-12,-20);c.bezierCurveTo(-3,-10,7,3,24,14);
  }else{
   c.moveTo(-24,14);c.bezierCurveTo(1,-1,8,-27,24,-27);
   c.bezierCurveTo(53,-27,43,22,0,23);
   c.bezierCurveTo(-43,22,-53,-27,-24,-27);
   c.bezierCurveTo(-8,-27,-1,-1,24,14);
  }
  c.strokeStyle=colors[i];c.lineWidth=width;c.stroke();c.restore();
 }
 c.restore();
}
export function drawPretzel(c,red=false){
 rope(c,false,red);rope(c,true,red);
 for(const [x,y]of salt){
  c.save();c.translate(x,y);c.rotate((x+y)*.42);c.fillStyle=red?'#ac2034':'#a04d20';c.fillRect(-1.7,-1,4.2,3.6);
  c.fillStyle='#fff9de';c.fillRect(-2,-2,4,3.4);c.restore();
 }
}
export function drawMount(c,p,time){
 const lift=21+Math.sin(time*5)*1.6;
 c.save();c.scale(2,2);c.translate(Math.max(30,Math.min(226,p.x)),p.y);
 oval(c,0,1,35,6,'#170e295e');
 c.translate(0,p.z-lift+3);c.rotate(Math.sin(time*4)*.035);
 c.scale(.81,.56);drawPretzel(c);c.restore();
 return lift;
}
export function drawBadPretzel(c,time,windup=false,flash=false){
 c.save();c.lineJoin='round';c.lineCap='round';
 drawPretzel(c,true);
 // Two furious eyes tucked into the loops, with the pupils looking inward.
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  c.save();c.translate(21,-9);c.rotate(-.32);
  oval(c,0,0,13,11,'#390f24');oval(c,0,0,11,9,'#fff5ad');
  oval(c,-3,0,5,7,'#621022');oval(c,-3,.3,3.6,5.6,'#1e1025');
  oval(c,-4,-2,1.6,2,'white');c.restore();
  c.beginPath();c.moveTo(6,-13);c.lineTo(35,-28);c.lineTo(31,-19);c.lineTo(36,-20);c.lineTo(10,-7);c.closePath();
  c.fillStyle='#360c25';c.fill();c.strokeStyle='#360c25';c.lineWidth=2;c.stroke();
  c.strokeStyle='#ff9862';c.lineWidth=1.5;c.beginPath();c.moveTo(9,-14);c.lineTo(33,-26);c.stroke();
  // Balled fists bounce independently and pull back before an attack.
  c.translate(windup?46:43,(windup?-19:7)+3*Math.sin(time*6+side));c.rotate(windup?.4:-.25);
  oval(c,0,0,12,12,'#4a0926');oval(c,0,0,9.5,9.5,'#d01432');
  for(let i=-1;i<=1;i++)oval(c,i*5,-4,4.2,4.5,'#ff5340');
  oval(c,-6,2,6,5,'#8e0c2a');oval(c,-6,1,5,4,'#ff6042');c.restore();
 }
 c.beginPath();c.moveTo(-17,6);c.quadraticCurveTo(0,12,17,6);
 c.quadraticCurveTo(0,windup?39:30,-17,6);c.closePath();c.fillStyle='#370921';c.fill();
 c.lineWidth=3;c.strokeStyle='#370921';c.stroke();
 for(let i=-2;i<=2;i++){
  const x=i*5.3,y=9-Math.abs(i);
  c.fillStyle='#fff8da';c.beginPath();c.moveTo(x-3,y);c.lineTo(x+3,y);c.lineTo(x,y+(Math.abs(i)===2?7:4));c.fill();
 }
 if(windup)oval(c,0,18,6,2.5,'#ff6372');
 if(flash){
  c.strokeStyle='#fff3a4';c.lineWidth=3;
  for(let i=0;i<10;i++){c.rotate(Math.PI/5);c.beginPath();c.moveTo(43,0);c.lineTo(50,0);c.stroke();}
 }
 c.restore();
}
export function pretzelAvatar(){
 return [0,.22,.44].map((time,i)=>{
  const frame=document.createElement('canvas');frame.width=frame.height=128;
  const c=frame.getContext('2d');c.translate(64,70);c.scale(.74,.74);
  drawBadPretzel(c,time,i===2);return frame;
 });
}
export function drawSnack(c,age,red=false){
 c.save();c.rotate(age*13);c.scale(.27,.27);drawPretzel(c,red);c.restore();
}
