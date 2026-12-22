// Render original household fighters into the same 6 x 3 cells as the other forms.
// Run with --write to publish the sheets. A plain run only draws a contact sheet.
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {SPRITE_ASSETS} from '../dist/turtles/sprite-assets.js';
import {HOUSEHOLD} from '../dist/turtles/animals.js';

function render(ids){
 const W=256,H=342,X=107,Y=310,tau=2*Math.PI;
 const atlas=document.createElement('canvas');atlas.width=W*6;atlas.height=H*3;
 const c=atlas.getContext('2d',{willReadFrequently:true});
 const proof=document.createElement('canvas');proof.width=7*190;proof.height=3*210;
 const pc=proof.getContext('2d');pc.fillStyle='#344063';pc.fillRect(0,0,proof.width,proof.height);
 const ink='#161831',white='#fffcf0',ice='#ace2ff',navy='#313963';
 c.lineCap=c.lineJoin='round';
 function paint(fill,edge=ink,w=5){
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
 }
 function oval(x,y,rx,ry,color,edge,w,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);paint(color,edge,w);
 }
 function box(x,y,w,h,r,color,edge,size){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(color,edge,size);
 }
 function path(d,fill,edge=ink,w=5){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p);}
 }
 function line(d,color=ink,w=5){path(d,null,color,w);}
 function grad(y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
 }
 function at(x,y,a,draw,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(a);c.scale(sx,sy);draw();c.restore();}
 function shine(x,y,r){
  at(x,y,0,()=>path('M0 -12 Q1 -1 10 0 Q1 1 0 12 Q-1 1 -10 0 Q-1 -1 0 -12',white,null),r/10);
 }
 function eyes(x,y,scale,attack,duck=false){
  at(x,y,0,()=>{
   for(const s of [-1,1]){
    const xx=s*22;
    oval(xx+6*s,13,11,5,'#ff758a',null);
    if(attack<-.7){at(xx,0,0,()=>line('M-9 2 Q-1 -12 10 2',ink,7));continue;}
    oval(xx,-6,14,20,white,ink,3.5);
    oval(xx+4,-5,9,15,ink,null);
    oval(xx+6,-11,3.7,4.3,white,null);
    oval(xx+1,0,1.6,2,'#97e6ff',null);
    at(xx,-24,s*(-.09-.39*attack),()=>line('M-11 1 Q-4 -4 10 0',ink,5.5));
   }
   if(duck)return;
   if(attack>.4){
    path('M-14 12 Q0 16 17 9 Q17 33 4 34 Q-8 35 -14 12',ink,ink,3);
    path('M-6 27 Q2 19 11 25 Q5 37 -6 27','#ff6985',null);
    path('M-10 14 L13 12 L11 17 Q4 20 -8 18',white,null);
   }else{
    path('M-12 11 Q0 16 16 9 Q7 28 -6 19 Z',white,ink,3.7);
   }
  },scale);
 }
 const palettes={
  toaster:['#94fff0','#14cbbe','#168698','#e64942'],washer:['#eee2ff','#a99af7','#594ea6','#ff5685'],
  vacuum:['#ffafa0','#fa493b','#ac284b','#36cdea'],paper:['#ffffff','#d3f4ff','#81b6e3','#9655e9'],
  duck:['#fff88a','#ffd22c','#fe9229','#ff761d'],fan:['#edff82','#9eeb46','#42ab6b','#30c3cf'],
  clock:['#ffa3c6','#ff497d','#af234f','#ffb22b']
 };
 function shoe(x,y,ang,color){
  at(x,y,ang,()=>{
   path('M-21 -17 L-18 -29 Q-4 -35 7 -30 L11 -20 Q32 -18 33 -6 Q33 3 19 3 L-18 3 Q-27 2 -21 -17Z',grad(-31,37,white,color,color));
   path('M-21 -5 Q6 0 33 -7 L33 0 Q32 5 23 5 H-17 Q-23 5 -21 -5',white,ink,3.5);
   line('M-16 -25 L5 -25 M8 -15 L12 -20',white,3.5);
  });
 }
 function fist(x,y,ang,s,color,scale){
  at(x,y,ang,()=>{
   box(-30,-14,18,29,6,color,ink,4);
   path('M-19 -10 C-18 -25 -9 -26 -4 -23 Q5 -28 10 -21 Q20 -23 22 -13 Q32 -8 26 7 Q24 21 9 22 L-10 21 Q-25 18 -19 -10Z',grad(-23,43,'#fff',white,ice),ink,4.5);
   path('M-14 15 Q-22 1 -11 -3 Q-1 -6 4 3 Q8 10 0 12 L-4 10',white,ink,3.6);
   line('M9 -20 L7 -12 M21 -12 L17 -7',ink,2.7);
  },s*scale,scale);
 }
 function bread(y,angle,hot){
  at(-8,y,angle,()=>{
   path('M-36 23 L-36 -6 C-58 -16 -44 -45 -11 -45 Q3 -50 24 -45 C48 -44 56 -13 37 -5 L37 23Z','#d76a27');
   path('M-29 22 V-11 Q-52 -35 -10 -37 Q4 -42 26 -37 Q49 -29 29 -11 V22',grad(-38,58,white,'#ffc361','#ea832d'),null);
   box(-12,-32,28,18,5,'#fff272','#e49822',3);line('M-7 -27 H9',white,3);
   for(const x of [-24,20])oval(x,-18,2,3,'#e78c36',null);
   if(hot)for(let j=-1;j<2;j++)at(22*j,-55-Math.abs(j)*5,.4*j,()=>line('M0 0 Q-7 -8 1 -18','#ffde4b',6));
  });
 }
 function sock(x,y,a,color){
  at(x,y,a,()=>{
   path('M-12 -23 H13 L11 3 Q31 6 26 17 Q23 24 7 24 C-9 24 -14 20 -12 5 Z',color,ink,4);
   line('M-9 -15 H10 M-9 -8 H10',white,3);
   path('M17 5 Q11 11 16 22 Q34 17 21 7Z',white,null);
  });
 }
 function body(id,pose){
  const {kick,turn,wind,fire,jab,blink,beat}=pose;
  const [light,mid,dark,accent]=palettes[id],coat=grad(-68,130,light,mid,mid,dark);
  const mood=blink?-1:fire+jab+wind*.36;
  switch(id){
   case 'toaster':
    box(-79,-54,148,114,27,coat);
    box(-67,-49,116,14,7,navy,ink,4);
    bread(-41-6*beat+12*wind-41*fire,.05+.09*kick-.2*fire,fire>.6);
    box(-81,-34,160,98,23,grad(-35,104,light,mid,mid,dark));
    path('M-55 -31 Q-79 -29 -78 -2 V40 Q-77 64 -49 60 H-33 V-31Z','#11739180',null);
    line('M-51 -22 H47 Q58 -22 62 -15','#d2fff7',6);
    box(-62,-13,9,44,5,navy,ink,3);
    box(-89,1+17*wind-15*fire,35,13,6,accent,ink,4);
    for(let i=0;i<3;i++)oval(-57+i*10,46,3,3,i?'#11395d':'#ffb738',null);
    eyes(16,11,1,mood);shine(62,29,6);
    break;
   case 'washer':
    box(-68,-85,135,151,14,coat);
    box(-60,-76,119,28,7,white,ink,3.5);
    box(-49,-68,33,10,3,navy,null);line('M-40 -63 H-24',ice,3);
    for(let i=0;i<2;i++)oval(-3+i*13,-63,4,4,i?mid:accent,ink,2.5);
    oval(38,-62,10,10,dark,ink,3);line('M38 -61 L43 -66',white,3);
    oval(2,9,52,51,white);
    oval(2,9,44,43,grad(-33,88,'#d1fbff','#52d8ff','#3673d3'),ink,4);
    at(2,9,turn,()=>{for(let j=0;j<5;j++){c.rotate(tau/5);oval(0,-37,5,3,'#efffff',null);}});
    eyes(5,11,.86,mood);
    sock(-38,-90-5*beat-22*fire,-.56+.19*kick-.3*fire,accent);
    for(let i=0;i<3;i++)oval(30+14*i,-93-11*(i%2)-6*beat,6+i*2,6+i*2,'#cafaff',ink,3);
    break;
   case 'vacuum':
    at(-20,-52,-.28,()=>{
     box(-14,-59,26,113,9,ice);
     box(-21,-69,50,30,11,accent);box(-9,-59,23,7,3,navy,null);
     line('M-6 -32 L-6 2',white,5);
    });
    box(-67,-45,129,104,42,coat);
    box(-73,17,139,42,19,dark);
    box(-74,10,142,18,8,mid);line('M-52 -32 Q-42 -42 -11 -37',light,6);
    oval(-44,41,27,27,navy);oval(-44,41,17,17,ice,ink,3.5);
    at(-44,41,turn,()=>{line('M-10 0 H10 M0 -10 V10',navy,4);oval(0,0,5,5,accent,null);});
    eyes(6,-14,.79,mood);
    // The flexible hose lifts and the nozzle opens on the firing frame.
    at(9,40,-.06-.13*kick+.24*wind-.30*fire,()=>{
     const hose='M0 0 Q56 26 58 -19 Q61 -51 83 -48';
     line(hose,ink,28);line(hose,'#5a7191',19);
     c.setLineDash([3,6]);line(hose,navy,20);c.setLineDash([]);
     at(82,-48,.02+.26*fire,()=>{
      path('M-9 -10 L18 -21 L18 21 L-9 10Z',accent,ink,4);
      oval(19,0,9,22+6*fire,navy,ink,4);oval(20,0,4,14,fire>.6?white:ink,null);
     });
    });
    break;

   case 'paper':
    at(-39,8,.13*kick+.34*fire,()=>{
     path('M0 -6 Q-26 38 -49 9 Q-63 -3 -76 -3 L-74 43 C-40 43 -32 99 16 39Z',grad(-5,73,mid,white,dark));
     c.setLineDash([4,4]);line('M-43 17 L-41 58',dark,3);c.setLineDash([]);
    });
    path('M-61 -54 C-60 -12 -68 8 -62 45 C-57 76 57 76 62 45 L62 -54Z',grad(-48,119,white,mid,dark));
    path('M-38 -35 C-39 -8 -45 43 -36 59 C-21 66 12 63 19 61 Q8 25 17 -35Z','#ffffffa1',null);
    oval(.5,-54,61.5,25,white);oval(1,-54,31,14,mid,dark,3);oval(1,-54,21,10,'#bb7455',ink,4);
    line('M-13 -52 Q0 -60 14 -53','#814034',3);
    eyes(9,5,.94,mood);
    c.setLineDash([5,5]);line('M-58 27 Q-19 56 59 30','#729dcc',3);c.setLineDash([]);
    for(const x of [-38,-15,8,31])oval(x,52+5*Math.cos(x*.05),3,3,white,null);
    break;
   case 'duck':
    path('M-51 -20 Q-74 -5 -89 -33 Q-105 31 -46 58 Q24 86 64 42 Q81 18 46 -14Z',coat);
    at(12,-45-3*beat+9*wind-13*fire,.08*kick-.16*fire,()=>{
     path('M-41 -27 Q-73 -58 -16 -46 Q-27 -78 10 -56 Q25 -50 26 -33',mid);
     oval(3,0,62,54,grad(-52,113,light,mid,mid,dark));
     line('M-43 -21 Q-37 -36 -23 -37',white,6);
     eyes(17,-3,1,mood,true);
     at(28,19,-.1,()=>{
      path('M-29 0 Q-9 33 21 13 Q37 6 29 1Z','#fc6323',ink,4);
      if(fire>.3)oval(3,6,21,11,'#a63239',ink,3);
      path('M-28 -4 Q-14 -17 9 -9 Q17 -6 36 -7 C42 7 7 14 -27 4Z','#ff9522',ink,4);
      oval(6,-5,3,2,'#9e421c',null);
     },1+.18*fire,1);
    });
    at(-34,24,-.25+.4*kick-.75*fire,()=>{
     path('M23 3 C-13 38 -42 0 -40 -18 Q-23 -8 -2 -20 Q21 -24 24 -6','#ffe340',ink,4);
     line('M-26 -6 Q-20 4 -11 3',dark,4);
    });
    break;
   case 'fan':
    box(-15,-21,32,87,12,navy);
    box(-53,34,106,30,15,coat);
    for(const [j,col]of [accent,white,'#f95164'].entries())box(j*18-22,42,12,10,4,col,ink,2.8);
    at(0,-35,0,()=>{
     oval(0,0,75,75,grad(-75,150,light,mid,dark));
     oval(0,0,64,64,navy,ink,4);
     at(0,0,turn*.8+fire,()=>{
      for(let j=0;j<5;j++){
       c.rotate(tau/5);
       path('M-11 -20 C-18 -30 -4 -69 22 -56 Q46 -44 34 -18 Q25 -10 0 -18Z',grad(-60,47,'#deffff',accent,'#167fca'),ink,3);
       line('M7 -47 Q19 -54 28 -40',white,3);
      }
     });
     oval(0,0,46,46,null,'#dcfffe99',3);
     oval(0,0,35,35,grad(-35,70,white,'#ffe349','#ffb245'),ink,4);
     eyes(3,0,.75,mood);shine(-45,-50,9);
    });
    break;
   case 'clock':
    at(0,-86,.13*kick+.28*fire,()=>{
     oval(0,5,34,31,null,ink,11);oval(0,5,34,31,null,'#ffe77a',4);
     line('M0 8 V-19',ink,7);box(-12,-25,24,13,5,'#ffe77a',ink,4);
    });
    for(const s of [-1,1]){
     at(s*53,-77+3*kick*s-14*fire,s*(.56+.1*kick+.18*fire),()=>{
      line('M0 0 V34',ink,10);
      oval(0,-24,7,9,mid,ink,4);
      path('M-32 4 C-32 -40 32 -40 32 4Z',grad(-27,31,'#fff7a8',accent,'#ff803d'));
      box(-34,0,68,10,5,'#ffda47',ink,4);line('M-19 -10 L-13 -16',white,4);
     });
    }
    oval(0,-5,74,73,coat);oval(5,-7,61,61,'#fff3cf');
    for(let j=0;j<12;j++)at(5,-7,j*tau/12,()=>line('M0 -54 V-48',j%3?navy:dark,j%3?3:6));
    at(4,-26,-.4+kick*.52+fire,()=>line('M0 0 L-18 -16 M1 0 L30 -7',dark,5));
    eyes(10,1,.95,mood);shine(-48,-50,7);
    break;
  }
 }
 function fighter(id,i){
  const j=i%6,walk=i<6,special=i>=12,wave=Math.sin(j*tau/6),kick=walk?wave:[0,-.35,-.8,1,.62,.18][j];
  const fire=special?[0,0,0,1,.72,.22][j]:0,wind=walk?0:[0,.45,1,0,0,0][j];
  const jab=!walk&&!special?[0,0,0,1,.7,.2][j]:0;
  const pose={kick,fire,wind,jab,turn:i*.93,beat:wave*wave,blink:!walk&&j===2};
  const color=palettes[id][3],lift=walk?7*wave*wave:fire*12+jab*4-wind*9;
  for(const s of [-1,1]){
   const stride=walk?Math.cos(j*tau/6)*6:0;
   const x=s*(31+6*wind+8*jab+stride)+s*kick*15,y=-7-(walk?Math.max(0,-s*wave)*16:0);
   const leg='M'+s*24+' '+(-61-lift)+' L'+x+' '+(y-14);
   line(leg,ink,17);line(leg,navy,7);
   if(id==='duck')oval(x+4,y-5,29,11,color,ink,4,-.08);
   else shoe(x,y,-.15*s*kick,color);
  }
  at(10*jab-6*fire,-100-lift,kick*.095+fire*.06,()=>{
   function hand(s){
    const near=s<0,hit=near?0:jab;
    const x=s*(89+hit*36-wind*18+fire*10)+s*kick*4,y=16+(walk?s*Math.sin(j*tau/6+.4)*15:0)-hit*28-fire*48+wind*18;
    const arm='M'+s*53+' 12 Q'+s*91+' '+(43-hit*54-fire*36)+' '+x+' '+y;
    line(arm,ink,17);line(arm,navy,8);
    fist(x,y,s*(-.35+.24*hit-.63*fire),s,color,1+.23*hit);
   }
   if(id!=='vacuum'||jab)hand(1);
   body(id,pose);
   if(id!=='paper'||jab)hand(-1);
   if(fire>.5){
    for(let k=-1;k<=1;k++)at(75+k*23,-105+9*k*k,.4*k,()=>line('M0 0 V-17','#fff78b',6));
   }
  });
 }
 const result={};
 for(const [col,id]of ids.entries()){
  const frames=[];c.clearRect(0,0,atlas.width,atlas.height);
  for(let i=0;i<18;i++){
   const cellX=i%6*W,cellY=Math.floor(i/6)*H;
   at(cellX+X,cellY+Y,0,()=>fighter(id,i),.78);
   const pixels=c.getImageData(cellX,cellY,W,H).data;
   let left=W,top=H,right=0,bottom=0;
   for(let k=0;k<W*H;k++)if(pixels[k*4+3]){
    const x=k%W,y=Math.floor(k/W);
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(top,y);bottom=Math.max(bottom,y);
   }
   if(left<2||top<2||right>W-3||bottom>H-3)throw Error(id+' clipped at pose '+i+' '+[left,right,top,bottom]);
   frames.push({cellX,cellY,x:left+cellX-1,y:top+cellY-1,w:right-left+3,h:bottom-top+3});
   if([0,9,15].includes(i))pc.drawImage(atlas,cellX,cellY+62,256,280,col*190,Math.floor(i/6)*210,190,208);
  }
  result[id]={anchorX:X,anchorY:Y,maxWidth:Math.max(...frames.map(f=>f.w)),maxHeight:Math.max(...frames.map(f=>Y+f.cellY-f.y+4)),frames,data:atlas.toDataURL('image/webp',.94).split(',')[1]};
 }
 return {result,sheet:proof.toDataURL().split(',')[1]};
}
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 const {result,sheet}=await page.evaluate(render,Object.keys(HOUSEHOLD));
 await mkdir('test-results',{recursive:true});
 await writeFile('test-results/household-poses.png',Buffer.from(sheet,'base64'));
 if(process.argv.includes('--write')){
  for(const [id,{data,...metrics}]of Object.entries(result)){
   const bytes=Buffer.from(data,'base64');
   const hash=createHash('sha256').update(bytes).digest('hex').slice(0,12);
   const file='animals-illustrated/'+id+'-'+hash+'.webp';
   await writeFile('dist/turtles/assets/'+file,bytes);
   SPRITE_ASSETS[id]={file,...metrics};
   console.log(file,bytes.length,metrics.maxWidth,metrics.maxHeight);
  }
  const header='// Generated by scripts/pack-animal-sprites.mjs and scripts/draw-household-sprites.mjs. Rows: walk / melee / special.\n';
  await writeFile('dist/turtles/sprite-assets.js',header+'export const SPRITE_ASSETS='+JSON.stringify(SPRITE_ASSETS,null,1)+';\n');
 }
}finally{await browser.close();}
