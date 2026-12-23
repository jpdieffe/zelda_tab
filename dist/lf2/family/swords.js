// Hand-drawn sword parts, rasterized once at LF2 resolution. Keep the pivot
// on Deep's glove so the same blade can follow both left and right swings.
import {bitmap} from './atlas.js?v=deep-1'

const ink='#1c2138', edge='#fffce3', steel='#b5d0e4', shadow='#60799f'
const blue='#344fc4', gold='#ffb832', orange='#c56322'

function blade(ctx,size=1){
  const paint=(d,color)=>{ctx.fillStyle=color;ctx.fill(new Path2D(d))}
  ctx.save()
  ctx.scale(size,size)
  paint('M4 -10L68 -9L91 0L68 9L4 10Z',ink)
  paint('M5 -8L68 -7L89 0L67 7L5 8Z',edge)
  paint('M6 -6L67 -5L86 0L67 6L6 7Z',steel)
  paint('M7 0H85L65 6L6 7Z',shadow)
  paint('M7 1L67 1L75 2L59 3L9 4Z','#8daecc')
  paint('M7 -2L69 -1L83 0L8 1ZM26 -6L36 -6L30 -2L22 -2ZM40 -6L44 -6L38 -2L34 -2Z','#ffffff')
  paint('M5 -8L25 0L5 8Z',ink)
  paint('M5 -7L23 0L5 7Z',gold)
  paint('M6 -5L18 0L6 5Z',blue)
  paint('M0 -3L-10 -4L-13 0L-10 4L0 3Z',ink)
  paint('M0 -1L-10 -2L-11 0L-10 2L0 1Z',gold)
  paint('M0 -5L-2 -15L5 -14L9 -5L12 0L9 5L5 14L-2 15L0 5Z',ink)
  paint('M1 -4L0 -13L4 -12L8 -4L10 0L8 4L4 12L0 13L1 4Z',orange)
  paint('M1 -12L4 -11L6 -5L3 -4ZM1 12L4 11L6 5L3 4Z',gold)
  paint('M1 -6L6 -5L11 0L6 5L1 6L-2 0Z','#222970')
  paint('M2 -5L6 -4L9 0L6 3L2 4L0 0Z',blue)
  paint('M2 0L5 -3L8 0L5 3Z','#ffef8a')
  paint('M3 0L5 -2L7 0L5 2Z','#ea4836')
  ctx.restore()
}

function fracture(ctx,f){
  const age=[.23,.54,.8,1,1,1][f]
  ctx.save()
  ctx.scale(age,age)
  // Uneven cracks with a hot core. The travelling rim breaks up as it cools.
  for(let i=0;i<19;i++){
    const a=i*2*Math.PI/19, r=139+31*Math.cos(i*4.4)
    ctx.save()
    ctx.scale(1,.31)
    ctx.rotate(a)
    const d=new Path2D('M0 0L53 -7L70 4L100 -5L'+r+' 0M70 4L83 14L111 19')
    ctx.strokeStyle=ink;ctx.lineWidth=7-f*.55;ctx.stroke(d)
    ctx.strokeStyle=f<3?gold:orange;ctx.lineWidth=3-f*.45;ctx.stroke(d)
    ctx.restore()
  }
  for(let i=0;i<14;i++){
    const a=i*2*Math.PI/14+.04
    ctx.beginPath()
    ctx.ellipse(0,0,184,56,0,a,a+.39-f*.055)
    ctx.strokeStyle=f<3?edge:gold;ctx.lineWidth=5-f*.82;ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0,0,172,50,0,a+.13,a+.27)
    ctx.strokeStyle=orange;ctx.lineWidth=2;ctx.stroke()
  }
  ctx.restore()
}

// Swept edges reach the end of the longer normal swings. Leave gaps
// between the lines so fighters on the far side of the cut stay visible.
function sweep(ctx,reverse){
  if(reverse)ctx.scale(1,-1)
  for(const [r,start,color] of [[89,-1.24,edge],[83,-.92,gold],[63,-.6,steel]]){
    ctx.beginPath()
    ctx.arc(0,0,r,start,0)
    ctx.lineTo(r-4,0)
    ctx.arc(0,0,r-4,0,start*.48,true)
    ctx.lineTo(r*Math.cos(start),r*Math.sin(start))
    ctx.fillStyle=color
    ctx.fill()
  }
  for(let i=1;i<4;i++){
    ctx.rotate(-.26)
    ctx.fillStyle=edge
    ctx.fill(new Path2D('M30 0L86 -1L88 2Z'))
  }
}

export function makeSwords(){
  const sheet=document.createElement('canvas')
  sheet.width=1152
  sheet.height=1760
  const ctx=sheet.getContext('2d',{willReadFrequently:true})
  const at=(x,y,degrees,draw)=>{
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(degrees*Math.PI/180)
    draw()
    ctx.restore()
  }
  for(let i=0;i<36;i++)
    at(96+i%6*192,96+Math.floor(i/6)*192,i*10,()=>blade(ctx))
  for(let f=0;f<6;f++){
    at(f*128+64,1256,-90,()=>blade(ctx,(5+2*f)/15))
    at(f%3*384+192,1352+Math.floor(f/3)*144,0,()=>fracture(ctx,f))
  }
  const swingAngles=[20,0,-20,10,0]
  swingAngles.forEach((angle,i)=>at(96+i*192,1664,angle,()=>sweep(ctx,i<2)))
  // Small rising sword, regular thrust, then an unbroken strip to extend it.
  at(792,1195,-90,()=>blade(ctx,.45))
  at(832,1176,0,()=>blade(ctx,.56))
  at(842,1226,0,()=>blade(ctx))
  for(const [y,color] of [ink,edge,steel,steel,'#ffffff',shadow,'#8daecc',steel,edge,ink].entries()){
    ctx.fillStyle=color
    ctx.fillRect(960,1152+y,192,1)
  }
  return bitmap(ctx)
}
