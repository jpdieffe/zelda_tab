import {DEFAULT_ANIMALS,animalFor} from './animals.js';
import {TEAM_REWARDS} from './team-rewards.js';
import {QuestionDeck} from '../learning.js?v=20261124-1';

// Host owns answers, revisions and rewards. Replayed network taps cannot advance a turn.
export class RampageQuestions {
 constructor(){this.deck=new QuestionDeck();this.sequence=0;this.round=null;}
 start(forms=DEFAULT_ANIMALS,reward='animal'){if(this.round)return false;this.round={id:++this.sequence,index:0,revision:0,phase:'ready',questions:['jj','michelle'].map(r=>this.deck.next(r)),earned:[],forms:{...forms},reward:Object.hasOwn(TEAM_REWARDS,reward)?reward:'animal'};return true;}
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
  if(r.phase==='feedback'&&r.index===1){const earned=r.earned.slice();this.round=null;return earned;}
  if(r.phase==='feedback')r.index++;
  r.phase='question';return [];
 }
 snapshot(){
  const r=this.round;if(!r)return null;
  const q=r.questions[r.index],name=q.role==='jj'?'JJ':'Michelle',form=animalFor(r.forms[q.role]).name,ready=r.phase==='ready',last=r.index===1;
  const reward=TEAM_REWARDS[r.reward],animal=r.reward==='animal';
  const feedback=r.phase==='retry'?`Try again, ${name}! You can still earn ${animal?'your '+form:reward.name}.`:r.phase==='feedback'?(animal?`${name} earned 45 seconds as a ${form}!${last?' Both powers start when you tap Transform!':''}`:`Correct, ${name}! ${last?'Tap '+reward.ready+' to claim the team reward.':'One more answer for '+reward.name+'!'}`):reward.prompt+' Retries are welcome!';
  return {token:this.token(),phase:r.phase,role:ready?'both':q.role,name,kind:ready?'ready':q.kind,number:ready?0:r.index+1,total:2,
   prompt:ready?(animal?`JJ becomes a ${animalFor(r.forms.jj).name}. Michelle becomes a ${animalFor(r.forms.michelle).name}.`:reward.prompt):q.prompt,choices:ready?[]:q.choices,
   speech:ready?'Get ready! JJ and Michelle, answer a question each. '+reward.prompt:r.phase==='feedback'?feedback:r.phase==='retry'?`${feedback} ${q.speech}`:q.speech,
   feedback,answer:r.phase==='feedback'?q.answer:null,correct:r.phase==='feedback',giant:false,
   reward:r.reward,next:ready?'We are ready!':r.phase==='retry'?'Try again':last?reward.ready:"Michelle's turn"};
 }
}
