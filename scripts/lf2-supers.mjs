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
    local deep=require("family/deep")
    local copy=require("family/copy")
    local roster=require("family/roster")
    local catalog=require("base/game/catalog")
    local tested=0
    local function verifyCopy(fighter)
        local m={items={},camera=0}
        local p=item.create(objects.record(m,fighter.id))
        local ally=item.create(objects.record(m,fighter.id==1 and 2 or 1))
        local enemy=item.create(objects.record(m,30))
        m.items[0],m.items[1],m.items[20]=p,ally,enemy
        p.team,ally.team,enemy.team=1,1,5
        p.x_int,p.z_int,p.hp,p.mp=300,380,235,64
        p.power={kit=roster[fighter.id]}
        local original=p.record
        local function shot(dir,guard)
            for t=1,16 do
                copy.input(m,p,t==1,guard,true,dir)
                copy.resolve(m)
            end
            assert(not p.orb and p.hp==235 and p.mp==64 and p.team==1)
            assert(ally.hp==500 and enemy.hp==500 and p.power.kit==roster[p.record.id])
        end
        -- Miss a distant target, a fighter in another lane, and one behind.
        ally.x_int,ally.z_int,enemy.x_int,enemy.z_int=550,380,370,450
        shot(1,false)
        assert(p.record==original and not p.originalForm)
        ally.x_int,enemy.z_int=220,380
        shot(-1,false)
        assert(p.record==ally.record and p.originalForm.record==original)
        ally.x_int=440
        shot(1,false)
        assert(p.record==enemy.record and p.originalForm.record==original)
        shot(1,true)
        assert(p.record==original and not p.originalForm)
        shot(1,true)
        assert(p.record==original and not p.originalForm)
    end
    local function verifyKit(fighter)
        local kit=assert(roster[fighter.id],"Missing kit: "..fighter.name)
        verifyCopy(fighter)
        for choice=1,5 do
            local m={items={},camera=0,mode=constants.modes.stage}
            local p=item.create(objects.record(m,fighter.id))
            local enemy=item.create(objects.record(m,30))
            local ally=item.create(enemy.record)
            p.team,p.owner,p.x_int,p.z_int=1,0,380,380
            p.power={kit=kit}
            enemy.team,ally.team=5,1
            m.items[0],m.items[1],m.items[20]=p,ally,enemy
            local dir=choice%2==0 and 1 or -1
            enemy.x_int,enemy.z_int=p.x_int+dir*96,p.z_int
            local c=paths.create(m,p,0,kit,kit[choice],choice,dir,1)
            m.casts={c}
            local swords=0
            if c.kind=="quake" then
                local far=item.create(enemy.record)
                m.items[21]=far
                far.team,far.x_int,far.z_int=5,p.x_int+260,p.z_int
                ally.x_int,ally.z_int=p.x_int-136,p.z_int-35
            elseif c.kind=="thrust" then
                enemy.x_int=p.x_int+dir*630
            elseif c.kind=="armory" then
                enemy.x_int=p.x_int-207
            end
            for tick=1,80 do
                paths.step(m)
                if #m.casts==0 then break end
                if c.kind=="armory" or c.kind=="thrust" or c.kind=="quake" then
                    for _,n in ipairs(c.nodes) do
                        if n.art=="sword" and n.age==0 then swords=swords+1 end
                    end
                    combat.detect(m)
                    combat.reset_lists(m)
                    if c.kind=="thrust" and c.length<590 and tick<=7 then assert(enemy.hp==500) end
                elseif enemy.hp==500 then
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
            assert(#m.casts==0)
            if c.kind=="forge" then
                assert(p.power.steel==1800 and enemy.hp==500)
                local source=p.record
                local function swing(distance,dir,frame)
                    local victim=item.create(enemy.record)
                    victim.team,victim.x_int,victim.z_int=5,p.x_int+distance*dir,p.z_int
                    m.items[20]=victim
                    p.facing,p.frame,p.timer_ec,p.hit_lag=dir==1 and 0 or 1,frame or 62,0,0
                    combat.detect(m)
                    combat.apply(m,0)
                    combat.reset_lists(m)
                    assert(p.record==source)
                    return 500-victim.hp
                end
                local damage=swing(98,1)
                local left,far=swing(98,-1),swing(170,1)
                assert(damage>0 and left==damage and far==0,"Titan Blade reach "..damage.." "..left.." "..far)
                -- Exercise the engine's standing, finishing, jumping, running
                -- and dashing hit frames, including the other punch animation.
                for _,frame in ipairs({61,62,66,67,71,72,81,86,87,91}) do
                    local boosted=swing(98,1,frame)
                    p.power.steel=nil
                    local normal=swing(36,1,frame)
                    assert(normal>0 and boosted==2*normal,"Titan Blade swing "..frame.." "..boosted.."/"..normal)
                    p.power.steel=1800
                end
                for t=1,1799 do deep.tick(p) end
                assert(p.power.steel==1)
                deep.tick(p)
                assert(not p.power.steel and swing(98,1)==0 and swing(36,1)*2==damage,"Titan Blade expiry")
            else
                assert(enemy.hp<500 and p.damage_dealt>0,kit[choice].title.." failed")
                if c.kind=="quake" then
                    -- Advance past the enemy's hit stop for the impulse pass.
                    enemy.hit_lag=0
                    combat.apply_impulses(m)
                    assert(enemy.vx>10 and ally.vx< -10 and m.items[21].hp==500,"Earthsplitter radius and push")
                elseif c.kind=="armory" then
                    assert(swords==27 and enemy.impulse_y<0,"Sky Arsenal")
                elseif c.kind=="thrust" then
                    assert(c.age==16 and enemy.hp==500-c.power,"Flashpoint retraction and single hit")
                end
            end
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
                -- A stationary opponent in the otherwise empty fourth slot
                -- lets the keyboard test copy and use a hidden fighter.
                if p.orb and not m.items[3] then
                    local target=item.create(objects.record(m,30))
                    target.team,target.owner=constants.teams.enemies,3
                    target.x,target.z=p.orb.origin+p.orb.dir*137,p.orb.z
                    target.x_int,target.z_int=target.x,target.z
                    m.items[3]=target
                elseif not p.orb and m.items[3] then
                    assert(m.items[3].hp==500)
                    m.items[3]=nil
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
  console.log('PASS 119 offensive moves hit enemies, spare allies and expire. Titan Blade doubles damage and extends reach for 1800 ticks.')
  console.log('PASS all 24 fighters miss, copy ally and enemy, then return to their original form')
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
  await page.waitForTimeout(800)
  await tap('w')
  await shot('copy')
  await wait({fighter:30,label:'Copied Bandit'})
  await tap('e')
  await wait({label:'Cheap Shot'})
  await page.keyboard.down('d')
  await tap('w')
  await page.keyboard.up('d')
  await wait({fighter:11,label:'Back to Davis'})
  console.log('PASS Davis copies Bandit, casts Cheap Shot and reverts with D + W')
  assert.deepEqual(errors,[])
  console.log('PASS E, all directions, hold Defend, charged attack, pause and original combo')
}finally{await browser.close();server.close()}
