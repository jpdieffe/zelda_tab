import {word,put,stateBlock,enemyPieces,enemyPalettes,rasterSprite} from './native-memory.js';
import {bossBackground} from './boss-background.js';

// Poses in the original encounter's decompressed sprite tables.
// The first frames cycle during movement, the last is the firing pose.
const poses={
 0x144:[0x9970,0x9a6d,0x9b63,0x9c52,0x9d5d,0x9e61,0xa567],
 0x146:[0x9b25,0x9ba4,0x9c23,0x9ca2,0x9749],
 0x148:[0xa1f1,0xa40f,0xa4db,0xa2a8],
 0x14a:[0xb181,0xb215,0xb2a9,0xb393],
 0x14e:[0xb3a5,0xb28c,0xb4d3],
 0x150:[0x92ee,0x9397,0x9440,0x94b8,0x9823],
 0x1a0:[0xb2c3,0xb373,0xb423,0xb186],
 0x1a8:[0xa49f,0xa6d9,0xa556],
 0x1a2:[0x99de,0x9eea,0xa169,0x9eea,0x9b21],
 0x1ae:[0x95fe,0x97bb,0x94f2],
};
function canvas(data,width=128,height=128){
 const image=document.createElement('canvas');image.width=width;image.height=height;
 if(data)image.getContext('2d').putImageData(new ImageData(data,width,height),0,0);
 return image;
}

export function bossAvatar({state,slot,type}){
 // Never run the enemy encounter. Decode only this boss's artwork from a private copy.
 const r=stateBlock(state,'RAM',131072).slice(),vram=stateBlock(state,'VRA',65536);
 if(word(r,slot+0x14)!==type)throw Error('That boss save has no matching character.');
 const palettes=enemyPalettes(r),frame=word(r,slot);
 put(r,slot+4,0);
 const sprite=address=>{
  put(r,slot,address);
  const pieces=enemyPieces(r,slot);
  if(!pieces.length||pieces.some(p=>Math.abs(p.x)>128||Math.abs(p.y)>128))return null;
  const pixels=rasterSprite(r,vram,pieces,palettes);
  return pixels.data.some((n,i)=>i%4===3&&n)?canvas(pixels.data):null;
 };
 // The vehicles are BG2 tiles. Choose the intact section even when the
 // captured vehicle was partially offscreen, flashing or still arriving.
 if([0xfe,0x14a,0x152].includes(type)){
  put(r,0x17c0,type===0xfe?256:0);
  put(r,0x17d0,type===0x14a?256:type===0x152?384:0);
  const bg=canvas(bossBackground(r,vram),256,224);
  return (poses[type]||[frame]).map(address=>{
   const image=canvas(),c=image.getContext('2d');c.imageSmoothingEnabled=false;
   if(type===0x14a){
    c.translate(128,0);c.scale(-1,1);
    c.drawImage(bg,64,72,128,104,0,29,128,98);
    const rider=sprite(address);if(rider)c.drawImage(rider,40,-54);
   }else if(type===0x152){
    c.drawImage(bg,0,42,112,58,8,41,112,58);
    // The intro snapshot can predate the sprite tiles for the dome.
    // Fit a glass canopy to the intact hull, independent of that animation.
    for(const [color,x,y,w,h]of [
     ['#22153e',46,46,36,10],['#22153e',49,41,30,10],['#22153e',53,38,22,8],
     ['#22153e',58,36,12,5],['#7483a8',48,47,32,7],['#9acced',51,43,26,8],
     ['#d3f7ff',54,40,20,6],['#fff',58,38,12,3],['#fff',53,43,5,3],
     ['#624374',57,47,14,7],['#ff90b4',59,45,10,7],['#5f2644',60,48,3,2],
     ['#5f2644',65,48,3,2],['#fff',64,42,5,2],['#53597e',46,54,36,2]
    ]){c.fillStyle=color;c.fillRect(x,y,w,h);}
   }else{
    c.drawImage(bg,0,112,256,112,0,45,128,56);
    // Exclude the arena counters and sight lines on either side of the helmet.
    c.clearRect(0,45,43,31);c.clearRect(85,45,43,31);
   }
   return image;
  });
 }
 const frames=(poses[type]||[frame]).map(sprite).filter(Boolean);
 if(!frames.length&&poses[type]){const fallback=sprite(frame);if(fallback)frames.push(fallback);}
 if(!frames.length)throw Error('Could not read the saved boss artwork.');
 return frames;
}
