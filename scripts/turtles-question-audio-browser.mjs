import assert from 'node:assert/strict';
import {recordings} from '../dist/question-recordings.js';
import {HOUSEHOLD} from '../dist/turtles/animals.js';
import {WHEEL_REWARDS} from '../dist/turtles/rampage-questions.js';
const spokenFiles=Object.fromEntries(Object.entries(recordings).map(([text,file])=>[file,text]));
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
const server=serve(4211),browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const mode of ['native','browser','recordings']){
  const page=await browser.newPage({viewport:{width:1180,height:760}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({mode,spokenFiles})=>{
   window.spoken=[];window.stops=0;
   if(mode==='recordings'){
    const RealAudio=window.Audio;window.Audio=function(url){const audio=new RealAudio(url);audio.addEventListener('playing',()=>spoken.push(spokenFiles[new URL(url).pathname.split('/').at(-1)]));return audio;};
    window.FairyAndroid={speak(){throw Error('The Android voice must not be needed');},stopSpeech(){stops++;},isSpeaking:()=>false};
   }else if(mode==='native')window.FairyAndroid={speak(text){spoken.push(text);return true;},stopSpeech(){stops++;},isSpeaking:()=>true};
   else{
    Object.defineProperty(window,'speechSynthesis',{value:{cancel(){stops++;},resume(){},getVoices:()=>[{lang:'en-US',localService:true}],speak(u){spoken.push(u.text);u.onstart?.();}}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
   }
   if(mode!=='recordings')window.Audio=undefined;
  },{mode,spokenFiles});
  // Deterministic transport: exercise the real join, render and answer handlers.
  await page.route('**/turtles/network.js*',route=>route.fulfill({contentType:'text/javascript',body:`
   export const normalizeCode=s=>s.toUpperCase(),validCode=s=>/^[A-Z]{2}$/.test(s),roomCode=()=>'AB';
   export class Connection{
    constructor(options){this.options=options;this.sent=[];}
    start(){this.options.onConnected('dad');}
    send(data){this.sent.push(data);}
    close(){}
   }
  `}));
  await page.goto('http://127.0.0.1:4211/turtles/?test=1');await page.waitForFunction(()=>window.__turtles);
  await page.locator('[data-role=jj]').click();await page.locator('#code').fill('AB');await page.locator('#join-form button').click();
  await page.waitForFunction(()=>spoken.some(s=>s.includes('read the questions')));
  const stops=await page.evaluate(()=>stops);await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>stops),stops,'idle UI must not cancel speech every frame');
  const deliver=async question=>{
   await page.evaluate(question=>{
    const s=window.__turtles;clearInterval(window.feed);
    const state={ready:true,active:true,paused:!!question,question,children:{jj:true,michelle:true},animalForms:{jj:'dragon',michelle:'tiger'}};
    const send=()=>s.connection.options.onData({type:'state',state});send();window.feed=setInterval(send,100);
   },question);
  };
  const question={token:'1:0:1',phase:'question',role:'jj',name:'JJ',kind:'letter',number:1,total:2,prompt:'Listen, then tap the letter.',speech:'JJ, find the letter B.',choices:['A','B','C'],feedback:'',next:'Next'};
  await deliver(question);await page.waitForFunction(()=>spoken.at(-1)==='JJ, find the letter B.');
  const count=await page.evaluate(()=>spoken.length);await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>spoken.length),count,'identical network snapshots do not interrupt or repeat speech');
  await page.locator('#quiz-listen').click();await page.waitForFunction(count=>spoken.length===count+1,count);
  await page.locator('.quiz-choice').nth(1).click();assert.ok(await page.evaluate(()=>__turtles.connection.sent.some(d=>d.type==='question'&&d.action==='answer'&&d.index===1)));
  await deliver({...question,token:'1:1:2',role:'michelle',name:'Michelle',kind:'math',number:2,prompt:'12 + 4 = ?',speech:'Michelle, what is 12 plus 4?',choices:Array.from({length:10},(_,i)=>String(i+11))});
  await page.waitForFunction(()=>spoken.at(-1)==='Michelle, what is 12 plus 4?');
  await page.locator('#sound').click();assert.equal(await page.evaluate(()=>spoken.at(-1)),'Michelle, what is 12 plus 4?');
  await page.screenshot({path:`test-results/turtles-question-audio-${mode}.png`});
  if(mode==='recordings'){
   for(const [id,form] of Object.entries(HOUSEHOLD))for(const name of ['JJ','Michelle']){
    const role=name.toLowerCase(),speech=name+' won '+form.name+'!';
    await deliver({...question,token:role+id,phase:'reveal',kind:'wheel',name,role,prompt:form.name,speech,
     choices:[],feedback:speech,wheel:{spins:1,limit:5,index:WHEEL_REWARDS.indexOf(id)},next:'Keep it!'});
    await page.waitForFunction(s=>spoken.at(-1)===s,speech);
   }
   console.log('PASS all fourteen household prize announcements played on JJ’s tablet');
  }
  await deliver(null);await page.locator('#quiz-panel').waitFor({state:'hidden'});assert.ok(await page.evaluate(()=>stops)>stops);
  assert.deepEqual(errors,[]);await page.close();console.log(`PASS ${mode}: join enables voice, both children read on JJ's tablet, Hear again and Sound retry, repeated states stay quiet`);
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
