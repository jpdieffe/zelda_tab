// Hand-drawn arcade silhouettes. Art lives in the module graph so every device
// receives the matching sprites and animation code with its release.
import {drawExtraAnimal} from './extra-animal-art.js';
export function drawAnimal(c,id,time,firing,attacking){
 if(!['dragon','tiger','phoenix','gorilla'].includes(id)){drawExtraAnimal(c,id,time,attacking);return;}
 const ink='#152338',step=Math.round(Math.sin(time*10)*3),flap=Math.round(Math.sin(time*7)*12);
 const poly=(color,pts,outline=true)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(outline){c.strokeStyle=ink;c.lineWidth=4;c.lineJoin='round';c.stroke();}c.fillStyle=color;c.fill();};
 const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const eye=(x,y,color)=>{box(ink,x-1,y-1,8,7);box(color,x,y,5,4);box('#fff',x,y,2,2);box(ink,x+3,y+1,2,3);};
 const claws=(x,y)=>{for(let i=0;i<3;i++)poly('#fff1c7',[[x+i*5,y],[x+i*5+4,y],[x+i*5+3,y+5]],false);};
 if(id==='dragon'){
  poly('#2e725e',[[-20,-29],[-45,-21],[-68,-38],[-56,-14],[-31,-9],[-7,-20]]);
  poly('#469e83',[[-11,-55],[-38,-93+flap],[-61,-74+flap],[-49,-72],[-43,-51],[-27,-52],[-19,-33]]);
  poly('#a8ebbb',[[-15,-55],[-37,-86+flap],[-50,-76+flap],[-40,-58],[-28,-60]],false);
  poly('#254f62',[[1,-53],[17,-98-flap/2],[38,-88],[26,-72],[24,-49],[9,-34]]);
  poly('#55bfa0',[[6,-54],[18,-90-flap/2],[29,-86],[20,-70],[20,-53]],false);
  poly('#55b896',[[-28,-31],[-19,-52],[4,-62],[15,-79],[39,-83],[49,-73],[56,-64],[49,-58],[31,-60],[24,-39],[10,-20],[-12,-17]]);
  poly('#cce49f',[[21,-62],[30,-60],[20,-38],[9,-24],[-5,-23],[-3,-36],[10,-43]],false);
  for(let i=0;i<4;i++)box('#89b57f',4+i*4,-32-i*6,12,2);
  poly('#fff0ba',[[17,-78],[16,-96],[28,-82]]);poly('#fff0ba',[[34,-82],[40,-98],[42,-78]]);
  for(let i=0;i<4;i++)poly('#98dfb1',[[-25+i*8,-40-i*5],[-25+i*8,-52-i*5],[-17+i*8,-44-i*5]]);
  eye(34,-75,'#ffe76a');box(ink,49,-68,3,2);
  poly(ink,[[34,-64],[55,-64],[50,-(firing?53:60)],[36,-59]],false);claws(37,-63);
  poly('#387d6e',[[-18,-25],[-4,-25],[-8,-8-step],[4,-4-step],[3,1-step],[-21,1-step]]);claws(-13,-2-step);
  poly('#68c49c',[[8,-28],[22,-32],[19,-11+step],[30,-6+step],[29,1+step],[9,1+step]]);claws(15,-2+step);
  const reach=attacking?18:0;poly('#63bc95',[[17,-47],[28+reach,-42],[32+reach,-29],[22+reach,-29],[19,-37],[11,-36]]);claws(23+reach,-29);
  box('#b0efbd',18,-42,6,3);
 }else if(id==='tiger'){
  poly('#e19138',[[-32,-30],[-56,-30],[-63,-42],[-56,-47],[-53,-37],[-32,-38]]);
  for(const x of [-57,-48,-39])box(ink,x,-37,4,6);
  for(const [x,phase]of [[-28,step],[15,-step]]){poly('#b76b32',[[x,-27],[x+10,-26],[x+8,-6+phase],[x+14,-2+phase],[x+13,2+phase],[x-3,2+phase]]);}
  poly('#f6b44c',[[-39,-39],[-28,-51],[8,-49],[22,-58],[36,-56],[45,-47],[47,-36],[39,-29],[22,-29],[12,-22],[-25,-23],[-36,-28]]);
  poly('#ffe4a1',[[-32,-31],[1,-32],[18,-38],[20,-30],[11,-25],[-25,-26]],false);
  poly('#ffca69',[[20,-54],[19,-64],[27,-63],[30,-56]]);poly('#ffca69',[[36,-53],[40,-62],[46,-59],[44,-48]]);
  box('#795a7c',22,-61,4,4);box('#795a7c',40,-58,3,5);
  for(const [x,y]of [[-27,-47],[-12,-47],[2,-45],[20,-50]])poly(ink,[[x,y],[x+6,y+1],[x+2,y+16],[x-2,y+9]],false);
  poly('#fff2cd',[[30,-39],[44,-41],[48,-35],[41,-29],[28,-32]],false);eye(32,-48,'#8bffff');box(ink,44,-38,5,4);
  for(let i=0;i<3;i++)box(ink,35+i*3,-31,2,2);
  const reach=attacking?19:0;
  poly('#f6b44c',[[-20,-29],[-8,-28],[-12,-9-step],[-3,-4-step],[-4,2-step],[-23,2-step]]);claws(-16,-2-step);
  poly('#ffc263',[[19,-31],[29,-29],[26+reach,-12+step],[36+reach,-6+step],[35+reach,1+step],[18+reach,1+step],[17,-16]]);claws(24+reach,-3+step);
  box(ink,-20,-14-step,9,4);box(ink,21+reach,-14+step,8,4);
  // Lightning-shaped forehead crest distinguishes the thunder tiger.
  poly('#a9ffff',[[28,-57],[34,-57],[31,-52],[36,-52],[28,-44],[30,-51],[26,-51]],false);
 }else if(id==='phoenix'){
  for(let i=0;i<4;i++)poly(i%2?'#ffba4f':'#ed6251',[[-11+i*6,-29],[-35+i*12,3+Math.sin(time*8+i)*6],[-8+i*8,-5],[6+i*4,-36]]);
  for(const side of [-1,1]){
   poly('#c74653',[[0,-53],[side*25,-78+flap],[side*60,-82+flap],[side*52,-59],[side*42,-60],[side*36,-40],[side*22,-44],[side*13,-31]]);
   poly('#ff934b',[[side*6,-53],[side*28,-71+flap],[side*54,-76+flap],[side*39,-60],[side*31,-50],[side*20,-48]],false);
   for(let i=0;i<3;i++)poly('#ffcf69',[[side*(20+i*10),-65+flap],[side*(28+i*10),-69+flap],[side*(21+i*9),-49+i*2]],false);
  }
  poly('#f77948',[[-16,-44],[-8,-66],[4,-76],[22,-77],[30,-67],[25,-52],[16,-30],[3,-20],[-9,-27]]);
  poly('#ffe291',[[-5,-53],[10,-59],[19,-51],[10,-31],[2,-26],[-5,-35]],false);
  poly('#ffcc64',[[4,-74],[-3,-95],[11,-85],[17,-94],[21,-78]]);
  poly('#f5dc86',[[25,-68],[41,-62],[26,-58]]);eye(17,-70,'#caffff');
  for(const x of [-5,12]){poly('#e9af4a',[[x,-27],[x+5,-27],[x+4,-13],[x+12,-10],[x+10,-6],[x-3,-10]]);claws(x+2,-10);}
  if(firing)poly('#fff2b1',[[28,-63],[39,-70],[49,-64],[39,-57]],false);
 }else if(id==='gorilla'){
  poly('#415774',[[-28,-26],[-14,-30],[-10,-9],[-2,-5],[-3,1],[-29,1]]);
  poly('#415774',[[7,-28],[24,-30],[27,-8],[35,-4],[35,1],[9,1]]);
  poly('#657d9a',[[-32,-41],[-29,-66],[-13,-81],[10,-84],[28,-71],[35,-49],[23,-23],[-18,-22]]);
  poly('#9cbbcb',[[-14,-62],[13,-64],[24,-46],[16,-31],[-10,-32],[-22,-46]],false);
  poly('#425c7b',[[-18,-72],[-12,-88],[7,-94],[24,-86],[27,-69],[16,-57],[-5,-58]]);
  poly('#b3bfc2',[[-9,-77],[17,-78],[23,-67],[15,-60],[-3,-61],[-12,-67]],false);
  eye(-7,-78,'#87e3ff');eye(10,-79,'#87e3ff');box(ink,1,-69,9,4);box(ink,0,-62,12,2);
  poly('#6988a4',[[-25,-67],[-39,-59],[-47,-31],[-41,-14],[-25,-14],[-21,-28],[-28,-36],[-19,-50]]);
  poly('#4c6584',[[24,-68],[38,-58],[46,-35],[42,-18],[25,-18],[21,-31],[29,-38],[18,-51]]);
  const punch=attacking?23:0;
  poly('#aec2cb',[[25,-30],[42,-31],[49+punch,-23],[48+punch,-10],[32+punch,-8],[23,-17]]);
  poly('#91a8b7',[[-44,-27],[-27,-27],[-22,-16],[-26,-8],[-44,-9],[-48,-17]]);
  for(let i=0;i<3;i++){box('#526c87',-43+i*5,-18,2,8);box('#526c87',33+punch+i*5,-19,2,8);}
  poly('#d5f6ff',[[-4,-53],[4,-57],[12,-53],[4,-44]],false);box('#617f98',-4,-37,18,3);
 }
}
