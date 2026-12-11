import test from 'node:test';
import assert from 'node:assert/strict';
import {speakQuestion,stopQuestionAudio} from '../dist/question-audio.js';

function fixture(t,{native,voices=[{lang:'en-US',localService:true}],speak}={}){
 t.mock.timers.enable({apis:['setTimeout']});
 const spoken=[],listeners=new Map();let errors=0;
 globalThis.window={FairyAndroid:native,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},speechSynthesis:{
  cancel(){},resume(){},getVoices:()=>voices,
  addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name),
  speak(utterance){spoken.push(utterance);speak?.(utterance);}
 }};
 t.after(()=>{stopQuestionAudio();delete globalThis.window;});
 return {spoken,listeners,voices,play:text=>speakQuestion(text,()=>errors++),errors:()=>errors};
}
test('a working native voice reads once without also speaking in the browser',t=>{
 const native=[];const f=fixture(t,{native:{speak:text=>{native.push(text);return true;},isSpeaking:()=>true}});
 f.play('JJ, find the letter A.');t.mock.timers.tick(5000);
 assert.deepEqual(native,['JJ, find the letter A.']);assert.equal(f.spoken.length,0);assert.equal(f.errors(),0);
});
test('a failing native bridge falls back to a local English browser voice',t=>{
 const f=fixture(t,{native:{stopSpeech(){throw Error('bridge unavailable');},speak(){throw Error('bridge unavailable');}},speak:u=>u.onstart()});
 f.play('Michelle, what is 12 plus 4?');assert.equal(f.spoken.length,1);
 assert.equal(f.spoken[0].voice,f.voices[0]);t.mock.timers.tick(10000);assert.equal(f.spoken.length,1);assert.equal(f.errors(),0);
});
test('native speech that reports success but never starts falls back instead of staying silent',t=>{
 const f=fixture(t,{native:{speak:()=>true,isSpeaking:()=>false},speak:u=>u.onstart()});
 f.play('JJ, find the number 8.');for(let i=0;i<20;i++)t.mock.timers.tick(100);
 assert.equal(f.spoken.length,1);assert.equal(f.errors(),0);
});
test('delayed voice loading retries the current question and keeps the utterance alive',t=>{
 const f=fixture(t,{voices:[]});f.play('JJ, find the letter B.');
 f.voices.push({lang:'en-US',localService:true});f.listeners.get('voiceschanged')();
 assert.equal(f.spoken.length,2);assert.equal(f.spoken[1].voice,f.voices[0]);f.spoken[1].onstart();
 t.mock.timers.tick(10000);assert.equal(f.spoken.length,2);assert.equal(f.listeners.size,0);
});
test('silent browser requests retry once then report a useful failure',t=>{
 const f=fixture(t);f.play('Read this question.');t.mock.timers.tick(2500);assert.equal(f.spoken.length,2);
 t.mock.timers.tick(2500);assert.equal(f.errors(),1);t.mock.timers.tick(10000);assert.equal(f.spoken.length,2);
});
test('new questions and closing the quiz cancel all stale retries and callbacks',t=>{
 const f=fixture(t);f.play('Old question');const old=f.spoken[0];f.play('New question');
 old.onerror({error:'interrupted'});old.onstart();t.mock.timers.tick(2500);
 assert.deepEqual(f.spoken.map(u=>u.text),['Old question','New question','New question']);
 stopQuestionAudio();t.mock.timers.tick(10000);assert.equal(f.errors(),0);assert.equal(f.spoken.length,3);
});
test('autoplay rejection reports failure and a subsequent tap can start the voice',t=>{
 const f=fixture(t);f.play('First question');f.spoken[0].onerror({error:'not-allowed'});assert.equal(f.errors(),1);
 f.play('First question');f.spoken[1].onstart();t.mock.timers.tick(10000);assert.equal(f.spoken.length,2);
});
test('recorded retry encouragement and the question play in order; closing cancels playback',t=>{
 const f=fixture(t),clips=[];
 window.Audio=class{
  constructor(url){this.url=url;clips.push(this);}
  play(){this.onplaying();return Promise.resolve();}
  pause(){this.paused=true;}
  removeAttribute(){}
  load(){}
 };
 f.play('Try again, JJ! You can still earn your T-rex. JJ, find the letter B.');
 assert.equal(clips.length,1);assert.match(clips[0].url,/question-recordings\/.*\.wav$/);
 clips[0].onended();assert.equal(clips.length,2);assert.notEqual(clips[1].url,clips[0].url);
 stopQuestionAudio();assert.equal(clips[1].paused,true);clips[1].onended();t.mock.timers.tick(10000);
 assert.equal(clips.length,2);assert.equal(f.spoken.length,0);assert.equal(f.errors(),0);
});
test('missing or stalled recordings fall back to synthesis only once',t=>{
 const native=[];const f=fixture(t,{native:{speak:text=>{native.push(text);return true;}}}),clips=[];
 window.Audio=class{
  constructor(){clips.push(this);}
  play(){return Promise.resolve();}
  pause(){}
  removeAttribute(){}
  load(){}
 };
 f.play('JJ, find the letter A.');clips[0].onerror();clips[0].onerror();t.mock.timers.tick(10000);
 assert.deepEqual(native,['JJ, find the letter A.']);assert.equal(f.errors(),0);
 f.play('JJ, find the letter B.');t.mock.timers.tick(8000);assert.deepEqual(native,['JJ, find the letter A.','JJ, find the letter B.']);
});
