import {DEFAULT_ANIMALS,animalFor} from './animals.js';
import {TEAM_REWARDS} from './team-rewards.js';
import {QuestionDeck} from '../learning.js?v=20261124-1';

// Host owns answers, revisions and rewards. Replayed network taps cannot advance a turn.
export class RampageQuestions {
 constructor(){this.deck=new QuestionDeck();this.sequence=0;this.round=null;}
 start(forms=DEFAULT_ANIMALS,reward='animal',players=['jj','michelle']){const roles=['jj','michelle'].filter(role=>players.includes(role));if(this.round||!roles.length)return false;this.round={id:++this.sequence,index:0,revision:0,phase:'ready',questions:roles.map(r=>this.deck.next(r)),earned:[],forms:{...forms},reward:Object.hasOwn(TEAM_REWARDS,reward)?reward:'animal'};return true;}
 token(){const r=this.round;return r?`${r.id}:${r.index}:${r.revision}`:null;}
 answer(token,index){
  const r=this.round,q=r?.questions[r.index];
  if(!r||r.phase!=='question'||token!==this.token()||!Number.isInteger(index)||index<0||index>=q.choices.length)return false;
  if(q.choices[index]===q.answer){r.earned.push(q.role);r.phase='feedback';}else r.phase='retry';
  r.revision++;return true;
 }
 advance(token){
  const r=this.round;if(!r||token!==this.token()||!['ready','retry','feedback'].includes(r.phase))return null;
  r.revision++;
  if(r.phase==='feedback'&&r.index===r.questions.length-1){const earned=r.earned.slice();this.round=null;return earned;}
  if(r.phase==='feedback')r.index++;
  r.phase='question';return [];
 }
 snapshot(){
  const r=this.round;if(!r)return null;
  const q=r.questions[r.index],name=q.role==='jj'?'JJ':'Michelle',form=animalFor(r.forms[q.role]).name,ready=r.phase==='ready',last=r.index===r.questions.length-1;
  const names=r.questions.map(q=>q.role==='jj'?'JJ':'Michelle'),teamNames=names.join(' and '),solo=names.length===1;
  const reward=TEAM_REWARDS[r.reward],animal=r.reward==='animal';
  const prompt=solo?reward.prompt.replace('both questions','one question').replace('Dad, JJ and Michelle’s','the team’s'):reward.prompt;
  const feedback=r.phase==='retry'?`Try again, ${name}! You can still earn ${animal?'your '+form:reward.name}.`:r.phase==='feedback'?(animal?`${name} earned 45 seconds as a ${form}!${last?(solo?' Your power starts':' Both powers start')+' when you tap Transform!':''}`:`Correct, ${name}! ${last?'Tap '+reward.ready+' to claim the team reward.':'One more answer for '+reward.name+'!'}`):prompt+' Retries are welcome!';
  return {token:this.token(),phase:r.phase,role:ready&&!solo?'both':q.role,name,teamNames,kind:ready?'ready':q.kind,number:ready?0:r.index+1,total:r.questions.length,
   prompt:ready?(animal?r.questions.map((q,i)=>`${names[i]} becomes a ${animalFor(r.forms[q.role]).name}.`).join(' '):prompt):q.prompt,choices:ready?[]:q.choices,
   speech:ready?`Get ready! ${teamNames}, answer ${solo?'one question':'a question each'}. `+prompt:r.phase==='feedback'?feedback:r.phase==='retry'?`${feedback} ${q.speech}`:q.speech,
   feedback,answer:r.phase==='feedback'?q.answer:null,correct:r.phase==='feedback',giant:false,
   reward:r.reward,next:ready?(solo?'I am ready!':'We are ready!'):r.phase==='retry'?'Try again':last?reward.ready:`${names[r.index+1]}'s turn`};
 }
}
