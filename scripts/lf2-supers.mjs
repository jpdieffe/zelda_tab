// Offline integration check using the original engine and the local installer.
// The extra Lua below runs only in the disposable test page.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {serve} from './serve.mjs'

const probe=`
    local item=require("base/game/item")
    local objects=require("base/game/objects")
    local combat=require("base/game/combat")
    local paths=require("family/paths")
    local roster=require("family/roster")
    local catalog=require("base/game/catalog")
    local tested=0
    local function verifyKit(fighter)
        local kit=assert(roster[fighter.id],"Missing kit: "..fighter.name)
        for choice=1,5 do
            local m={items={},camera=0,mode=constants.modes.stage}
            local p=item.create(objects.record(m,fighter.id))
            local enemy=item.create(objects.record(m,30))
            local ally=item.create(enemy.record)
            p.team,p.owner,p.x_int,p.z_int=1,0,380,380
            enemy.team,ally.team=5,1
            m.items[0],m.items[1],m.items[20]=p,ally,enemy
            local dir=choice%2==0 and 1 or -1
            enemy.x_int,enemy.z_int=p.x_int+dir*96,p.z_int
            local c=paths.create(m,p,0,kit,kit[choice],choice,dir,1)
            m.casts={c}
            for tick=1,80 do
                paths.step(m)
                if #m.casts==0 then break end
                if enemy.hp==500 then
                    -- Place a real standing enemy and an ally in the same
                    -- attack lane, allowing high projectiles time to fall.
                    local n=m.strikes[1]
                    if n then
                        enemy.x_int,enemy.z_int=math.floor(n.x),math.floor(n.z)
                        ally.x_int,ally.z_int=enemy.x_int,enemy.z_int
                        combat.detect(m)
                        combat.reset_lists(m)
                    end
                end
                assert(m.items[399]==nil and ally.hp==500,kit[choice].title)
            end
            assert(#m.casts==0 and enemy.hp<500 and p.damage_dealt>0,kit[choice].title.." failed")
            tested=tested+1
        end
    end
    local step=flow.update
    function flow.update(state,...)
        local result=step(state,...)
        local r={active=state.active, tested=tested}
        if state.characters then
            r.menu=state.characters.menu
            r.seat=state.characters.slots[0].phase
        end
        if state.active=="match" then
            local m=state.match.match
            local p=m.items[0]
            if p and p.power then
                if tested==0 then
                    for _,fighter in ipairs(catalog.load()) do verifyKit(fighter) end
                end
                -- Keep AI out of range during the timing checks.
                for i=10,399 do
                    local other=m.items[i]
                    if other and other.record.kind==0 then other.x,other.x_int=730,730 end
                end
                r.label=p.power.label
                r.mp,r.spent,r.charge,r.mana=p.mp,p.mp_spent,p.power.charge,p.power.mana
                r.fighter=p.record.id
                r.paused=m.paused
                r.cool=p.power.cool
                r.frame=m.frame_number
                r.age=m.casts[1] and m.casts[1].age or 0
            end
        end
        engine.write_settings({version=1,probe=r})
        return result
    end
    return flow`
const server=serve(4285)
const browser=await chromium.launch({channel:'chrome',headless:true})
const errors=[]
try{
  await mkdir('test-results',{recursive:true})
  const page=await browser.newPage({viewport:{width:1170,height:790}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/\.lua:|aborted|runtime error/i.test(m.text()))console.log(m.text().slice(-1600))})
  await page.routeWebSocket('**/*',()=>{})
  const game=fileURLToPath(new URL('../../Little Fighter 2/LF2_v2.0a.exe',import.meta.url))
  await page.route('https://archive.org/download/**',r=>r.fulfill({path:game,contentType:'application/octet-stream'}))
  await page.route('**/family/seats.lua*',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:(await response.text()).replace('    return flow',probe)})
  })
  await page.goto('http://127.0.0.1:4285/lf2/?role=dad')
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('openlf2-config')||'{}').probe)
  const wait=async expected=>{
    try{
      await page.waitForFunction(expected=>{
        const s=JSON.parse(localStorage.getItem('openlf2-config')||'{}').probe
        return Object.entries(expected).every(([k,v])=>s?.[k]===v)
      },expected,{timeout:15000})
    }catch(e){console.log('Expected',expected,'received',await state(),errors);throw e}
  }
  const tap=async k=>{await page.keyboard.press(k,{delay:92});await page.waitForTimeout(60)}
  const shot=name=>page.screenshot({path:'test-results/lf2-super-'+name+'.png'})
  await wait({active:'title'})
  await tap('a');await wait({active:'characters'})
  await tap('a');await wait({seat:1})
  await tap('ArrowLeft');await tap('a');await wait({menu:1})
  await tap('a');await wait({menu:3});await tap('a')
  await wait({active:'match',tested:120,fighter:11})
  console.log('PASS all 120 techniques hit an enemy, credit the player, spare allies and expire')
  await page.waitForTimeout(2100)
  for(const [arrow,label,cost] of [[null,'Pulse Knuckle',60],['ArrowRight','Meteor Fists',90],
    ['ArrowUp','Sky Hammer',100],['ArrowDown','Gravity Palm',80],['ArrowLeft','Meteor Fists',90]]){
    await wait({cool:0})
    const before=await state()
    await tap('e')
    if(arrow){await tap(arrow);await tap('a')}
    await wait({label})
    assert.equal((await state()).spent-before.spent,cost)
    await page.waitForTimeout(140)
    await shot(arrow||'tap')
  }
  await wait({cool:0})
  await page.keyboard.down('d')
  const low=await state()
  await page.waitForTimeout(1050)
  await shot('mana')
  const refilled=await state()
  assert.ok(refilled.mp>low.mp+45 && refilled.mp<=500,'guard should restore mana')
  await wait({mp:500})
  await page.keyboard.up('d')
  await page.waitForTimeout(420)
  await tap('ArrowRight')
  await page.keyboard.down('a')
  await wait({charge:35})
  await shot('charged')
  const spent=(await state()).spent
  await page.keyboard.up('a')
  await wait({label:'Dragon Wake'})
  await page.waitForTimeout(335)
  await shot('beam')
  assert.equal((await state()).spent,spent)
  await tap('F1');await wait({paused:true})
  await shot('guide')
  const paused=await state()
  await page.waitForTimeout(300)
  assert.equal((await state()).age,paused.age)
  await tap('F1');await wait({paused:false,cool:0})
  const before=await state()
  await tap('d');await tap('ArrowRight');await tap('a')
  assert.equal((await state()).spent-before.spent,40,'native Davis blast')
  assert.deepEqual(errors,[])
  console.log('PASS E, all directions, hold Defend, charged attack, pause and original combo')
}finally{await browser.close();server.close()}
