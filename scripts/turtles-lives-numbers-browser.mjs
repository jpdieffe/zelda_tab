import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const server=serve(4275);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const dad=await browser.newPage({viewport:{width:1000,height:610}}),jj=await browser.newPage({viewport:{width:1180,height:760},hasTouch:true});
 const errors=[];
 for(const p of [dad,jj])p.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:4275/turtles/?test=1';
 await dad.goto(url+'&role=dad');
 await dad.waitForFunction(()=>window.__turtles?.engine?.ready&&__turtles.engine.world.active&&__turtles.connection.peer.open,null,{timeout:80000});
 const code=(await dad.locator('#room').textContent()).slice(-2);
 await jj.goto(url+'&role=jj&code='+code);
 await jj.locator('#join-form button').tap();
 await jj.waitForFunction(()=>document.querySelector('video').videoWidth>0);
 // Load a previous save with no spares. Force a normal lethal collision,
 // then let the native game finish the knockout and respawn.
 await dad.evaluate(async()=>{
  // IndexedDB clones the emulator iframe's bytes into the host page.
  const e=__turtles.engine,save=structuredClone(e.save());
  const memory=await import(new URL('./native-memory.js',document.baseURI));
  memory.put(memory.stateBlock(save.state,'RAM',131072),0x1aa0,0);
  save.family.dadLivesGranted=true;
  await e.restore(save);
  window.knockOut=()=>{
   const p=memory.readPlayer(e.ram,0x400);
   if(p.dead)return true;
   if(!e.world.active||e.paused||p.invulnerable||p.z)return false;
   memory.put(e.ram,0x44a,1);
   memory.queuePlayerHit(e.ram,0x400,{x:p.x+12},8);
   return false;
  };
 });
 for(let i=0;i<2;i++){
  await dad.waitForFunction(()=>__turtles.engine.world.active&&__turtles.engine.ram[0x1aa0]===24);
  await dad.waitForFunction(()=>window.knockOut(),null,{polling:200,timeout:15000}).catch(async error=>{
   console.log('Waiting for knockout',i,await dad.evaluate(()=>[__turtles.engine.paused,__turtles.engine.world.dad]));throw error;
  });
  await dad.waitForFunction(()=>__turtles.engine.world.dad.dead);
  await dad.waitForFunction(()=>{const e=__turtles.engine;return e.world.active&&e.world.dad.hp>1&&e.ram[0x1aa0]===24;},null,{timeout:10000});
  console.log('Respawned',i+1);
 }
 console.log('PASS Dad respawned twice from a last-life save');
 const choices=async p=>{
  const buttons=p.locator('.quiz-choice:enabled');
  await buttons.nth(2).waitFor({state:'visible'});
  return buttons.allTextContents();
 };
 const next=async()=>{await jj.locator('#quiz-next').tap();await jj.waitForFunction(()=>__turtles.state.question?.phase==='question');};
 for(const kind of ['letter','number']){
  await dad.locator('#questions').click();
  await jj.waitForFunction(()=>__turtles.state?.question?.phase==='ready');await next();
  assert.equal(await jj.evaluate(()=>__turtles.state.question.kind),kind);
  if(kind==='letter'){await dad.locator('#cancel-questions').click();await jj.waitForFunction(()=>!__turtles.state.question);}
 }
 const answer=await dad.evaluate(()=>__turtles.engine.questions.round.questions[0].answer);
 const first=await choices(jj);
 assert.ok(first.includes(answer));
 assert.deepEqual(first,await choices(dad));
 await jj.locator('.quiz-choice').nth(first.findIndex(n=>n!==answer)).tap();
 await jj.waitForFunction(()=>__turtles.state.question.phase==='retry');await next();
 const second=await choices(jj);
 assert.notEqual(second.indexOf(answer),first.indexOf(answer));
 assert.deepEqual([...second].sort(),[...first].sort());
 assert.deepEqual(second,await choices(dad));
 await jj.locator('.quiz-choice').nth(second.indexOf(answer)).tap();
 await jj.waitForFunction(()=>__turtles.state.question.phase==='feedback');
 assert.deepEqual(errors,[]);
 console.log('PASS JJ and Dad see the same shuffled retry and the new button is accepted',first,second);
}finally{await browser.close();server.close();}
