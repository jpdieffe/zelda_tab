import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4203),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/art-preview',r=>r.fulfill({contentType:'text/html',body:'<base href="/turtles/"><body style="margin:0;background:#112332"></body>'}));
 await page.goto('http://127.0.0.1:4203/art-preview');
 const stats=await page.evaluate(async()=>{
  const {drawRampage}=await import('/turtles/rampage-art.js');
  const {AnimalCombat,SPECIALS}=await import('/turtles/animal-combat.js');
  const {comboAttack}=await import('/turtles/animal-animation.js');
  const {ANIMALS}=await import('/turtles/animals.js');
  await (await import('/turtles/illustrated-animals.js')).loadAnimalSprites();
  const images=new Set(),combos=[];
  const gallery=document.createElement('canvas'),out=gallery.getContext('2d');
  gallery.width=1440;gallery.height=Math.ceil(Object.keys(SPECIALS).length/4)*207;document.body.append(gallery);
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  canvas.width=512;canvas.height=448;
  const actor={x:61,y:172,z:0,face:1,hp:80};
  for(const [i,id]of Object.keys(SPECIALS).entries()){
   const combat=new AnimalCombat(),frames=new Set();
   const e={world:{level:0,jj:actor},animalForms:{jj:id},powers:{jj:45},connected:{jj:true},powerCooldowns:{},animalAttacks:{},enemies:[]};
   for(let combo=1;combo<=5;combo++){
    const pose=comboAttack(id,0,combo);pose.elapsed=.085;
    c.clearRect(0,0,512,448);drawRampage(c,id,actor,1,false,false,pose);
    frames.add(canvas.toDataURL());
   }
   combos.push(frames.size);
   combat.special(e,'jj');
   for(let frame=0;frame<107;frame++){
    combat.step(e,1/60);
    if(![29,36,43,54,71,93].includes(frame))continue;
    c.clearRect(0,0,512,448);combat.draw(c,frame/60);
    if(frame!==43)continue;
    const pixels=c.getImageData(0,0,512,448).data;
    let colored=0;
    for(let byte=3;byte<pixels.length;byte+=4)if(pixels[byte])colored++;
    if(colored<1000)throw Error(id+' special is missing');
    images.add(canvas.toDataURL());
    c.clearRect(0,0,512,448);
    drawRampage(c,id,actor,1,false,false,{kind:'special',elapsed:.51});
    combat.draw(c,frame/60);
    const x=(i%4)*360,y=Math.floor(i/4)*207;
    out.fillStyle='#1c3446';out.fillRect(x+2,y+2,356,203);
    out.drawImage(canvas,0,82,512,315,x+4,y-4,350,214);
    out.font='bold 14px sans-serif';out.fillStyle=ANIMALS[id].color;
    out.fillText(ANIMALS[id].name+'   /   '+ANIMALS[id].special,x+10,y+21);
   }
  }
  return {unique:images.size,combos};
 });
 assert.equal(stats.unique,35);assert.ok(stats.combos.every(n=>n===5));
 await page.locator('canvas').screenshot({path:'test-results/turtles-specials-35.png'});
 assert.deepEqual(errors,[]);console.log('PASS 35 different specials and 5 distinct combo poses per form.');
}finally{await browser.close();server.close();}
