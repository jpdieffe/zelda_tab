import assert from 'node:assert/strict';
import {mkdir,copyFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4221),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
await mkdir('test-results',{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:1100,height:760},recordVideo:{dir:'test-results/special-forms-video'}}),dad=await context.newPage(),jj=await browser.newPage(),michelle=await browser.newPage(),errors=[];
 for(const p of [dad,jj,michelle])p.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:4221/turtles/?test=1';await dad.goto(url);await dad.waitForFunction(()=>window.__turtles);await dad.locator('[data-role=dad]').click();await dad.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 await dad.waitForFunction(()=>window.__turtles.connection.peer.open);const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 for(const [p,role]of [[jj,'jj'],[michelle,'michelle']]){await p.goto(url);await p.waitForFunction(()=>window.__turtles);await p.locator('[data-role='+role+']').click();await p.locator('#code').fill(code);await p.locator('#join-form button').click();await p.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});}
 console.log('PASS three clients connected');
 await dad.evaluate(()=>{const e=window.__turtles.engine;window.keepSafe=setInterval(()=>{e.ram[0x44a]=48;e.ram[0x4ba]=80;},100);});
 await dad.locator('#screen').click();await dad.keyboard.down('ArrowRight');await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.some(t=>t.type>=0x130&&!t.cooldown&&!t.hit&&Math.abs(t.z)<10),null,{timeout:20000});await dad.keyboard.up('ArrowRight');
 await dad.evaluate(()=>{const e=window.__turtles.engine;e.pause(true);window.combat=e.gm.getState();});
 const damage={};
 for(const role of ['jj','michelle'])for(const giant of [false,true]){
  await dad.evaluate(async({role,giant})=>{
   const e=window.__turtles.engine;await e.restore({state:new Uint8Array(window.combat),family:{dadLivesGranted:true}});e.pause(true);const put=(a,n)=>{e.ram[a]=n&255;e.ram[a+1]=(n>>8)&255;};
   const t=e.world.enemies.find(t=>t.type>=0x130);window.target=t.slot;put(t.slot+8,160);put(t.slot+12,180);put(t.slot+16,0);put(t.slot+0x4a,100);put(t.slot+0x46,0);put(t.slot+0x5a,0);
   put(0x478,role==='jj'?132:20);put(0x47c,180);put(0x480,0);put(0x4de,100);e.michelle.x=role==='michelle'?132:20;e.michelle.y=180;e.michelle.cooldown=0;e.cooldowns.jj=0;e.assist.jj=null;e.previousWorld=null;
   e.animalForms[role]='ninja';e.powers[role]=giant?45:0;e.syncGiantDamage();e.step(0);e.pause(false);e.action(role,'attack');
  },{role,giant});
  await dad.waitForFunction(()=>{const e=window.__turtles.engine,s=window.target;return (e.ram[s+0x4a]|e.ram[s+0x4b]<<8)<100;},null,{timeout:7000});
  damage[role+'-'+giant]=await dad.evaluate(()=>{const e=window.__turtles.engine;e.pause(true);return 100-(e.ram[window.target+0x4a]|e.ram[window.target+0x4b]<<8);});
 }
 for(const role of ['jj','michelle'])assert.equal(damage[role+'-true'],damage[role+'-false']*2,role+' damage doubles');console.log('PASS real native damage',damage);
 await dad.evaluate(()=>{const e=window.__turtles.engine;e.animalForms={jj:'ninja',michelle:'ninja'};e.powers={jj:45,michelle:45};e.ram[0x478]=90;e.michelle.x=185;e.michelle.y=185;e.step(0);e.draw();});
 for(const p of [jj,michelle]){await p.waitForFunction(()=>window.__turtles.state?.animalForms?.jj==='ninja'&&window.__turtles.state?.animalForms?.michelle==='ninja');assert.equal(await p.locator('#power-attack').isVisible(),false);assert.equal(await p.locator('#attack small').textContent(),'ATTACK');}
 await dad.screenshot({path:'test-results/giant-ninja-turtles.png'});console.log('PASS giant original sprites and unchanged guest controls');
 for(const role of ['jj','michelle']){
  await dad.evaluate(async role=>{
   const e=window.__turtles.engine;await e.restore({state:new Uint8Array(window.combat),family:{dadLivesGranted:true}});e.pause(true);e.animalForms[role]='cobra';e.powers[role]=45;e.ambush.start(e.world);
   for(const [i,t]of e.ambush.units.entries())Object.assign(t,{x:[220,45,185,75,150,110][i%6],y:160+(i%3)*20,delay:i<6?0:999});
   e.ram.fill(0,0x8d0,0xcc0);e.ram[0x478]=20;e.ram[0x47c]=180;e.ram[0x480]=e.ram[0x481]=0;e.michelle.x=20;e.michelle.y=180;e.previousWorld=null;e.step(0);
   window.snakePositions=[];window.snakeHits=[];const hit=Object.getPrototypeOf(e).hitEnemy.bind(e);e.hitEnemy=(t,p,d)=>{const ok=hit(t,p,d);if(ok)window.snakeHits.push({x:p.x,y:p.y,target:t.id,damage:d});return ok;};
   window.sample=setInterval(()=>{const d=e.snakeDashes[role];if(d)window.snakePositions.push({x:(role==='jj'?e.world.jj:e.michelle).x,y:(role==='jj'?e.world.jj:e.michelle).y});},16);e.pause(false);
  },role);
  const guest=role==='jj'?jj:michelle;await guest.locator('#power-attack').filter({hasText:'CHAIN DASH'}).waitFor();await guest.locator('#power-attack').click();
  await dad.waitForFunction(()=>window.snakeHits.length>=6,null,{timeout:7000});
  const report=await dad.evaluate(()=>{clearInterval(window.sample);return {hits:window.snakeHits,positions:window.snakePositions};});assert.equal(new Set(report.hits.map(h=>h.target)).size,6);assert.ok(report.positions.length>15);assert.ok(report.hits.every(h=>h.damage===16));
  await dad.screenshot({path:'test-results/snake-chain-'+role+'.png'});console.log('PASS '+role+' chain dash through six enemies with '+report.positions.length+' motion samples');
 }
 assert.deepEqual(errors,[]);const video=dad.video();await context.close();await copyFile(await video.path(),'test-results/special-forms-preview.webm');
}finally{await browser.close();server.close();}
