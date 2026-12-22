import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const base=process.env.MARIO_TEST_URL||'http://127.0.0.1:4193/mario/';
const server=process.env.MARIO_TEST_URL?null:serve(4193);
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
const dir=new URL('../test-results/',import.meta.url);
await mkdir(dir,{recursive:true});
try{
  const url=new URL(base);url.searchParams.set('test','1');
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  page.setDefaultTimeout(6000);
  page.on('pageerror',error=>errors.push(error.message));
  // Local touch and gameplay checks don't need a public room.
  await page.route('**/peerjs.min.js',route=>route.fulfill({contentType:'text/javascript',
    body:'window.Peer=class {on(){} destroy(){}};'}));
  const shot=name=>page.screenshot({path:fileURLToPath(new URL('monsters-'+name+'.png',dir))});
  await page.goto(url.href);
  await page.locator('[data-role=dad]').tap();
  await page.waitForFunction(()=>window.__family?.connection);
  const menu=page.locator('#monster-menu'),open=page.locator('#monsters');
  assert.ok(await open.isDisabled());
  await page.evaluate(()=>{
    const {engine:e,kids,broadcast}=window.__family;
    for(const [mask,count]of [[128,20],[0,20],[16,20],[0,20],[1,2],[0,180]]){
      e.input(0,mask);for(let i=0;i<count;i++)e.step();
    }
    // Keep the idle host safe from level enemies during layout checks.
    setInterval(()=>{if(window.__family.engine)window.__family.engine.nes[0].cpu.mem[0x552]=120;},50);
    kids.step();broadcast();
  });
  await shot('host');
  await open.tap();
  assert.equal(await menu.locator('[data-spawn]').count(),12);
  assert.ok(await page.evaluate(()=>window.__family.engine.paused));
  assert.ok(await page.locator('#clear-monsters').isDisabled());
  for(const [width,height] of [[844,390],[390,844],[320,568],[667,375],[1280,800]]){
    await page.setViewportSize({width,height});
    await shot(width);
    assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().bottom<=innerHeight));
    assert.ok(await menu.evaluate(el=>el.scrollHeight<=el.clientHeight),'choices fit '+width);
    await page.locator('#close-monsters').tap();
    await shot('host-'+width);
    await open.tap();
  }
  await page.setViewportSize({width:844,height:390});
  await page.keyboard.press('Escape');
  assert.ok(!await menu.isVisible());
  assert.ok(!await page.evaluate(()=>window.__family.engine.paused));
  await page.keyboard.press('Enter');
  await open.tap();
  await page.locator('[data-spawn=chaos]').tap();
  assert.deepEqual(await page.evaluate(()=>[window.__family.engine.paused,window.__family.kids.monsters.count]),[true,32]);
  await open.tap();
  assert.ok(await page.locator('[data-spawn=rain]').isDisabled());
  await page.locator('#close-monsters').tap();
  await page.evaluate(()=>{
    const {kids,engine:e,draw}=window.__family;
    e.paused=false;
    for(let i=0;i<105;i++){e.nes[0].cpu.mem[0x552]=120;e.step();kids.step();}
    e.paused=true;draw();
  });
  await shot('chaos');
  await page.locator('#game').screenshot({path:fileURLToPath(new URL('monsters-playfield.png',dir))});
  await open.tap();await page.locator('#clear-monsters').tap();
  assert.deepEqual(await page.evaluate(()=>[window.__family.engine.paused,window.__family.kids.monsters.count]),[true,0]);
  await page.keyboard.press('Enter');
  await open.tap();
  await page.locator('[data-spawn=king]').tap();
  await page.waitForFunction(()=>window.__family.kids.monsters.active[0]?.kind==='king');
  await page.locator('#questions').tap();
  assert.ok(await open.isDisabled());
  await page.evaluate(()=>window.__family.skip());
  await page.locator('#leave').tap();
  for(const role of ['jj','michelle']){
    await page.locator('[data-role='+role+']').tap();
    await page.locator('#code-input').fill('AB');
    await page.locator('#join-form button').tap();
    assert.ok(await page.locator('#play').isVisible());
    assert.ok(!await open.isVisible());
    assert.ok(!await menu.isVisible());
    await page.locator('#leave').tap();
  }
  assert.deepEqual(errors,[]);
  console.log('Monster menu, pause, controls, swarm gameplay, clear and player roles passed.');
}finally{await browser.close();server?.close();}
