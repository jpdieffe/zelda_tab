// Use the stock OpenLF2 1.2.1 browser player with a local installer.
// Share only the canvas and game audio with the paired controllers.
const supported = new Map([
  [29586263, '540c485547e234b0d09595f54d067aafd7176092c308aca61868f3cbc03030e1'],
])

export async function verify(file){
  if(!supported.has(file.size)) throw Error('Choose the original LF2_v2.0a.exe from lf2.net.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if(Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')!==supported.get(file.size))
    throw Error('The file did not match the original game. Choose LF2_v2.0a.exe from lf2.net.')
  return bytes
}

export async function localGame(file){
  const db = await new Promise((resolve,reject)=>{
    const req = indexedDB.open('family-lf2',1)
    req.onupgradeneeded = ()=>req.result.createObjectStore('local')
    req.onsuccess = ()=>resolve(req.result)
    req.onerror = ()=>reject(req.error)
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
  const files = ['package.manifest','impacts.lua','seats.lua']
  const mod = await Promise.all(files.map(async name=>{
    const res = await fetch('./family/'+name)
    if(!res.ok) throw Error('Family settings are unavailable. Reload before starting.')
    return [name,await res.text()]
  }))
  const player = await loadPlayer(canvas,fail)
  const fs = player.FS
  fs.mkdir('/data')
  fs.writeFile('/data/LF2_v2.0a.exe',bytes)
  fs.mkdir('/family')
  for(const [name,content] of mod) fs.writeFile('/family/'+name,content)
  canvas.focus({preventScroll:true})
  player.callMain(['--config-dir','/data','--mod','/family'])
}
