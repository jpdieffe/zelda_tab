import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4221),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:760}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
 await page.goto('http://127.0.0.1:4221/turtles/?test=1&role=dad');await page.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 await page.evaluate(()=>{const e=__turtles.engine;e.connect('jj',true);e.questions.random=()=>0;e.startQuestions();});
 assert.ok(!(await page.locator('#quiz-prompt').textContent()).includes('T-rex'));
 await page.locator('#quiz-next').click();
 const answer=await page.evaluate(()=>{const q=__turtles.engine.questions.round.questions[0];return q.choices.indexOf(q.answer);});
 await page.locator('.quiz-choice').nth(answer).click();await page.waitForFunction(()=>__turtles.engine.questions.round.phase==='feedback');await page.locator('#quiz-next').click();
 await page.waitForFunction(()=>__turtles.engine.questions.round.phase==='wheel');await page.locator('.reward-wheel').waitFor({state:'visible'});await page.screenshot({path:'test-results/turtles-reward-wheel.png'});
 await page.locator('#quiz-next').click();await page.waitForFunction(()=>__turtles.engine.questions.round.phase==='reveal');assert.equal(await page.locator('.reward-disc span').count(),35);await page.locator('#quiz-next').click();await page.waitForFunction(()=>!__turtles.engine.paused);
 console.log('PASS question first, 35-icon wheel, explicit spin, reveal, resume');
 await page.evaluate(()=>{const e=__turtles.engine;e.powers.jj=0;e.ambush.start(e.world,{count:8,duration:2});window.safe=setInterval(()=>{e.ram[0x44a]=48;e.ram[0x4ba]=80;},50);});
 await page.waitForFunction(()=>__turtles.engine.ambush.units.filter(u=>u.nativeSlot).length>=2,null,{timeout:12000});
 await page.waitForTimeout(2500);
 console.log('native reinforcements',await page.evaluate(()=>__turtles.engine.ambush.units.filter(u=>u.nativeSlot).map(u=>({slot:u.nativeSlot,x:u.x,hp:u.hp,state:__turtles.engine.ram[u.nativeSlot+0x16],frame:__turtles.engine.ram[u.nativeSlot]}))));
 await page.screenshot({path:'test-results/turtles-native-reinforcements.png'});
 assert.ok(await page.evaluate(()=>__turtles.engine.world.enemies.some(e=>e.type===352&&e.state>0&&e.frame)));
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
