import {chromium} from 'playwright';import {serve} from './serve.mjs';
const server=serve(4214),browser=await chromium.launch({channel:'chrome',headless:true});
try{const page=await browser.newPage();page.on('pageerror',e=>console.log('PAGE',e.message));await page.goto('http://127.0.0.1:4214/turtles/?test=1');await page.locator('[data-role=dad]').click();await page.waitForFunction(()=>window.__turtles?.engine?.ready,null,{timeout:90000});
await page.evaluate(()=>{const e=__turtles.engine,r=e.ram,put=(a,v)=>{r[a]=v&255;r[a+1]=v>>8;};e.connect('jj',true);e.connect('michelle',true);put(0x82,2);for(const a of [0x84,0x86,0x72,0x74,0x76,0x78,0x1870])put(a,0);put(0x70,5);});
await page.waitForFunction(()=>__turtles.engine.world.level===2&&__turtles.engine.world.active,null,{timeout:30000});
console.log('Sewer loaded');await page.evaluate(()=>{const e=__turtles.engine,r=e.ram;r.fill(0,0x8d0,0x940);r[0x8e4]=0x4a;r[0x8e5]=1;r[0x91a]=128;});
await page.waitForFunction(()=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&e.state===4),null,{timeout:25000});
console.log('Boss ready',await page.evaluate(()=>__turtles.engine.world.enemies.find(e=>e.type===0x14a)));
for(const role of ['jj','michelle']){
 await page.waitForFunction(()=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&[4,7].includes(e.state)&&!e.cooldown&&!e.hit),null,{timeout:12000});
 const before=await page.evaluate(role=>{const e=__turtles.engine;e.animalForms[role]='dragon';e.powers[role]=45;e.powerCooldowns[role]=0;const boss=e.world.enemies.find(e=>e.type===0x14a);e.action(role,'power');return boss.hp;},role);
 await page.waitForFunction(before=>__turtles.engine.world.enemies.some(e=>e.type===0x14a&&e.hp<before),before,{timeout:5000});
 console.log('Boss damaged by',role,await page.evaluate(()=>__turtles.engine.world.enemies.find(e=>e.type===0x14a)));
}
await page.screenshot({path:'test-results/rat-king-animal-damage.png'});
}finally{await browser.close();server.close();}
