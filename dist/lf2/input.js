// Each remote can send only its own nine buttons, never arbitrary keys.
export const buttons = ['up','down','left','right','attack','jump','defend','super','copy']
const seats = {jj:'TGFHYUIOP',michelle:'854679032'}

export function remoteKeys(role,emit){
  const codes = seats[role]
  if(!codes || typeof codes!=='string') throw Error('Invalid controller')
  let last = 0, stale
  const releaseAt = [], timers = []
  function send(i,down){
    last = down ? last | (1<<i) : last & ~(1<<i)
    emit(codes[i],down)
  }
  function clear(){
    clearTimeout(stale)
    for(let i=0;i<buttons.length;i++){
      clearTimeout(timers[i])
      if(last & (1<<i)) send(i,false)
    }
  }
  function receive(mask){
    if(!Number.isInteger(mask)||mask<0||mask>=(1<<buttons.length)) return
    clearTimeout(stale)
    if(mask) stale = setTimeout(clear,700)
    for(let i=0;i<buttons.length;i++){
      const bit = 1<<i
      if(mask & bit){
        clearTimeout(timers[i])
        if(!(last & bit)){
          // A fast tap must span at least one 30 Hz game tick.
          releaseAt[i] = performance.now()+65
          send(i,true)
        }
      }else if(last & bit){
        clearTimeout(timers[i])
        const delay = releaseAt[i]-performance.now()
        if(delay>0) timers[i] = setTimeout(()=>send(i,false),delay)
        else send(i,false)
      }
    }
  }
  return {receive,clear}
}

export function sendKey(canvas,letter,down){
  canvas.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
    key:letter.toLowerCase(),code:(/\d/.test(letter)?'Digit':'Key')+letter,
    keyCode:letter.charCodeAt(0),which:letter.charCodeAt(0),bubbles:true,cancelable:true
  }))
}

export function touchPad(element,send){
  const held = new Map()
  const keys = [...element.querySelectorAll('[data-key]')]
  let mask = 0
  function update(){
    mask = 0
    for(const value of held.values()) mask |= value
    for(const key of keys){
      const active = !!(mask & (1<<buttons.indexOf(key.dataset.key)))
      key.classList.toggle('pressed',active)
      key.setAttribute('aria-pressed',String(active))
    }
    send(mask)
  }
  function release(event){
    if(held.delete(event.pointerId)) update()
  }
  for(const key of keys){
    const bit = 1<<buttons.indexOf(key.dataset.key)
    key.onpointerdown = event=>{
      if(event.button!==0)return
      event.preventDefault()
      key.setPointerCapture(event.pointerId)
      held.set(event.pointerId,bit)
      update()
    }
    key.onpointerup = key.onpointercancel = key.onlostpointercapture = release
    key.onclick = event=>{
      if(event.detail===0){held.set(key,bit);update();held.delete(key);update()}
    }
  }
  const pad = element.querySelector('.pad')
  pad.onpointermove = event=>{
    if(!held.has(event.pointerId)||event.target.dataset.key==='copy')return
    const box = pad.getBoundingClientRect()
    const x = (event.clientX-box.left)/box.width-.5
    const y = (event.clientY-box.top)/box.height-.5
    const next = (y<-.13?1:y>.13?2:0) | (x<-.13?4:x>.13?8:0)
    if(next!==held.get(event.pointerId)){held.set(event.pointerId,next);update()}
  }
  element.oncontextmenu = e=>e.preventDefault()
  const repeat = setInterval(()=>{if(mask) send(mask)},100)
  return {
    clear(){held.clear();update()},
    stop(){clearInterval(repeat);held.clear();update()}
  }
}
