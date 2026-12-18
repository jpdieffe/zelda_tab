import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {WHEEL_REWARDS} from '../dist/turtles/rampage-questions.js';
import {serve} from './serve.mjs';

// Pass a one-based level to exercise other rooms and their spawn scripts.
const level=Number(process.argv[2]||1);
assert.ok(Number.isInteger(level)&&level>=1&&level<=10);
const port=4246+level;
const server=serve(port);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const p=await browser.newPage({viewport:{width:1120,height:750}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+port+'/turtles/?test=1&role=dad');
 await p.waitForFunction(()=>window.__turtles?.engine?.ready&&__turtles.engine.world.active,null,{timeout:80000});
 if(level!==1)await p.evaluate(level=>__turtles.engine.selectLevel(level-1),level);
 await p.evaluate(chance=>{
  const e=__turtles.engine,q=e.questions;
  e.connect('michelle',true);e.startQuestions();
  q.advance(q.token());const first=q.round.questions[0];
  q.answer(q.token(),first.choices.indexOf(first.answer));q.advance(q.token());
  q.random=()=>chance;e.questionAction('michelle','next',q.token());q.step(4);e.questionAction('michelle','next',q.token());
  const wave=e.heartWave.units,seen=new Set(),defeated=new Set(),native=new Set(),start=e.time,step=e.step.bind(e);
  let peak=0,aliases=0,backwards=false,previous=100;
  e.step=dt=>{
   // Keep the two idle native players alive. All damage comes from holding
   // the child's attack button, including the final KO.
   e.ram[0x46e]=25;e.ram[0x4de]=25;
   if(e.heartWave.remaining)e.input('michelle',{x:0,y:0,attack:true});
   step(dt);
   const owners=wave.filter(t=>t.nativeSlot);
   peak=Math.max(peak,owners.length+e.heartWave.targets.length);
   aliases+=owners.length-new Set(owners.map(t=>t.nativeSlot)).size;
   for(const u of owners)if(u.hp>0)native.add(u.id);
   for(const u of wave)if(u.hp>0&&!u.queued)seen.add(u.id);
   for(const u of wave)if(u.hp===0&&seen.has(u.id))defeated.add(u.id);
   if(e.heartWave.remaining>previous)backwards=true;
   previous=e.heartWave.remaining;
  };
  window.progress=()=>({time:Math.round(e.time-start),remaining:e.heartWave.remaining,seen:seen.size,native:native.size,defeated:defeated.size,peak,aliases,backwards,
   armed:!!e.weapon('michelle'),shots:e.weapons.shots.length,targets:e.world.enemies.map(t=>[t.slot,t.type,t.x,t.y,t.hp,t.state])});
 },(WHEEL_REWARDS.indexOf('pinkHeart')+.5)/WHEEL_REWARDS.length);
 assert.equal(await p.evaluate(()=>__turtles.engine.heartWave.units.length),100);
 await p.waitForFunction(()=>__turtles.engine.weapons.shots.some(s=>s.target&&!s.burst&&s.age>.17));
 await p.locator('#screen').screenshot({path:'test-results/heart-attack-'+level+'.png'});
 for(let i=0;i<24;i++){
  await p.waitForTimeout(5000);
  const {targets,...stats}=await p.evaluate(()=>progress());
  console.log(JSON.stringify(stats));
  if(!stats.remaining)break;
  if(i>=15)console.log(JSON.stringify(targets));
 }
 const result=await p.evaluate(()=>progress());
 assert.equal(result.remaining,0);assert.equal(result.seen,100);assert.equal(result.defeated,100);
 assert.ok(result.peak<=4);assert.equal(result.aliases,0);assert.equal(result.backwards,false);
 assert.equal(result.armed,false);assert.equal(result.shots,0);assert.deepEqual(errors,[]);
 console.log('PASS Pink Heart defeated 100 distinct soldiers using yellow attack.');
}finally{await browser.close();server.close();}
