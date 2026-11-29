import {Connection,roomCode,normalizeCode,validCode} from './network.js?v=20261129-1';
import {ArrowPad} from '../arrow-pad.js?v=20261124-1';
import {TurtleGame,TURTLES,SAVE_KEY,validCheckpoint,NAMES} from './game.js?v=20261129-1';
import {render} from './render.js?v=20261129-1';
const $=id=>document.getElementById(id);
export const session={role:null,connection:null,game:null,state:null,connected:false,lastState:0};
let vector={x:0,y:0},attackHeld=false,frameTime=0,broadcastTime=0,wakeLock=null,audio=null,soundCursor=0,localMessage='',localMessageUntil=0;
const keyboard=new Set();
const query=new URLSearchParams(location.search);
function show(id){for(const view of ['home','join','game'])$(view).hidden=view!==id;}
function message(value){localMessage=value;localMessageUntil=performance.now()+4000;}
function status(value){$('status').textContent=value;$('join-status').textContent=value;}
function load(){
  for(const key of [SAVE_KEY,SAVE_KEY+'-backup']){try{const raw=localStorage.getItem(key);if(!raw)continue;const data=JSON.parse(raw);if(validCheckpoint(data)){message('Continuing your saved fight.');return data;}}catch{}}
  return null;
}
function save(notify=false){
  if(!session.game)return;
  try{
    const existing=localStorage.getItem(SAVE_KEY);
    if(existing){let valid=false;try{valid=validCheckpoint(JSON.parse(existing));}catch{}if(valid)localStorage.setItem(SAVE_KEY+'-backup',existing);else localStorage.setItem(SAVE_KEY+'-unreadable',existing);}
    localStorage.setItem(SAVE_KEY,JSON.stringify(session.game.checkpoint()));if(notify)message('Saved on Dad’s device. Continue from this fight.');
  }catch{message('Could not save. Keep this tab open; device storage may be full.');}
}
function controls(){
  const info=TURTLES[session.role];$('player-name').textContent=info.name+' · '+info.turtle;document.body.dataset.role=session.role;
  $('dad-tools').hidden=session.role!=='dad';$('heal').hidden=$('transform').hidden=session.role!=='michelle';
  $('hint').textContent=session.role==='dad'?'Arrows / WASD to move · Space to attack.':'Hold attack: step toward the nearest enemy and swing.';
}
async function awake(){try{wakeLock=await navigator.wakeLock?.request('screen');}catch{}}
function makeConnection(code){
  session.connection?.close();session.connected=false;
  const connection=new Connection({role:session.role,code,onStatus:status,
    onCode:code=>{$('room').textContent='CODE '+code;},
    onConnected:role=>{
      if(session.role==='dad'){session.game.connect(role,true);broadcast();}
      else{session.connected=true;show('game');controls();release();awake();}
    },
    onDisconnected:role=>{if(session.role==='dad'){session.game.connect(role,false);broadcast();}else{session.connected=false;release();}},
    onData:(data,role)=>{
      if(session.role==='dad'){
        if(data.type==='input')session.game.input(role,data);
        else if(data.type==='action'&&['attack','heal','transform','turtles'].includes(data.action)){session.game.action(role,data.action);broadcast();}
      }else if(data.type==='state'&&data.state?.players?.dad&&Array.isArray(data.state.enemies)){
        session.state=data.state;session.lastState=performance.now();
      }
    }});
  session.connection=connection;connection.start();
}
function select(role){
  if(!TURTLES[role])return;session.role=role;controls();
  if(role==='dad'){
    session.game=new TurtleGame({checkpoint:load()});session.state=session.game.snapshot();session.connected=true;show('game');awake();
    try{makeConnection(roomCode());}catch(error){status(error.message);}
  }else{show('join');$('join-title').textContent=TURTLES[role].name+' is '+TURTLES[role].turtle+'.';$('code').value=normalizeCode(query.get('code')||'');$('code').focus();}
}
for(const button of document.querySelectorAll('[data-role]'))button.onclick=()=>select(button.dataset.role);
$('join-form').onsubmit=e=>{e.preventDefault();const code=normalizeCode($('code').value);if(!validCode(code)){status('Enter Dad’s two-letter code.');return;}try{makeConnection(code);$('room').textContent='CODE '+code;}catch(error){status(error.message);}};
$('back').onclick=()=>{session.connection?.close();session.connection=null;session.role=null;show('home');};
function sendInput(){
  if(!session.role)return;
  let x=vector.x+(keyboard.has('ArrowRight')||keyboard.has('d')?1:0)-(keyboard.has('ArrowLeft')||keyboard.has('a')?1:0);
  let y=vector.y+(keyboard.has('ArrowDown')||keyboard.has('s')?1:0)-(keyboard.has('ArrowUp')||keyboard.has('w')?1:0);
  const n=Math.max(1,Math.hypot(x,y));x/=n;y/=n;
  const data={type:'input',x,y,attack:attackHeld||keyboard.has(' ')};
  if(session.role==='dad')session.game?.input('dad',data);else if(session.connected)session.connection?.send(data);
}
function action(type){
  soundReady();if(session.role==='dad'){session.game?.action('dad',type);broadcast();}else if(session.connected)session.connection?.send({type:'action',action:type});
}
const pad=new ArrowPad($('arrows'),v=>{vector=v;sendInput();});
function release(){keyboard.clear();attackHeld=false;pad.reset();sendInput();$('attack').classList.remove('pressed');}
const attack=$('attack');
attack.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();attack.setPointerCapture(e.pointerId);attackHeld=true;attack.classList.add('pressed');action('attack');sendInput();};
for(const name of ['pointerup','pointercancel','lostpointercapture'])attack.addEventListener(name,()=>{attackHeld=false;attack.classList.remove('pressed');sendInput();});
attack.onclick=e=>{if(e.detail===0)action('attack');};
window.addEventListener('keydown',e=>{
  if($('game').hidden||e.target.matches('input,textarea')||e.target.tagName==='BUTTON')return;const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' '].includes(key))return;e.preventDefault();if(key===' '&&!e.repeat)action('attack');keyboard.add(key);sendInput();
});
window.addEventListener('keyup',e=>{const key=e.key.length===1?e.key.toLowerCase():e.key;keyboard.delete(key);sendInput();});
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{release();if(document.hidden&&session.game){session.game.paused=true;save();broadcast();}else if(!document.hidden&&session.role)awake();});
window.addEventListener('pagehide',()=>{release();save();});
$('heal').onclick=()=>action('heal');$('transform').onclick=()=>action('transform');$('turtle-forms').onclick=()=>action('turtles');
$('pause').onclick=()=>{release();session.game.paused=!session.game.paused;broadcast();};
$('save').onclick=()=>save(true);
$('retry').onclick=()=>{action('retry');save();};
$('again').onclick=()=>{save();const connected={jj:session.connection?.has('jj'),michelle:session.connection?.has('michelle')};session.game=new TurtleGame();for(const r of ['jj','michelle'])session.game.connect(r,connected[r]);save();broadcast();};
$('fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();try{await screen.orientation?.lock?.('landscape');}catch{}}catch{message('Use your browser’s full-screen or home-screen mode.');}};
$('leave').onclick=()=>{release();save();session.connection?.close();session.connection=null;session.game=null;session.state=null;session.connected=false;session.role=null;wakeLock?.release();show('home');};
function broadcast(){if(session.role==='dad'&&session.game){session.state=session.game.snapshot();session.connection?.send({type:'state',state:session.state});}}
function soundReady(){if(!audio){try{audio=new(window.AudioContext||window.webkitAudioContext)();}catch{}}audio?.resume().catch(()=>{});}
function sounds(s){
  for(const f of s.effects){if(f.id<=soundCursor)continue;soundCursor=f.id;if(!audio||audio.state!=='running')continue;
    const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.type=f.type==='heart'?'sine':'triangle';const high=f.type==='heart'?650:f.type==='magic'?880:190;o.frequency.setValueAtTime(high,audio.currentTime);o.frequency.exponentialRampToValueAtTime(high*.55,audio.currentTime+.12);g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);o.start();o.stop(audio.currentTime+.17);
  }
}
function updateUI(){
  const s=session.state;if(!s)return;
  $('pause').textContent=s.paused?'Resume':'Pause';$('retry').hidden=!s.over;$('again').hidden=!s.won;
  const online=session.role==='dad'||session.connected&&performance.now()-session.lastState<3500;
  $('connection-message').hidden=online;$('connection-message').textContent='Waiting for Dad’s game. Keep his tab open; reconnecting automatically…';
  $('attack').disabled=!online||s.paused||s.over||s.won;
  $('heal').disabled=!online||s.paused||s.won||s.healCooldown>0;
  $('transform').disabled=!online||s.paused||s.over||s.won||s.transformCooldown>0;
  $('heal').querySelector('small').textContent=s.healCooldown>0?'HEAL '+Math.ceil(s.healCooldown)+'s':'HEAL TEAM';
  $('transform').querySelector('small').textContent=s.transformCooldown>0?'READY IN '+Math.ceil(s.transformCooldown)+'s':'DISGUISE TEAM';
  $('turtle-forms').hidden=session.role!=='michelle'||!s.disguise;
  $('power-status').textContent=performance.now()<localMessageUntil?localMessage:s.disguise?'TEAM: '+NAMES[s.disguise].toUpperCase():session.role==='dad'?'RAPHAEL · RED TURTLE':'INFINITE LIVES · TURTLE POWER';
}
function frame(now){
  const dt=Math.min(.05,(now-frameTime)/1000||0);frameTime=now;
  if(session.game){session.game.step(dt);session.state=session.game.snapshot();if(session.game.checkpointChanged){session.game.checkpointChanged=false;save();}}
  if(now-broadcastTime>60){broadcastTime=now;broadcast();updateUI();}
  if(!$('game').hidden){render($('screen'),session.state);if(session.state)sounds(session.state);}
  requestAnimationFrame(frame);
}
setInterval(sendInput,100);requestAnimationFrame(frame);
if(query.get('test')==='1')window.__turtles=session;
if(TURTLES[query.get('role')])select(query.get('role'));
