import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4203),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1536,height:840}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/art-preview',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#112332"></body>'}));await page.goto('http://127.0.0.1:4203/art-preview');await page.evaluate(()=>{const base=document.createElement('base');base.href='/turtles/';document.head.append(base);});
 for(const mode of ['animals','swarms']){
  const stats=await page.evaluate(async mode=>{
   const {drawRampage}=await import('/turtles/rampage-art.js'),{drawScreenPower}=await import('/turtles/screen-powers.js'),{ANIMALS}=await import('/turtles/animals.js');
   await (await import('/turtles/illustrated-animals.js')).loadAnimalSprites();
   document.body.innerHTML='<canvas id="art" width="1536" height="840"></canvas>';const out=document.getElementById('art').getContext('2d'),hashes=[],counts=[];
   for(const [i,[id,a]]of Object.entries(ANIMALS).filter(([id,a])=>!a.native&&(mode==='animals'||a.effect!=='dash')).entries()){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=448;const c=canvas.getContext('2d');
    if(mode==='animals')drawRampage(c,id,{x:128,y:190,z:0,face:1},1.2,false,true);
    else drawScreenPower(c,{type:'swarm',animal:id,duration:2.2,left:1.1},1.1);
    const pixels=c.getImageData(0,0,512,448).data;let colored=0;const colors=new Set(),quadrants=new Set();
    for(let p=0;p<pixels.length;p+=4)if(pixels[p+3]){colored++;colors.add(pixels.slice(p,p+3).join(','));const x=p/4%512,y=Math.floor(p/4/512);quadrants.add((x>=256?1:0)+(y>=224?2:0));}
    counts.push({colored,colors:colors.size,quadrants:quadrants.size});hashes.push(canvas.toDataURL());
    const x=i%6*256,y=Math.floor(i/6)*280;out.fillStyle='#1c3446';out.fillRect(x+4,y+4,248,270);out.drawImage(canvas,x,y+25,256,224);
    out.fillStyle=a.color;out.font='bold 15px sans-serif';out.fillText(a.name,x+12,y+24);out.fillStyle='#e7f2ee';out.font='11px sans-serif';out.fillText(a.special,x+12,y+260);
   }
   return {counts,unique:new Set(hashes).size};
  },mode);
  assert.equal(stats.counts.length,mode==='animals'?18:17);assert.equal(stats.unique,stats.counts.length);assert.ok(stats.counts.every(s=>s.colored>2000&&s.colors>7));
  if(mode==='swarms')assert.ok(stats.counts.every(s=>s.quadrants===4),'every attack covers all four screen quadrants');
  await page.screenshot({path:'test-results/turtles-'+mode+'-18.png'});console.log('PASS distinct '+mode,stats.counts.map(s=>s.colored));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
