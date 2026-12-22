import {TURTLE_WEAPONS} from './turtle-weapons.js';
import {ANIMALS,HOUSEHOLD} from './animals.js';
import {QuestionDeck} from '../learning.js?v=20261124-1';
export const WHEEL_REWARDS=[...Object.keys(ANIMALS),...Object.keys(TURTLE_WEAPONS),'heal','ambush'];
export const REWARD_ICONS=['🐢','🦖','🦄','🐉','🐅','🔥','🦍','🦕','🔺','💎','🌿','🦖','🦅','🦣','🐯','🐺','🐻','🐍','🐙','🐾','🐊','🦂','🦘','🦉','🦖','🦕','🦕','🦖','🦖',...Object.values(HOUSEHOLD).map(h=>h.icon),...Object.values(TURTLE_WEAPONS).map(w=>w.icon),'❤️','💀'];
export const rewardName=id=>TURTLE_WEAPONS[id]?.name||ANIMALS[id]?.name||({heal:'Full team health',ambush:'30-second enemy ambush'})[id];
export const SPIN_SECONDS=3.4;
export const MAX_SPINS=5;
// Only the host chooses rewards, after correct answers and an explicit spin.
export class RampageQuestions {
 constructor(random=Math.random){this.deck=new QuestionDeck();this.sequence=0;this.round=null;this.random=random;}
 start(_forms,_reward,players=['jj','michelle']){const roles=['jj','michelle'].filter(role=>players.includes(role));if(this.round||!roles.length)return false;this.round={id:++this.sequence,index:0,revision:0,phase:'ready',questions:roles.map(r=>this.deck.next(r)),earned:[],rewards:{},spinIndex:0,spins:0};return true;}
 token(){const r=this.round;return r?`${r.id}:${r.index}:${r.revision}`:null;}
 answer(token,index){const r=this.round,q=r?.questions[r.index];if(!r||r.phase!=='question'||token!==this.token()||!Number.isInteger(index)||index<0||index>=q.choices.length)return false;if(q.choices[index]===q.answer){r.earned.push(q.role);r.phase='feedback';}else r.phase='retry';r.revision++;return true;}
 #spin(exclude){
  const r=this.round;
  const choices=exclude?WHEEL_REWARDS.filter(id=>id!==exclude):WHEEL_REWARDS;
  r.result=choices[Math.min(choices.length-1,Math.floor(this.random()*choices.length))];
  r.spins++;r.spinLeft=SPIN_SECONDS;r.phase='spinning';r.revision++;
 }
 respin(token){
  const r=this.round;
  if(r?.phase!=='reveal'||token!==this.token()||r.spins>=MAX_SPINS)return false;
  this.#spin(r.result);
  return true;
 }
 advance(token){
  const r=this.round;if(!r||token!==this.token()||!['ready','retry','feedback','wheel','reveal'].includes(r.phase))return null;
  if(r.phase==='wheel'){this.#spin();return [];}
  r.revision++;
  if(r.phase==='reveal'){
   // Only a kept prize can trigger a transformation, healing or an encounter.
   r.rewards[r.earned[r.spinIndex]]=r.result;
   if(++r.spinIndex===r.earned.length){const earned=r.earned.slice();this.round=null;return earned;}
   r.spins=0;r.phase='wheel';return [];
  }
  if(r.phase==='feedback'&&r.index===r.questions.length-1){r.phase='wheel';return [];}
  if(r.phase==='feedback')r.index++;
  const q=r.questions[r.index];
  if(q.role==='jj'&&q.kind==='number'){
   // The deck shuffles new questions. If the correct button would repeat
   // (including retries), move every number before broadcasting the prompt.
   const {choices,answer}=q;
   if(choices[this.lastNumberSlot]===answer){
    const shift=1+Math.floor(this.deck.random()*(choices.length-1));
    q.choices=choices.slice(shift).concat(choices.slice(0,shift));
   }
   this.lastNumberSlot=q.choices.indexOf(answer);
  }
  r.phase='question';return [];
 }
 step(dt){const r=this.round;if(r?.phase!=='spinning')return;if((r.spinLeft-=dt)<=0){r.phase='reveal';r.revision++;}}
 snapshot(){
  const r=this.round;if(!r)return null;const wheel=['wheel','spinning','reveal'].includes(r.phase),q=r.questions[r.index],role=wheel?r.earned[r.spinIndex]:q.role,name=role==='jj'?'JJ':'Michelle',names=r.questions.map(q=>q.role==='jj'?'JJ':'Michelle'),teamNames=names.join(' and '),solo=names.length===1,ready=r.phase==='ready',last=r.index===r.questions.length-1;
  const feedback=r.phase==='retry'?`Try again, ${name}! You can still earn a spin.`:r.phase==='feedback'?`Correct, ${name}! ${last?'Time to spin the reward wheel!':'One more question before the reward wheel!'}`:r.phase==='reveal'?`${name} won ${rewardName(r.result)}!`:'';
  const prompt=ready?'Answer the questions, then spin for a surprise reward.':wheel?(r.phase==='reveal'?rewardName(r.result):`${name}, spin the reward wheel!`):q.prompt;
  return {token:this.token(),phase:r.phase,role:ready&&!solo?'both':role,name,teamNames,kind:wheel?'wheel':ready?'ready':q.kind,number:wheel?r.spinIndex+1:ready?0:r.index+1,total:r.questions.length,prompt,choices:wheel||ready?[]:q.choices,speech:ready?`Get ready! ${teamNames}, answer ${solo?'one question':'a question each'}, then spin the reward wheel.`:wheel?(r.phase==='reveal'?feedback:r.phase==='spinning'?'The wheel is spinning!':`${name}, spin the reward wheel!`):r.phase==='retry'?`${feedback} ${q.speech}`:r.phase==='feedback'?feedback:q.speech,feedback,answer:r.phase==='feedback'?q.answer:null,correct:r.phase==='feedback',giant:false,next:ready?(solo?'I am ready!':'We are ready!'):r.phase==='retry'?'Try again':r.phase==='wheel'?'SPIN!':r.phase==='spinning'?'Spinning…':r.phase==='reveal'?'Keep it!':last?'Reward wheel':`${names[r.index+1]}'s turn`,wheel:wheel?{spins:r.spins,limit:MAX_SPINS,index:r.phase==='wheel'?null:WHEEL_REWARDS.indexOf(r.result)}:null};
 }
}
