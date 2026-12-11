import test from 'node:test';
import assert from 'node:assert/strict';
import * as Zelda from '../dist/learning.js';
import * as Mario from '../dist/mario/learning.js';

const words=['a','by','I','as','is','he','be','here','she','the','what','and','love','my','pretty','says','little','new','come','make','baby','father','mother'];
const answers=Array.from({length:10},(_,n)=>String(n+11));
for(const [game,{QuestionDeck,mathFacts,SIGHT_WORDS}] of [['Zelda / Turtles',Zelda],['Mario',Mario]]){
  test(game+': sight words are preserved while every Michelle turn is nonzero math answering 11-20',()=>{
    assert.deepEqual(SIGHT_WORDS,words);
    for(const random of [()=>0,()=>.999999,Math.random]){
      const deck=new QuestionDeck(random),size=mathFacts().length;
      for(let cycle=0;cycle<2;cycle++){
        const seen=new Set(),byOperator={'+':new Set(),'−':new Set()};
        for(let i=0;i<size;i++){
          deck.next('jj');
          const q=deck.next('michelle');
          assert.equal(q.kind,'math');
          assert.ok(q.a>0&&q.b>0,q.prompt);
          assert.ok(Number(q.answer)>=11&&Number(q.answer)<=20,q.prompt);
          assert.equal(Number(q.answer),q.operator==='+'?q.a+q.b:q.a-q.b);
          assert.deepEqual(q.choices,answers);
          assert.ok(q.choices.includes(q.answer));
          assert.ok(q.speech.includes(q.operator==='+'?'plus':'minus'));
          assert.ok(!seen.has(q.prompt),'facts do not repeat until the deck is exhausted');
          seen.add(q.prompt);byOperator[q.operator].add(q.answer);
        }
        for(const values of Object.values(byOperator))assert.deepEqual([...values].sort((a,b)=>a-b),answers);
      }
    }
  });
}
