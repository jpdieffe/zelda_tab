import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4233),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1024,height:896}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/blast-preview',r=>r.fulfill({contentType:'text/html',body:'<head><base href="/turtles/"></head><body style="margin:0;background:#112332"><canvas id="art" width="1024" height="896"></canvas></body>'}));
 await page.goto('http://127.0.0.1:4233/blast-preview');
 const stats=await page.evaluate(async()=>{
  const {AnimalCombat,SPECIALS}=await import('/turtles/animal-combat.js'),{drawRampage}=await import('/turtles/rampage-art.js');
  await (await import('/turtles/illustrated-animals.js')).loadAnimalSprites();
  const out=document.getElementById('art').getContext('2d'),results=[];
  for(const id of Object.keys(SPECIALS))for(const face of [-1,1]){
   const tile=document.createElement('canvas');tile.width=512;tile.height=448;const c=tile.getContext('2d');
   const combat=new AnimalCombat(),origin=face===1?50:206;
   const e={world:{level:0},powers:{michelle:45},connected:{michelle:true},animalForms:{michelle:id},
    animalAttacks:{},powerCooldowns:{},isGiant:()=>false,enemies:[],michelle:{x:origin,y:175,z:0,face}};
   if(!combat.special(e,'michelle'))throw Error(id+' failed to fire');
   for(let frame=0;frame<52;frame++)combat.step(e,1/60);
   if(combat.projectiles.length!==1||combat.projectiles[0].face!==face)throw Error('Lost '+id+' beam');
   combat.draw(c,1);
   const pixels=c.getImageData(0,0,512,448).data;let count=0,behind=0,minY=448,maxY=0;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32){const x=(i-3)/4%512,y=Math.floor((i-3)/4/512);count++;if(face*(x-origin*2)<-1)behind++;minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
   results.push({id,face,count,behind,height:maxY-minY});
   const preview=['trex','unicorn','octopus','gorilla'].indexOf(id);
   if(preview>=0&&face===(preview%2?-1:1)){
    c.globalCompositeOperation='destination-over';drawRampage(c,id,{x:origin,y:175,z:0,face},1,false,false,{kind:'special',elapsed:.5});c.fillStyle='#183748';c.fillRect(0,0,512,448);c.globalCompositeOperation='source-over';
    c.fillStyle='#eaffff';c.font='bold 20px sans-serif';c.fillText(id.toUpperCase()+' — BLUE BLAST',20,35);out.drawImage(tile,preview%2*512,Math.floor(preview/2)*448);
   }
  }
  return results;
 });
 for(const s of stats){assert.ok(s.count>25000,JSON.stringify(s));assert.ok(s.height>=120,JSON.stringify(s));assert.equal(s.behind,0,JSON.stringify(s));}
 await page.screenshot({path:'test-results/turtles-directional-blasts.png'});
 assert.deepEqual(errors,[]);console.log('PASS all 18 blasts in both directions: large visible area, broad height, no pixels behind launch.');
}finally{await browser.close();server.close();}
