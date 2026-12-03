import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {latestRelease,updateURL,validRelease} from '../dist/turtles/updates.js';

const root=new URL('../dist/turtles/',import.meta.url),release=JSON.parse(readFileSync(new URL('release.json',root)));
test('update links preserve device parameters and point at an immutable entry page',()=>{
 const url=new URL(updateURL(release.id,'https://example.test/zelda_tab/turtles/?role=jj&code=AB&tablet=1','https://example.test/zelda_tab/turtles/'));
 assert.equal(url.pathname,`/zelda_tab/turtles/releases/${release.id}/index.html`);
 assert.equal(url.searchParams.get('role'),'jj');assert.equal(url.searchParams.get('code'),'AB');assert.equal(url.searchParams.get('tablet'),'1');assert.ok(url.searchParams.get('update'));
 assert.equal(validRelease('../other-game'),false);assert.throws(()=>updateURL('https://other.test/'));
});
test('release discovery bypasses cached manifests and rejects malformed responses',async t=>{
 let requested,options;t.mock.method(globalThis,'fetch',async(url,opts)=>{requested=url;options=opts;return {ok:true,json:async()=>release};});
 assert.equal((await latestRelease('https://example.test/zelda_tab/turtles/')).id,release.id);
 assert.equal(options.cache,'no-store');assert.ok(requested.searchParams.get('check'));assert.equal(requested.pathname,'/zelda_tab/turtles/release.json');
 globalThis.fetch=async()=>({ok:true,json:async()=>({id:'../../bad'})});await assert.rejects(latestRelease('https://example.test/zelda_tab/turtles/'),/not ready/);
});
test('the published entry loads a complete, current module graph under one release path',()=>{
 const directory=new URL(`releases/${release.id}/`,root),seen=new Set();
 function visit(name){
  if(seen.has(name.href))return;seen.add(name.href);
  assert.ok(name.href.startsWith(directory.href),'dependency must stay inside its release');
  const code=readFileSync(name,'utf8').replace(/\r\n/g,'\n');
  const source=new URL(name.href.slice(directory.href.length),new URL('../dist/',import.meta.url));
  assert.equal(code,readFileSync(source,'utf8').replace(/\r\n/g,'\n'),'published code must match its source');
  for(const match of code.matchAll(/(?:from\s*|import\s*(?:\(\s*)?)['"](\.[^'"]+)['"]/g)){
   const dependency=new URL(match[1],name);dependency.search='';dependency.hash='';visit(dependency);
  }
 }
 visit(new URL('turtles/boot.js',directory));assert.ok(seen.has(new URL('learning.js',directory).href));assert.ok(seen.has(new URL('turtles/native-memory.js',directory).href));
 const html=readFileSync(new URL('index.html',root),'utf8');assert.ok(html.includes(`data-release="${release.id}"`));assert.ok(html.includes(`releases/${release.id}/turtles/boot.js`));
 const immutable=readFileSync(new URL('index.html',directory),'utf8');assert.ok(immutable.includes('<base href="../../">'));
 assert.equal(new URL('../../',new URL('index.html',directory)).href,root.href);
 const native=readFileSync(new URL('turtles/native.html',directory),'utf8');assert.ok(native.includes("EJS_gameUrl:'../../../turtles-in-time.sfc'"));
});
