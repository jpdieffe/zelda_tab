import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';

const server=serve(4278);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
try{
 const dad=await browser.newPage(),michelle=await browser.newPage({viewport:{width:851,height:393},hasTouch:true});
 const errors=[];
 for(const page of [dad,michelle])page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:4278/turtles/?test=1';
 await dad.goto(url+'&role=dad');
 await dad.waitForFunction(()=>window.__turtles?.engine?.ready&&__turtles.connection.peer.open,null,{timeout:80000});
 const code=(await dad.locator('#room').textContent()).slice(-2);
 await michelle.goto(url+'&role=michelle&code='+code);
 await michelle.locator('#join-form button').tap();
 await michelle.waitForFunction(()=>document.querySelector('video').videoWidth>0);

 // Use the Rat King entrance so the real native boss and scrolling scenery
 // are running. Both players steer through the same controls used in play.
 await dad.evaluate(async()=>{
  const {stateBlock,put}=await import(new URL('./native-memory.js',document.baseURI));
  const state=new Uint8Array(await (await fetch('./assets/family-start.bin')).arrayBuffer());
  const r=stateBlock(state,'RAM',131072);
  put(r,0x82,2);put(r,0x8a,2);
  for(const a of [0x84,0x86,0x72,0x74,0x76,0x78,0x1870])put(r,a,0);
  put(r,0x70,5);await __turtles.engine.restore({state});
 });
 await dad.waitForFunction(()=>__turtles.engine.world.enemies.some(p=>p.type===0x14a&&p.state===4),null,{timeout:25000});
 const left=await michelle.locator('[data-direction=left]').boundingBox();
 await michelle.mouse.move(left.x+left.width/2,left.y+left.height/2);
 await dad.keyboard.down('ArrowRight');
 await michelle.mouse.down();
 await dad.waitForFunction(()=>{
  const e=__turtles.engine;
  return e.world.bossActive&&e.inputs.dad.x>.5&&e.inputs.michelle.x<-.5&&e.michelle.x===10&&e.world.dad.x>85;
 },null,{timeout:9000});
 await michelle.mouse.up();
 await dad.waitForFunction(()=>__turtles.engine.inputs.michelle.x===0);
 await dad.waitForTimeout(450);
 const positions=await dad.evaluate(()=>{
  const e=__turtles.engine;
  return {dad:e.world.dad.x,michelle:e.michelle.x,active:e.world.bossActive,right:e.inputs.dad.x};
 });
 await dad.keyboard.up('ArrowRight');
 assert.ok(positions.active&&positions.right>0);
 assert.equal(positions.michelle,10);
 assert.ok(positions.dad-positions.michelle>52);
 assert.deepEqual(errors,[]);
 console.log('PASS Michelle steered left and held position while Dad continued right',positions);
}finally{await browser.close();server.close();}
