import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const server=process.env.TURTLES_TEST_URL?null:serve(4237);
const url=new URL('turtles/?test=1',process.env.TURTLES_TEST_URL||'http://127.0.0.1:4237/').href;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const errors=[];
 const phone=async role=>{
  const page=await browser.newPage({viewport:{width:851,height:393},hasTouch:true});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);await page.waitForFunction(()=>window.__turtles);
  await page.locator('[data-role='+role+']').tap();
  return page;
 };
 const dad=await phone('dad'),button=dad.locator('#autopilot');
 await dad.waitForFunction(()=>__turtles.engine?.ready&&__turtles.connection.peer.open,null,{timeout:100000});
 assert.equal(await button.getAttribute('aria-pressed'),'false');
 const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 const guests=[];
 for(const role of ['jj','michelle']){
  const page=await phone(role);guests.push(page);
  await page.locator('#code').fill(code);await page.locator('#join-form button').tap();
  await page.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0);
  assert.equal(await page.locator('#autopilot').isVisible(),false);
 }
 await button.tap();
 assert.equal(await button.getAttribute('aria-pressed'),'true');
 await dad.waitForFunction(()=>__turtles.engine.world.cameraX>0);
 await dad.waitForFunction(()=>__turtles.engine.world.enemies.some(t=>t.type===352&&t.hp<16));
 for(const page of guests){
  assert.equal(await page.evaluate(()=>Object.hasOwn(__turtles.state,'autopilot')),false);
  assert.doesNotMatch(await page.locator('#game').innerText(),/autopilot/i);
 }
 console.log('PASS Dad advances and damages a soldier with both guests connected. Only Dad sees the switch.');

 await dad.keyboard.down('ArrowLeft');
 await dad.waitForFunction(()=>__turtles.engine.keys[0].has(6)&&__turtles.engine.autopilot.manual>0);
 await dad.keyboard.up('ArrowLeft');
 await dad.waitForFunction(()=>!__turtles.engine.autopilot.manual&&__turtles.engine.keys[0].size>0);
 await dad.locator('#questions').tap();await dad.locator('#quiz-panel').waitFor({state:'visible'});
 assert.equal(await dad.evaluate(()=>__turtles.engine.keys[0].size),0);
 await dad.locator('#cancel-questions').tap();
 await dad.waitForFunction(()=>__turtles.engine.keys[0].size>0);
 await dad.locator('#pause').tap();
 assert.equal(await dad.evaluate(()=>__turtles.engine.keys[0].size),0);
 for(const [width,height]of [[390,844],[667,375],[851,393]]){
  await dad.setViewportSize({width,height});
  const inside=await dad.evaluate(()=>['autopilot','room','leave','arrows','attack','pause'].every(id=>{
   const el=document.getElementById(id),r=el.getBoundingClientRect();
   return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
    el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  }));
  assert.ok(inside,'controls accessible at '+width+' x '+height);
  await dad.screenshot({path:'test-results/turtles-autopilot-'+width+'.png'});
 }
 await dad.locator('#pause').tap();
 await dad.waitForFunction(()=>__turtles.engine.keys[0].size>0);
 await button.tap();assert.equal(await button.getAttribute('aria-pressed'),'false');
 await dad.waitForTimeout(600);
 assert.equal(await dad.evaluate(()=>__turtles.engine.keys[0].size),0);
 await dad.locator('[data-direction=right]').dispatchEvent('keydown',{key:'Enter'});
 await dad.waitForFunction(()=>__turtles.engine.keys[0].has(7));
 await dad.locator('[data-direction=right]').dispatchEvent('keyup',{key:'Enter'});
 assert.deepEqual(errors,[]);
 console.log('PASS takeover, questions, pause, phone layouts, off and manual controls.');

 // Starbase alternates the projection background every frame during the UFO
 // fight. Exercise Michelle's actual controller with both guests connected.
 const michelle=guests[1];
 await dad.evaluate(async()=>{
  const {stateBlock,put}=await import(new URL('./native-memory.js',document.baseURI));
  const state=new Uint8Array(await (await fetch('./assets/family-start.bin')).arrayBuffer());
  const r=stateBlock(state,'RAM',131072);
  put(r,0x82,8);put(r,0x8a,1);
  for(const a of [0x84,0x86,0x72,0x74,0x76,0x78,0x1870])put(r,a,0);
  put(r,0x70,5);await __turtles.engine.restore({state});
 });
 await dad.waitForFunction(()=>__turtles.engine.world.active&&__turtles.engine.world.enemies.some(p=>p.type===0x152));
 await button.tap();
 await dad.waitForFunction(()=>__turtles.engine.autopilot&&!__turtles.engine.autopilot.manual);
 const left=await michelle.locator('[data-direction=left]').boundingBox();
 await michelle.mouse.move(left.x+left.width/2,left.y+left.height/2);
 await michelle.mouse.down();
 await dad.waitForFunction(()=>__turtles.engine.michelle.x===10,null,{timeout:8000});
 await michelle.mouse.up();
 await michelle.locator('#jump').tap();
 await dad.waitForFunction(()=>__turtles.engine.michelle.z<-35,null,{timeout:3000});
 await dad.waitForFunction(()=>!__turtles.engine.michelle.jump);
 await michelle.locator('#attack').tap();
 await dad.waitForFunction(()=>__turtles.engine.michelle.hit&&__turtles.engine.michelle.attack>0,null,{timeout:3000});
 await dad.evaluate(()=>__turtles.engine.equipPower('michelle','dragon'));
 await michelle.locator('#power-attack').tap();
 await dad.waitForFunction(()=>__turtles.engine.animalCombat.projectiles.some(p=>p.role==='michelle'),null,{timeout:3000});
 assert.ok(await dad.evaluate(()=>{
  const e=__turtles.engine;
  return e.world.bossActive&&e.autopilot&&!e.autopilot.manual&&e.connected.jj&&e.connected.michelle;
 }));
 assert.deepEqual(errors,[]);
 console.log('PASS Starbase with three players and Autopilot: Michelle steered left, jumped, swung her staff and fired a dragon attack.');
}finally{await browser.close();server?.close();}
