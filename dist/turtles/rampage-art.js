// Pixel-sized, limited-palette arcade sprites. Origin is the ground between the feet.
// Integer silhouettes, dark outlines and three-tone shading match the SNES scene.
export function drawRampage(c,role,p,time,firing=false){
 c.save();c.translate(Math.round(p.x)*2,Math.round(p.y+p.z)*2);c.scale(p.face<0?-2:2,2);
 const step=Math.sin(time*11)>0?2:-2,bob=Math.abs(Math.sin(time*5))>0.65?-1:0;
 c.translate(0,bob);
 const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const ink='#182438';
 if(role==='michelle'){
  // Flowing tail, rear legs, barrel, rising neck and long horse muzzle.
  poly(ink,[[-27,-43],[-43,-45],[-55,-30],[-53,-12],[-45,-18],[-39,-35],[-26,-32]]);
  poly('#8655bd',[[-30,-40],[-42,-41],[-51,-29],[-50,-19],[-45,-26],[-39,-36]]);
  poly('#f48ad5',[[-39,-40],[-46,-30],[-45,-24],[-40,-34],[-30,-36]]);
  box(ink,-25,-24,13,25+step);box('#b8a8d5',-22,-24,7,19+step);box(ink,15,-24,12,25-step);box('#b8a8d5',18,-24,6,19-step);
  poly(ink,[[-35,-41],[-28,-52],[2,-51],[13,-58],[18,-75],[14,-85],[24,-81],[30,-83],[32,-91],[37,-81],[45,-76],[48,-65],[56,-61],[57,-51],[50,-46],[35,-48],[30,-33],[20,-21],[-22,-20],[-34,-27]]);
  poly('#eee5ff',[[-31,-39],[-25,-48],[4,-47],[17,-55],[22,-73],[21,-79],[29,-76],[34,-80],[41,-74],[43,-61],[52,-58],[53,-53],[48,-50],[32,-53],[26,-35],[17,-25],[-23,-24],[-30,-29]]);
  poly('#b8a8d5',[[-30,-32],[-13,-30],[8,-34],[24,-49],[30,-61],[30,-49],[24,-34],[16,-25],[-23,-24],[-30,-28]]);
  poly('#ffffff',[[-25,-43],[-4,-44],[7,-41],[-14,-37],[-27,-37]]);
  poly(ink,[[37,-78],[43,-100],[46,-77]]);poly('#f5cc69',[[40,-79],[43,-94],[43,-78]]);box('#fff5b5',42,-90,1,9);
  poly(ink,[[20,-76],[13,-69],[11,-58],[2,-48],[11,-44],[21,-52],[28,-70]]);
  poly('#8655bd',[[21,-73],[17,-65],[16,-55],[7,-48],[12,-48],[23,-57],[25,-68]]);
  poly('#f48ad5',[[23,-73],[20,-63],[20,-55],[15,-50],[22,-53],[28,-69]]);
  box(ink,36,-69,5,6);box('#80eff9',37,-69,3,3);box('#ffffff',37,-69,1,1);box(ink,50,-56,3,2);
  box(ink,-14,-26,12,27-step);box('#eee5ff',-11,-25,6,20-step);box('#fff',-11,-24,2,16-step);box('#675789',-14,-5-step,12,6);
  box(ink,25,-31,11,30+step);box('#eee5ff',28,-29,5,22+step);box('#fff',28,-29,2,17+step);box('#675789',25,-5+step,12,6);
  box('#f5cc69',25,-53,7,4);box('#80eff9',27,-53,3,3);
 }else{
  poly(ink,[[-18,-40],[-35,-32],[-52,-34],[-65,-44],[-59,-27],[-43,-17],[-20,-18],[1,-27]]);
  poly('#47894c',[[-19,-36],[-36,-28],[-51,-30],[-58,-35],[-54,-27],[-42,-21],[-22,-22]]);
  box(ink,-2,-27,16,27-step);box('#326649',1,-25,10,20-step);box(ink,-4,-6-step,23,7);
  poly(ink,[[-27,-37],[-20,-54],[-6,-63],[8,-68],[10,-83],[18,-91],[43,-91],[53,-84],[56,-65],[51,-57],[32,-56],[27,-45],[20,-26],[2,-18],[-18,-22]]);
  poly('#60a856',[[-23,-37],[-16,-51],[-3,-59],[13,-65],[14,-81],[20,-87],[41,-87],[49,-81],[51,-68],[46,-62],[29,-61],[23,-45],[16,-29],[1,-22],[-16,-26]]);
  poly('#326649',[[-20,-35],[-13,-44],[-7,-48],[-8,-31],[3,-27],[17,-33],[15,-27],[0,-21],[-17,-25]]);
  poly('#c9d476',[[19,-62],[28,-59],[23,-43],[15,-29],[3,-25],[-4,-31],[8,-35],[15,-46]]);
  poly('#8ac565',[[18,-80],[22,-84],[40,-84],[47,-79],[47,-75],[27,-76]]);
  box(ink,25,-78,7,6);box('#f7cc58',26,-78,4,4);box(ink,28,-78,2,3);box('#fff7d6',26,-78,1,1);box(ink,47,-74,3,2);
  box(ink,31,-66,21,firing?8:3);box('#ed8576',33,-62,16,firing?4:1);
  for(let i=0;i<4;i++)poly('#fff2cc',[[33+i*4,-66],[35+i*4,-66],[34+i*4,-62]]);
  poly(ink,[[14,-49],[23,-48],[28,-39],[22,-36],[18,-41],[11,-40]]);poly('#60a856',[[15,-46],[21,-45],[24,-40],[21,-40],[18,-43],[13,-43]]);
  poly(ink,[[-16,-30],[-3,-30],[2,-21],[-4,-8+step],[8,-6+step],[10,1+step],[-16,1+step],[-19,-7+step],[-14,-18]]);
  poly('#60a856',[[-13,-27],[-5,-27],[-2,-21],[-8,-7+step],[-13,-5+step],[-15,-8+step],[-10,-19]]);
  box('#c9d476',-12,-4+step,17,3);for(let i=0;i<3;i++)box('#fff2cc',-10+i*6,-3+step,3,3);
  for(const [x,y]of [[-15,-43],[-6,-51],[4,-57],[-32,-27]])box('#326649',x,y,4,3);
 }
 c.restore();
}

export function drawLockOn(c,f,time){
 const {from,to,role}=f;c.save();c.scale(2,2);c.lineCap='square';
 c.strokeStyle=role==='jj'?'#d84a32':'#854fc7';c.lineWidth=role==='jj'?12:8;
 c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();
 c.strokeStyle=role==='jj'?'#ffad3c':'#ec89eb';c.lineWidth=role==='jj'?8:5;c.stroke();c.strokeStyle='#fff4bd';c.lineWidth=2;c.stroke();
 if(role==='jj'){for(let i=1;i<8;i++){const t=i/8,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;c.fillStyle=i%2?'#ffdf72':'#ff713c';c.fillRect(Math.round(x)-3,Math.round(y+Math.sin(time*40+i)*5)-3,6,6);}}
 c.strokeStyle=role==='jj'?'#ffb951':'#bdfaff';c.lineWidth=1;c.strokeRect(Math.round(to.x)-8,Math.round(to.y)-9,16,18);c.restore();
}
