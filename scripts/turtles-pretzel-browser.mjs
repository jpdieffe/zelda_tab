import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {WHEEL_REWARDS} from '../dist/turtles/rampage-questions.js';
import {PRETZEL_HP} from '../dist/turtles/pretzel-battle.js';
import {serve} from './serve.mjs';

const server=serve(4262);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const p=await browser.newPage({viewport:{width:1120,height:750}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
 await p.goto('http://127.0.0.1:4262/turtles/?test=1&role=dad');
 const ready=()=>p.waitForFunction(()=>window.__turtles?.engine?.ready&&__turtles.engine.world.active,null,{timeout:80000});
 await ready();
 await p.evaluate(chance=>{
  const e=__turtles.engine,q=e.questions;
  e.connect('michelle',true);e.startQuestions();
  q.advance(q.token());const first=q.round.questions[0];
  q.answer(q.token(),first.choices.indexOf(first.answer));q.advance(q.token());
  q.random=()=>chance;e.questionAction('michelle','next',q.token());q.step(4);e.questionAction('michelle','next',q.token());
  Object.assign(e.michelle,{x:104,y:190});
 },(WHEEL_REWARDS.indexOf('pretzel')+.5)/WHEEL_REWARDS.length);
 assert.equal(await p.evaluate(()=>__turtles.engine.snapshot().pretzelHP),PRETZEL_HP);
 const shot=name=>p.locator('#screen').screenshot({path:'test-results/pretzel-'+name+'.png'});
 await shot('start');
 await p.waitForFunction(()=>__turtles.engine.pretzel.phase==='warning');await shot('warning');
 await p.waitForFunction(()=>__turtles.engine.michelle.hp<64,null,{timeout:7000});
 await p.waitForFunction(()=>__turtles.engine.pretzel.shards.length);
 await shot('shards');
 await p.evaluate(()=>{
  const e=__turtles.engine;
  window.fire=setInterval(()=>{if(e.pretzel.boss)e.input('michelle',{x:0,y:0,attack:true});},60);
 });
 await p.waitForFunction(max=>__turtles.engine.snapshot().pretzelHP<max,PRETZEL_HP);
 await p.waitForFunction(()=>__turtles.engine.weapons.shots.some(s=>s.age>.19));
 await shot('toss');
 const saved=await p.evaluate(async()=>{
  const e=__turtles.engine;
  clearInterval(window.fire);e.pause(true);
  const {storeSave,getSave}=await import(new URL('./native-storage.js',document.baseURI));
  await storeSave(e.save());const save=await getSave();await e.restore(save);
  return [save.family.pretzel.hp,e.pretzel.boss.hp,e.ridingPretzel('michelle')];
 });
 assert.equal(saved[0],saved[1]);assert.equal(saved[2],true);
 console.log('PASS boss counterattack, pretzel toss and save/load',saved);
 await p.evaluate(()=>{
  const e=__turtles.engine;
  window.fire=setInterval(()=>{if(e.pretzel.boss)e.input('michelle',{x:0,y:0,attack:true});},60);
 });
 await p.waitForFunction(()=>__turtles.engine.inventory.items.has('pretzel'),null,{timeout:35000});
 await p.evaluate(()=>{clearInterval(window.fire);__turtles.engine.input('michelle',{x:0,y:0,attack:false});});
 await shot('win');
 await p.waitForFunction(()=>__turtles.engine.powers.michelle<44&&!__turtles.engine.meleeCooldowns.michelle);
 assert.deepEqual(await p.evaluate(()=>{
  const e=__turtles.engine;
  return [e.pretzel.boss,e.ridingPretzel('michelle'),e.powers.michelle>40,e.action('michelle','attack'),e.weapons.shots.at(-1)?.id];
 }),[null,true,true,true,'pretzel']);
 console.log('PASS Pretzel Ride counts down and can still toss after victory');
 await p.locator('#save').click();await p.waitForTimeout(500);await p.reload();await ready();
 await p.locator('#boss-inventory').click();await p.locator('#boss-options button').filter({hasText:'Bad Pretzel'}).click();
 await p.waitForFunction(()=>__turtles.engine.inventory.driver?.item.type==='pretzel'&&!__turtles.engine.paused);
 await p.keyboard.down('Space');await p.waitForFunction(()=>__turtles.engine.inventory.driver.shots.length>0);
 await shot('dad');await p.keyboard.up('Space');
 await p.locator('#boss-inventory').click();await p.locator('#boss-options button').filter({hasText:'Raphael'}).click();
 await p.waitForFunction(()=>!__turtles.engine.inventory.driver&&!__turtles.engine.paused);
 assert.deepEqual(errors,[]);
 console.log('PASS rider defeated Bad Pretzel, Dad collected it and fired manually after reload, switched back to Raphael');
}finally{await browser.close();server.close();}
