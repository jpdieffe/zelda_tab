import {SPRITE_ASSETS} from './sprite-assets.js';
import {animalFrame,attackContact} from './animal-animation.js';
const images=new Map(),pending=new Map();
export async function loadAnimalSprites(ids=Object.keys(SPRITE_ASSETS)){
 await Promise.all(ids.map(async id=>{
  if(images.has(id))return;
  if(!pending.has(id))pending.set(id,(async()=>{
   const asset=SPRITE_ASSETS[id];if(!asset)throw Error('Missing animal artwork: '+id);
   const image=new Image();image.src=new URL('./assets/'+asset.file,document.baseURI).href;await image.decode();images.set(id,image);
  })().catch(error=>{pending.delete(id);throw error;}));
  await pending.get(id);
 }));
}
// Center the whole first pose inside the wheel tile, independent of the
// gameplay foot position or the much wider attack poses in the same sheet.
export function drawFormIcon(c,id){
 const {x,y,w,h}=SPRITE_ASSETS[id].frames[0];
 const scale=40/Math.max(w,h);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(images.get(id),x,y,w,h,22-w*scale/2,22-h*scale/2,w*scale,h*scale);
}
export function drawIllustratedAnimal(c,id,p,time,pose={}){
 const image=images.get(id),asset=SPRITE_ASSETS[id];if(!image||!asset)return false;
 if((id==='phoenix'||id==='pterodactyl'||id==='owl')&&pose.kind==='idle')pose={kind:'walk',walk:time*.65};
 const frame=asset.frames[animalFrame(pose)],scale=Math.min((id==='cobra'?100:252)/asset.maxWidth,(id==='cobra'?66:208)/asset.maxHeight);
 const moving=pose.kind==='walk',attack=pose.kind==='melee'||pose.kind==='special';
 const breathe=moving||attack?0:Math.sin(time*2.8)*.65;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.translate(p.x*2,(p.y+(p.z||0))*2);c.scale(p.face<0?-1:1,1);
 const radius=id==='cobra'?28:70,shadow=c.createRadialGradient(0,2,3,0,2,radius);shadow.addColorStop(0,'#08121a65');shadow.addColorStop(1,'#08121a00');c.fillStyle=shadow;c.beginPath();c.ellipse(0,3,radius,id==='cobra'?5:13,0,0,Math.PI*2);c.fill();
 // Follow the authored swing with a small shift and an arcing leap.
 const progress=pose.combo?Math.min(1,pose.elapsed/pose.duration):0;
 if(pose.combo){
  const f=Math.sin(progress*Math.PI);
  c.translate([0,12,6,14,23,10][pose.combo]*f,-[0,1,4,35,17,10][pose.combo]*f);
 }
 c.drawImage(image,frame.x,frame.y,frame.w,frame.h,(frame.x-frame.cellX-asset.anchorX)*scale,(frame.y-frame.cellY-asset.anchorY)*scale+breathe,frame.w*scale,frame.h*scale);
 // A restrained contact flash accentuates the authored strike without hiding it.
 if(pose.combo)drawCombo(c,pose.combo,progress,id==='cobra');
 else if(attack){const t=pose.elapsed-attackContact(pose.kind);if(t>=0&&t<.14){
  c.globalAlpha=(1-t/.14)*.65;c.strokeStyle='#fff3ca';c.lineWidth=2;c.beginPath();c.ellipse(36,-8,26+t*90,6+t*22,-.12,0,Math.PI*2);c.stroke();
 }}
 c.restore();return true;
}
function drawCombo(c,combo,f,small){
 c.save();c.translate(small?32:60,small?-20:-46);
 if(small)c.scale(.58,.58);
 c.globalAlpha=Math.min(1,(1-f)*2.2);c.lineCap='round';
 const accent=['','#ffdd67','#80ffee','#7ccfff','#ff8fc1','#ff932b'][combo];
 const stroke=(fn,w)=>{c.beginPath();fn();c.strokeStyle=accent;c.lineWidth=w;c.stroke();c.strokeStyle='#fffbd8';c.lineWidth=2;c.stroke();};
 if(combo===1){
  for(let i=-1;i<=1;i++)stroke(()=>{c.moveTo(-28+f*27,i*11);c.lineTo(44+f*27,i*17);},5);
 }else if(combo===2){
  stroke(()=>c.ellipse(-13,9,73,23,-.15,-2+f*2,1.9+f*2),9);
 }else if(combo===3){
  stroke(()=>c.arc(-14,-27,61,-f*1.5,1.65-f*1.5),10);
  for(let i=0;i<5;i++){c.fillStyle=accent;c.fillRect(i*14-24,42-f*70-i%2*22,5,14);}
 }else if(combo===4){
  for(const side of [-1,1])stroke(()=>{c.moveTo(-30,-50*side);c.quadraticCurveTo(4,24*side,55,side*(15+f*40));},7);
 }else{
  stroke(()=>c.ellipse(-14,40,30+82*f,9+22*f,0,0,Math.PI*2),7);
  for(let i=0;i<12;i++){
   c.rotate(Math.PI/6);stroke(()=>{c.moveTo(10+32*f,0);c.lineTo(31+50*f,0);},6);
  }
 }
 c.restore();
}
