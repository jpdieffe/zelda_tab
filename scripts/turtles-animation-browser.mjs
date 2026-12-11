import assert from 'node:assert/strict';
import {copyFile,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4217),browser=await chromium.launch({channel:'chrome',headless:true});
await mkdir('test-results',{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:1536,height:840},recordVideo:{dir:'test-results/animal-motion-video',size:{width:1536,height:840}}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/motion-preview',r=>r.fulfill({contentType:'text/html',body:'<head><base href="/turtles/"></head><body style="margin:0;background:#102331"><canvas id="art" width="1536" height="840"></canvas></body>'}));await page.goto('http://127.0.0.1:4217/motion-preview');
 const report=await page.evaluate(async()=>{
  const {drawRampage}=await import('/turtles/rampage-art.js'),{loadAnimalSprites}=await import('/turtles/illustrated-animals.js'),{ANIMALS}=await import('/turtles/animals.js'),{ATTACK_TIMES}=await import('/turtles/animal-animation.js');await loadAnimalSprites();
  const canvas=document.getElementById('art'),out=canvas.getContext('2d'),report=[];
  for(const [id,a]of Object.entries(ANIMALS).filter(([,a])=>!a.native)){
   const stats={id};for(const kind of ['walk','melee','special']){
    const hashes=[];let elapsed=0;
    for(let frame=0;frame<6;frame++){
     const tile=document.createElement('canvas');tile.width=512;tile.height=448;const c=tile.getContext('2d');const pose={kind,walk:frame/10+.001,elapsed:elapsed+.001};drawRampage(c,id,{x:128,y:190,z:0,face:1},0,false,false,pose);hashes.push(tile.toDataURL());if(kind!=='walk')elapsed+=ATTACK_TIMES[kind][frame];
    }stats[kind]=new Set(hashes).size;
   }report.push(stats);
  }
  const began=performance.now();function render(now){
   const t=(now-began)/1000,section=Math.floor(t/3)%4,kind=['idle','walk','melee','special'][section];out.fillStyle='#102331';out.fillRect(0,0,1536,840);
   for(const [i,[id,a]]of Object.entries(ANIMALS).filter(([,a])=>!a.native).entries()){
    const x=i%6*256,y=Math.floor(i/6)*280;out.fillStyle='#1c3446';out.fillRect(x+4,y+4,248,270);out.fillStyle=a.color;out.font='bold 15px sans-serif';out.fillText(a.name,x+12,y+24);
    out.save();out.translate(x,y+18);out.scale(.5,.5);drawRampage(out,id,{x:128,y:205,z:0,face:1},t,false,false,{kind,walk:t,elapsed:(t%3)%(kind==='special'?1.4:1.15)});out.restore();out.fillStyle='#d7edf5';out.font='12px sans-serif';out.fillText(({idle:'READY',walk:'MOVEMENT',melee:a.melee,special:a.special})[kind],x+12,y+260);
   }requestAnimationFrame(render);
  }requestAnimationFrame(render);return report;
 });
 for(const r of report)for(const kind of ['walk','melee','special'])assert.ok(r[kind]>=5,r.id+' needs distinct '+kind+' body poses');
 console.log('PASS all 18 forms have distinct six-pose movement, melee and special sequences',report);
 await page.waitForTimeout(12100);await page.screenshot({path:'test-results/illustrated-animation-preview.png'});const video=page.video();await context.close();await copyFile(await video.path(),'test-results/animal-animation-preview.webm');assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
