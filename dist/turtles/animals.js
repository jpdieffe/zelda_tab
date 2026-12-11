// Shared by the host, guest controls and question rewards.
export const ANIMALS={
 ninja:{name:'Giant ninja turtle',melee:'ATTACK',special:'',effect:'native',damage:8,cooldown:0,color:'#91ef89',native:true},
 trex:{name:'T-rex',melee:'CRUNCH ALL',altEffect:'crunch',altCooldown:4,special:'FIRE BREATH',effect:'fire',damage:12,cooldown:.55,mouth:[48,63],color:'#ffb34f'},
 unicorn:{name:'Giant unicorn',melee:'RAINBOW WAVE',altEffect:'rainbow',altCooldown:5,special:'RAINBOW LASER',effect:'laser',damage:16,cooldown:.4,mouth:[43,90],color:'#f39aff'},
 dragon:{name:'Dragon',melee:'CLAW SWIPE',special:'DRAGON FIRE',effect:'fire',damage:16,cooldown:.7,mouth:[49,67],color:'#7de0b1'},
 tiger:{name:'Thunder tiger',melee:'POUNCE',special:'CHAIN LIGHTNING',effect:'lightning',damage:12,cooldown:.65,mouth:[42,45],color:'#ffe17a'},
 phoenix:{name:'Phoenix',melee:'TALON STRIKE',special:'FIRE STORM',effect:'feather',damage:10,cooldown:.8,mouth:[30,65],color:'#ff9971'},
 gorilla:{name:'Gorilla',melee:'SMASH',special:'SHOCKWAVE',effect:'shockwave',damage:20,cooldown:.85,mouth:[20,38],color:'#9ddcff'},
 triceratops:{name:"Triceratops",melee:"HORN CHARGE",special:"PRISM HORNS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#80e5b9",swarm:"horn",palette:["#80e5b9","#ffe985","#a697ff"]},
 stegosaurus:{name:"Stegosaurus",melee:"TAIL SWEEP",special:"NEON PLATES",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#ff77c5",swarm:"plate",palette:["#ff77c5","#a5ff79","#76dfff"]},
 ankylosaurus:{name:"Ankylosaurus",melee:"CLUB SWING",special:"GEM METEORS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#a397ff",swarm:"gem",palette:["#a397ff","#ffb971","#91f0e6"]},
 brachiosaurus:{name:"Brachiosaurus",melee:"HEAVY STOMP",special:"AURORA LEAVES",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#77dca0",swarm:"leaf",palette:["#77dca0","#ffee7f","#f6a1ff"]},
 raptor:{name:"Velociraptor",melee:"RAPTOR KICK",special:"NEON CLAWS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#48e1e8",swarm:"claw",palette:["#48e1e8","#ff79b9","#fff381"]},
 pterodactyl:{name:"Pterodactyl",melee:"BEAK STRIKE",special:"CYCLONE WINGS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#ad91ff",swarm:"wing",palette:["#ad91ff","#ffad69","#8affea"]},
 mammoth:{name:"Woolly mammoth",melee:"TUSK SWING",special:"GLACIER STORM",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#83d7ff",swarm:"ice",palette:["#83d7ff","#eeaeff","#fff0a2"]},
 sabertooth:{name:"Saber-tooth cat",melee:"CLAW SWIPE",special:"SOLAR FANGS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#ffbc60",swarm:"fang",palette:["#ffbc60","#ff6a9e","#87f9e5"]},
 wolf:{name:"Moon wolf",melee:"LUNGING BITE",special:"MOON SPIRITS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#9caeff",swarm:"moon",palette:["#9caeff","#8df5ee","#ffb6eb"]},
 bear:{name:"Honey bear",melee:"PAW SWIPE",special:"HONEY STARS",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#ffce70",swarm:"star",palette:["#ffce70","#ff8ea0","#a1edff"]},
 cobra:{name:"King cobra",melee:"ZIP BITE",special:"CHAIN DASH",effect:'dash',damage:16,cooldown:2.6,mouth:[35,55],color:"#78efae",swarm:"serpent",palette:["#78efae","#d5a0ff","#ffe575"]},
 octopus:{name:"Giant octopus",melee:"TENTACLE WHIP",special:"CORAL BUBBLES",effect:'swarm',damage:16,cooldown:2.6,mouth:[35,55],color:"#f295e0",swarm:"bubble",palette:["#f295e0","#75e7ff","#ffcc7d"]},
};
for(const [id,[swarm,palette]]of Object.entries({"trex":["fang",["#ff693d","#ffe761","#ff78d1"]],"unicorn":["star",["#ff8ed4","#9cf3ff","#d5a2ff"]],"dragon":["serpent",["#55ecb5","#ffc26e","#f979de"]],"tiger":["bolt",["#73f1ff","#ffe77a","#e68cff"]],"phoenix":["wing",["#ff795c","#ffdf7a","#ff7aca"]],"gorilla":["gem",["#81cbff","#b4a1ff","#ffcd7f"]]})){Object.assign(ANIMALS[id],{swarm,palette,cooldown:2.6});}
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
