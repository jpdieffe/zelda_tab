import {word,rgb} from './native-memory.js';
// Rat King's boat and Krang's UFO are original BG2 artwork, not OBJ sprites.
// Decode their live tilemap too, retaining transparent pixels and palette swaps.
export function bossBackground(r,vram){
 const data=new Uint8ClampedArray(256*224*4),config=r[0x1e86],base=(config&252)*512,columns=config&1?64:32,rows=config&2?64:32,tileSize=r[0x1e7c]&32?16:8;
 const graphics=(r[0x1ece]>>4)*8192,sx=word(r,0x17c0),sy=word(r,0x17d0)-1;
 const palettes=Array.from({length:128},(_,i)=>rgb(word(r,0x3200+i*2)));
 for(let y=0;y<224;y++)for(let x=0;x<256;x++){
  const px=(x+sx)&(columns*tileSize-1),py=(y+sy)&(rows*tileSize-1),tx=Math.floor(px/tileSize),ty=Math.floor(py/tileSize);
  const map=(base+((tx>>5)+(ty>>5)*(columns>>5))*2048+((ty&31)*32+(tx&31))*2)&65535,entry=word(vram,map);
  const fx=entry&0x4000?tileSize-1-px%tileSize:px%tileSize,fy=entry&0x8000?tileSize-1-py%tileSize:py%tileSize;
  const tile=((entry&1023)+(fx>>3)+(fy>>3)*16)&1023,address=(graphics+tile*32+(fy&7)*2)&65535,bit=7-(fx&7);
  const index=(vram[address]>>bit&1)|(vram[(address+1)&65535]>>bit&1)<<1|(vram[(address+16)&65535]>>bit&1)<<2|(vram[(address+17)&65535]>>bit&1)<<3;
  if(index)data.set(palettes[(entry>>10&7)*16+index],(y*256+x)*4);
 }
 return data;
}
