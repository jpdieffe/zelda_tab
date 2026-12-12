import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4218),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[];
try{
 await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
 const host=await browser.newPage({viewport:{width:1000,height:650}});
 host.on('pageerror',e=>errors.push(e.message));
 await host.goto('http://127.0.0.1:4218/turtles/?test=1');await host.waitForFunction(()=>window.__turtles);await host.locator('[data-role=dad]').click();
 await host.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 await host.waitForFunction(()=>window.__turtles.engine.world.active);
 assert.equal(await host.locator('#questions').isDisabled(),true);
 for(const role of ['jj','michelle']){
  await host.evaluate(role=>{const e=window.__turtles.engine;e.connect('jj',role==='jj');e.connect('michelle',role==='michelle');},role);
  const guest=await browser.newPage({viewport:{width:900,height:440},hasTouch:true});guest.on('pageerror',e=>errors.push(e.message));
  await guest.addInitScript(()=>{
   window.spoken=[];window.Audio=undefined;
   window.FairyAndroid={speak(text){spoken.push(text);return true;},stopSpeech(){},isSpeaking:()=>true};
  });
  await guest.route('**/turtles/network.js*',route=>route.fulfill({contentType:'text/javascript',body:`
   export const normalizeCode=s=>s.toUpperCase(),validCode=s=>/^[A-Z]{2}$/.test(s),roomCode=()=>'AB';
   export class Connection{constructor(options){this.options=options;this.sent=[];}start(){this.options.onConnected('dad');}send(data){this.sent.push(data);}close(){}}
  `}));
  await guest.goto('http://127.0.0.1:4218/turtles/?test=1');await guest.waitForFunction(()=>window.__turtles);await guest.locator('[data-role='+role+']').click();
  await guest.locator('#code').fill('AB');await guest.locator('#join-form button').click();
  const sync=async()=>{
   const state=await host.evaluate(()=>window.__turtles.engine.snapshot());
   await guest.evaluate(state=>{clearInterval(window.feed);const send=()=>window.__turtles.connection.options.onData({type:'state',state});send();window.feed=setInterval(send,100);},state);
   return state;
  };
  const forward=async()=>{
   const data=await guest.evaluate(()=>window.__turtles.connection.sent.filter(d=>d.type==='question').at(-1));
   assert.ok(data);
   assert.equal(await host.evaluate(({role,data})=>window.__turtles.engine.questionAction(role,data.action,data.token,data.index),{role,data}),true);
   return sync();
  };
  await host.locator('#questions').click();const ready=await sync();assert.equal(ready.question.total,1);
  await guest.waitForFunction(()=>!document.getElementById('quiz-panel').hidden);
  const name=role==='jj'?'JJ':'Michelle',absent=role==='jj'?'Michelle':'JJ';
  assert.equal(await guest.locator('#quiz-turn').textContent(),'Learning magic · '+name);
  assert.ok(!(await guest.locator('#quiz-panel').innerText()).includes(absent));
  await guest.waitForFunction(name=>spoken.some(text=>text.startsWith('Get ready! '+name)),name);
  await guest.locator('#quiz-next').click();await forward();
  await guest.waitForFunction(()=>document.getElementById('quiz-next').hidden);
  const answer=await host.evaluate(()=>{const q=window.__turtles.engine.questions.round.questions[0];return q.choices.indexOf(q.answer);});
  await guest.locator('.quiz-choice').nth(answer).click();await forward();
  await guest.locator('#quiz-next').click();const done=await forward();
  assert.equal(done.question,null);assert.equal(done.powers[role],45);assert.equal(done.powers[role==='jj'?'michelle':'jj'],0);
  await host.locator('#quiz-panel').waitFor({state:'hidden'});
  await host.evaluate(()=>{const e=window.__turtles.engine;e.powers.jj=e.powers.michelle=0;e.draw();});
  await host.screenshot({path:fileURLToPath(new URL('../test-results/turtles-only-'+role+'.png',import.meta.url))});
  // Verify real canvas submissions, including the native turtle and custom HUD.
  const labels=await host.evaluate(()=>{const e=window.__turtles.engine,c=e.canvas.getContext('2d'),original=c.fillText,labels=[];c.fillText=function(text,...args){labels.push(text);return original.call(this,text,...args);};try{e.draw();}finally{c.fillText=original;}return labels;});
  assert.ok(labels.includes(name.toUpperCase()));assert.ok(!labels.some(label=>label.includes(absent.toUpperCase())));
  await host.evaluate(()=>{const e=window.__turtles.engine;window.move=setInterval(()=>e.input('dad',{x:1,y:0}),50);window.startCamera=e.world.cameraX;});
  await host.waitForFunction(()=>window.__turtles.engine.world.cameraX>window.startCamera+10,null,{timeout:15000});
  await host.evaluate(()=>{clearInterval(window.move);window.__turtles.engine.input('dad',{x:0,y:0});});
  await guest.close();console.log('PASS '+name+' alone: turtle/HUD, one question, guest controls, speech, reward and camera');
 }
 await host.evaluate(()=>{const e=window.__turtles.engine;e.connect('jj',true);e.connect('michelle',true);e.startQuestions();});
 assert.equal(await host.evaluate(()=>window.__turtles.engine.questions.snapshot().total),2);
 await host.evaluate(()=>window.__turtles.engine.connect('michelle',false));
 assert.equal(await host.evaluate(()=>window.__turtles.engine.questions.round),null);
 assert.equal(await host.evaluate(()=>window.__turtles.engine.paused),false);
 assert.deepEqual(errors,[]);console.log('PASS both children and mid-question disconnect; no browser errors');
}catch(error){
 for(const page of browser.contexts().flatMap(c=>c.pages()))console.log(await page.locator('#status').textContent().catch(()=>''));
 console.log(errors);throw error;
}finally{await browser.close();server.close();}
