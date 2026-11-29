import test from 'node:test';
import assert from 'node:assert/strict';
import {TurtleGame,TURTLES,VILLAINS,validCheckpoint} from '../dist/turtles/game.js';
const advance=(g,t)=>{for(let i=0;i<Math.ceil(t/.02);i++)g.step(.02);};
const family=()=>{const g=new TurtleGame({random:()=>.4});g.connect('jj',true);g.connect('michelle',true);return g;};
test('family gets the requested turtles and kids have unlimited automatic respawns',()=>{
  assert.equal(TURTLES.dad.turtle,'Raphael');assert.equal(TURTLES.jj.turtle,'Leonardo');assert.equal(TURTLES.michelle.turtle,'Donatello');
  const g=family();g.enemies=[];
  for(let i=0;i<25;i++)for(const r of ['jj','michelle']){const p=g.players[r];p.invulnerable=0;g.hurt(p,100);assert.equal(p.hp,0);advance(g,1.2);assert.equal(p.hp,100);assert.equal(g.over,false);}
  g.players.dad.invulnerable=0;g.hurt(g.players.dad,100);assert.equal(g.over,true);
});
test('kids step toward the nearest living enemy, then damage it; holding attacks repeats',()=>{
  for(const role of ['jj','michelle']){
    const g=family(),p=g.players[role];p.x=300;p.y=350;
    g.enemies=[{id:900,kind:'foot',x:600,y:350,hp:100,maxHp:100,cooldown:99,hit:0},{id:901,kind:'foot',x:420,y:350,hp:100,maxHp:100,cooldown:99,hit:99}];
    assert.equal(g.action(role,'attack'),true);assert.equal(p.x,300,'step happens over time');advance(g,.2);assert.ok(p.x>350&&p.x<=374);assert.equal(g.enemies[1].hp,75);assert.equal(g.enemies[0].hp,100);
    for(let i=0;i<40;i++){g.input(role,{x:0,y:0,attack:true});g.step(.02);}assert.ok(g.enemies[1].hp<75);
  }
});
test('Michelle heals Dad and JJ, revives either, observes cooldown, and cannot be impersonated',()=>{
  const g=family();g.players.dad.hp=0;g.over=true;g.players.jj.hp=0;g.players.jj.respawn=1;
  assert.equal(g.action('jj','heal'),false);assert.equal(g.action('dad','heal'),false);
  assert.equal(g.action('michelle','heal'),true);assert.equal(g.players.dad.hp,55);assert.equal(g.players.jj.hp,55);assert.equal(g.players.jj.respawn,0);assert.equal(g.over,false);
  assert.equal(g.action('michelle','heal'),false);g.enemies=[];advance(g,6.1);assert.equal(g.action('michelle','heal'),true);assert.equal(g.players.dad.hp,100);
});
test('disguises change the whole team appearance without altering identity, health or controls',()=>{
  const g=family();const before=structuredClone(g.players);
  assert.equal(g.action('dad','transform'),false);assert.equal(g.action('michelle','transform'),true);assert.ok(VILLAINS.includes(g.disguise));assert.deepEqual(g.players,before);
  const first=g.disguise;assert.equal(g.action('michelle','transform'),false);g.enemies=[];advance(g,3.1);assert.equal(g.action('michelle','transform'),true);assert.notEqual(g.disguise,first);
  assert.equal(g.action('michelle','turtles'),true);assert.equal(g.disguise,null);
});
test('pauses, disconnected players, invalid input and stale input cannot keep attacking or moving',()=>{
  const g=family();g.enemies=[];g.input('jj',{x:1,y:1,attack:true});g.paused=true;const before=JSON.stringify(g.snapshot());advance(g,1);assert.equal(JSON.stringify(g.snapshot()),before);assert.equal(g.action('michelle','transform'),false);
  g.paused=false;g.connect('jj',false);advance(g,.5);assert.equal(g.players.jj.x,275);assert.equal(g.action('jj','attack'),false);
  assert.equal(g.input('bad',{x:1,y:0}),false);assert.equal(g.input('dad',{x:Infinity,y:0}),false);
  g.connect('jj',true);g.input('jj',{x:1,y:0});advance(g,1);const x=g.players.jj.x;advance(g,1);assert.equal(g.players.jj.x,x);
});
test('fighters stay in the arena, complete all fights and bosses, and win without invalid stage saves',()=>{
  const g=family();g.enemies=[];g.input('dad',{x:1,y:1});advance(g,.5);assert.ok(g.players.dad.x<=920&&g.players.dad.y<=475);
  for(let i=0;i<18;i++){
    if(g.arena===2)assert.ok(g.enemies.some(e=>e.boss));
    g.enemies=[];g.players.dad.x=870;advance(g,1.6);
    assert.ok(validCheckpoint(g.checkpoint()));
  }
  assert.equal(g.won,true);assert.equal(g.stage,5);assert.equal(g.arena,2);
});
test('checkpoint reload restores progress and disguise, starts a safe fight, rejects corrupt saves',()=>{
  const g=family();g.stage=3;g.arena=2;g.score=1200;g.disguise='krang';const saved=g.checkpoint();
  const restored=new TurtleGame({checkpoint:saved});assert.equal(restored.stage,3);assert.equal(restored.arena,2);assert.equal(restored.disguise,'krang');assert.equal(restored.score,1200);assert.equal(restored.players.dad.hp,100);assert.ok(restored.enemies.some(e=>e.boss));
  for(const bad of [null,{}, {...saved,stage:6},{...saved,arena:-1},{...saved,score:NaN},{...saved,disguise:'garbage'}])assert.equal(validCheckpoint(bad),false);
});
