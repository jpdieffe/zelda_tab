// Original techniques in input order: Super, forward, up, down, charged Attack.
// Each combines a trajectory with a property. The art and in-game guide use
// the same roster as the combat code, including transformations and guests.
export const roster = [
  [0,'Template','ink','f3f3ff','68539b',
    'Ink Splash|burst|pull','Margin Shift|blink|echo','Paper Kite|rise|seek','Carbon Copy|twins|bind','Final Draft|beam|split'],
  [1,'Deep','blade','ffcf66','dc4631',
    'Titan Blade|forge|steel','Flashpoint|thrust|pierce','Sky Arsenal|armory|cut','Earthsplitter|quake|break','Horizon Split|wave|cut'],
  [2,'John','rune','aa95ff','4a41cd',
    'Astral Key|orbit|ward','Prism Gate|beam|pierce','Crown of Stars|rain|restore','Haven Seal|field|heal','Rune Collapse|vortex|burst'],
  [4,'Henry','arrow','7ffed5','087783',
    'Wind Harp|fan|pierce','Thread the Sky|bolt|seek','Silver Rain|rain|split','Snare Strings|trap|pull','Last Note|beam|echo'],
  [5,'Rudolf','star','d0a2ff','6d2ac4',
    'Mirror Clan|twins|cut','Violet Passage|blink|cut','Night Swarm|fan|seek','Shadow Stitch|trap|bind','Thousand Edges|orbit|echo'],
  [6,'Louis','bolt','ffe456','e57419',
    'Storm Mantle|orbit|shock','Volt Tackle|dash|break','Thunderhead|storm|shock','Fault Line|spires|shock','Skybreaker|rise|break'],
  [7,'Firen','flame','ffad36','d82132',
    'Foxfire|orbit|burn','Ember Stampede|dash|burn','Sunfall|meteor|burn','Cinder Pit|trap|burn','Firebird|wave|burn'],
  [8,'Freeze','ice','7ef4ff','2857cf',
    'Snow Globe|burst|ice','Glacier Fang|wave|ice','Diamond Rain|rain|ice','Winter Garden|spires|ice','Polar Star|beam|ice'],
  [9,'Dennis','spiral','64ecfc','1d69d9',
    'Heel Cyclone|arc|pull','Blue Comet|dash|seek','Rising Tide|rise|echo','Tidal Lock|vortex|bind','Twister Drive|wave|spiral'],
  [10,'Woody','claw','ff8bcb','962886',
    'Wild Ambush|blink|break','Tiger Parade|twins|rush','Pouncing Star|rise|rush','Prowler Ring|field|cut','Feral Eclipse|dash|cut'],
  [11,'Davis','fist','66b6ff','3444dd',
    'Pulse Knuckle|burst|shock','Meteor Fists|barrage|rush','Sky Hammer|rise|shock','Gravity Palm|vortex|pull','Dragon Wake|beam|break'],
  [30,'Bandit','knife','ffbc87','983c4d',
    'Cheap Shot|blink|drain','Alley Rush|dash|split','Knife Juggle|rain|cut','Tripwire|trap|cut','Last Laugh|fan|drain'],
  [31,'Hunter','feather','b1ea75','30784a',
    'Falcon Eye|bolt|pierce','Crosswind|fan|split','Hunting Party|storm|seek','Barbed Nest|field|bind','Quarry Mark|barrage|seek'],
  [32,'Mark','chain','ffa35e','ad313b',
    'Iron Hook|bolt|pull','Freight Train|dash|rush','Breaker Swing|arc|shock','Chain Quake|burst|bind','Wrecking Ball|meteor|break'],
  [33,'Jack','disc','fff582','d17824',
    'Spin Cycle|orbit|rush','Skipping Sun|wave|echo','Flash Heel|rise|split','Cutback|twins|shock','Gilt Razor|bolt|cut'],
  [34,'Sorcerer','eye','ce8fff','5935b8',
    'Evil Eye|bolt|drain','Hex Weave|barrage|ice','Astral Inferno|storm|burn','Soul Well|vortex|drain','Forbidden Star|meteor|pull'],
  [35,'Monk','lotus','ffe587','b16b27',
    'Still Water|burst|ward','Temple Bell|wave|break','Golden Lotus|rise|heal','Quiet Ground|field|restore','Hundred Palms|barrage|echo'],
  [36,'Jan','wing','ffaee3','a444b5',
    'Mercy Wings|twins|heal','Dawn Chorus|fan|restore','Star Blessing|rain|heal','Angel Circle|field|ward','Heavenfall|meteor|heal'],
  [37,'Knight','shield','c4e5ff','47619b',
    'Bastion|arc|ward','Iron Charge|dash|ward','Banner Spear|spires|pierce','Castle Keep|trap|break','Oath Cleaver|arc|echo'],
  [38,'Bat','bat','ef78ad','70219c',
    'Blood Moon|orbit|drain','Dusk Flight|blink|seek','Bat Colony|storm|drain','Midnight Roost|field|drain','Night Feast|barrage|drain'],
  [39,'Justin','mask','a798ff','5534a5',
    'False Face|twins|echo','Phantom Knuckle|barrage|shock','Mask Parade|rain|bind','Abyss Step|blink|pull','Evil Grin|wave|drain'],
  [50,'Louis EX','spear','fff988','e55a12',
    'Royal Sweep|arc|split','Thunder Lance|bolt|shock','Sky Cavalry|storm|pierce','Kingdom Fall|spires|break','Solar Joust|dash|pierce'],
  [51,'Firzen','eclipse','7ef5ff','e23c4c',
    'Equinox|twins|fusion','Twin Solstice|beam|fusion','Binary Suns|meteor|fusion','Frostfire Rift|spires|fusion','Season Spiral|vortex|fusion'],
  [52,'Julian','skull','e191ff','7027b8',
    'Void Throne|burst|drain','Doom March|wave|seek','Fallen Kingdom|storm|break','Black Sun|vortex|cut','End of Days|meteor|echo']
].map(([id,name,icon,light,dark,...entries])=>({
  id,name,icon,light:'#'+light,dark:'#'+dark,
  moves:entries.map(entry=>{
    const [title,pattern,trait]=entry.split('|')
    return {title,pattern,trait}
  })
}))

// Only trusted, static strings from the roster are compiled into Lua.
export function rosterModule(){
  const quote=s=>JSON.stringify(s)
  return 'return {\n'+roster.map(({id,name,light,moves},row)=>{
    const actions=moves.map(({title,pattern,trait})=>
      '{title='+quote(title)+',pattern='+quote(pattern)+',trait='+quote(trait)+'}')
    return '['+id+']={name='+quote(name)+',row='+row+',color=0x'+light.slice(1)+','+actions.join(',')+'}'
  }).join(',\n')+'\n}'
}
