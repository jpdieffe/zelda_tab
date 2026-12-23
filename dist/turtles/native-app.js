import {LEVELS} from './boss-info.js';
import {HEART_GOAL,TURTLE_WEAPONS} from './turtle-weapons.js';
import {STORM_RECHARGE} from './native-boss-driver.js';
import {DEFAULT_ANIMALS,animalFor} from './animals.js';
import {TEAM_REWARDS} from './team-rewards.js';
import {Connection,roomCode,normalizeCode,validCode} from './network.js?v=original-1';
import {ArrowPad} from '../arrow-pad.js?v=20261124-1';
import {NativeEngine,validateState} from './native-engine.js?v=rampage-2';
import {RewardQuestionView} from './reward-wheel.js';
import {stopQuestionAudio,speakQuestion} from '../question-view.js?v=20261124-1';
import {getSave,storeSave} from './native-storage.js?v=original-1';
import {latestRelease,updateURL} from './updates.js';
import {SHIELD_SECONDS,SHIELD_RECHARGE} from './shell-shield.js';
const $=id=>document.getElementById(id),roles={dad:'Dad · Raphael',jj:'JJ · Leonardo',michelle:'Michelle · Donatello'};
export const session={role:null,connection:null,engine:null,state:null,connected:false,lastState:0};
let vector={x:0,y:0},attackHeld=false,previous=0,lastBroadcast=0,loading=0,wakeLock=null,saving=false,resetting=false,updating=false;
const releaseId=document.documentElement.dataset.release;
for(const label of document.querySelectorAll('[data-game-version]'))label.textContent='Michelle controls · '+(releaseId?.slice(-6)||'preview');
const keyboard=new Set(),query=new URLSearchParams(location.search);
for(const event of ['selectstart','contextmenu'])document.addEventListener(event,e=>{if(e.target.closest?.('button,.controls'))e.preventDefault();});
function show(id){for(const v of ['home','join','game'])$(v).hidden=v!==id;}
function status(value){$('status').textContent=value;$('join-status').textContent=value;}
async function awake(){try{wakeLock=await navigator.wakeLock?.request('screen');}catch{}}
function controls(){
 $('game').dataset.role=session.role;
 $('player-name').textContent=roles[session.role];$('dad-tools').hidden=session.role!=='dad';$('heal').hidden=$('transform').hidden=true;
 $('autopilot').hidden=session.role!=='dad';
 $('screen').hidden=session.role!=='dad';$('remote-video').hidden=session.role==='dad';$('sound').hidden=session.role==='dad';
 $('hint').textContent=session.role==='dad'?'Arrows / WASD · Space attacks · J jumps.':'Attack steps toward the closest enemy, then swings.';
}
function connect(code){
 session.connection?.close();
 session.connection=new Connection({role:session.role,code,onStatus:status,onCode:code=>{$('room').textContent='CODE '+code;},
  onConnected:role=>{if(session.role==='dad'){session.engine?.connect(role,true);broadcast();}else{session.connected=true;controls();show('game');awake();release();}},
  onDisconnected:role=>{if(session.role==='dad'){session.engine?.connect(role,false);if(role==='jj')phoneAudio(true);}else{session.connected=false;release();}},
  onStream:stream=>{$('remote-video').srcObject=stream;$('remote-video').play().catch(()=>{});},
  onData:(data,role)=>{
   if(session.role==='dad'){
    if(data.type==='input'&&!resetting&&!updating)session.engine?.input(role,data);
    if(data.type==='action'&&!resetting&&!updating&&['attack','jump','power','shield'].includes(data.action))session.engine?.action(role,data.action);
    if(data.type==='question'&&!resetting&&!updating&&['answer','next','respin'].includes(data.action)){session.engine?.questionAction(role,data.action,data.token,data.index);broadcast();}
    if(data.type==='audio'&&role==='jj')phoneAudio(!data.enabled);
   }else if(data.type==='state'){session.state=data.state;session.lastState=performance.now();}
  }});
 session.connection.start();
}
async function host(){
 const token=++loading;show('game');status('Opening original Turtles in Time…');await awake();connect(roomCode());
 let saved=null;try{saved=await getSave();if(saved)validateState(saved.state);}catch(error){status('Save kept safe. Trying the previous backup…');saved=await getSave('previous').catch(()=>null);if(saved)try{validateState(saved.state);}catch{saved=null;}}
 const frame=$('native-frame');frame.src=new URL('./native.html',import.meta.url).href;const deadline=performance.now()+90000;
 while(!frame.contentWindow?.nativeReady){if(token!==loading)return;if(performance.now()>deadline)throw Error('The original game is taking too long to load. Reload to retry.');await new Promise(r=>setTimeout(r,100));}
 if(token!==loading)return;const engine=session.engine=new NativeEngine(frame,$('screen'));await engine.start(saved);if(token!==loading){engine.stop();return;}
 for(const role of ['jj','michelle'])engine.connect(role,session.connection.has(role));
 const stream=$('screen').captureStream(30),al=engine.gm.Module.AL?.currentCtx;
 if(al){const destination=al.audioCtx.createMediaStreamDestination();al.gain.connect(destination);for(const track of destination.stream.getAudioTracks())stream.addTrack(track);}
 session.connection.setStream(stream);status(saved?'Original save restored.':'Original Turtles in Time ready.');broadcast();
}
function choose(role){session.role=role;session.state=null;controls();if(role==='dad')host().catch(error=>{status(error.message);$('connection-message').hidden=false;$('connection-message').textContent=error.message;});else{show('join');$('join-title').textContent=roles[role];$('code').value=normalizeCode(query.get('code')||'');}}
for(const button of document.querySelectorAll('button[data-role]'))button.onclick=()=>choose(button.dataset.role);
$('join-form').onsubmit=e=>{e.preventDefault();const code=normalizeCode($('code').value);if(!validCode(code)){status('Enter Dad’s two-letter code.');return;}$('room').textContent='CODE '+code;try{enableQuestionVoice();connect(code);}catch(error){status(error.message);}};
$('back').onclick=()=>{session.connection?.close();session.role=null;show('home');};
function sendInput(){
 if(!session.role||resetting||updating)return;let x=vector.x+(keyboard.has('ArrowRight')||keyboard.has('d')?1:0)-(keyboard.has('ArrowLeft')||keyboard.has('a')?1:0),y=vector.y+(keyboard.has('ArrowDown')||keyboard.has('s')?1:0)-(keyboard.has('ArrowUp')||keyboard.has('w')?1:0);const d=Math.max(1,Math.hypot(x,y));const data={type:'input',x:x/d,y:y/d,attack:attackHeld||keyboard.has(' ')};
 if(session.state?.question){data.x=data.y=0;data.attack=false;}
 if(session.role==='dad')session.engine?.input('dad',data);else if(session.connected)session.connection?.send(data);
}
const pad=new ArrowPad($('arrows'),v=>{vector=v;sendInput();});
function release(){keyboard.clear();attackHeld=false;pad.reset();sendInput();$('attack').classList.remove('pressed');}
function action(type){if(updating)return;if(session.role==='dad')session.engine?.action('dad',type);else if(session.connected)session.connection.send({type:'action',action:type});}
$('attack').onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();$('attack').setPointerCapture(e.pointerId);attackHeld=true;$('attack').classList.add('pressed');action('attack');sendInput();};
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('attack').addEventListener(name,()=>{attackHeld=false;$('attack').classList.remove('pressed');sendInput();});
$('attack').onclick=e=>{if(e.detail===0)action('attack');};
window.addEventListener('keydown',e=>{if($('game').hidden||$('level-dialog').open||inventoryDialog.open||e.target.matches('input,select')||e.target.matches('button')&&e.key===' ')return;const key=e.key.length===1?e.key.toLowerCase():e.key;if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' ','j','k','l'].includes(key)){return;}e.preventDefault();if(!e.repeat&&key===' ')action('attack');if(!e.repeat&&key==='j')action('jump');if(key==='l'){if(!e.repeat)action('power');return;}if(key==='k'){if(!e.repeat){release();action('shield');}return;}keyboard.add(key);sendInput();});
window.addEventListener('keyup',e=>{keyboard.delete(e.key.length===1?e.key.toLowerCase():e.key);sendInput();});
window.addEventListener('blur',release);
$('jump').onclick=()=>action('jump');$('heal').onclick=()=>action('heal');$('transform').onclick=()=>action('transform');$('turtle-forms').onclick=()=>action('turtles');
$('shield').onclick=()=>{release();action('shield');broadcast();};
$('shield').title=`Hide in your shell for ${SHIELD_SECONDS} seconds. Recharges ${SHIELD_RECHARGE} seconds after use. Keyboard: K.`;
const powerButton=document.createElement('button');powerButton.id='power-attack';powerButton.hidden=true;powerButton.innerHTML='<span>◎</span><small>LOCK-ON</small>';$('attack').after(powerButton);
powerButton.onclick=()=>{action('power');if(session.role==='dad')$('screen').focus({preventScroll:true});};
function questionAction(type,token,index){release();if(session.role==='dad'){session.engine?.questionAction('dad',type,token,index);broadcast();}else if(session.connected)session.connection.send({type:'question',action:type,token,index});}
const quiz=new RewardQuestionView((token,index)=>questionAction('answer',token,index),token=>questionAction('next',token),token=>questionAction('respin',token));
function enableQuestionVoice(){
 if(quiz.question){quiz.speak();return;}
 speakQuestion(`${session.role==='michelle'?'Michelle':'JJ'}, I will read the questions on this tablet.`,()=>status('Tap Hear again when a question appears to turn on its voice.'));
}
const speak=quiz.speak.bind(quiz);quiz.speak=()=>{const children=session.state?.children;const reader=children?.jj?'jj':children?.michelle?'michelle':'dad';if(session.role===reader)speak();};
$('quiz-listen').onclick=speak;
$('questions').onclick=()=>{release();session.engine?.startQuestions();broadcast();};
$('autopilot').onclick=()=>{
 const engine=session.engine;
 if(session.role!=='dad'||!engine?.ready||resetting||updating||engine.questions.round)return;
 engine.setAutopilot(!engine.autopilot);
 $('screen').focus({preventScroll:true});ui();
};
const inventoryButton = document.createElement('button');inventoryButton.id='boss-inventory';inventoryButton.textContent='Boss inventory';$('questions').after(inventoryButton);
const inventoryDialog=document.createElement('dialog');
inventoryDialog.id='boss-inventory-dialog';
inventoryDialog.innerHTML='<h2>Dad’s boss inventory</h2><p>Pick a boss or switch back to Raphael.</p><div id="boss-options"></div><p id="boss-inventory-message" role="status"></p><form method="dialog"><button>Close</button></form>';
document.body.append(inventoryDialog);
let inventoryWasPaused=false;
inventoryDialog.addEventListener('close',()=>{
 release();
 session.engine?.pause(inventoryWasPaused||document.hidden);
 $('screen').focus({preventScroll:true});broadcast();ui();
});
inventoryButton.onclick=()=>{
 const e=session.engine;
 if(!e?.ready||!e.world.active||e.world.dad.dead||e.questions.round)return;
 release();inventoryWasPaused=e.paused;e.pause(true);broadcast();
 const options=$('boss-options'),message=$('boss-inventory-message');
 options.replaceChildren();message.textContent='';
 for(const item of [{type:null,name:'Raphael'},...e.inventory.snapshot().items]){
  const button=document.createElement('button');button.textContent=item.name;
  button.onclick=()=>{
   try{
    if(e.inventory.select(e,item.type))inventoryDialog.close();
    else message.textContent='Wait until Dad is back in play.';
   }catch(error){message.textContent=error.message;}
  };
  options.append(button);
 }
 inventoryDialog.showModal();
};
$('cancel-questions').onclick=()=>{session.engine?.cancelQuestions();broadcast();};
$('pause').onclick=()=>{if(!session.engine?.ready)return;release();session.engine.pause(!session.engine.paused);broadcast();};$('retry').onclick=()=>action('start');
async function save(notify=false){if(!session.engine?.ready||saving||resetting||updating)return false;saving=true;try{await storeSave(session.engine.save());if(notify)session.engine.say('Original adventure saved on Dad’s device.');return true;}catch(error){if(notify)session.engine.say(error.message,5);return false;}finally{saving=false;}}
$('save').onclick=()=>save(true);
let levelWasPaused=false;
for(const [i,name]of LEVELS.entries()){const option=document.createElement('option');option.value=i;option.textContent=(i+1)+'. '+name;$('level-choice').append(option);}
$('level-select').onclick=()=>{const e=session.engine;if(session.role!=='dad'||!e?.ready||resetting||updating||saving||e.questions.round)return;release();levelWasPaused=e.paused;e.pause(true);$('level-choice').value=e.world.level;$('level-message').textContent='';$('level-dialog').showModal();broadcast();};
$('level-dialog').addEventListener('close',()=>{if(!resetting)session.engine?.pause(levelWasPaused);broadcast();});
$('level-dialog').addEventListener('cancel',event=>{if(resetting)event.preventDefault();});
$('level-go').onclick=async()=>{
 const e=session.engine;if(session.role!=='dad'||!e?.ready||resetting||saving||updating)return;
 release();resetting=true;ui();for(const button of $('level-dialog').querySelectorAll('button'))button.disabled=true;
 try{
  await storeSave(e.save());
  if(!await e.selectLevel(Number($('level-choice').value)))throw Error('Could not switch levels.');
  await storeSave(e.save());levelWasPaused=false;$('level-dialog').close();status('Level '+(e.world.level+1)+' started and saved.');
 }catch(error){$('level-message').textContent=error.message;e.say(error.message,5);e.pause(true);}
 finally{resetting=false;for(const button of $('level-dialog').querySelectorAll('button'))button.disabled=false;broadcast();ui();}
};
async function updateGame(){
 if(updating||resetting||saving)return;
 release();updating=true;const engine=session.engine,wasPaused=engine?.paused;
 engine?.ready&&engine.pause(true);ui();
 try{
  const latest=await latestRelease();
  // As in Mario, never close the running adventure if its save cannot be written.
  if(engine?.ready)await storeSave(engine.save());
  location.replace(updateURL(latest.id));
 }catch(error){
  updating=false;if(engine?.ready)engine.pause(wasPaused);
  const message='Update cancelled. '+error.message;
  $('update-status').textContent=message;status(message);engine?.say(message,6);ui();
 }
}
for(const button of document.querySelectorAll('[data-update-game]'))button.onclick=updateGame;
async function checkForUpdate(){
 try{const latest=await latestRelease();for(const button of document.querySelectorAll('[data-update-game]')){
  button.dataset.available=String(latest.id!==releaseId);button.textContent=latest.id!==releaseId?'Update available':'Update game';
 }}catch{/* Keep the manual update button available if the check is temporarily offline. */}
}
setInterval(checkForUpdate,60000);
window.addEventListener('pageshow',event=>{if(event.persisted)checkForUpdate();});
$('reset-game').onclick=async()=>{
 const engine=session.engine;if(session.role!=='dad'||!engine?.ready||resetting||saving)return;
 if(!window.confirm('Start a new game from level 1? This replaces the current Turtles save.'))return;
 release();resetting=true;ui();
 try{
  await engine.reset();
  await storeSave(engine.save());
  if(document.hidden)engine.pause(true);else engine.pause(false);
  status('New game started and saved.');
 }catch(error){status(error.message);engine.say(error.message,6);}
 finally{resetting=false;broadcast();ui();}
};
$('again').onclick=async()=>{try{const saved=await getSave();if(!saved){session.engine.say('No saved adventure yet.');return;}release();await session.engine.restore(saved);}catch(error){status(error.message);}};
$('leave').onclick=async()=>{stopQuestionAudio();loading++;release();await save();session.engine?.stop();session.engine=null;session.connection?.close();session.connection=null;session.state=null;session.role=null;session.connected=false;$('remote-video').srcObject=null;$('native-frame').src='about:blank';wakeLock?.release();show('home');};
document.addEventListener('visibilitychange',()=>{release();if(document.hidden&&session.engine?.ready){if(session.engine.questions.round)session.engine.questionWasPaused=true;session.engine.pause(true);save();broadcast();}else if(!document.hidden&&session.role)awake();});
window.addEventListener('pagehide',()=>{stopQuestionAudio();release();save();});
$('fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();try{await screen.orientation?.lock?.('landscape');}catch{}}catch{status('Use browser full-screen or home-screen mode.');}};
function phoneAudio(enabled){const al=session.engine?.gm.Module.AL?.currentCtx;if(!al)return;try{if(enabled)al.gain.connect(al.audioCtx.destination);else al.gain.disconnect(al.audioCtx.destination);}catch{}}
$('sound').onclick=()=>{const v=$('remote-video');v.muted=!v.muted;if(!v.muted)enableQuestionVoice();v.play().catch(()=>{});$('sound').textContent=v.muted?'Sound on':'Sound off';session.connection?.send({type:'audio',enabled:!v.muted});};
function broadcast(){if(session.role==='dad'&&session.engine){session.state=session.engine.snapshot();session.connection?.send({type:'state',state:session.state});}}
function ui(){
 const s=session.state,host=session.role==='dad',online=host||session.connected&&performance.now()-session.lastState<4000;
 const pilot=host&&session.engine?.autopilot;
 $('autopilot').disabled=!host||!session.engine?.ready||resetting||updating||!!s?.question;
 $('autopilot').setAttribute('aria-pressed',String(!!pilot));
 $('autopilot').querySelector('span').textContent=pilot?'On':'Off';
 $('pause').textContent=s?.paused?'Resume':'Pause';$('pause').disabled=!s?.ready||!!s?.question;$('save').disabled=!s?.ready;
 $('questions').disabled=!s?.active||!!s?.question||s?.dadDead||!s?.children?.jj&&!s?.children?.michelle;
 $('again').disabled=$('retry').disabled=!!s?.question;
 const shielding=s?.shields?.[session.role]||0,shieldWait=s?.shieldCooldowns?.[session.role]||0;
 for(const id of ['attack','jump'])$(id).disabled=!online||!s?.active||s?.paused||!!shielding;
 $('heal').disabled=!online||!s?.active||s.paused||s.healCooldown>0;$('transform').disabled=!online||!s?.active||s.paused||s.transformCooldown>0;
 $('heal').querySelector('small').textContent=s?.healCooldown>0?'HEAL '+Math.ceil(s.healCooldown)+'s':'HEAL TEAM';$('transform').querySelector('small').textContent=s?.transformCooldown>0?'READY '+Math.ceil(s.transformCooldown)+'s':'DISGUISE';
 $('turtle-forms').hidden=true;
 const boss=host&&s?.inventory?.selected!==null?s?.inventory?.items.find(b=>b.type===s.inventory.selected):null;
 if(host)$('player-name').textContent=boss?'Dad - '+boss.name:roles.dad;
 inventoryButton.disabled=!s?.active||s.dadDead||!!s?.question||resetting||updating;
 inventoryButton.textContent=`Boss inventory (${s?.inventory?.items.length||0})`;
 const power=s?.powers?.[session.role]||0;
 const id=s?.animalForms?.[session.role],weapon=power&&TURTLE_WEAPONS[id];
 const transformed=!!power&&id!=='ninja'&&!weapon;
 $('shield').hidden=!!boss||transformed;
 $('shield').disabled=!online||!s?.active||s?.paused||shieldWait>0||!!shielding;
 $('shield').dataset.active=String(!!shielding);
 $('shield').style.setProperty('--charge',`${100*(1-shieldWait/SHIELD_RECHARGE)}%`);
 $('shield').querySelector('small').textContent=shielding?`SAFE ${Math.ceil(shielding)}s`:shieldWait?`READY ${Math.ceil(shieldWait)}s`:'SHIELD';
 $('shield').setAttribute('aria-label',shielding?`Shield active for ${Math.ceil(shielding)} seconds`:shieldWait?`Shield recharging: ${Math.ceil(shieldWait)} seconds`:'Shield ready');
 powerButton.hidden=!boss&&!transformed;powerButton.disabled=!online||!s?.active||s?.paused||s?.powerCooldowns?.[session.role]>0;
 const animal=animalFor(id||DEFAULT_ANIMALS[session.role]);
 const specialWait=s?.powerCooldowns?.[session.role]||0;
 powerButton.querySelector('small').textContent=specialWait?`CHARGING ${Math.ceil(specialWait)}s`:animal.special;powerButton.dataset.effect='blue';
 powerButton.style.setProperty('--charge',`${100*(1-specialWait/7)}%`);
 powerButton.setAttribute('aria-label',specialWait?`${animal.special} recharging: ${Math.ceil(specialWait)} seconds`:`${animal.special} ready`);
 powerButton.querySelector('span').textContent=animal.icon||({fire:'🔥',laser:'◎',lightning:'ϟ',feather:'☄',shockwave:'◉',swarm:'✦',dash:'↯',sound:'🔊',honey:'🍯',sparks:'🎆',whirlpool:'🌀',sand:'🌪',punch:'🥊',snow:'❄',tide:'🌊',aurora:'🌌',quake:'⛰',lava:'🌋',acid:'☔'})[animal.effect]||'⚔';
 const altWait=power&&!weapon?s?.meleeCooldowns?.[session.role]||0:0;
 $('attack').disabled||=altWait>0;
 $('attack').querySelector('small').textContent=power?(weapon||animal).melee+(altWait>0?' '+Math.ceil(altWait)+'s':''):'ATTACK';
 $('attack').querySelector('span').textContent=weapon?weapon.icon:power&&animal.altEffect?(animal.altEffect==='crunch'?'🦷':'🌈'):'⚔';
 const timedRide=power&&id==='pretzel'&&(!s.pretzelHP||s.pretzelRiders?.includes(session.role)===false);
 $('power-status').textContent=power&&id==='pretzel'&&!timedRide?`BAD PRETZEL · ${s.pretzelHP} HP`:power&&id==='pinkHeart'?`PINK HEART · ${HEART_GOAL-s.heartRemaining}/${HEART_GOAL}`:power?`${(weapon||animal).name.toUpperCase()} · ${Math.ceil(power)}s`:host?'ORIGINAL TURTLES IN TIME':'INFINITE LIVES';
 $('hint').textContent=timedRide?'Hold yellow to toss pretzels at enemies!':weapon?weapon.hint:power?(animal.native?'Same turtle moves. Twice the size, twice the damage!':'Tap or hold yellow for five hits. Face your target and tap blue!'):s?.question?`Question time on ${s.children?.jj?'JJ’s':'Michelle’s'} device.`:host?'Move right to bring the team. Questions unlock the reward wheel.':'Dad can bring you along. Questions unlock team rewards.';
 if(boss){
  const wait=s.inventory.specialCooldown;
  powerButton.setAttribute('aria-label',wait>0?'Missile storm recharging':'Missile storm ready');
  $('power-status').textContent=boss.name.toUpperCase();
  $('attack').querySelector('small').textContent=s.inventory.attack;
  powerButton.querySelector('span').textContent='✹';
  powerButton.querySelector('small').textContent=wait>0?`STORM ${Math.ceil(wait)}s`:'MISSILE STORM';
  powerButton.disabled||=wait>0;powerButton.style.setProperty('--charge',`${100*(1-wait/STORM_RECHARGE)}%`);
  $('hint').textContent='Aim left or right. Tap or hold yellow / Space to fire. Blue / L launches the storm.';
 }
 if(shielding)$('hint').textContent='Safe in your shell. Wait for the attack to pass!';
 else if(!power&&!boss&&!s?.question)$('hint').textContent=host?'Move right to bring the team. Shield / K blocks damage for 3s.':'Shield blocks damage for 3s. Recharges 10s after use.';
 if(pilot&&!shielding&&!s?.question&&!s?.paused)$('hint').textContent=pilot.manual?'Manual control. Autopilot resumes when you stop.':'Health protected. Use any play control to take over.';
 $('cancel-questions').hidden=!host;
 const question=session.role&&!$('game').hidden&&s?.question&&(host||session.role==='jj'||s.question.role==='michelle')?s.question:null;
 if(question&&!quiz.question)release();
 quiz.setConnected(online);quiz.render(question);
 $('level-select').disabled=!s?.active||s?.dadDead||!!s?.question||resetting||saving||updating;
 $('reset-game').disabled=!s?.ready||resetting||saving;
 $('reset-game').textContent=resetting?'Resetting?':'Reset Game';
 for(const button of document.querySelectorAll('[data-update-game]')){button.disabled=updating||resetting||saving;if(updating)button.textContent='Updating...';}
 if(resetting||updating)for(const id of ['pause','save','questions','again','retry','reset-game','leave','attack','jump','power-attack','shield'])$(id).disabled=true;
 else $('leave').disabled=false;
 if(host&&s?.ready)$('connection-message').hidden=true;
 if(!host){$('connection-message').hidden=online&&s?.ready;$('connection-message').textContent=online?'Dad is opening the original game…':'Waiting for Dad. Keep his game open; reconnecting…';}
}
function frame(time){const dt=Math.min(.05,(time-previous)/1000||0);previous=time;if(session.engine?.ready){session.engine.step(dt);session.engine.draw();}if(time-lastBroadcast>100){lastBroadcast=time;broadcast();ui();}requestAnimationFrame(frame);}
setInterval(sendInput,100);setInterval(()=>save(),30000);requestAnimationFrame(frame);
if(query.get('test')==='1')window.__turtles=session;
if(roles[query.get('role')])choose(query.get('role'));
