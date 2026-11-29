import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const live=process.env.TURTLES_TEST_URL;
const server=live?null:serve(4197),base=live||'http://127.0.0.1:4197/';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[];
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
const shot=(p,name)=>p.screenshot({path:fileURLToPath(new URL('../test-results/turtles-'+name+'.png',import.meta.url))});
try{
  const dad=await browser.newPage({viewport:{width:900,height:440},hasTouch:true}),jj=await browser.newPage({viewport:{width:1180,height:760},hasTouch:true}),michelle=await browser.newPage({viewport:{width:851,height:393},hasTouch:true});
  for(const p of [dad,jj,michelle])p.on('pageerror',e=>errors.push(e.message));
  await dad.goto(base);await dad.locator('#home a[href="./turtles/"]').click();await dad.waitForURL('**/turtles/');await shot(dad,'home');
  const url=new URL('turtles/?test=1',base).href;
  await dad.goto(url);await dad.locator('[data-role=dad]').click();
  await dad.waitForFunction(()=>window.__turtles?.connection?.peer?.open,null,{timeout:35000});
  const code=(await dad.locator('#room').textContent()).replace('CODE ','');assert.match(code,/^[A-HJ-NP-Z]{2}$/);
  // Keep the arena peaceful while checking controllers and connection recovery.
  await dad.evaluate(()=>{const s=window.__turtles;s.game.enemies=[];s.game.players.dad.x=250;});
  for(const [page,role]of [[jj,'jj'],[michelle,'michelle']]){await page.goto(url);await page.locator(`[data-role=${role}]`).click();await page.locator('#code').fill(code);await page.locator('#join-form button').click();await page.locator('#game').waitFor({state:'visible'});}
  await dad.waitForFunction(()=>window.__turtles.connection.has('jj')&&window.__turtles.connection.has('michelle'));
  for(const p of [jj,michelle])await p.waitForFunction(()=>window.__turtles.state?.players?.michelle.connected);
  assert.equal(await jj.locator('#heal').isVisible(),false);assert.equal(await michelle.locator('#heal').isVisible(),true);
  const before=await dad.evaluate(()=>window.__turtles.game.players.michelle.x);
  const right=michelle.locator('[data-direction=right]');const box=await right.boundingBox();await michelle.mouse.move(box.x+box.width/2,box.y+box.height/2);await michelle.mouse.down();
  await dad.waitForFunction(x=>window.__turtles.game.players.michelle.x>x+25,before);await michelle.mouse.up();await michelle.waitForTimeout(150);
  const stopped=await dad.evaluate(()=>window.__turtles.game.players.michelle.x);await michelle.waitForTimeout(300);assert.ok(Math.abs(await dad.evaluate(()=>window.__turtles.game.players.michelle.x)-stopped)<3);
  console.log('PASS three real PeerJS clients, roles, arrow movement and release');
  await dad.evaluate(()=>{const g=window.__turtles.game;g.players.dad.hp=20;g.players.jj.hp=30;});await michelle.locator('#heal').tap();
  await dad.waitForFunction(()=>window.__turtles.game.players.dad.hp===75&&window.__turtles.game.players.jj.hp===85);
  await michelle.locator('#transform').tap();await dad.waitForFunction(()=>!!window.__turtles.game.disguise);
  const disguise=await dad.evaluate(()=>window.__turtles.game.disguise);for(const p of [jj,michelle])await p.waitForFunction(d=>window.__turtles.state.disguise===d,disguise);
  await shot(jj,'team-disguise');await michelle.locator('#turtle-forms').tap();await dad.waitForFunction(()=>window.__turtles.game.disguise===null);
  // A single short tap must trigger the assisted attack even between host frames.
  await dad.evaluate(()=>{const g=window.__turtles.game,p=g.players.jj;p.x=300;p.y=350;p.cooldown=0;g.enemies=[{id:9999,kind:'foot',x:415,y:350,hp:100,maxHp:100,face:-1,cooldown:99,windup:0,hit:99,walk:0}];});
  await jj.locator('#attack').tap();await dad.waitForFunction(()=>window.__turtles.game.enemies[0].hp===75);assert.ok(await dad.evaluate(()=>window.__turtles.game.players.jj.x>340));
  await dad.evaluate(()=>{const g=window.__turtles.game,p=g.players.jj;p.invulnerable=0;g.hurt(p,100);});await dad.waitForFunction(()=>window.__turtles.game.players.jj.hp===100);
  console.log('PASS Michelle healing, shared disguises, return to turtles, assisted attack and infinite respawn');
  await dad.evaluate(()=>{const g=window.__turtles.game;g.enemies=[];g.healCooldown=0;g.players.dad.invulnerable=0;g.hurt(g.players.dad,100);});
  await michelle.waitForFunction(()=>window.__turtles.state.over);await michelle.locator('#heal').tap();await dad.waitForFunction(()=>!window.__turtles.game.over&&window.__turtles.game.players.dad.hp===55);
  await dad.evaluate(()=>{const g=window.__turtles.game;g.stage=1;g.arena=2;g.startArena();g.enemies.forEach(e=>e.cooldown=99);});
  await dad.locator('#pause').tap();await jj.waitForFunction(()=>window.__turtles.state.paused);await shot(jj,'paused');await dad.locator('#pause').tap();
  await shot(jj,'battle');await shot(michelle,'michelle-landscape');
  for(const p of [dad,jj,michelle])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),'landscape controls fit viewport');
  await michelle.setViewportSize({width:390,height:844});await shot(michelle,'michelle-portrait');assert.ok(await michelle.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));
  await dad.locator('#save').click();assert.equal(await dad.evaluate(()=>JSON.parse(localStorage.getItem('turtles-family-adventure-v1')).stage),1);
  await michelle.locator('#leave').click();await dad.waitForFunction(()=>!window.__turtles.game.players.michelle.connected);
  await michelle.locator('button[data-role=michelle]').click();await michelle.locator('#code').fill(code);await michelle.locator('#join-form button').click();await dad.waitForFunction(()=>window.__turtles.game.players.michelle.connected);
  await dad.reload();await dad.locator('[data-role=dad]').click();await dad.waitForFunction(()=>window.__turtles.game?.stage===1&&window.__turtles.game?.arena===2);
  console.log('PASS Dad revival, pause, phone/tablet layouts, save/reload and guest rejoin');
  assert.deepEqual(errors,[]);console.log('PASS no uncaught browser errors');
}finally{await browser.close();if(server)await new Promise(r=>server.close(r));}

