import {roster,rosterModule} from './family/moves.js?v=deep-1'
import {makeAtlas} from './family/atlas.js?v=deep-1'
import {makeSwords} from './family/swords.js?v=deep-1'

// Same game data URL, size and digest used by OpenLF2 1.2.1's web player.
// https://github.com/OpenLF2/OpenLF2/blob/v1.2.1/dist/web/installer-store.js
const gameURL = 'https://archive.org/download/little-fighter-2_202404/Little%20Fighter%202.rar/Little%20Fighter%202%2FLF2Setup.exe'
const gameSize = 29586263
const gameHash = '540c485547e234b0d09595f54d067aafd7176092c308aca61868f3cbc03030e1'

export async function verify(file){
  if(file.size!==gameSize)throw Error('The original game download was incomplete. Please try again.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if(Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')!==gameHash)
    throw Error('The download did not match the original game. Please try again.')
  return bytes
}

async function localGame(file){
  const db = await new Promise((resolve,reject)=>{
    const req = indexedDB.open('family-lf2',1)
    req.onupgradeneeded = ()=>req.result.createObjectStore('local')
    req.onsuccess = ()=>resolve(req.result)
    req.onerror = ()=>reject(req.error)
    req.onblocked = ()=>reject(Error('Browser storage is busy.'))
  })
  try {
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction('local',file?'readwrite':'readonly')
      const store = tx.objectStore('local')
      const req = file ? store.put(file,'installer') : store.get('installer')
      tx.oncomplete = ()=>resolve(req.result)
      tx.onabort = ()=>reject(tx.error)
    })
  } finally { db.close() }
}

async function downloadGame(signal,progress){
  progress(0,gameSize)
  const response = await fetch(gameURL,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
  if(!response.ok || !response.body)throw Error('Game download unavailable')
  const reader = response.body.getReader()
  const parts = []
  let received = 0
  while(true){
    const {done,value} = await reader.read()
    if(done)break
    received += value.byteLength
    if(received>gameSize){
      await reader.cancel()
      throw Error('Unexpected game size')
    }
    parts.push(value)
    progress(received,gameSize)
  }
  return new Blob(parts)
}

// Only the host reaches here. Reuse existing saves of the original game,
// including copies stored by the old launcher. Private browsing can skip storage.
export async function gameBytes({desktop=false,signal,progress=()=>{}}={}){
  if(desktop){
    try{
      const response = await fetch('./local-game',{cache:'no-store',signal})
      if(response.ok)return await verify(await response.blob())
    }catch{signal?.throwIfAborted()}
  }
  const saved = await localGame().catch(()=>null)
  if(saved){
    try{return await verify(saved)}catch{} // Replace an incomplete or stale copy.
  }
  signal?.throwIfAborted()
  let game
  try{
    game = await downloadGame(signal,progress)
  }catch{
    signal?.throwIfAborted()
    throw Error('Couldn’t load Little Fighter 2. Check your connection and try again.')
  }
  const bytes = await verify(game)
  signal?.throwIfAborted()
  await localGame(game).catch(()=>{})
  return bytes
}

function loadPlayer(canvas,fail){
  return new Promise((resolve,reject)=>{
    const script = document.createElement('script')
    script.src = './player/openlf2.js'
    script.onerror = ()=>reject(Error('Could not load the player. Reload and try again.'))
    window.Module = {
      canvas, noInitialRun:true,
      locateFile:path=>new URL('./player/'+path,location.href).href,
      onRuntimeInitialized:()=>resolve(window.Module),
      onAbort:reason=>{reject(Error(String(reason)));fail('The player stopped. Reload to try again.')},
      onExit:code=>fail(code?'The game could not start. Reload and try again.':'Game closed. Choose Leave to return.'),
    }
    document.head.append(script)
  })
}

export async function start(canvas,bytes,fail){
  const files = ['package.manifest','impacts.lua','seats.lua','paths.lua','copy.lua','powers.lua','strikes.lua','effects.lua','deep.lua','steel.lua']
  const mod = await Promise.all(files.map(async name=>{
    const res = await fetch('./family/'+name+'?v=deep-1')
    if(!res.ok) throw Error('Family settings are unavailable. Reload before starting.')
    return [name,await res.text()]
  }))
  const {bmp,layout}=makeAtlas(roster)
  mod.push(['atlas.lua',layout],['roster.lua',rosterModule()],['supers.bmp',bmp],['swords.bmp',makeSwords()])
  const player = await loadPlayer(canvas,fail)
  const fs = player.FS
  fs.mkdir('/data')
  fs.writeFile('/data/LF2_v2.0a.exe',bytes)
  fs.mkdir('/family')
  for(const [name,content] of mod) fs.writeFile('/family/'+name,content)
  canvas.focus({preventScroll:true})
  player.callMain(['--config-dir','/data','--mod','/family'])
}
