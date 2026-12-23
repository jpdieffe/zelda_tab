import {chromium} from 'playwright'
import {serve} from './serve.mjs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {mkdir} from 'node:fs/promises'

const installer=fileURLToPath(new URL('../../Little Fighter 2/LF2_v2.0a.exe',import.meta.url))
const server=serve(4274)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
const url='http://127.0.0.1:4274/lf2/'
await mkdir('test-results',{recursive:true})
const errors=[]
try{
  const dad=await browser.newPage({viewport:{width:1170,height:790}})
  const jj=await browser.newPage({viewport:{width:1024,height:710},hasTouch:true})
  const michelle=await browser.newPage({viewport:{width:851,height:393},hasTouch:true})
  const online=process.argv.includes('--online')
  const downloads=[]
  for(const p of [dad,jj,michelle]){
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
    p.on('filechooser',()=>errors.push('Unexpected file picker'))
    p.on('download',()=>errors.push('Unexpected browser download prompt'))
    p.on('request',req=>{
      if(req.url().startsWith('https://archive.org/download/'))downloads.push(p===dad?'dad':'guest')
    })
  }
  if(!online)await dad.route('https://archive.org/download/**',route=>route.fulfill({path:installer,contentType:'application/octet-stream'}))
  dad.on('console',m=>{if(/failed|error|\.lua:|unknown/i.test(m.text()))console.log(m.text().slice(0,300))})
  // Observe only the disposable browser's player, without adding diagnostics to live games.
  await dad.route('**/family/seats.lua*',async route=>{
    const response=await route.fetch()
    const probe=`
    local step = flow.update
    function flow.update(state, ...)
        local result = step(state, ...)
        local report = {active=state.active, dad=controls.read(controls.current(), ...)[0]}
        if state.characters then
            report.menu = state.characters.menu
            for i=0,2 do report["seat"..i] = state.characters.slots[i].phase end
        end
        if state.active=="match" then
            local match=state.match.match
            report.paused=match.paused
            for i=0,2 do
                local p=match.items[i]
                if p then
                    -- Start the three friends in one lane for the copy test.
                    if not match.aligned then
                        p.x=({190,70,310})[i+1]
                        p.z=match.items[0].z
                        p.x_int,p.z_int,p.facing=p.x,math.floor(p.z),i==2 and 1 or 0
                    end
                    report["x"..i]=p.x_int
                    report["form"..i]=p.record.id
                end
                if p and p.power then
                    report["move"..i]=p.power.label
                    report["blade"..i]=p.power.steel
                end
            end
            match.aligned=true
        end
        engine.write_settings({version=1, probe=report})
        return result
    end
    return flow`
    await route.fulfill({response,body:(await response.text()).replace('    return flow',probe)})
  })
  // Exercise the real filter on both sharp-hit sizes, a face mark and a 1px health bar.
  await dad.route('**/family/impacts.lua*',async route=>{
    const response=await route.fetch()
    const source=(await response.text()).replace('return function(screen)','local filter = function(screen)')
    const test=`
    local seen={}
    local function observe(id,r) seen[#seen+1]=r[2]+r[4] end
    local test = filter({draw=function(s,c)
        c.sprite("pe/spark",{102,128,102,80})
        c.sprite("pe/spark",{61,208,61,48})
        c.sprite("pe/bars",{0,20,1,3})
        c.sprite("pe/bars",{0,20,1,10})
        c.sprite("pe/spark",{61,80,61,48})
    end})
    local c={sprite=observe}
    test.draw({},c)
    assert(#seen==4 and seen[1]==80 and seen[2]==128 and seen[3]==30 and seen[4]==128 and c.sprite==observe)
    return filter`
    await route.fulfill({response,body:source+test})
  })
  await dad.goto(url+'?role=dad')
  assert.equal(await dad.locator('input[type=file]').count(),0)
  await dad.locator('#canvas').waitFor({state:'visible',timeout:190000})
  const state=()=>dad.evaluate(()=>JSON.parse(localStorage.getItem('openlf2-config')||'{}').probe)
  const wait=async expected=>{
    try{
      await dad.waitForFunction(expected=>{
        const data=JSON.parse(localStorage.getItem('openlf2-config')||'{}').probe
        return Object.entries(expected).every(([k,v])=>data?.[k]===v)
      },expected,{timeout:13000})
    }catch(error){console.log('Expected',expected,'received',await state());throw error}
  }
  await wait({active:'title'})
  await dad.locator('#room').filter({hasText:/Code [A-Z]{2}/}).waitFor()
  assert.deepEqual(downloads,['dad'])
  console.log('PASS direct play on first visit',online?'online':'with local fixture')
  // The ordinary Dad button must work from the saved copy with the download blocked.
  await dad.route('https://archive.org/download/**',route=>route.abort())
  await dad.goto(url)
  await dad.locator('[data-seat=dad]').click()
  await dad.locator('#room').filter({hasText:/Code [A-Z]{2}/}).waitFor()
  await wait({active:'title'})
  assert.deepEqual(downloads,['dad'])
  console.log('PASS instant replay from browser storage')
  const code=(await dad.locator('#room').innerText()).slice(-2)
  for(const [p,role] of [[jj,'jj'],[michelle,'michelle']]){
    await p.goto(url+'?role='+role)
    await p.fill('#code',code)
    await p.locator('#join button').click()
    await p.waitForFunction(()=>document.querySelector('video').videoWidth>0)
    await p.locator('#sound').tap({timeout:4000})
    await p.waitForFunction(()=>document.querySelector('#status').textContent==='Connected to Dad' && !document.querySelector('video').paused)
    assert.ok(await p.locator('#video').evaluate(v=>!v.muted && v.srcObject.getAudioTracks().length===1))
  }
  console.log('PASS two paired devices viewing Dad’s game')
  const key=async k=>{await dad.keyboard.press(k,{delay:100});await dad.waitForTimeout(220)}
  const tap=async (p,k)=>{await p.locator('[data-key='+k+']').tap();await p.waitForTimeout(210)}
  await key('a')
  await wait({active:'characters'})
  await key('a')
  await tap(jj,'attack')
  await tap(michelle,'attack')
  await wait({seat0:1,seat1:1,seat2:1})
  await key('ArrowRight')
  await key('ArrowRight')
  await tap(jj,'left')
  await tap(michelle,'right')
  await michelle.screenshot({path:'test-results/lf2-phone.png'})
  await key('a')
  await tap(jj,'attack')
  await tap(michelle,'attack')
  await wait({seat0:3,seat1:3,seat2:3})
  await wait({menu:1})
  await key('a')
  await wait({menu:3})
  await key('a')
  await wait({active:'match'})
  await dad.keyboard.press('w',{delay:95})
  await dad.screenshot({path:'test-results/lf2-mirror.png'})
  await wait({form0:0,form1:11,form2:0,move0:'Copied Template'})
  await dad.keyboard.down('d')
  await dad.keyboard.press('w',{delay:95})
  await dad.keyboard.up('d')
  await wait({form0:1,move0:'Back to Deep'})
  await Promise.all([tap(jj,'copy'),tap(michelle,'copy')])
  await wait({form0:1,form1:1,form2:1})
  await Promise.all([jj,michelle].map(async p=>{
    const box=await p.locator('[data-key=defend]').boundingBox()
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await p.mouse.down()
    await p.locator('[data-key=copy]').tap()
    await p.mouse.up()
  }))
  await wait({form1:11,form2:0})
  console.log('PASS W copies a teammate, both touch players copy Dad, Defend + Copy restores everyone')
  await dad.waitForTimeout(180)
  await Promise.all([key('e'),tap(jj,'super'),tap(michelle,'super')])
  await wait({move0:'Titan Blade',move1:'Pulse Knuckle',move2:'Ink Splash'})
  await dad.waitForFunction(()=>JSON.parse(localStorage.getItem('openlf2-config')).probe.blade0>0)
  await key('F1')
  await wait({paused:true})
  const pausedBlade=(await state()).blade0
  await dad.screenshot({path:'test-results/lf2-family-moves.png'})
  assert.equal((await state()).blade0,pausedBlade)
  await key('F1')
  await wait({paused:false})
  console.log('PASS simultaneous desktop, tablet and phone supers and F1 move guide')
  await dad.waitForTimeout(380)
  for(const action of ['super','right','attack']){
    await Promise.all([jj,michelle].map(p=>p.locator('[data-key='+action+']').tap()))
    await dad.waitForTimeout(113)
  }
  await wait({move1:'Meteor Fists',move2:'Margin Shift'})
  console.log('PASS independent touch combos')
  await dad.waitForTimeout(500)
  const before=await state()
  assert.ok(before.blade0<pausedBlade && !before.blade1 && !before.blade2)
  console.log('PASS all three seats in Stage Mode',before)
  await dad.screenshot({path:'test-results/lf2-host.png'})
  await jj.screenshot({path:'test-results/lf2-tablet.png'})
  const hold=async (page,key)=>{
    const box=await page.locator('[data-key='+key+']').boundingBox()
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await page.mouse.down()
  }
  await hold(jj,'right')
  await hold(michelle,'right')
  await dad.keyboard.down('ArrowRight')
  await dad.waitForTimeout(710)
  await dad.keyboard.up('ArrowRight')
  await jj.mouse.up()
  await michelle.mouse.up()
  const after=await state()
  console.log('Positions after moving',after)
  for(let i=0;i<3;i++)assert.ok(after['x'+i]>before['x'+i],'movement on seat '+i)
  // OpenLF2 reports attack, jump and defend as c, b and f respectively.
  for(const [letter,action] of [['a','c'],['s','b'],['d','f']]){
    await dad.keyboard.down(letter)
    await wait({dad:action})
    await dad.keyboard.up(letter)
    await wait({dad:''})
  }
  console.log('PASS A attacks, S jumps and D defends')
  await michelle.screenshot({path:'test-results/lf2-action.png'})
  await michelle.setViewportSize({width:390,height:844})
  await michelle.screenshot({path:'test-results/lf2-portrait.png'})
  for(const p of [jj,michelle]){
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight))
  }
  await jj.locator('#leave').click()
  await dad.waitForFunction(()=>document.getElementById('status').textContent==='Michelle connected')
  assert.deepEqual(downloads,['dad'])
  assert.deepEqual(errors,[])
  console.log('PASS family impact filter, simultaneous movement and disconnect')
}finally{await browser.close();server.close()}
