import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const root=new URL('../dist/turtles/',import.meta.url),release=JSON.parse(readFileSync(new URL('release.json',root))),html=readFileSync(new URL('index.html',root),'utf8');
const server=serve(4201),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage(),requests=[],errors=[];
 page.on('request',request=>requests.push(request.url()));page.on('pageerror',error=>errors.push(error.message));
 // Reproduce a browser holding an older entry page even after a deployment.
 await page.route(url=>url.pathname==='/turtles/',route=>route.fulfill({contentType:'text/html',body:html.replace(release.id,'turtles-000000000000')}));
 await page.goto('http://127.0.0.1:4201/turtles/?test=1');
 await page.waitForURL(url=>url.pathname===`/turtles/releases/${release.id}/index.html`);
 await page.waitForFunction(()=>window.__turtles);
 assert.match(await page.locator('#home [data-game-version]').textContent(),new RegExp(release.id.slice(-6)));
 const scripts=requests.filter(url=>new URL(url).pathname.endsWith('.js'));
 assert.ok(scripts.length>8);assert.ok(scripts.every(url=>url.includes(`/releases/${release.id}/`)),'all game modules use the same fresh release');
 const before=page.url();await page.locator('#home [data-update-game]').click();await page.waitForURL(url=>url.href!==before);await page.waitForFunction(()=>window.__turtles);
 assert.equal(new URL(page.url()).searchParams.get('test'),'1');
 console.log('PASS stale entry refresh, complete release graph, manual update and visible build');
 const offline=await browser.newPage();await offline.route('**/release.json?*',route=>route.abort('internetdisconnected'));
 await offline.goto('http://127.0.0.1:4201/turtles/?test=1');await offline.waitForFunction(()=>window.__turtles);
 await offline.locator('#home [data-update-game]').click();await offline.locator('#update-status').filter({hasText:'Update cancelled'}).waitFor();
 assert.equal(new URL(offline.url()).pathname,'/turtles/');assert.deepEqual(errors,[]);
 console.log('PASS offline startup fallback and cancelled update keep the game open');
}finally{await browser.close();server.close();}
