import {WHEEL_REWARDS} from '../dist/turtles/rampage-questions.js';
import {HOUSEHOLD} from '../dist/turtles/animals.js';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4224),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const dad=await browser.newPage({viewport:{width:1100,height:760}}),jj=await browser.newPage({viewport:{width:1180,height:760},hasTouch:true}),michelle=await browser.newPage({viewport:{width:851,height:393},hasTouch:true}),errors=[];
 for(const p of [dad,jj,michelle])p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
 const url='http://127.0.0.1:4224/turtles/?test=1';await dad.goto(url+'&role=dad');await dad.waitForFunction(()=>window.__turtles?.engine?.ready&&__turtles.connection.peer.open,null,{timeout:100000});
 const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 for(const [p,role]of [[jj,'jj'],[michelle,'michelle']]){await p.goto(url);await p.waitForFunction(()=>window.__turtles);await p.locator('[data-role='+role+']').click();await p.locator('#code').fill(code);await p.locator('#join-form button').click();await p.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});}
 async function spinFor(jjReward,michelleReward,declined={}){
 await dad.locator('#questions').click();await jj.locator('#quiz-next').click();
 for(const [p,role]of [[jj,'jj'],[michelle,'michelle']]){
  await p.waitForFunction(role=>__turtles.state.question?.phase==='question'&&__turtles.state.question.role===role,role);
  const answer=await dad.evaluate(()=>{const r=__turtles.engine.questions.round,q=r.questions[r.index];return q.choices.indexOf(q.answer);});await p.locator('.quiz-choice').nth(answer).click();await p.waitForFunction(()=>__turtles.state.question.phase==='feedback');
  assert.ok(!(await p.locator('#quiz-feedback').textContent()).includes('won'));await p.locator('#quiz-next').click();
 }
 for(const [p,role,reward]of [[jj,'jj',jjReward],[michelle,'michelle',michelleReward]]){
  await p.waitForFunction(role=>__turtles.state.question?.phase==='wheel'&&__turtles.state.question.role===role,role);
  await p.locator('.reward-wheel').waitFor({state:'visible'});if(role==='michelle')await p.screenshot({path:'test-results/turtles-wheel-phone.png'});
  assert.equal(await p.locator('#quiz-respin').isVisible(),false);
  await p.locator('#quiz-turn').filter({hasText:'5 spins available'}).waitFor();
  let previous=null,angle=0,spin=0;
  for(const prize of [...(declined[role]||[]),reward]){
   spin++;
   const bag=WHEEL_REWARDS.filter(id=>id!==previous);
   await dad.evaluate(chance=>{__turtles.engine.questions.random=()=>chance;},(bag.indexOf(prize)+.5)/bag.length);
   await p.locator(previous?'#quiz-respin':'#quiz-next').tap();
   await p.waitForFunction(()=>__turtles.state.question.phase==='spinning'&&document.querySelector('#quiz-next').disabled&&document.querySelector('#quiz-respin').hidden);
   await p.locator('.reward-prize').waitFor({state:'visible'});
   assert.ok((await p.locator('#quiz-turn').textContent()).includes('Spin '+spin+' of 5'));
   assert.equal(await p.locator('#quiz-respin').isVisible(),spin<5);
   assert.equal(await p.locator('#quiz-respin').isDisabled(),spin===5);
   assert.equal(await p.evaluate(()=>__turtles.state.question.wheel.index),WHEEL_REWARDS.indexOf(prize));
   if(HOUSEHOLD[prize]){
    await p.locator('.reward-prize canvas[aria-label="'+HOUSEHOLD[prize].name+'"]').waitFor({state:'visible'});
    await p.screenshot({path:'test-results/turtles-wheel-'+prize+'.png'});
   }
   const rotation=await p.locator('.reward-disc').evaluate(d=>parseFloat(d.style.transform.slice(7)));
   assert.ok(rotation-angle>1400);angle=rotation;
   assert.deepEqual(await dad.evaluate(()=>__turtles.engine.powers),{jj:0,michelle:0});
   if(declined[role]){
    assert.equal(await p.locator('#quiz-next').textContent(),'Keep it!');
    for(const button of spin===5?['#quiz-next']:['#quiz-next','#quiz-respin']){
     assert.ok(await p.locator(button).evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight&&b.getBoundingClientRect().height>=44));
    }
    await p.screenshot({path:'test-results/turtles-respin-'+role+'-'+prize+'.png'});
   }
   previous=prize;
  }
  await p.locator('#quiz-next').click();
 }
 await dad.waitForFunction(()=>!__turtles.engine.paused&&__turtles.engine.powers.jj>0&&__turtles.engine.powers.michelle>0);
 assert.deepEqual(await dad.evaluate(()=>__turtles.engine.animalForms),{jj:jjReward,michelle:michelleReward});
 }
 if(process.argv.includes('--household')){
  const ids=Object.keys(HOUSEHOLD);
  for(let i=0;i<ids.length;i+=2){
   const left=ids[i],right=ids[(i+1)%ids.length];
   await spinFor(left,right);
   for(const [p,id]of [[jj,left],[michelle,right]]){
    const form=HOUSEHOLD[id];
    await p.locator('#power-attack small').filter({hasText:form.special}).waitFor();
    assert.equal(await p.locator('#attack small').textContent(),form.melee);
    assert.ok((await p.locator('#power-status').textContent()).includes(form.name.toUpperCase()));
    await p.screenshot({path:'test-results/turtles-controls-'+id+'.png'});
   }
   await Promise.all([jj,michelle].map(p=>p.locator('#power-attack').tap()));
   await dad.waitForFunction(()=>__turtles.engine.animalCombat.projectiles.length===2);
   const shots=await dad.evaluate(()=>__turtles.engine.animalCombat.projectiles.map(p=>p.shape).sort());
   assert.deepEqual(shots,[HOUSEHOLD[left].effect,HOUSEHOLD[right].effect].sort());
   await Promise.all([jj,michelle].map(p=>p.locator('#attack').tap()));
   await dad.waitForFunction(()=>__turtles.engine.animalAttacks.jj?.kind==='melee'&&__turtles.engine.animalAttacks.michelle?.kind==='melee');
   await dad.evaluate(()=>{const e=__turtles.engine;e.powers.jj=e.powers.michelle=.1;});
   for(const p of [jj,michelle])await p.waitForFunction(()=>document.querySelector('#attack small').textContent==='ATTACK');
   console.log('PASS wheel, controllers, specials, combos and expiry',left,right);
  }
 }else{
 await spinFor('dragon','octopus',{jj:['ambush','heal','bear','tiger'],michelle:['pretzel','pinkHeart','raptor','dragon']});
 assert.ok(await dad.evaluate(()=>{const e=__turtles.engine;return !e.ambush.units.length&&!e.heartWave.units.length&&!e.pretzel.boss;}));
 console.log('PASS five spins per child, only Keep it on spin five, and only accepted rewards start');
 await michelle.locator('#power-attack').waitFor({state:'visible'});await michelle.locator('#power-attack').click();
 await dad.waitForFunction(()=>__turtles.engine.powerCooldowns.michelle>6);
 await michelle.waitForFunction(()=>document.getElementById('power-attack').disabled);
 const fill=await michelle.locator('#power-attack').evaluate(b=>parseFloat(b.style.getPropertyValue('--charge')));assert.ok(fill<20);await michelle.screenshot({path:'test-results/turtles-blue-recharge-phone.png'});
 await dad.waitForFunction(()=>__turtles.engine.animalCombat.projectiles.length>0);assert.ok(await dad.evaluate(()=>__turtles.engine.animalCombat.projectiles.every(p=>p.shape==='bubble'&&p.face===1)));
 const started=Date.now();await michelle.waitForFunction(()=>!document.getElementById('power-attack').disabled,null,{timeout:9000});assert.ok(Date.now()-started>5000);
 console.log('PASS both real peers answer, spin individually, receive matching forms, and see blue recharge');
 await dad.evaluate(()=>{const e=__turtles.engine;e.powers.jj=e.powers.michelle=0;});
 await spinFor('redpanda','raptor');
 for(const [p,label]of [[jj,'FIREWORKS'],[michelle,'SONIC ROAR']]){
  await p.waitForFunction(label=>document.querySelector('#power-attack small').textContent===label,label);
 }
 await dad.evaluate(()=>{
  const e=__turtles.engine;window.chainSteps={jj:[],michelle:[]};
  const step=e.step.bind(e);e.step=dt=>{
   step(dt);
   for(const role of ['jj','michelle']){
    const list=window.chainSteps[role],combo=e.animalAttacks[role]?.combo;
    if(combo&&list.at(-1)!==combo)list.push(combo);
   }
  };
 });
 await jj.keyboard.down('Space');
 for(let i=0;i<5;i++)await michelle.locator('#attack').tap();
 await dad.waitForFunction(()=>window.chainSteps.jj.includes(5)&&window.chainSteps.michelle.includes(5),null,{timeout:6000});
 await jj.keyboard.up('Space');
 for(const list of Object.values(await dad.evaluate(()=>window.chainSteps)))assert.deepEqual(list.slice(0,5),[1,2,3,4,5]);
 await dad.waitForFunction(()=>{const a=__turtles.engine.animalAttacks;return !a.jj&&!a.michelle;});
 await Promise.all([jj.locator('#power-attack').tap(),michelle.locator('#power-attack').tap()]);
 await dad.waitForFunction(()=>__turtles.engine.animalCombat.projectiles.some(p=>p.shape==='sonic'&&p.age>.2));
 await dad.locator('#screen').screenshot({path:'test-results/turtles-sonic-fireworks.png'});
 await michelle.screenshot({path:'test-results/turtles-sonic-phone.png'});
 console.log('PASS rapid yellow taps and held yellow complete five moves on separate peers, followed by blue specials');
 await dad.evaluate(()=>{const e=__turtles.engine;e.powers.jj=e.powers.michelle=0;});
 await spinFor('stomp','porcupine');
 for(const [p,label]of [[jj,'STOMP'],[michelle,'FIRE']]){
  await p.waitForFunction(label=>document.querySelector('#attack small').textContent===label,label);
  assert.equal(await p.locator('#power-attack').isVisible(),false);
  assert.ok(await p.locator('#shield').isVisible());assert.ok(await p.locator('#jump').isVisible());
 }
 await dad.evaluate(()=>{
  const e=__turtles.engine;e.ram[0x478]=112;e.ram[0x47c]=162;
  Object.assign(e.michelle,{x:190,y:200,face:-1});
 });
 await Promise.all([jj.locator('#attack').tap(),michelle.locator('#attack').tap()]);
 await dad.waitForFunction(()=>{const shots=__turtles.engine.weapons.shots;return shots.filter(s=>s.id==='stomp').length===2;});
 await dad.waitForFunction(()=>__turtles.engine.meleeCooldowns.michelle>0||__turtles.engine.weapons.shots.some(s=>s.id==='porcupine'));
 await dad.waitForTimeout(110);
 await dad.locator('#screen').screenshot({path:'test-results/turtle-weapons.png'});
 console.log('PASS both turtle weapon rewards work from the connected children’s devices');
 await dad.evaluate(()=>{const e=__turtles.engine;e.powers.jj=e.powers.michelle=0;});
 await spinFor('pretzel','pretzel');
 assert.deepEqual(await dad.evaluate(()=>[...__turtles.engine.pretzel.riders]),['jj','michelle']);
 for(const p of [jj,michelle]){
  await p.waitForFunction(()=>document.querySelector('#attack small').textContent==='TOSS'&&document.querySelector('#power-status').textContent.includes('BAD PRETZEL'));
  assert.ok(await p.locator('#jump').isVisible());assert.ok(await p.locator('#shield').isVisible());
  assert.equal(await p.locator('#power-attack').isVisible(),false);
 }
 await dad.locator('#screen').screenshot({path:'test-results/pretzel-pair.png'});
 await michelle.waitForTimeout(650);
 await michelle.screenshot({path:'test-results/pretzel-phone.png'});
 await Promise.all([jj.keyboard.down('Space'),michelle.keyboard.down('Space')]);
 await dad.waitForFunction(()=>__turtles.engine.inventory.items.has('pretzel'),null,{timeout:25000});
 await Promise.all([jj.keyboard.up('Space'),michelle.keyboard.up('Space')]);
 for(const p of [jj,michelle]){
  await p.waitForFunction(()=>/^PRETZEL RIDE · \d+s$/.test(document.querySelector('#power-status').textContent));
  assert.equal(await p.locator('#attack small').textContent(),'TOSS');
  assert.ok(!(await p.locator('#hint').textContent()).includes('red lane'));
 }
 await dad.evaluate(()=>{const e=__turtles.engine;e.powers.jj=e.powers.michelle=.1;});
 for(const p of [jj,michelle])await p.waitForFunction(()=>document.querySelector('#attack small').textContent==='ATTACK');
 console.log('PASS both kids keep tossing after Bad Pretzel until their ride timers expire');
 await spinFor('pinkHeart','pinkHeart');
 assert.equal(await dad.evaluate(()=>__turtles.engine.heartWave.units.length),100);
 for(const p of [jj,michelle]){
  await p.waitForFunction(()=>document.querySelector('#attack small').textContent==='HEART'&&document.querySelector('#power-status').textContent.includes('/100'));
  assert.equal(await p.locator('#power-attack').isVisible(),false);
  assert.ok(await p.locator('#shield').isVisible());assert.ok(await p.locator('#jump').isVisible());
 }
 await Promise.all([jj.locator('#attack').tap(),michelle.locator('#attack').tap()]);
 await dad.waitForFunction(()=>__turtles.engine.heartWave.remaining<100);
 await michelle.screenshot({path:'test-results/turtles-heart-phone.png'});
 console.log('PASS two Pink Heart winners share one 100-enemy wave with turtle controls');
 await jj.evaluate(()=>__turtles.connection.close());await dad.waitForFunction(()=>!__turtles.engine.connected.jj);
 await dad.locator('#questions').click();await michelle.waitForFunction(()=>__turtles.state.question?.phase==='ready');assert.equal(await michelle.evaluate(()=>__turtles.state.question.total),1);
 assert.ok(!(await michelle.locator('#quiz-parent-prompt').textContent()).includes('JJ'));
 await michelle.locator('#quiz-next').click();await michelle.waitForFunction(()=>__turtles.state.question.phase==='question');const answer=await dad.evaluate(()=>{const q=__turtles.engine.questions.round.questions[0];return q.choices.indexOf(q.answer);});await michelle.locator('.quiz-choice').nth(answer).click();await michelle.waitForFunction(()=>__turtles.state.question.phase==='feedback');await michelle.locator('#quiz-next').click();await michelle.waitForFunction(()=>__turtles.state.question.phase==='wheel');await dad.evaluate(()=>{__turtles.engine.questions.random=()=>.99999;});await michelle.locator('#quiz-next').click();await michelle.waitForFunction(()=>__turtles.state.question.phase==='reveal');await michelle.locator('#quiz-feedback').filter({hasText:'30-second'}).waitFor();await michelle.locator('#quiz-next').click();await dad.waitForFunction(()=>__turtles.engine.ambush.units.length===50);
 console.log('PASS Michelle solo gets only her question and spin; skull starts the 30-second wave');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
