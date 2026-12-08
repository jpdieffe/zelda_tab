// Shared by the host, guest controls and question rewards.
export const ANIMALS={
 trex:{name:'T-rex',melee:'CRUNCH ALL',altEffect:'crunch',altCooldown:4,special:'FIRE BREATH',effect:'fire',damage:12,cooldown:.55,mouth:[48,63],color:'#ffb34f'},
 unicorn:{name:'Giant unicorn',melee:'RAINBOW WAVE',altEffect:'rainbow',altCooldown:5,special:'RAINBOW LASER',effect:'laser',damage:16,cooldown:.4,mouth:[43,90],color:'#f39aff'},
 dragon:{name:'Dragon',melee:'CLAW SWIPE',special:'DRAGON FIRE',effect:'fire',damage:16,cooldown:.7,mouth:[49,67],color:'#7de0b1'},
 tiger:{name:'Thunder tiger',melee:'POUNCE',special:'CHAIN LIGHTNING',effect:'lightning',damage:12,cooldown:.65,mouth:[42,45],color:'#ffe17a'},
 phoenix:{name:'Phoenix',melee:'TALON STRIKE',special:'FIRE STORM',effect:'feather',damage:10,cooldown:.8,mouth:[30,65],color:'#ff9971'},
 gorilla:{name:'Gorilla',melee:'SMASH',special:'SHOCKWAVE',effect:'shockwave',damage:20,cooldown:.85,mouth:[20,38],color:'#9ddcff'},
};
export const DEFAULT_ANIMALS={jj:'trex',michelle:'unicorn'};
export function animalFor(id){return Object.hasOwn(ANIMALS,id)?ANIMALS[id]:ANIMALS.trex;}
export function nextAnimal(id){const ids=Object.keys(ANIMALS);return ids[(ids.indexOf(id)+1)%ids.length];}
