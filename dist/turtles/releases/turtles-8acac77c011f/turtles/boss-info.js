// Native sprite dispatch table DATA_01A549 is indexed by type minus two.
// Collision helpers (Rat King's boat, Krang's UFO controller) are not bosses.
export const BOSSES={
 0xfe:'Shredder',0x144:'Baxter Stockman',0x146:'Metalhead',0x148:'Tokka',
 0x14a:'Rat King',0x14e:'Krang',0x150:'Slash',0x152:'Krang UFO',
 0x56:'Rahzar',0x1a0:'Rahzar',0x1a2:'Leatherhead',0x1a8:'Rocksteady',
 0x1ac:'Bebop',0x1ae:'Super Shredder',
};
export const isBoss=type=>Object.hasOwn(BOSSES,type);
export const LEVELS=['Big Apple, 3 AM','Alleycat Blues',"Sewer Surfin'",'Technodrome','Prehistoric Turtlesaurus','Skull and Crossbones','Bury My Shell at Wounded Knee','Neon Night-Riders','Starbase','Technodrome: The Final Shell-Shock'];
