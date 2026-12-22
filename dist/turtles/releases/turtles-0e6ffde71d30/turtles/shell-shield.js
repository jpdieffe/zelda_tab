import {romOffset,word,put,turtlePieces,turtlePalette,rasterSprite} from './native-memory.js';

export const SHIELD_SECONDS=3;
export const SHIELD_RECHARGE=10;

// Original curled-up shell from the spin-jump animation, frame 10 in the
// native graphics/OAM tables. Decode the ROM pixels with each turtle's palette.
// The standing "Blocking" pose leaves the limbs out; this pose tucks them in.
export function shellPixels(rom,type){
 const gfx=romOffset(0x0a89e6),r=new Uint8Array(131072),vram=new Uint8Array(65536);
 if(word(rom,gfx)!==0x440)throw Error('Unsupported original shell graphics.');
 r[0x1e7e]=3;put(r,0x400,0x8019);
 vram.set(rom.subarray(gfx+2,gfx+2+word(rom,gfx)),0xc000);
 const sprite=rasterSprite(r,vram,turtlePieces(r,rom,0x400),turtlePalette(rom,type));
 // Ground the curled pose at the player's feet instead of its airborne anchor.
 let bottom=0;for(let i=3;i<sprite.data.length;i+=4)if(sprite.data[i])bottom=Math.max(bottom,Math.floor(i/4/sprite.width)+1);
 return {...sprite,originY:bottom};
}
