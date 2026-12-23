// Original, black-keyed sprite animation for the native match renderer.
// The silhouettes are drawn in local pixel coordinates around the impact
// centre. Ink, two cel tones, a rim and a hot core keep them legible at 1x.
const size=96, frames=6, tau=Math.PI*2
const white='#fffef1', ink='#191539'
const shared=['slash','ring','pillar','beam','focus','spark','seal','streak',
  'dragon','firebird','impact','thunder','bind','blessing','gale','mirror']

function paint(ctx,icon,light,dark,frame){
  const angle=tau*frame/frames, wave=Math.sin(angle)
  const path=(d,fill,edge,width=2)=>{
    const p=new Path2D(d)
    if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke(p)}
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
  }
  const oval=(x,y,w,h,fill,edge,width=1)=>{
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau)
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
    if(fill){ctx.fillStyle=fill;ctx.fill()}
  }
  const repeat=(n,rotation,draw)=>{
    ctx.save();ctx.rotate(rotation)
    for(let i=0;i<n;i++){draw(i);ctx.rotate(tau/n)}
    ctx.restore()
  }
  const star=(x,y,r)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(r/10,r/10)
    path('M0 -11L2 -2L8 0L2 2L0 11L-2 2L-8 0L-2 -2Z',white)
    ctx.restore()
  }
  const blade=(d)=>path(d,light,dark,4)
  const shine=(d)=>path(d,white)
  const line=(d)=>path(d,null,white,2)
  const outline=(d)=>path(d,null,ink,2)
  const spin=(n,draw)=>repeat(n,angle/n,draw)
  const rune=()=>{
    repeat(3,angle/3,()=>{
      path('M-24 -14Q-10 -34 12 -25L19 -32L18 -15L3 -17L10 -21Q-6 -27 -24 -14',light,dark,2)
      line('M-19 -18Q-7 -28 9 -23')
    })
  }
  ctx.lineJoin='round'
  if(!shared.includes(icon)){
    ctx.scale(1+.04*wave,1+.065*wave)
    // Three moving, pointed streaks trail every fighter's signature.
    for(let k=0;k<3;k++){
      const y=(k-1)*13, x=-43+((frame+2*k)%6)*3
      path('M'+x+' '+y+'l35 -4 8 4 -21 4Z',dark)
      path('M'+(x+6)+' '+y+'l25 -2 1 3Z',light)
    }
  }
  switch(icon){
    case 'mirror':
      // Two orbiting reflections and a short, forked wake.
      path('M-40 -5L-9 -10V9L-36 6L-19 1Z','#7752d1')
      shine('M-34 -4L-8 -5V1Z')
      oval(0,0,15,15,'#392a82','#79f9fc',2)
      oval(0,0,12,12,'#6e79ee','#ecfaff',1)
      repeat(2,angle/2,i=>{
        path('M-11 0A11 11 0 0 1 11 0Q6 10 0 0T-11 0',i?'#54f1db':'#db9aff')
        oval(6,0,2,2,white)
      })
      path('M-10 -4Q-6 -14 5 -10Q-4 -9 -10 -4',white)
      star(10+wave,-10,5+wave*2)
      break
    case 'blade':
      ctx.rotate(-.24+wave*.14)
      blade('M-18 -41Q51 -16 6 35L-18 43Q19 4 -18 -41')
      path('M-13 -39Q27 -6 -14 40Q12 0 -13 -39',dark)
      shine('M-5 -34Q40 0 -7 36Q29 1 -5 -34')
      line('M-17 -29Q3 -7 -10 20');break
    case 'rune':
      rune()
      repeat(4,-angle/4,()=>blade('M0 -19L8 -8L0 -2L-6 -9Z'))
      star(0,0,11);break
    case 'arrow':
    case 'spear':
      path('M-40 -2H16V3H-40Z',white,dark)
      if(icon==='spear'){
        blade('M-20 -4L-4 -18L-7 -8L2 -11L38 0L2 11L-7 8L-4 18L-20 4Z')
        outline('M-10 -5L-3 0L-10 5')
      }else blade('M-11 -19L34 0L-11 19L0 4H-24L-29 0L-24 -4H0Z')
      shine('M-6 -11L29 0L4 -2L0 2Z');star(26,0,5+wave*3);break
    case 'star':
      spin(4,()=>{
        blade('M-10 -10L1 -34L9 -14L5 -5L12 0L-4 5Z')
        shine('M0 -29L1 -10L-8 -9Z')
      })
      oval(0,0,7,7,ink,white,2);break
    case 'bolt':
      ctx.rotate(wave*.18)
      blade('M-36 2L4 -26L-2 -9L35 -19L-8 29L-1 9L-26 17L-13 3Z')
      shine('M-25 0L0 -19L-9 -3L25 -14L-3 16L4 4L-16 10L-6 -1Z')
      star(20,-11,8);break
    case 'flame':
      ctx.rotate(-1.25+wave*.17)
      blade('M0 -40Q-2 -23 13 -19L12 -29Q40 3 13 23Q-5 38 -22 17Q-31 3 -17 -15L-16 -3Q-3 -16 0 -40')
      shine('M-2 -21Q2 -6 10 1L13 -8Q22 7 10 18Q-5 28 -13 14Q-19 6 -7 -4L-7 4Q2 -4 -2 -21')
      star(2,12,10);break
    case 'ice':
      repeat(6,angle/6,()=>{
        blade('M-4 -6L-4 -25L0 -36L4 -25L4 -7L0 -1Z')
        line('M-10 -23L0 -16L10 -23M0 -30V-4')
      })
      oval(0,0,10,10,light,white,2);star(0,0,12);break
    case 'spiral':
      rune();repeat(3,-angle/3,()=>blade('M-17 1Q-5 -24 14 -8Q-6 -14 -5 5Z'))
      oval(0,0,8+wave,8+wave,white,light,3);break
    case 'claw':
      for(let i=-1;i<=1;i++){
        ctx.save();ctx.translate(i*12,-i*5)
        blade('M-15 -30Q23 -11 2 30Q8 -10 -15 -30')
        shine('M-12 -26Q12 -12 5 10Q6 -12 -12 -26');ctx.restore()
      }
      star(13,-17,7);break
    case 'fist':
      ctx.rotate(-.18+wave*.1)
      blade('M-32 -9L-14 -13L-4 -22L17 -22L24 -18L28 4L19 18L-4 20L-14 13L-32 16L-24 0Z')
      path('M-28 9L-3 5L8 10L22 7L16 16L-7 17Z',dark)
      outline('M17 -21L19 -9L14 -5L-6 -5L-1 2L11 2L10 10L0 12L-9 7M8 -21L10 -6M0 -19L1 -7')
      shine('M-17 -10L-4 -19L16 -20L20 -15L-3 -15Z')
      star(20,-13,7);break
    case 'knife':
      ctx.rotate(-.4+wave*.2)
      blade('M-34 -2H-14L-16 -11L-9 -6L30 -6Q15 8 -8 9L-14 15L-13 4L-34 3Z')
      shine('M-8 3L25 -5Q7 6 -8 7Z');star(21,-4,7);break
    case 'feather':
    case 'wing':
      ctx.rotate(wave*.23)
      if(icon==='wing'){
        repeat(2,0,()=>blade('M-2 1L-34 -24Q-34 -10 -24 -6L-32 -8Q-27 2 -18 3L-24 4Q-15 14 -6 10Z'))
        star(0,0,18)
      }else{
        blade('M-22 18Q-13 -20 33 -25L20 -12L28 -14L11 1L13 3L-9 10Z')
        line('M-31 25L26 -21M-4 3L1 -13M8 -7L16 -8')
      }
      break
    case 'chain':
      for(let i=0;i<4;i++)oval(-32+i*9,0,7,i%2?3:6,null,light,3)
      oval(10,0,19,19,dark,light,3)
      spin(6,()=>blade('M5 -5L10 -29L16 -5Z'))
      oval(10,0,13,13,light,ink,2);star(13,-4,10);break
    case 'disc':
    case 'eclipse':
      ctx.rotate(angle/2)
      oval(0,0,25,25,icon==='disc'?light:ink,dark,4)
      path('M-25 0A25 25 0 0 1 25 0Q0 -32 -25 0',light,white,2)
      path('M-25 0A25 25 0 0 0 25 0Q0 30 -25 0',dark,white,2)
      if(icon==='disc')oval(0,0,11,11,dark,white,3)
      else path('M-20 0Q0 -7 0 0T20 0Q0 10 -20 0',white)
      star(23,0,9);break
    case 'eye':
      rune();blade('M-24 0Q0 -26 24 0Q0 26 -24 0')
      oval(wave*5,0,7,11,ink,white);star(3+wave*5,-4,4);break
    case 'lotus':
      for(let i=-2;i<=2;i++){
        ctx.save();ctx.rotate(i*(.69+.07*wave))
        blade('M0 10Q-18 -8 0 -31Q18 -8 0 10')
        shine('M0 4Q-8 -5 0 -24Q6 -8 0 4');ctx.restore()
      }
      oval(0,12,23,5,light,dark,2);star(0,6,12);break
    case 'shield':
      blade('M-23 -20L0 -28L23 -20L21 2Q20 15 0 29Q-20 15 -21 2Z')
      path('M0 -22L17 -16L15 2L0 22Z',dark)
      shine('M-4 -18L4 -18L3 -6L16 -8V0L3 1L0 20L-3 1L-16 0L-16 -8L-3 -6Z')
      star(0,-4,6);break
    case 'bat':
      ctx.scale(1,.8+.3*wave)
      blade('M0 19Q-14 -1 -23 9Q-24 -6 -37 -7Q-20 -24 -7 -6L-8 -16L0 -10L8 -16L7 -6Q20 -24 37 -7Q24 -6 23 9Q14 -1 0 19')
      shine('M-9 -4L-2 0L-2 4ZM9 -4L2 0L2 4Z');break
    case 'mask':
    case 'skull':
      ctx.rotate(.09*wave)
      blade('M-21 3Q-29 -24 0 -26Q29 -24 21 3L14 8L12 21L0 27L-12 21L-14 8Z')
      path('M-18 -10L-2 -4Q-7 12 -18 -3ZM18 -10L2 -4Q7 12 18 -3Z',ink)
      shine('M-15 -14L0 -23L15 -14L0 -17Z')
      if(icon==='skull')outline('M-9 12H9M-6 10V19M0 10V22M6 10V19')
      else{blade('M-19 -10L-33 -32L-11 -18ZM19 -10L33 -32L11 -18Z');line('M-9 10L0 16L9 10')}
      break
    case 'ink':
      spin(4,()=>blade('M-8 -14L0 -32L9 -10L23 -8L0 6Z'))
      star(0,0,19);break
    case 'dragon':
      // A snapping jaw and swept horns lead the charged beam.
      ctx.rotate(.045*wave)
      path('M-45 -39L-9 -25L-12 -42L7 -21L20 -10L38 -8L44 0L39 7L19 4L6 9L-18 32L-12 18L-42 27L-28 9L-46 2L-17 -6Z','#1660da','#182579',3)
      path('M-42 -35L-2 -16L-6 -31L11 -16L22 -7L37 -6L27 -1L6 -3L-12 13L-32 19L-18 7L-31 4L0 -5Z','#5acfff')
      path('M-7 -12L17 -7L9 -1L0 -1Z',ink)
      shine('M1 -8L14 -6L6 -3ZM-33 -30L-9 -16L-13 -15ZM15 5L19 13L24 5ZM26 4L33 14L35 5Z')
      ctx.translate(0,wave*3)
      path('M-15 28L6 11L30 20L42 15L35 26L8 25L-18 38Z','#4496fc','#163189',3)
      shine('M0 21L9 15L30 22L11 21Z')
      star(35,-5,5);break
    case 'firebird':
      ctx.rotate(.09*wave)
      for(const side of [-1,1]){
        ctx.save();ctx.scale(1,side*(.82+.18*wave))
        path('M10 2Q4 -19 -35 -45L-22 -23L-46 -35L-28 -12L-39 -12L-19 0Z','#fb5621','#bd212e',3)
        path('M5 0L-25 -34L-13 -15L-35 -27L-13 -6L-23 -8L-13 -2Z','#ffce3f')
        shine('M0 -1L-19 -22L-10 -8L-19 -11L-9 -2Z')
        ctx.restore()
      }
      path('M-39 -2L0 -8L-6 -20L20 -12L38 2L21 1L8 12Z','#ffd14e','#e34818',3)
      shine('M-19 -3L13 -7L23 -2L7 7Z');outline('M10 -6L19 -3L14 -3');break
    case 'impact':
      repeat(9,.17,i=>{
        const r=8+frame*5
        ctx.save();ctx.translate(0,-r);ctx.scale(1,(i%2?.6:1)*(1-frame*.13))
        shine('M0 -22L4 1L0 9L-4 1Z')
        ctx.restore()
      })
      break
    case 'thunder':
      spin(3,()=>{
        path('M-4 4L-16 -21L-9 -18L-18 -45L1 -11L-8 -16L1 -3Z',white,'#999999')
      })
      break
    case 'bind':
      ctx.rotate(.18*wave)
      repeat(4,Math.PI/4,()=>{
        for(let i=0;i<4;i++)oval(0,-6-i*10,i%2?3:5,7,null,white,2)
      });break
    case 'blessing':
      shine('M-5 -16H5V-5H16V5H5V16H-5V5H-16V-5H-5Z')
      oval(0,0,23+frame,23+frame,null,white,2);break
    case 'gale':
      for(let i=0;i<3;i++){
        ctx.save();ctx.translate(0,(i-1)*22);ctx.rotate(-.16+.22*wave)
        ctx.scale(.7+i*.13,.46)
        path('M-40 0Q-24 -33 42 -3Q14 -21 -14 -10L-8 -6Z',white)
        path('M38 -1Q14 27 -36 6Q-10 28 16 21L12 25Z',white)
        ctx.restore()
      }
      break
    case 'slash':
      ctx.rotate(-.65+frame*.24)
      path('M-19 -45Q54 -8 -21 46Q28 -6 -19 -45',white,'#a5a5a5',2)
      path('M-14 -35Q22 0 -27 39Q9 1 -14 -35',white);break
    case 'ring':
      ctx.scale(1,.35)
      oval(0,0,39+wave*3,39+wave*3,null,white,3)
      repeat(8,angle/8,()=>path('M-9 -36L0 -39L7 -32L0 -34Z',white));break
    case 'pillar':
      for(let i=-2;i<=2;i++){
        ctx.save();ctx.translate(11*i,40);ctx.rotate(.17*i)
        ctx.scale(1,.95-Math.abs(i)*.21+.08*Math.sin(angle+i))
        path('M-8 0L-9 -45L-3 -40L0 -87L8 -50L7 0Z','#888888','#444444')
        shine('M-5 0L0 -73L4 -30L7 -38L4 0Z');ctx.restore()
      }
      break
    case 'beam':
      // Periodic bands join across tile edges as the wave travels.
      for(let i=0;i<96;i++){
        const a=tau*i/96-angle
        const outer=Math.round(18+Math.sin(a)*3+Math.sin(a*3)*1.7)
        const core=Math.round(11+Math.cos(a*2)*2)
        ctx.fillStyle='#636363';ctx.fillRect(i-48,-outer,1,outer*2)
        ctx.fillStyle='#dddddd';ctx.fillRect(i-48,-outer+3,1,outer*2-6)
        ctx.fillStyle=white;ctx.fillRect(i-48,-core,1,core*2)
        ctx.fillRect(i-48,outer+2,1,2);ctx.fillRect(i-48,-outer-4,1,2)
      }
      break
    case 'focus':
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);ctx.translate(0,wave*5*side)
        path('M6 33Q39 27 27 -23L32 -16L23 -42Q46 -14 38 6L43 0Q38 35 6 33','#a9a9a9')
        shine('M7 32Q37 24 32 -8L35 -5L32 -16Q46 22 7 32');ctx.restore()
      }
      break
    case 'spark':star(0,0,4+frame*1.2);break
    case 'seal':
      oval(0,0,39,39,null,white,2);oval(0,0,31,31,null,'#bababa',2)
      repeat(6,angle/6,()=>shine('M-5 -34L0 -43L5 -34L0 -26Z'))
      repeat(3,-angle/3,()=>line('M-26 15L0 -30L26 15Z'));break
    case 'streak':
      for(let i=0;i<5;i++){
        const x=-47+((i*5+frame*3)%14), y=i*10-20
        path('M'+x+' '+y+'l75 -2 -10 4Z',i%2?'#aaaaaa':white)
      }
      break
    default:throw Error('Unknown super sprite '+icon)
  }
  if(!shared.includes(icon)){
    star(22+wave*5,Math.cos(angle)*23,4+wave*2)
    star(-23,18+wave*6,3-wave*2)
  }
}

