import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {questionRecordings} from '../dist/question-recordings.js';
import {mathFacts} from '../dist/learning.js';
import {ANIMALS} from '../dist/turtles/animals.js';
import {TEAM_REWARDS} from '../dist/turtles/team-rewards.js';
import {RampageQuestions,WHEEL_REWARDS} from '../dist/turtles/rampage-questions.js';
const checked=new Set();
function recorded(text){
 const files=questionRecordings(text);assert.ok(files?.length,'Missing recording: '+text);
 for(const file of files){
  if(checked.has(file))continue;checked.add(file);
  const wave=readFileSync(new URL('../dist/question-recordings/'+file,import.meta.url));
  assert.equal(wave.toString('ascii',0,4),'RIFF');assert.equal(wave.toString('ascii',8,12),'WAVE');
  let data;
  for(let offset=12;offset+8<wave.length;){const length=wave.readUInt32LE(offset+4);if(wave.toString('ascii',offset,offset+4)==='data')data=wave.subarray(offset+8,offset+8+length);offset+=8+length+(length%2);}
  assert.ok(data?.length>16000,'recording contains speech audio');let energy=0;
  for(let i=0;i<data.length;i+=2)energy+=data.readInt16LE(i)**2;
  assert.ok(Math.sqrt(energy/(data.length/2))>50,'recording must not be silent');
 }
}
test('all current letter, number and math prompts have non-silent playable recordings',()=>{
 for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')recorded(`JJ, find the letter ${letter}.`);
 for(let n=0;n<=10;n++)recorded(`JJ, find the number ${n}.`);
 for(const {a,b,operator}of mathFacts())recorded(`Michelle, what is ${a} ${operator==='+'?'plus':'minus'} ${b}?`);
});
test('ready screens, retries and every animal/team reward can speak without Android TTS',()=>{
 recorded('JJ, I will read the questions on this tablet.');
 recorded('Michelle, I will read the questions on this tablet.');
 for(const players of [['jj','michelle'],['jj'],['michelle']])for(const reward of Object.keys(TEAM_REWARDS))for(const form of Object.keys(ANIMALS)){
  const q=new RampageQuestions();q.start({jj:form,michelle:form},reward,players);recorded(q.snapshot().speech);
  for(let index=0;index<players.length;index++)for(const phase of ['question','retry','feedback']){q.round.index=index;q.round.phase=phase;recorded(q.snapshot().speech);}
 }
 assert.equal(questionRecordings('An unknown prompt'),null);
});

test('every wheel result and spin prompt has recorded speech',()=>{for(const role of ['jj','michelle'])for(const result of WHEEL_REWARDS){const q=new RampageQuestions();q.start(null,null,[role]);q.round.earned=[role];q.round.result=result;for(const phase of ['wheel','spinning','reveal']){q.round.phase=phase;recorded(q.snapshot().speech);}}});
