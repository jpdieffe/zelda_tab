import {Connection,roomCode,normalizeCode,validCode} from '../turtles/network.js?lf2=1'
import {remoteKeys,sendKey,touchPad} from './input.js'
import {verify,localGame,start} from './player.js'

const $ = id=>document.getElementById(id)
const query = new URLSearchParams(location.search)
const names = {dad:'Dad',jj:'JJ',michelle:'Michelle'}
const desktop = location.hostname==='127.0.0.1' && query.has('desktop')
let role, link, pad, stored, stream, wake
const keys = new Map()
const status = text=>{$('status').textContent = $('message').textContent = text}
const room = code=>{$('room').textContent='Code '+code}

async function awake(){
  if(document.hidden || $('game').hidden || wake && !wake.released)return
  try{wake = await navigator.wakeLock?.request('screen')}catch{}
}
function reset(){
  pad?.clear()
  for(const seat of keys.values())seat.clear()
}
function leave(){
  reset()
  pad?.stop()
  link?.close()
  stream?.getTracks().forEach(t=>t.stop())
  wake?.release()
}
function choose(seat){
  role = seat
  $('choose').hidden = !!role
  $('back').hidden = !role
  $('host').hidden = role!=='dad'
  $('join').hidden = !role || role==='dad'
  $('message').textContent = ''
  if(role && role!=='dad'){
    $('who').textContent = names[role]
    $('code').value = normalizeCode(query.get('code'))
    $('code').focus()
  }
}
function play(){
  $('lobby').hidden = true
  $('game').hidden = false
  $('name').textContent = names[role]
  const remote = role!=='dad'
  $('game').classList.toggle('remote',remote)
  $('game').style.setProperty('--seat',role==='jj'?'var(--mint)':remote?'var(--lilac)':'var(--gold)')
  $('canvas').hidden = $('keys').hidden = remote
  $('pad').hidden = $('buttons').hidden = $('video').hidden = !remote
  if(remote) $('hint').textContent = 'Attack to join or confirm  ·  Left and right to choose  ·  Jump to go back'
  awake()
}
function connect(code){
  link?.close()
  const host = role==='dad'
  room(host?'…':code)
  status(host?'Getting a code…':'Connecting to Dad…')
  const current = link = new Connection({
    prefix:'lf2-family-v1-',role,code,onCode:room,
    onStatus(text){
      if(current===link)status(text)
    },
    onConnected(seat){
      if(host || current!==link)return
      play()
      $('waiting').hidden = !!$('video').videoWidth
      pad ??= touchPad($('play'),mask=>link.send({type:'pad',mask}))
      pad.clear()
    },
    onDisconnected(seat){
      if(host){keys.get(seat)?.clear();return}
      if(current!==link)return
      pad?.clear()
      $('video').srcObject = null
      $('waiting').hidden = false
      status('Reconnecting…')
    },
    onData(data,seat){
      if(host && data.type==='pad' && !document.hidden)keys.get(seat)?.receive(data.mask)
    },
    onStream(remote){
      if(host || current!==link)return
      const video = $('video')
      $('sound').hidden = !remote.getAudioTracks().length
      if(video.srcObject===remote)return
      video.onplaying = ()=>{
        $('waiting').hidden = true
        status('Connected to Dad')
      }
      video.srcObject = remote
      playVideo()
    }
  })
  if(host)link.setStream(stream)
  link.start()
}

async function launch(file,remember=false){
  $('load').disabled = $('back').disabled = true
  status('Checking Little Fighter 2…')
  try{
    const bytes = await verify(file)
    if(remember)await localGame(file).catch(()=>{})
    play()
    status('Opening the game…')
    const canvas = $('canvas')
    await start(canvas,bytes,status)
    stream = canvas.captureStream(30)
    const sdl = window.Module.SDL3
    if(sdl?.audio_playback?.scriptProcessorNode){
      const output = sdl.audioContext.createMediaStreamDestination()
      sdl.audio_playback.scriptProcessorNode.connect(output)
      for(const track of output.stream.getAudioTracks())stream.addTrack(track)
    }
    for(const seat of ['jj','michelle'])keys.set(seat,remoteKeys(seat,(key,down)=>sendKey(canvas,key,down)))
    connect(roomCode())
  }catch(error){
    status(error.message)
    $('load').disabled = $('back').disabled = false
    $('file').value = ''
  }
}

document.querySelectorAll('[data-seat]').forEach(b=>b.onclick=()=>choose(b.dataset.seat))
$('load').onclick = ()=>stored?launch(stored):$('file').click()
$('file').onchange = ()=>{if($('file').files[0])launch($('file').files[0],true)}
$('join').onsubmit = event=>{
  event.preventDefault()
  const code = normalizeCode($('code').value)
  if(!validCode(code)){status('Enter the two letters shown on Dad’s computer.');return}
  connect(code)
}
$('back').onclick = ()=>{link?.close();link=null;choose(null)}
$('leave').onclick = ()=>{
  if(role==='dad' && !confirm('Close the game for everyone?'))return
  leave()
  location.replace(desktop?$('all').href:'./')
}
function playVideo(){
  $('video').play().catch(error=>{
    if(error.name==='NotAllowedError')status('Tap the video to play.')
  })
}
$('video').onclick = playVideo
$('sound').onclick = ()=>{
  const video = $('video')
  video.muted = !video.muted
  $('sound').textContent = video.muted?'Sound on':'Mute'
  playVideo()
}
$('full').onclick = async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen()
    else await $('game').requestFullscreen()
  }catch{status('Use your browser’s full screen option.')}
  if(role==='dad')$('canvas').focus()
}
addEventListener('blur',reset)
addEventListener('pagehide',leave)
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
document.addEventListener('visibilitychange',()=>document.hidden?reset():awake())
if(Object.hasOwn(names,query.get('role')))choose(query.get('role'))

if(desktop){
  $('all').href='https://jpdieffe.github.io/zelda_tab/'
  setInterval(()=>fetch('./alive',{cache:'no-store'}).catch(()=>{}),20000)
  choose('dad')
  try{
    const response = await fetch('./local-game',{cache:'no-store'})
    if(!response.ok)throw Error('Choose LF2_v2.0a.exe from your Little Fighter 2 folder.')
    await launch(await response.blob())
  }catch(error){status(error.message)}
}else if(!role || role==='dad'){
  stored = await localGame().catch(()=>null)
  if(stored){
    $('file-info').textContent='Little Fighter 2 is ready on this computer. Start a game to get a pairing code.'
    $('source').hidden=true
    $('load').textContent='Start game →'
  }
}
