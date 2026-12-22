// The menu and the world use the same small pixel drawings. All coordinates
// are relative to the monster's center in the 256 × 208 playfield.
const ink='#231f40',white='#fffbf0',gold='#ffdd5e',pink='#ff568c';
export function drawMonster(ctx,kind,x,y,t=0,dir=1,hp=3){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(dir,1);
  const beat=Math.floor(t/7)%2;
  const box=(x,y,w,h,c=ink)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const body=(x,y,w,h,c,shade)=>{
    box(x+2,y,w-4,h);box(x,y+2,w,h-4);box(x+1,y+1,w-2,h-2);
    box(x+2,y+1,w-4,h-2,shade);box(x+1,y+2,w-2,h-4,shade);
    box(x+1,y+2,w-3,h-6,c);box(x+2,y+1,w-5,h-4,c);
    box(x+3,y+2,3,1,white);
  };
  const eyes=(y,space=4)=>{
    for(const side of [-1,1]){
      const x=side*space;
      box(x-2,y,5,5);box(x-1,y,3,4,white);box(x,y+1,2,3);
    }
  };
  const mouth=(y)=>{
    box(-5,y,10,4);box(-4,y,2,2,white);box(2,y,2,2,white);box(-2,y+3,4,1,pink);
  };
  switch(kind){
    case 'slime':{
      const bob=beat?1:0;
      body(-9,1,18,7,'#a6ee43','#409458');
      body(-7,-8+bob,14,14-bob,'#a6ee43','#409458');
      body(-4,-6+bob,9,9,white,'#d2efff');
      box(-1,-5+bob,5,6,'#b43577');box(0,-4+bob,3,4);box(0,-4+bob,1,1,white);
      box(-3,4,6,2);box(-1,5,3,2,pink);
      break;
    }
    case 'bat':
      for(const s of [-1,1]){
        ctx.save();ctx.scale(s,1);
        const h=beat?3:-5;
        box(5,h,6,6);box(10,h-2,4,6);box(13,h-4,2,6);
        box(6,h+1,4,3,'#b473f8');box(10,h,3,2,'#cd8cff');
        box(3,-8,4,6);box(4,-7,2,4,pink);
        ctx.restore();
      }
      body(-7,-5,14,12,'#b473f8','#7540bf');
      eyes(-4,3);mouth(1);
      break;
    case 'squid':
      for(let i=-2;i<=2;i++){
        const x=i*3,dy=(i+beat)%2?1:0;
        box(x-1,2,3,6+dy);box(x,3,1,4+dy,'#50e8d1');box(x+1,6+dy,2,2);
      }
      body(-7,-9,14,11,'#5ceedd','#229eaf');
      box(-4,-5,9,4);box(-3,-4,2,2,gold);box(2,-4,2,2,gold);
      body(-11,-1,22,6,'#b1baff','#6c60c4');
      for(let i=-8;i<10;i+=4)box(i,1,2,2,beat?pink:gold);
      break;
    case 'dog':
      box(-16-beat*3,-1,10+beat*3,5,'#fc5523');box(-13-beat*3,0,6+beat*3,3,gold);
      box(-10,-3,5,9);box(-9,-2,4,7,'#7587b8');
      body(-7,-6,15,13,'#ffae45','#cf6736');
      body(-10,-8+beat,8,7,'#c85e37','#82324c');
      box(1,-5,5,5);box(2,-4,3,4,white);box(4,-3,2,3);
      body(0,-1,11,7,'#ffe095','#ef9049');
      box(7,-2,5,4);box(8,-2,2,1,white);box(3,4,4,3);box(4,4,2,3,pink);
      break;
    case 'boot':
      for(let i=0;i<3;i++){
        const x=-5+(i+beat)%2*2;
        box(x,2+i*2,9,3);box(x+1,3+i*2,7,1,'#a1d9ff');
      }
      box(-6,8,12,2);
      body(-8,-9,12,12,'#ff5c67','#b1315a');
      body(-8,-3,18,8,'#ff5c67','#b1315a');
      box(-7,-8,10,2,white);eyes(-5,3);
      box(-7,2,16,2,gold);box(5,-1,3,1,white);
      break;
    case 'wheel':
      ctx.save();
      ctx.rotate(Math.floor(t/3)*Math.PI/12);
      for(let i=0;i<8;i++){
        box(-2,-11,5,6);box(-1,-10,3,4,'#f8f3cf');box(1,-10,2,2,'#a3bed7');
        ctx.rotate(Math.PI/4);
      }
      ctx.restore();
      body(-8,-8,16,16,'#ffdb4a','#ed772b');
      eyes(-5);box(-6,-6,4,2);box(3,-6,4,2);mouth(1);
      break;
    case 'cube':
      body(-9,-9,18,18,'#7bcaff','#3d64c9');
      box(-7,-5,2,9,'#c4f6ff');box(5,-7,2,3,white);
      eyes(-5);box(-3,-4,2,2);box(2,-4,2,2);
      box(-6,1,12,6);
      for(const x of [-5,-1,3]){
        box(x,1,2,3,white);box(x+1,5,2,2,'#c4f6ff');
      }
      break;
    case 'king':
      body(-16,-4,32,20,'#ff81c2','#bd428f');
      body(-13,-11+beat,26,24-beat,'#ff81c2','#bd428f');
      box(-9,-17,18,8);box(-8,-16,16,6,gold);
      for(let i=0;i<3;i++){
        const x=i*7-7;
        box(x-2,-20,5,6);box(x-1,-19,3,6,gold);box(x-1,-14,3,3,i<hp?'#9343cf':'#be8126');
      }
      eyes(-6,6);box(-10,-8,5,2);box(5,-8,5,2);
      box(-8,1,16,8);box(-6,1,3,4,white);box(3,1,3,4,white);box(-5,6,10,3,pink);
      box(-13,2,4,2,'#ff4e85');box(9,2,4,2,'#ff4e85');
      break;
  }
  ctx.restore();
}
