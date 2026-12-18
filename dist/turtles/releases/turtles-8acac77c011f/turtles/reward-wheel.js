import {QuestionView} from '../question-view.js';
import {WHEEL_REWARDS,REWARD_ICONS,rewardName,SPIN_SECONDS} from './rampage-questions.js';
import {TURTLE_WEAPONS,drawWeaponIcon} from './turtle-weapons.js';
import {SPRITE_ASSETS} from './sprite-assets.js';
import {loadAnimalSprites,drawIllustratedAnimal} from './illustrated-animals.js';
export class RewardQuestionView extends QuestionView{
 constructor(answer,next){super(answer,next);this.wheel=document.createElement('div');this.wheel.className='reward-wheel';this.wheel.hidden=true;this.disc=document.createElement('div');this.disc.className='reward-disc';const n=WHEEL_REWARDS.length;this.disc.style.background=`conic-gradient(${WHEEL_REWARDS.map((_,i)=>`hsl(${i*360/n} 65% 37%) ${i*360/n}deg ${(i+1)*360/n}deg`).join(',')})`;for(const [i,id]of WHEEL_REWARDS.entries()){const icon=document.createElement('span');icon.textContent=REWARD_ICONS[i];icon.title=rewardName(id);icon.style.setProperty('--angle',`${(i+.5)*360/n}deg`);this.disc.append(icon);}this.prize=document.createElement('div');this.prize.className='reward-prize';this.prize.hidden=true;this.wheel.append(this.disc,this.prize);this.choices.before(this.wheel);}
 render(q){super.render(q);this.wheel.hidden=!q?.wheel;if(!q?.wheel)return;this.loadIcons();this.choices.hidden=true;document.getElementById('quiz-title').textContent=q.phase==='reveal'?'Your reward!':'Reward wheel';this.next.disabled||=q.phase==='spinning';const index=q.wheel.index;if(q.phase==='wheel'){this.disc.style.transition='none';this.disc.style.transform='rotate(0deg)';}else if(index!==this.index||this.phase==='wheel'){this.disc.style.transition=q.phase==='spinning'?`transform ${SPIN_SECONDS}s cubic-bezier(.12,.7,.12,1)`:'none';this.disc.style.transform=`rotate(${1800-(index+.5)*360/WHEEL_REWARDS.length}deg)`;}if(q.phase==='reveal'&&this.phase!=='reveal')this.showPrize(index);this.prize.hidden=q.phase!=='reveal';this.index=index;this.phase=q.phase;}
 showPrize(index){
  const icon=this.disc.children[index],sprite=icon.querySelector('canvas');
  if(!sprite){this.prize.textContent=icon.textContent;return;}
  const copy=sprite.cloneNode();copy.getContext('2d').drawImage(sprite,0,0);
  this.prize.replaceChildren(copy);
 }
 loadIcons(){
  if(this.iconsStarted)return;
  this.iconsStarted=true;
  loadAnimalSprites().then(()=>{
   for(const [i,id]of WHEEL_REWARDS.entries()){
    if(!SPRITE_ASSETS[id]&&!TURTLE_WEAPONS[id])continue;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=132;
    const c=canvas.getContext('2d');c.scale(3,3);
    if(TURTLE_WEAPONS[id])drawWeaponIcon(c,id);
    else{c.scale(.16,.16);drawIllustratedAnimal(c,id,{x:69,y:128,face:1},0,{kind:'idle'});}
    canvas.setAttribute('aria-label',rewardName(id));this.disc.children[i].replaceChildren(canvas);
   }
   if(this.phase==='reveal')this.showPrize(this.index);
  }).catch(()=>{this.iconsStarted=false;});
 }
}
