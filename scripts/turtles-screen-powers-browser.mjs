import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4207),browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
const errors=[];
try{
 const dad=await browser.newPage({viewport:{width:900,height:440}}),phone=await browser.newPage({viewport:{width:851,height:393},hasTouch:true});
 for(const p of [dad,phone])p.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:4207/turtles/?test=1';await dad.goto(url);await dad.waitForFunction(()=>window.__turtles);await dad.locator('[data-role=dad]').click();
 await dad.waitForFunction(()=>window.__turtles.engine?.ready,null,{timeout:100000});
 await dad.waitForFunction(()=>window.__turtles.connection.peer.open);
 const code=(await dad.locator('#room').textContent()).replace('CODE ','');
 await phone.goto(url);await phone.waitForFunction(()=>window.__turtles);await phone.locator('[data-role=michelle]').click();await phone.locator('#code').fill(code);await phone.locator('#join-form button').click();
 await phone.waitForFunction(()=>document.getElementById('remote-video').videoWidth>0,null,{timeout:30000});await phone.locator('#sound').click();
 await dad.evaluate(()=>{const e=window.__turtles.engine;window.move=setInterval(()=>e.input('dad',{x:1,y:0}),50);});
 await dad.waitForFunction(()=>window.__turtles.engine.world.enemies.filter(t=>Math.abs(t.z)<10&&!t.hit&&!t.cooldown).length>=2,null,{timeout:15000});
 await dad.evaluate(()=>{clearInterval(window.move);const e=window.__turtles.engine;e.input('dad',{x:0,y:0});window.combat=e.gm.getState();const ctx=e.gm.Module.AL.currentCtx.audioCtx,create=ctx.createOscillator.bind(ctx);window.powerNotes=0;ctx.createOscillator=()=>{window.powerNotes++;return create();};});
 for(const id of ['trex','unicorn']){
  await dad.evaluate(async id=>{
   const e=window.__turtles.engine;e.pause(true);await e.gm.loadState(window.combat);await new Promise(r=>setTimeout(r,250));e.gm.toggleMainLoop(0);e.step(0);
   const put=(a,v)=>{e.ram[a]=v&255;e.ram[a+1]=v>>8;};
   e.previousWorld=null;e.effects=[];e.powers={jj:0,michelle:45};e.animalForms.michelle=id;e.meleeCooldowns.michelle=0;
   put(0x44a,12);put(0x4ba,16);put(0x46e,300);put(0x4de,300);put(0x408,16);put(0x40c,208);put(0x478,16);put(0x47c,208);
   e.connect('jj',true);Object.assign(e.michelle,{x:16,y:208,z:0,hp:8,jump:0,respawn:0,invulnerable:3});
   window.victims=e.world.enemies.map(t=>t.slot);
   for(const [i,slot]of window.victims.entries()){put(slot+8,95+i*45);put(slot+12,145);put(slot+16,0);put(slot+0x46,0);put(slot+0x5a,0);}
   e.pause(false);window.notesBefore=window.powerNotes;
  },id);
  await phone.locator('#attack small').filter({hasText:id==='trex'?'CRUNCH ALL':'RAINBOW WAVE'}).waitFor();await phone.locator('#attack').tap({timeout:8000});
  await dad.waitForFunction(()=>window.__turtles.engine.meleeCooldowns.michelle>0);
  await phone.waitForFunction(()=>window.__turtles.state.meleeCooldowns.michelle>0&&/\ds/.test(document.querySelector('#attack small').textContent));
  assert.match(await phone.locator('#attack small').textContent(),/\ds/);assert.equal(await phone.locator('#attack').isDisabled(),true);
  await dad.waitForFunction(()=>{const e=window.__turtles.engine;return window.victims.every(s=>(e.ram[s+0x4a]|e.ram[s+0x4b]<<8)===0);},null,{timeout:4000});
  const result=await dad.evaluate(()=>{const e=window.__turtles.engine;return {health:[e.ram[0x44a],e.ram[0x4ba],e.michelle.hp],notes:window.powerNotes-window.notesBefore,playing:e.gm.Module.AL.currentCtx.audioCtx.state};});
  assert.deepEqual(result.health,id==='trex'?[12,16,8]:[48,80,64]);assert.equal(result.notes,id==='trex'?3:12);assert.equal(result.playing,'running');
  assert.equal(await phone.evaluate(()=>document.getElementById('remote-video').srcObject.getAudioTracks().length),1);
  await phone.waitForFunction(()=>!document.getElementById('attack').disabled,null,{timeout:6000});
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));
  console.log('PASS '+id+' remote button, native enemy deaths, health, cooldown countdown and streamed audio',result);
 }
 // Render both power cues offline: audible, finite, distinct and below clipping.
 const sound=await dad.evaluate(async()=>{
  const {playPowerSound}=await import('/turtles/power-audio.js'),results=[];
  for(const kind of ['crunch','rainbow']){
   const ctx=new OfflineAudioContext(1,96000,48000),gain=ctx.createGain();gain.connect(ctx.destination);playPowerSound({audioCtx:ctx,gain},kind);
   const data=(await ctx.startRendering()).getChannelData(0);let peak=0,energy=0;for(const n of data){peak=Math.max(peak,Math.abs(n));energy+=n*n;}
   results.push({kind,peak,rms:Math.sqrt(energy/data.length)});
  }return results;
 });for(const s of sound){assert.ok(s.peak>.05&&s.peak<1);assert.ok(s.rms>.01);}assert.notEqual(sound[0].rms,sound[1].rms);console.log('PASS synthesized power sounds',sound);
 // Inspect screen-sized animation frames on top of the real game's scene.
 const art=await browser.newPage({viewport:{width:1048,height:952}});await art.route('**/power-art',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));await art.goto('http://127.0.0.1:4207/power-art');
 const background=await dad.evaluate(()=>document.getElementById('screen').toDataURL());
 await art.evaluate(async background=>{
  const {drawScreenPower}=await import('/turtles/screen-powers.js');const bg=new Image();bg.src=background;await bg.decode();
  const canvas=document.createElement('canvas');canvas.width=1048;canvas.height=952;document.body.style='margin:0;background:#101423';document.body.append(canvas);const c=canvas.getContext('2d');
  for(const [i,[type,elapsed]]of [['crunch',.2],['crunch',.47],['rainbow',.5],['rainbow',1.03]].entries()){
   const x=8+i%2*520,y=8+Math.floor(i/2)*472,duration=type==='crunch'?1.15:1.5;c.save();c.translate(x,y);c.drawImage(bg,0,0);drawScreenPower(c,{type,duration,left:duration-elapsed},2);c.fillStyle='#fff';c.font='14px monospace';c.fillText(type.toUpperCase()+' '+elapsed+'s',8,464);c.restore();
  }
 },background);
 await art.screenshot({path:fileURLToPath(new URL('../test-results/turtles-screen-powers.png',import.meta.url))});assert.deepEqual(errors,[]);
}catch(error){for(const p of browser.contexts().flatMap(c=>c.pages()))console.log(await p.evaluate(()=>{const e=window.__turtles?.engine;return {errors:document.getElementById('status')?.textContent,state:window.__turtles?.state,world:e?.world};}));console.log(errors);throw error;}finally{await browser.close();server.close();}
