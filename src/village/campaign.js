// Each region is one continuous space. X runs east, -Z north, Y up.
export const regions=[
  {
    id:'sv',name:'Sunken Village',watch:'Night of Lanterns',fog:0x213f67,sky:0xa4cbff,
    story:'One year ago, Ren opened the sluice by order of the Shogun. The valley was meant to be empty. Tonight, wearing the scarf Aya left behind, Ren returns to ring the bells that never warned the village.',
    task:'Ring the village bells',places:['Bellbridge','Shrine Hollow','The Plaza','Aqueduct','Warden Bridge'],
    notes:[[1,3,-7],[2,-23,-8],[10,23,-6]],
    patrols:[['sentinel',-20,-7],['scout',21,-7],['ronin',0,-18]],
    boss:'Bridge Warden Tetsuo',quote:'I know that scarf. You opened the gate.',
    defeat:'“Tell the Shogun… the bridge held.” Tetsuo held the stairs until eleven children reached dry ground. The path to the gorge is open.',
    gift:'Shadow Dash',tip:'Dash through danger. Press Jump again in the air to climb the gorge.',
    arena:-31,level:0
  },{
    id:'bm',name:'Bamboo Mist Gorge',watch:'The Silent Bell',fog:0x376965,sky:0xafffe1,
    story:'Abbot Genkai kept the warning bells silent. The monks have hidden their clappers in the canopy. Follow the jade flames up the old watch path.',
    task:'Wake the watchbells',places:['Mist Trail','The Canopy','Cliff Gate','Watchbell Temple'],
    // Terraces alternate between the two walls of the ravine.
    decks:[[0,16,10,10,0],[0,8,5,6,0],[-3,2,10,6,1.8],[-6,-4,5,6,1.8],[-.5,-10,16,6,3.6],[5,-16,5,6,3.6],[3,-22,10,6,5.4],[0,-28,5,6,5.4]],
    bells:[[-5,2,1.8,'Wind'],[5,-10,3.6,'Rain'],[1,-22,5.4,'Thunder']],
    notes:[[3,6,-22],[4,-7,-10]],patrols:[['monk',-3,2],['scout',-3,-10],['monk',4,-21]],
    boss:'Abbot Genkai',quote:'No more shadows. Nothing hides in this temple again.',
    defeat:'“We were told to keep them still. So the enemy would not wake.” The bell sounds across the valley. The first Iron Seal cracks.',
    gift:'Ember Path',tip:'Use the gold rings to grapple between rooftops. Your shadow art now ignites a wider circle.',
    arena:-39,level:5.4
  },{
    id:'cl',name:'Crimson Lantern District',watch:'Second Watch',fog:0x542a47,sky:0xffbfcc,
    story:'Every night the lamplighters light the empty houses. As long as the windows glow, the valley believes the Shogun lives. Hibari, Ren’s teacher, waits across the canal.',
    task:'Silence the lantern towers',places:['Gatehouse','Silk Rooftops','The Armory','Hibari’s Canal'],
    decks:[[0,16,10,10,0],[0,7,6,8,0],[11,3,8,10,3],[11,-6,6,8,3],[0,-10,8,8,5],[-10,-10,8,8,5],[-10,-18,6,8,5],[0,-23,8,8,3],[0,-30,5,6,3]],
    links:[[0,5,11,4],[11,-8,0,-10],[-10,-20,0,-23]],
    bells:[[11,1,3,'Silk'],[-10,-10,5,'Ash'],[0,-24,3,'Glass']],
    notes:[[5,3,14],[6,2,-12],[7,-12,-18]],patrols:[['scout',11,4],['archer',0,-9],['ronin',-10,-15],['sentinel',0,-23]],
    boss:'Matron Hibari',quote:'You always watched the light, Ren. That was my lesson. Look again.',
    defeat:'“I told you the village was empty. By the second bell, I knew. I said nothing.” Hibari vanishes into the eaves. The second Iron Seal falls.',
    gift:'Mist Step',tip:'Walk on the glowing water in the catacombs. Sneak to disappear from distant patrols.',
    arena:-41,level:3
  },{
    id:'fc',name:'Flooded Catacombs',watch:'Third Watch',fog:0x123646,sky:0x72eaff,
    story:'Three hundred and twelve lanterns. One for each name the flood took. The Weaver still folds paper in the dark, waiting for the last of the names to come home.',
    task:'Release the memorial lights',places:['The Sluice','Crypt of Names','Paper Chasm','The Weaver’s Hall','Seal Vault'],
    decks:[[0,16,10,10,0],[-9,4,9,9,0],[8,-4,9,9,0],[-6,-15,9,9,0],[0,-24,8,8,0]],
    bells:[[-9,3,0,'Memory'],[8,-4,0,'Grief'],[-6,-16,0,'Mercy']],
    notes:[[8,10,-1],[9,2,-25]],patrols:[['monk',-8,4],['archer',7,-5],['scout',-5,-15],['ronin',0,-23]],
    boss:'The Lantern Weaver',quote:'That red. She dyed it in my shop.',
    defeat:'“Go up, then. Take her where the water can’t reach.” Beneath the final seal lies the order, signed in Kurosawa’s hand. The spillway opens.',
    gift:'Storm Crest',tip:'The three seals are broken. Parry to recover shadow energy and stun nearby enemies.',
    arena:-36,level:0
  },{
    id:'sp',name:'Sky Pagoda',watch:'Last Watch',fog:0x423654,sky:0xc3c8ff,
    story:'The dead Shogun’s last command was surrender. His retainer hid the death and forged another order. At the summit, Lord Kurosawa still guards an empty suit of armor.',
    task:'Climb the storm shrines',places:['The Ascent','Storm Eaves','Rain Sanctum','Summit'],
    decks:[[0,16,10,10,0],[0,8,5,6,1.7],[0,1,9,8,3.4],[-11,-4,8,8,5],[-11,-12,6,8,6.7],[1,-14,9,8,8],[1,-22,6,8,9.7],[0,-29,8,6,9.7]],
    links:[[0,0,-11,-3],[-11,-14,1,-13]],
    bells:[[0,1,3.4,'Cloud'],[-11,-12,6.7,'Tempest'],[1,-22,9.7,'Dawn']],
    notes:[[11,-13,-2],[12,2,-29]],patrols:[['tengu',2,1],['ronin',-10,-5],['tengu',1,-14],['sentinel',1,-28]],
    boss:'Lord Kurosawa',quote:'He died on the third night. A dead lord’s banner falls. So I kept it flying.',
    defeat:'“Finish it. Let them say the traitor’s shadow took me.”\n\nRen lowers their hand. “No. You’ll say it in daylight.”',
    arena:-40,level:9.7
  }
];

