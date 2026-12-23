import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {remoteKeys} from '../dist/lf2/input.js'
import {roster,rosterModule} from '../dist/lf2/family/moves.js'
import {gameBytes,verify} from '../dist/lf2/player.js'
import {Connection} from '../dist/turtles/network.js'

test('every LF2 fighter gets a signature sprite and five distinct techniques',()=>{
  const ids=[0,1,2,4,5,6,7,8,9,10,11,30,31,32,33,34,35,36,37,38,39,50,51,52]
  assert.deepEqual(roster.map(f=>f.id),ids)
  assert.equal(new Set(roster.map(f=>f.icon)).size,ids.length)
  const moves=roster.flatMap(f=>f.moves)
  assert.equal(new Set(moves.map(m=>m.title)).size,120)
  assert.equal(new Set(moves.map(m=>m.pattern+' '+m.trait)).size,120)
  const module=rosterModule()
  for(const f of roster){
    assert.equal(f.moves.length,5)
    for(const {title} of f.moves){
      assert.ok(title.length<=15,'F1 guide width: '+title)
      assert.ok(module.includes(JSON.stringify(title)))
    }
  }
})

test('LF2 room codes do not collide with the Turtles room of the same name',()=>{
  const opts={role:'dad',code:'AB'}
  assert.equal(new Connection(opts).prefix,'turtles-original-family-v1-')
  assert.equal(new Connection({...opts,prefix:'lf2-family-v1-'}).prefix,'lf2-family-v1-')
})

test('LF2 remote inputs select disjoint keyboard sets and clear only their own keys',()=>{
  const keys=new Set()
  const emit=(letter,down)=>down?keys.add(letter):keys.delete(letter)
  const a=remoteKeys('jj',emit),b=remoteKeys('michelle',emit)
  for(const invalid of [-1,0.5,512,'16',null,{},NaN])a.receive(invalid)
  assert.equal(keys.size,0)
  assert.throws(()=>remoteKeys('dad',emit))
  a.receive(511);b.receive(511)
  assert.equal(keys.size,18)
  for(const key of 'ASDEW')assert.ok(!keys.has(key))
  a.clear()
  assert.deepEqual([...keys],Array.from('854679032'))
  b.clear()
  assert.equal(keys.size,0)
})

test('LF2 registers short taps and stops movement after a missing release',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const events=[],pad=remoteKeys('jj',(letter,down)=>events.push([letter,down]))
  pad.receive(16);pad.receive(0)
  assert.deepEqual(events,[['Y',true]])
  t.mock.timers.tick(80)
  assert.deepEqual(events.at(-1),['Y',false])
  pad.receive(8);t.mock.timers.tick(600);pad.receive(8);t.mock.timers.tick(200)
  assert.deepEqual(events.at(-1),['H',true])
  t.mock.timers.tick(501)
  assert.deepEqual(events.at(-1),['H',false])
})

test('Dad can start directly without a file picker or upload',async t=>{
  const html=readFileSync(new URL('../dist/lf2/index.html',import.meta.url),'utf8')
  assert.doesNotMatch(html,/type=["']?file|choose.*\.exe/i)
  const progress=[]
  const request=t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(new URL(url).hostname,'archive.org')
    assert.equal(opts.credentials,'omit')
    assert.equal(opts.method??'GET','GET')
    assert.equal(opts.body,undefined)
    return new Response(new Uint8Array(101))
  })
  await assert.rejects(gameBytes({progress:(size,total)=>progress.push([size,total])}),/incomplete/)
  assert.equal(request.mock.callCount(),1)
  assert.deepEqual(progress,[[0,29586263],[101,29586263]])
})

test('switching players cancels startup and unavailable downloads can be retried',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}))
  const controller=new AbortController()
  controller.abort()
  await assert.rejects(gameBytes({signal:controller.signal}),{name:'AbortError'})
  assert.equal(fetch.mock.callCount(),0)
  await assert.rejects(gameBytes(),/try again/)
  assert.equal(fetch.mock.callCount(),1)
})

test('the player rejects incomplete or damaged game data before it starts',async()=>{
  await assert.rejects(verify(new Blob(['wrong'])),/original/)
  await assert.rejects(verify(new Blob([new Uint8Array(29586263)])),/did not match/)
})

test('the bundled OpenLF2 player matches the 1.2.1 web distribution',()=>{
  const hashes={
    "openlf2.wasm": "79697d4c8c2b8650045976984e82c1d73b00684cbecf9e81e779ca7a03bc5647",
    "openlf2.js": "5cea634f91c07a467fdc395bd2d49ef78c60b5792b3af7608959c6be307efe9e",
    "openlf2.data": "9c715c65e2a2ec85689c52e8800f7b1654fa36990f9d71dcc4bc53a334b4b229"
  }
  for(const [name,expected] of Object.entries(hashes)){
    const file=readFileSync(new URL('../dist/lf2/player/'+name,import.meta.url))
    assert.equal(createHash('sha256').update(file).digest('hex'),expected,name)
  }
})
