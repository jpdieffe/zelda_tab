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
}finally{await browser.close();server?.close();}