export const saveKey='shogunate3d.campaign.v1';
export function fresh(){
  return {region:0,cleared:0,bells:[0,0,0,0,0],notes:[],defeated:[],checkpoint:null,falls:0,assist:false,muted:false};
}
export function readSave(raw){
  try{
    const s=JSON.parse(raw);
    if(!s||!regions[s.region]||!Number.isInteger(s.cleared)||s.cleared<0||s.cleared>5||s.region>s.cleared||
       !Array.isArray(s.bells)||s.bells.length!==5||!s.bells.every(v=>Number.isInteger(v)&&v>=0&&v<=7)||
       !Array.isArray(s.notes)||!Array.isArray(s.defeated))return null;
    return {...fresh(),...s};
  }catch{return null;}
}
export function deckAt(floors,x,z){
  let best=null;
  for(const f of floors)if(Math.abs(f.x-x)<=f.w/2+.001&&Math.abs(f.z-z)<=f.d/2+.001&&(!best||f.y>best.y))best=f;
  return best;
}
export function terrain(index){
  const r=regions[index];
  const floors=(r.decks||[]).map(([x,z,w,d,y])=>({x,z,w,d,y}));
  if(!index)floors.push({x:0,z:-18,w:5,d:10,y:0});
  floors.push({x:0,z:r.arena,w:16,d:16,y:r.level});
  if(index===3)floors.push({x:0,z:-6,w:30,d:40,y:-.54,water:true});
  return floors;
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function links(index,floors){
  return (regions[index].links||[]).flatMap(([x,z,u,v])=>{
    const a={x,z,y:deckAt(floors,x,z).y},b={x:u,z:v,y:deckAt(floors,u,v).y};
    return [{...a,to:b},{...b,to:a}];
  });
}
