import {ANIMALS} from './animals.js';
export function drawExtraAnimal(c,id,time,attacking){
 const animal=ANIMALS[id];if(!animal)return;
 const [body,accent,light]=animal.palette,ink='#19243d',step=Math.sin(time*10)*3;
 const poly=(points,color=body)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.fillStyle=color;c.fill();};
 const oval=(x,y,rx,ry,color=body)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.lineWidth=3;c.strokeStyle=ink;c.stroke();c.fillStyle=color;c.fill();};
 const eye=(x,y)=>{c.fillStyle='#fff9de';c.fillRect(x,y,7,6);c.fillStyle=ink;c.fillRect(x+4,y+1,3,5);};
 const leg=(x,offset=0)=>poly([[x,-26],[x+12,-26],[x+10,-5+offset],[x+17,-2+offset],[x+17,3+offset],[x-3,3+offset]]);
 if(['triceratops','stegosaurus','ankylosaurus','brachiosaurus'].includes(id)){
  poly([[-28,-39],[-65,-29],[-70,-39],[-48,-51],[-17,-48]],accent);
  leg(-25,step);leg(17,-step);oval(-4,-38,37,23);oval(-8,-31,24,10,light);
  if(id==='brachiosaurus'){
   poly([[14,-37],[20,-99],[30,-116],[48,-117],[55,-106],[46,-97],[34,-96],[32,-34]]);
   oval(39,-107,16,10);eye(41,-112);for(let i=0;i<5;i++)oval(22,-85+i*11,3,4,accent);
  }else{
   oval(34,-43,22,18);eye(39,-49);
   if(id==='triceratops'){
    poly([[16,-31],[3,-54],[10,-77],[26,-83],[39,-65],[36,-36]],accent);oval(37,-45,20,16);eye(37,-50);
    poly([[35,-55],[47,-85],[45,-53]],'#fff2cf');poly([[48,-45],[68,-55],[57,-38]],'#fff2cf');poly([[23,-57],[31,-77],[32,-53]],'#fff2cf');
   }else if(id==='stegosaurus'){
    for(let i=0;i<6;i++){const x=-39+i*12;poly([[x,-51],[x+2,-78+(i%2)*7],[x+14,-63],[x+11,-48]],i%2?accent:light);}
   }else{
    for(let i=0;i<5;i++){const x=-33+i*12;poly([[x,-49],[x+5,-67],[x+12,-50]],accent);}
    for(let i=0;i<4;i++)oval(-23+i*13,-43,6,7,light);oval(-66,-31,15,13,accent);
   }
  }
 }else if(id==='raptor'){
  poly([[-12,-37],[-47,-24],[-74,-42],[-49,-37],[-17,-59]],accent);leg(-5,step);leg(14,-step);
  poly([[-20,-28],[-16,-56],[7,-65],[18,-83],[42,-87],[59,-70],[52,-61],[26,-65],[19,-30]]);
  poly([[9,-62],[22,-71],[32,-61],[19,-34],[0,-27]],light);eye(38,-77);
  for(let i=0;i<5;i++)poly([[-17+i*7,-55-i*3],[-22+i*7,-71-i*3],[-9+i*7,-57-i*3]],accent);
  poly([[17,-52],[36,-43],[45+(attacking?12:0),-33],[26,-37]],accent);
  for(let i=0;i<3;i++)poly([[33+i*5,-35],[39+i*5,-34],[41+i*5,-22]],'#fff6dc');
 }else if(id==='pterodactyl'){
  const flap=Math.sin(time*7)*13;
  for(const side of [-1,1])poly([[0,-40],[side*29,-92+flap],[side*76,-55+flap],[side*50,-51],[side*33,-26],[side*15,-38]],side<0?body:accent);
  oval(0,-42,13,25);poly([[1,-60],[12,-87],[32,-83],[56,-66],[27,-64],[15,-54]]);eye(21,-78);
  poly([[10,-79],[-5,-111],[25,-82]],light);poly([[27,-69],[62,-64],[26,-60]],light);leg(-9,step);leg(6,-step);
 }else if(id==='mammoth'){
  leg(-27,step);leg(14,-step);oval(-9,-44,39,31);oval(28,-55,25,28);oval(16,-57,15,19,accent);
  poly([[43,-54],[55,-43],[55,-15],[67,-15],[66,-4],[45,-6],[37,-36]]);
  poly([[36,-38],[45,-22],[59,-30],[48,-15],[33,-20],[26,-38]],'#fff4d8');eye(35,-62);
  for(let i=0;i<7;i++)poly([[-43+i*11,-30],[-36+i*11,-18],[-31+i*11,-33]],i%2?accent:body);
 }else if(['sabertooth','wolf','bear'].includes(id)){
  const bear=id==='bear';leg(-25,step);leg(15,-step);oval(-5,-38,33,24);oval(28,-55,bear?24:21,bear?24:19);
  if(bear){oval(13,-75,9,9,accent);oval(39,-76,9,9,accent);oval(36,-47,14,11,light);}
  else{
   poly([[9,-66],[12,-88],[27,-70]],accent);poly([[31,-69],[42,-88],[45,-61]],accent);
   poly([[34,-55],[59,-49],[51,-39],[28,-40]],light);
   poly([[-30,-38],[-60,-54],[-66,-31],[-50,-20],[-27,-25]],accent);
  }
  eye(31,-64);c.fillStyle=ink;c.fillRect(bear?43:53,-49,6,4);
  if(id==='sabertooth'){poly([[41,-40],[49,-41],[44,-19]],'#fff9dc');poly([[32,-41],[39,-41],[34,-22]],'#fff9dc');for(let i=0;i<4;i++)poly([[-28+i*12,-56],[-20+i*12,-52],[-25+i*12,-34]],accent);}
  if(id==='wolf')poly([[18,-33],[26,-35],[21,-25],[28,-24],[16,-17],[19,-26],[13,-28]],light);
  if(bear){oval(-25,-32,13,24,accent);oval(24,-29,13,24,accent);for(let i=0;i<3;i++)poly([[26+i*5,-10],[30+i*5,-10],[31+i*5,-1]],'#fff9df');}
 }else if(id==='cobra'){
  oval(-11,-9,42,12,accent);oval(4,-13,29,12);poly([[-16,-17],[-24,-52],[-18,-83],[0,-99],[25,-87],[34,-60],[15,-39],[12,-13]]);
  poly([[-10,-26],[-10,-73],[3,-87],[17,-72],[11,-30]],light);oval(8,-83,21,14);eye(15,-89);
  for(let i=0;i<5;i++){c.fillStyle=accent;c.fillRect(-9,-32-i*9,21,3);}
  poly([[26,-81],[43,-79],[50,-84],[46,-77],[50,-72],[42,-76],[26,-76]],'#ff6b9f');
 }else if(id==='octopus'){
  for(let i=0;i<8;i++){
   const x=-32+i*9,end=-58+i*17,y=-3+Math.sin(time*6+i)*7;
   poly([[x,-28],[x+9,-28],[end+9,y-9],[end+16,y-13],[end+20,y-8],[end+9,y+2],[end,y-2]],i%2?accent:body);
   for(let j=0;j<3;j++)oval(x+(end-x)*j/3,-20+j*7,2,2,light);
  }
  oval(0,-51,34,34);oval(6,-56,24,23,body);eye(-12,-54);eye(12,-54);oval(5,-39,5,7,accent);
  for(let i=0;i<5;i++)oval(-20+i*10,-70+(i%2)*6,3,4,light);
 }
 // Bright, animated accents keep each giant readable against the original stage.
 for(let i=0;i<5;i++){const x=-50+i*25,y=-82+Math.sin(time*4+i)*12;c.fillStyle=animal.palette[i%3];c.fillRect(x-2,y,5,2);c.fillRect(x,y-2,2,6);}
}
