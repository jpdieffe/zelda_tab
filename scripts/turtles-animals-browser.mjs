import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4203),browser=await chromium.launch({channel:'chrome',headless:true});
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1100,height:820}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/art-preview',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));await page.goto('http://127.0.0.1:4203/art-preview');
 const stats=await page.evaluate(async()=>{
  const {drawRampage,drawLockOn,drawSurfboard}=await import('/turtles/rampage-art.js'),{ANIMALS}=await import('/turtles/animals.js');
  document.body.innerHTML='<canvas id="art" width="1100" height="820"></canvas>';document.body.style.margin=0;
  const canvas=document.getElementById('art'),c=canvas.getContext('2d');c.fillStyle='#101f2b';c.fillRect(0,0,1100,820);c.imageSmoothingEnabled=false;
  c.font='bold 26px system-ui';c.fillStyle='#eff6d1';c.fillText('ANIMAL ARCADE',24,38);c.font='14px system-ui';c.fillStyle='#acc7cf';c.fillText('Six forms • Close attacks + distinct specials • Surfboards that follow your form',24,65);
  const stats=[];
  Object.entries(ANIMALS).forEach(([id,a],i)=>{
   const x=20+(i%3)*360,y=88+Math.floor(i/3)*330;
   c.fillStyle='#1c3343';c.fillRect(x,y,344,310);c.fillStyle=a.color;c.font='bold 20px system-ui';c.fillText(a.name,x+16,y+27);
   c.save();c.translate(x+20,y+32);drawSurfboard(c,{x:70,y:100,z:0,face:1},1,true);drawRampage(c,id,{x:70,y:100,z:0,face:1},1,true,false);c.restore();
   c.fillStyle='#e6ebdc';c.font='12px system-ui';c.fillText(a.melee+' / '+a.special,x+14,y+264);
   c.save();c.translate(x+15,y+272);drawLockOn(c,{type:a.effect,left:.3,duration:.42,from:{x:8,y:8},to:{x:142,y:8},points:[{x:80,y:8},{x:140,y:8}]},1);c.restore();
   const pixels=c.getImageData(x+30,y+48,280,200).data;stats.push(new Set(Array.from({length:pixels.length/4},(_,j)=>pixels.slice(j*4,j*4+3).join(','))).size);
  });
  return stats;
 });
 assert.ok(stats.every(n=>n>25),'all six sprites contain visible shading and detail');
 await page.screenshot({path:fileURLToPath(new URL('../test-results/turtles-animal-gallery.png',import.meta.url))});
 // Check every sprite, mirrored pose and attack effect in an actual canvas context.
 const signatures=await page.evaluate(async()=>{
  const {drawRampage,drawLockOn}=await import('/turtles/rampage-art.js'),{ANIMALS}=await import('/turtles/animals.js');
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=448;const c=canvas.getContext('2d'),signatures=[];
  for(const id of Object.keys(ANIMALS))for(const face of [-1,1])for(const attack of [false,true]){c.clearRect(0,0,512,448);drawRampage(c,id,{x:128,y:170,z:0,face},2.2,false,attack);signatures.push(canvas.toDataURL());}
  for(const type of ['melee','fire','laser','lightning','feather','shockwave']){c.clearRect(0,0,512,448);drawLockOn(c,{type,animal:'tiger',face:1,left:.22,duration:.42,from:{x:50,y:100},to:{x:200,y:100}},2);signatures.push(canvas.toDataURL());}
  return new Set(signatures).size;
 });assert.equal(signatures,30);assert.deepEqual(errors,[]);
 console.log('PASS six detailed sprites, mirrored and attacking poses, six distinct effects; gallery saved');
}finally{await browser.close();server.close();}
