// Shared by the host, guest controls and question rewards.
export const HOUSEHOLD={
 toaster:{name:'Pop-up Toaster',melee:'CRUST CRUSH',special:'TOAST STORM',effect:'toast',icon:'🍞',damage:16,mouth:[9,76],color:'#56ffe0'},
 washer:{name:'Washing Machine',melee:'SPIN SLAM',special:'SOCK CYCLONE',effect:'socks',icon:'🧦',damage:18,mouth:[19,40],color:'#c3afff'},
 vacuum:{name:'Vacuum Cleaner',melee:'HOSE BOP',special:'DUST BUNNIES',effect:'bunnies',icon:'🐰',damage:16,mouth:[46,62],color:'#ff7059'},
 paper:{name:'Toilet Roll',melee:'ROLL OVER',special:'TP TORNADO',effect:'ribbon',icon:'🧻',damage:14,mouth:[41,46],color:'#c7ecff'},
 duck:{name:'Rubber Duck',melee:'BILL BASH',special:'QUACK ATTACK',effect:'quack',icon:'🦆',damage:16,mouth:[30,58],color:'#ffdd52'},
 fan:{name:'Desk Fan',melee:'FAN SLAP',special:'PAPER GALE',effect:'gust',icon:'🌬️',damage:14,mouth:[43,61],color:'#baff59'},
 clock:{name:'Alarm Clock',melee:'BELL BONK',special:'WAKE UP!',effect:'ring',icon:'⏰',damage:18,mouth:[24,75],color:'#ff669e'},
};
export const ANIMALS={
 ninja:{name:'Giant ninja turtle',melee:'ATTACK',special:'',effect:'native',damage:8,cooldown:0,color:'#91ef89',native:true},
 trex:{name:'T-rex',melee:'BITE',special:'METEOR RUSH',effect:'fire',damage:12,cooldown:.55,mouth:[47,61],color:'#ffb34f'},
 unicorn:{name:'Giant unicorn',melee:'HORN STRIKE',special:'RAINBOW BEAM',effect:'laser',damage:16,cooldown:.4,mouth:[45,74],color:'#f39aff'},
 dragon:{name:'Dragon',melee:'CLAW SWIPE',special:'DRAGON FIRE',effect:'fire',damage:16,cooldown:.7,mouth:[41,69],color:'#7de0b1'},
 tiger:{name:'Thunder tiger',melee:'POUNCE',special:'FORKED BOLT',effect:'lightning',damage:12,cooldown:.65,mouth:[42,45],color:'#ffe17a'},
 phoenix:{name:'Phoenix',melee:'TALON STRIKE',special:'SUN FEATHERS',effect:'feather',damage:10,cooldown:.8,mouth:[30,65],color:'#ff9971'},
 gorilla:{name:'Gorilla',melee:'SMASH',special:'BOULDER BASH',effect:'shockwave',damage:20,cooldown:.85,mouth:[20,38],color:'#9ddcff'},
 triceratops:{name:"Triceratops",melee:"HORN CHARGE",special:"HORN LANCES",effect:'swarm',damage:16,cooldown:2.6,mouth:[45,55],color:"#80e5b9",swarm:"horn",palette:["#80e5b9","#ffe985","#a697ff"]},
 stegosaurus:{name:"Stegosaurus",melee:"TAIL SWEEP",special:"BLADE STORM",effect:'swarm',damage:16,cooldown:2.6,mouth:[53,35],color:"#ff77c5",swarm:"plate",palette:["#ff77c5","#a5ff79","#76dfff"]},
 ankylosaurus:{name:"Ankylosaurus",melee:"CLUB SWING",special:"CRYSTAL CLUB",effect:'swarm',damage:16,cooldown:2.6,mouth:[37,35],color:"#a397ff",swarm:"gem",palette:["#a397ff","#ffb971","#91f0e6"]},
 brachiosaurus:{name:"Brachiosaurus",melee:"HEAVY STOMP",special:"VINE RUSH",effect:'swarm',damage:16,cooldown:2.6,mouth:[33,62],color:"#77dca0",swarm:"leaf",palette:["#77dca0","#ffee7f","#f6a1ff"]},
 raptor:{name:"Velociraptor",melee:"RAPTOR KICK",special:"SONIC ROAR",effect:'sound',damage:16,cooldown:2.6,mouth:[40,60],color:"#48e1e8",swarm:"claw",palette:["#48e1e8","#ff79b9","#fff381"]},
 pterodactyl:{name:"Pterodactyl",melee:"BEAK STRIKE",special:"TWISTER",effect:'swarm',damage:16,cooldown:2.6,mouth:[49,48],color:"#ad91ff",swarm:"wing",palette:["#ad91ff","#ffad69","#8affea"]},
 mammoth:{name:"Woolly mammoth",melee:"TUSK SWING",special:"ICE SPIKES",effect:'swarm',damage:16,cooldown:2.6,mouth:[36,43],color:"#83d7ff",swarm:"ice",palette:["#83d7ff","#eeaeff","#fff0a2"]},
 sabertooth:{name:"Saber-tooth cat",melee:"CLAW SWIPE",special:"FANG STRIKE",effect:'swarm',damage:16,cooldown:2.6,mouth:[44,63],color:"#ffbc60",swarm:"fang",palette:["#ffbc60","#ff6a9e","#87f9e5"]},
 wolf:{name:"Moon wolf",melee:"LUNGING BITE",special:"MOON SLICES",effect:'swarm',damage:16,cooldown:2.6,mouth:[44,70],color:"#9caeff",swarm:"moon",palette:["#9caeff","#8df5ee","#ffb6eb"]},
 bear:{name:"Honey bear",melee:"PAW SWIPE",special:"HONEY BLAST",effect:'honey',damage:16,cooldown:2.6,mouth:[34,25],color:"#ffce70",swarm:"star",palette:["#ffce70","#ff8ea0","#a1edff"]},
 cobra:{name:"King cobra",melee:"ZIP BITE",special:"VENOM JETS",effect:'dash',damage:16,cooldown:2.6,mouth:[14,16],color:"#78efae",swarm:"serpent",palette:["#78efae","#d5a0ff","#ffe575"]},
 octopus:{name:"Giant octopus",melee:"TENTACLE WHIP",special:"BUBBLE FLOOD",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#f295e0",swarm:"bubble",palette:["#f295e0","#75e7ff","#ffcc7d"]},
 redpanda:{name:'Red panda',melee:'PAW FLURRY',special:'FIREWORKS',effect:'sparks',damage:14,mouth:[35,40],color:'#ff945a'},
 crocodile:{name:'Crocodile',melee:'JAW SNAP',special:'WHIRLPOOL',effect:'whirlpool',damage:18,mouth:[48,55],color:'#69eabb'},
 scorpion:{name:'Scorpion',melee:'PINCER CLIP',special:'SANDSTORM',effect:'sand',damage:16,mouth:[51,60],color:'#cb99ff'},
 kangaroo:{name:'Boxing kangaroo',melee:'UPPERCUT',special:'AIR PUNCH',effect:'punch',damage:18,mouth:[37,43],color:'#ff9769'},
 owl:{name:'Snowy owl',melee:'TALON DIVE',special:'BLIZZARD',effect:'snow',damage:14,mouth:[43,44],color:'#97edff'},
 spinosaurus:{name:'Spinosaurus',melee:'RIVER BITE',special:'TIDAL WAVE',effect:'tide',damage:18,mouth:[42,48],color:'#50d9fe'},
 parasaurolophus:{name:'Parasaurolophus',melee:'CREST SWING',special:'AURORA',effect:'aurora',damage:16,mouth:[44,67],color:'#e1a2ff'},
 pachycephalosaurus:{name:'Pachycephalosaurus',melee:'HEADBUTT',special:'QUAKE',effect:'quake',damage:20,mouth:[37,40],color:'#a0b2ff'},
 carnotaurus:{name:'Carnotaurus',melee:'HORN BASH',special:'LAVA BURST',effect:'lava',damage:18,mouth:[43,47],color:'#ff8256'},
 dilophosaurus:{name:'Dilophosaurus',melee:'CLAW RUSH',special:'ACID RAIN',effect:'acid',damage:16,mouth:[48,65],color:'#ccfa56'},
 ...HOUSEHOLD,
};
for(const [id,[swarm,palette]]of Object.entries({"trex":["fang",["#ff693d","#ffe761","#ff78d1"]],"unicorn":["star",["#ff8ed4","#9cf3ff","#d5a2ff"]],"dragon":["serpent",["#55ecb5","#ffc26e","#f979de"]],"tiger":["bolt",["#73f1ff","#ffe77a","#e68cff"]],"phoenix":["wing",["#ff795c","#ffdf7a","#ff7aca"]],"gorilla":["gem",["#81cbff","#b4a1ff","#ffcd7f"]]})){Object.assign(ANIMALS[id],{swarm,palette,cooldown:2.6});}
for(const a of Object.values(ANIMALS))if(!a.native)a.cooldown=7;
export const DEFAULT_ANIMALS={jj:'trex',michelle:'unicorn'};
export function animalFor(id){return Object.hasOwn(ANIMALS,id)?ANIMALS[id]:ANIMALS.trex;}

// Each child sees every form before the bag refills, without back-to-back repeats.
export class AnimalRewards {
 constructor(random=Math.random){this.random=random;this.bags={};}
 next(role,current){
  const bag=this.bags[role]||=[];
  if(!bag.length){
   bag.push(...Object.keys(ANIMALS));
   for(let i=bag.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  }
  if(bag.length>1&&bag.at(-1)===current)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]];
  return bag.pop();
 }
}
