import {romOffset} from './native-memory.js';
// Both native collision directions copy the weapon's damage into the enemy.
// Hook that copy (not HP) so Leo keeps his original combos, jumps and recovery.
// $01FE20..$01FFFF is documented unused $FF padding in the supported USA ROM.
const hooks=[
 {address:0x0383bd,original:[0xb5,0x49,0x29,0xff,0x00],call:[0x22,0x20,0xfe,0x01,0xea]},
 {address:0x0383e2,original:[0xb9,0x49,0x00,0x29,0xff,0x00],call:[0x22,0x40,0xfe,0x01,0xea,0xea]},
];
export function installGiantDamage(rom,live){
 for(const h of hooks)if(!h.original.every((v,i)=>rom[romOffset(h.address)+i]===v))throw Error('Unsupported turtle collision routine.');
 const start=romOffset(0x01fe20);if(!rom.subarray(start,start+64).every(v=>v===255))throw Error('Unsupported turtle code space.');
 // LDA damage; AND #$00FF; CPX/CPY #$06A0; BNE return; ASL; RTL.
 live.set([0xb5,0x49,0x29,0xff,0,0xe0,0xa0,6,0xd0,1,0x0a,0x6b],start);
 live.set([0xb9,0x49,0,0x29,0xff,0,0xc0,0xa0,6,0xd0,1,0x0a,0x6b],start+32);
 setGiantDamage(live,false);
}
export function setGiantDamage(live,enabled){for(const h of hooks)live.set(enabled?h.call:h.original,romOffset(h.address));}
export const giantTurtle=(powers,forms,role)=>!!powers[role]&&forms[role]==='ninja';
