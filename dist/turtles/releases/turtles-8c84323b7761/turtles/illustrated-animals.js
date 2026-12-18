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
export function drawIllustratedAnimal(c,id,p,time,pose={}){
 const image=images.get(id),asset=SPRITE_ASSETS[id];if(!image||!asset)return false;
 if((id==='phoenix'||id==='pterodactyl')&&pose.kind==='idle')pose={kind:'walk',walk:time*.65};
 const frame=asset.frames[animalFrame(pose)],scale=Math.min((id==='cobra'?100:252)/asset.maxWidth,(id==='cobra'?66:208)/asset.maxHeight);
 const moving=pose.kind==='walk',attack=pose.kind==='melee'||pose.kind==='special';
 const breathe=moving||attack?0:Math.sin(time*2.8)*.65;
 c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.translate(p.x*2,(p.y+(p.z||0))*2);c.scale(p.face<0?-1:1,1);
 const radius=id==='cobra'?28:70,shadow=c.createRadialGradient(0,2,3,0,2,radius);shadow.addColorStop(0,'#08121a65');shadow.addColorStop(1,'#08121a00');c.fillStyle=shadow;c.beginPath();c.ellipse(0,3,radius,id==='cobra'?5:13,0,0,Math.PI*2);c.fill();
 c.drawImage(image,frame.x,frame.y,frame.w,frame.h,(frame.x-frame.cellX-asset.anchorX)*scale,(frame.y-frame.cellY-asset.anchorY)*scale+breathe,frame.w*scale,frame.h*scale);
 // A restrained contact flash accentuates the authored strike without hiding it.
 if(attack){const t=pose.elapsed-attackContact(pose.kind);if(t>=0&&t<.14){
  c.globalAlpha=(1-t/.14)*.65;c.strokeStyle='#fff3ca';c.lineWidth=2;c.beginPath();c.ellipse(36,-8,26+t*90,6+t*22,-.12,0,Math.PI*2);c.stroke();
 }}
 c.restore();return true;
}
