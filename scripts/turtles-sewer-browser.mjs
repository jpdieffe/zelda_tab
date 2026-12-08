import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4204),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1180,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4204/turtles/?test=1');await page.locator('[data-role=dad]').click();await page.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:100000});
 console.log('Native engine ready; loading actual sewer stage');
 await page.evaluate(()=>{
  const e=window.__turtles.engine,r=e.ram,put=(a,v)=>{r[a]=v&255;r[a+1]=v>>8;};
  e.connect('michelle',true);e.powers.michelle=45;e.animalForms.michelle='unicorn';
  // Restart the native stage loader at its normal graphics/setup event.
  put(0x82,2);for(const a of [0x84,0x86,0x72,0x74,0x76,0x78,0x1870])put(a,0);put(0x70,5);
 });
 await page.waitForFunction(()=>{const w=window.__turtles.engine.world;return w.level===2&&w.active;},null,{timeout:30000});
 console.log('Sewer active');
 for(const powered of [true,false]){
  const before=await page.evaluate(powered=>{const e=window.__turtles.engine;e.powers.michelle=powered?30:0;e.michelle.x=10;e.michelle.invulnerable=10;window.steer=setInterval(()=>e.input('michelle',{x:1,y:0}),50);return {x:e.michelle.x,camera:e.world.cameraX};},powered);
  await page.waitForFunction(x=>window.__turtles.engine.michelle.x>x+60,before.x,{timeout:4000});
  const after=await page.evaluate(()=>{clearInterval(window.steer);const e=window.__turtles.engine;e.input('michelle',{x:0,y:0});return {x:e.michelle.x,camera:e.world.cameraX};});
  assert.notEqual(after.camera,before.camera,'actual sewer scenery scrolled');assert.ok(after.x>70);
  await page.screenshot({path:fileURLToPath(new URL(`../test-results/turtles-sewer-${powered?'unicorn':'turtle'}.png`,import.meta.url))});
  console.log('PASS real sewer steering from left edge',powered?'as unicorn':'as turtle',JSON.stringify({before,after}));
 }
 assert.deepEqual(errors,[]);
}catch(error){for(const p of browser.contexts().flatMap(c=>c.pages()))console.log(await p.evaluate(()=>{const e=window.__turtles?.engine;return e?{world:e.world,michelle:e.michelle,event:e.ram[0x70]}:document.getElementById('status')?.textContent;}));throw error;}finally{await browser.close();server.close();}