export function makeAtlas(roster){
  const sheet=document.createElement('canvas')
  sheet.width=frames*size
  sheet.height=(roster.length+shared.length)*size
  const ctx=sheet.getContext('2d',{willReadFrequently:true})
  const rows=[...roster,...shared.map(icon=>({icon}))]
  rows.forEach(({icon,light,dark},row)=>{
    for(let f=0;f<frames;f++){
      ctx.save()
      ctx.translate((f+.5)*size,(row+.5)*size)
      ctx.beginPath();ctx.rect(-48,-48,96,96);ctx.clip()
      paint(ctx,icon,light,dark,f)
      ctx.restore()
    }
  })
  return {bmp:bitmap(ctx),layout:'return {'+shared.map((key,i)=>key+'='+(roster.length+i)).join(',')+'}'}
}

// Both sheets are a multiple of four pixels wide. Black is transparent in
// OpenLF2. A hard alpha threshold keeps the edges of 24-bit BMPs clean.
export function bitmap(ctx){
  const {width,height}=ctx.canvas
  const pixels=ctx.getImageData(0,0,width,height).data
  const bmp=new Uint8Array(54+width*height*3)
  const header=new DataView(bmp.buffer)
  for(const [offset,val] of [[0,0x4d42],[2,bmp.length],[10,54],[14,40],[18,width],[22,height],[26,0x180001],[34,bmp.length-54]])
    header.setUint32(offset,val,true)
  for(let y=0;y<height;y++){
    let i=y*width*4, j=54+(height-y-1)*width*3
    for(let x=0;x<width;x++,i+=4,j+=3){
      if(pixels[i+3]<122)continue
      bmp[j]=pixels[i+2];bmp[j+1]=pixels[i+1];bmp[j+2]=pixels[i]
    }
  }
  return bmp
}
