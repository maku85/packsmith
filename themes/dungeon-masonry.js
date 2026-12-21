import * as THREE from 'three';

const box = (k,g,w,h,d,m,x=0,y=0,z=0,turn=0) =>
  k.box(w,h,d,m,{parent:g,at:[x,y,z],rot:[0,turn,0],sharp:true});
const cyl = (k,g,a,b,h,m,x=0,y=0,z=0) =>
  k.cyl(a,b,h,m,{parent:g,at:[x,y,z]});
const shape = (k,g,points,d,m,x=0,y=0,z=0) =>
  k.extrude(points,d,m,{parent:g,at:[x,y,z]});
const profile = (k,g,points,m,x=0,y=0,z=0) =>
  k.lathe(points,m,{parent:g,at:[x,y,z]});
const ring = (k,g,r,t,m,x=0,y=0,z=0,flat=false) =>
  k.torus(r,t,m,{parent:g,at:[x,y,z],rot:[flat ? Math.PI/2 : 0,0,0],sides:12});
const asset = (name, kind, footprint, collider, draw, extra={}) => ({
  name, kind, footprint, collider, ...extra, build(k) {
    const g = new THREE.Group();
    draw(k,g);
    return g;
  },
});
const prop = (n,f,c,d,e) => asset(n,'prop',f,c,d,e);
const structure = (n,f,c,d,e) => asset(n,'structure',f,c,d,e);
const tile = (n,d,e) => asset(n,'tile',[1,1],undefined,d,e);

function paving(k,g,pattern='ashlar') {
  k.slab(g,'grout');
  const rows = pattern === 'flags' ? 2 : 3;
  for (let r=0;r<rows;r++) {
    const cuts = (r+k.variant)%2 ? [-.49,-.14,.28,.49] : [-.49,-.30,.16,.49];
    for (let i=1;i<cuts.length;i++) {
      const l=cuts[i-1]+.006, h=cuts[i]-.006;
      const z=-.5+(r+.5)/rows, half=.5/rows-.012;
      const m=['slate','flag','slate','ash'][(i+r*2+k.variant)%4];
      shape(k,g,[[l,z-half],[h-.02,z-half],[h,z-half+.03],[h,z+half-.03],[h-.035,z+half],[l,z+half]],
        .027,m,0,.026,0).rotation.x=Math.PI/2;
    }
  }
}

function masonry(k,g,damage=false) {
  box(k,g,1,2.7,.32,'grout');
  for (const z of [-.175,.175]) {
    for (let row=0;row<8;row++) {
      const cuts=(row+k.variant)%2 ? [-.5,-.32,.16,.5] : [-.5,-.08,.32,.5];
      for (let i=1;i<cuts.length;i++) {
        const l=cuts[i-1]+.008, r=cuts[i]-.008, y=.13+row*.301;
        const m=damage && (i+row)%5===0 ? 'soot' : ['slate','ash','slate','flag'][(i+2*row+k.variant)%4];
        shape(k,g,[[l,y+.025],[l+.025,y],[r-.025,y],[r,y+.037],[r-.012,y+.278],[l+.019,y+.285]],
          .043,m,0,0,z-.021);
      }
    }
  }
  for (const y of [.014,2.55]) {
    box(k,g,1,.115,.41,'trim',0,y);
    box(k,g,1,.028,.43,'ash',0,y+.105);
  }
}

function arch(k,g,span=1.42) {
  const opening=.5, spring=1.68, outer=.70;
  const pier=(span/2-opening)/2;
  for (const side of [-1,1]) {
    const x=side*(opening+pier);
    box(k,g,pier*2,1.71,.32,'slate',x);
    box(k,g,pier*2+.055,.16,.43,'trim',x);
    for (let r=0;r<5;r++) box(k,g,pier*2,.24,.393,r%2?'ash':'flag',x,.175+r*.3);
  }
  const point=(r,a)=>[r*Math.cos(a),spring+r*Math.sin(a)];
  for (let i=0;i<11;i++) {
    const a=i*Math.PI/11+.012,b=(i+1)*Math.PI/11-.012;
    shape(k,g,[point(opening,a),point(outer,a),point(outer,b),point(opening,b)],
      .42,i===5?'trim':i%3?'ash':'flag',0,0,-.21);
  }
}

function boards(k,g,width,depth,y) {
  for (let i=0;i<5;i++)
    box(k,g,width,.052,depth/5-.009,i%2?'oak':'grain',0,y,(i-2)*depth/5);
}
function table(k,g,w,d,h) {
  boards(k,g,w,d,h-.052);
  for (const x of [-w*.40,w*.40]) {
    box(k,g,.10,h-.045,d*.64,'oak',x);
    box(k,g,.19,.075,d*.88,'grain',x);
  }
  box(k,g,w*.83,.10,.08,'oak',0,h*.37);
}
function vessel(k,g,m,x=0,y=0,z=0,r=.12,h=.29) {
  profile(k,g,[[0,0],[r*.67,0],[r*.74,h*.11],[r,h*.42],[r*.86,h*.68],
    [r*.43,h*.80],[r*.46,h*.94],[r*.58,h],[r*.37,h],[r*.32,h*.82]],
    m,x,y,z);
  ring(k,g,r*.86,.009,'patina',x,y+h*.68,z,true);
}
function candle(k,g,x,y,z,h=.21) {
  cyl(k,g,.025,.042,.022,'iron',x,y,z);
  cyl(k,g,.022,.023,h,'wax',x,y+.022,z);
  k.cone(.020,.058,'glowEmber',{parent:g,at:[x,y+h+.021,z],sides:6});
}
function smithwork(k,g,w,h,d,y=0) {
  for (const x of [-w/2,w/2]) box(k,g,.052,h,d,'iron',x,y);
  for (const yy of [y+.09,y+h-.095]) {
    box(k,g,w,.065,d,'patina',0,yy);
    for (const x of [-w*.42,w*.42])
      cyl(k,g,.024,.027,.02,'iron',x,yy+.018,d*.45);
  }
}
function book(k,g,w,h,d,x,y,z,m='cloth') {
  box(k,g,w,h,d,m,x,y,z);
  box(k,g,w*.77,h*.68,d+.004,'wax',x+.014,y+h*.16,z);
  box(k,g,.026,h,d+.009,m,x-w*.43,y,z);
}
function sword(k,g,x,y,z,length=.7) {
  shape(k,g,[[-.033,0],[.033,0],[.034,length*.85],[0,length],[-.034,length*.85]],.023,'steel',x,y,z);
  box(k,g,.21,.035,.041,'patina',x,y-.031,z);
  box(k,g,.043,.115,.039,'leather',x,y-.14,z);
  ring(k,g,.031,.011,'patina',x,y-.148,z);
}
function carvedStone(k,g,w,d,h) {
  box(k,g,w,.11,d,'trim');
  box(k,g,w-.12,h-.20,d-.11,'slate',0,.106);
  box(k,g,w+.025,.096,d+.025,'ash',0,h-.097);
  for(const x of [-w*.34,w*.34]) box(k,g,.09,h-.205,.052,'trim',x,.107,d*.46);
}
function textile(k,g,w,h,top,m='cloth') {
  shape(k,g,[[-w/2,top],[-w/2,top-h],[0,top-h+.15],[w/2,top-h],[w/2,top]],.027,m);
  for(const side of [-1,1]) box(k,g,.023,h-.12,.012,'thread',side*(w/2-.055),top-h+.11,.026);
  shape(k,g,[[0,top-.24],[.095,top-.39],[0,top-.56],[-.095,top-.39]],.009,'thread',0,0,.027);
}
function crystal(k,g,r,h,x,y,z,m='gem') {
  cyl(k,g,r*.70,r,h*.76,m,x,y,z);
  k.cone(r*.70,h*.24,m,{parent:g,at:[x,y+h*.76,z]});
}
function chest(k,g,open=false) {
  boards(k,g,.89,.53,.066);
  for(const x of [-.416,.416]) box(k,g,.058,.33,.53,'oak',x,.062);
  for(const z of [-.24,.24]) {
    box(k,g,.84,.325,.061,'grain',0,.064,z);
    box(k,g,.87,.047,.07,'oak',0,.125,z);
  }
  for (const x of [-.31,.31]) for(const z of [-.279,.279])
    box(k,g,.052,.33,.025,'iron',x,.06,z);
  box(k,g,.12,.13,.032,'patina',0,.245,.281);
  ring(k,g,.033,.009,'iron',0,.312,.306);
  if (open) {
    box(k,g,.89,.35,.072,'oak',0,.395,-.25);
    for(const x of [-.31,.31]) box(k,g,.052,.35,.018,'iron',x,.40,-.204);
  } else {
    boards(k,g,.89,.55,.39);
    for(const x of [-.31,.31]) box(k,g,.052,.027,.55,'iron',x,.443);
  }
}

// A seven metre room can be roofed with one metre slices and closed with two end walls.
const vaultPoint = (angle, inset=0) =>
  [(3.5-inset)*Math.cos(angle), (1.72-inset)*Math.sin(angle)];
function vaultCourse(k, g, depth, rib=false) {
  const segments = 16;
  for (let i=0;i<segments;i++) {
    const a=i*Math.PI/segments, b=(i+1)*Math.PI/segments;
    const seam = rib ? .004 : .002;
    const recess = rib ? .12 : 0;
    shape(k,g,[
      vaultPoint(a+seam,recess), vaultPoint(b-seam,recess),
      vaultPoint(b-seam,-.105), vaultPoint(a+seam,-.105),
    ],depth,rib?(i===8?'trim':'ash'):['slate','flag','soot'][(i*5+k.variant)%3]);
  }
}
function relief(k,g) {
  box(k,g,2.25,1.08,.14,'soot');
  for(const x of [-1.10,1.10]) {
    box(k,g,.105,1.10,.21,'trim',x);
    box(k,g,.17,.105,.25,'ash',x);
  }
  for(const y of [.018,1.01]) box(k,g,2.23,.077,.23,'trim',0,y);
  for(const off of [-.70,0,.70]){
    const frame=[[-.28,.19],[.28,.19],[.28,.72],[0,.94],[-.28,.72]];
    shape(k,g,frame,.062,'slate',off,0,.092);
    shape(k,g,frame.map(([x,y])=>[x*.81,y*.89+.048]),.031,'grout',off,0,.126);
    const motif=off===0 ? [[0,.78],[.091,.52],[0,.29],[-.091,.52]]
      : [[-.012,.76],[.11,.6],[.085,.45],[.008,.35],[-.08,.48],[-.103,.61]];
    shape(k,g,motif,.029,'patina',off,0,.151);
    ring(k,g,.126,.011,'trim',off,.53,.176);
  }
}

function rod(k,g,from,to,r,role) {
  const start = new THREE.Vector3(...from);
  const direction = new THREE.Vector3(...to).sub(start);
  const part = k.cyl(r,r,direction.length(),role,{parent:g,at:from,sides:5});
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
}

function cornerWeb(k,g,w,h) {
  const anchor = [-w/2,h,0];
  const rays = [[w/2,h,0],[w*.42,h*.55,0],[w*.13,h*.21,0],[-w*.23,h*.06,0],[-w/2,0,0]];
  for(const end of rays) rod(k,g,anchor,end,.003,'silk');
  for(const fraction of [.26,.47,.69,.88]){
    const points = rays.map((end,j)=>anchor.map((value,axis)=>{
      return value+(end[axis]-value)*(fraction+(j%2)*.027);
    }));
    for(let i=1;i<points.length;i++) rod(k,g,points[i-1],points[i],.0024,'silk');
  }
}

function writingQuill(k,g,x,y,z) {
  rod(k,g,[x,y,z],[x+.22,y+.085,z],.007,'patina');
  shape(k,g,[[.048,.025],[.108,.066],[.232,.105],[.276,.098],[.236,.066],[.163,.041]],
    .008,'silk',x,y,z);
}

export const ASSETS = [
  tile('tile-floor',(k,g)=>paving(k,g),{variants:3}),
  tile('tile-cracked',(k,g)=>{
    paving(k,g,'flags');
    shape(k,g,[[-.38,-.16],[-.12,-.07],[-.046,.10],[.19,.17],[-.045,.082],[-.093,-.092]],.006,'grout',0,.031).rotation.x=Math.PI/2;
  }),
  tile('tile-moss',(k,g)=>{
    paving(k,g);
    for(const [x,z,r] of [[-.27,.24,.14],[.19,-.05,.11],[.28,.14,.08]]) {
      k.blob(r,'moss',{parent:g,at:[x,.024,z],scale:[1,.11,.73],detail:0});
    }
  }),
  tile('tile-grate',(k,g)=>{
    k.slab(g,'grout');
    for(const s of [-1,1]) {
      box(k,g,.14,.037,1,'slate',s*.43);
      box(k,g,.73,.037,.14,'slate',0,0,s*.43);
    }
    for(let i=-3;i<=3;i++) box(k,g,.028,.032,.73,'iron',i*.102,.019);
    for(const z of [-.25,.25]) box(k,g,.74,.03,.044,'patina',0,.019,z);
  }),
  tile('tile-water',(k,g)=>{
    k.slab(g,'water',-.075);
    for(const [x,z] of [[-.32,-.22],[.19,.15],[.27,-.32]])
      box(k,g,.19,.004,.012,'waterLight',x,-.071,z);
  }),
  tile('tile-carpet',(k,g)=>{
    paving(k,g);
    box(k,g,.74,.014,1,'cloth',0,.024);
    for(const x of [-.323,.323]) box(k,g,.025,.007,1,'thread',x,.037);
    for(const z of [-.32,0,.32]) {
      shape(k,g,[[0,z-.10],[.09,z],[0,z+.10],[-.09,z]],.004,'thread',0,.042).rotation.x=Math.PI/2;
    }
  }),
  tile('tile-rune',(k,g)=>{
    paving(k,g,'flags');
    cyl(k,g,.38,.42,.032,'trim',0,.014);
    ring(k,g,.30,.011,'gem',0,.047,0,true);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(k,g,.024,.009,.118,'gem',Math.sin(a)*.21,.046,Math.cos(a)*.21,a);
    }
  }),
  tile('tile-drain',(k,g)=>{
    paving(k,g,'flags');
    cyl(k,g,.224,.24,.028,'iron',0,.014);
    ring(k,g,.175,.017,'patina',0,.048,0,true);
    for(let i=-2;i<=2;i++) box(k,g,.022,.021,.28, 'grout', i*.050,.037);
  }),
  structure('wall-straight',[1,.44],[1,2.7,.39],(k,g)=>masonry(k,g),{variants:2}),
  structure('wall-scarred',[1,.44],[1,2.7,.39],(k,g)=>masonry(k,g,true)),
  structure('wall-niche',[1,.51],[1,2.7,.42],(k,g)=>{
    box(k,g,1,2.7,.26,'grout',0,0,-.08);
    for(const x of [-.38,.38]) box(k,g,.24,2.7,.44,'slate',x);
    box(k,g,.55,.72,.44,'ash');
    box(k,g,.55,.84,.42,'slate',0,1.86);
    box(k,g,.64,.078,.49,'trim',0,.72,.03);
    for(let i=0;i<5;i++){
      const a=i*Math.PI/4;
      box(k,g,.10,.065,.09,'ash',Math.cos(a)*.26,1.60+Math.sin(a)*.28,.165);
    }
    box(k,g,1,.10,.45,'trim',0,2.55);
  }),
  structure('wall-barred',[1,.45],[1,2.7,.43],(k,g)=>{
    for(const x of [-.37,.37]) box(k,g,.26,2.7,.39,'slate',x);
    for(const y of [0,1.88]) box(k,g,1,.82,.39,'slate',0,y);
    for(const y of [.82,1.8]) box(k,g,.64,.077,.46,'trim',0,y);
    for(let i=-2;i<=2;i++) cyl(k,g,.022,.026,1.03,'iron',i*.102,.83,0);
    box(k,g,.58,.057,.058,'patina',0,1.36);
  }),
  structure('wall-return',[1,1],[
    {size:[1,2.7,.39],at:[0,1.35,-.3]}, {size:[.39,2.7,.81],at:[-.3,1.35,.10]},
  ],(k,g)=>{
    const a=new THREE.Group(),b=new THREE.Group();
    masonry(k,a); masonry(k,b);
    a.position.z=-.30; b.position.x=-.30; b.rotation.y=Math.PI/2; g.add(a,b);
  }),
  structure('archway',[1.48,.46],[
    {size:[.26,1.72,.44],at:[-.606,.86,0]}, {size:[.26,1.72,.44],at:[.606,.86,0]},
    {size:[1.32,.19,.41],at:[0,2.28,0]},
  ],(k,g)=>arch(k,g)),
  structure('arch-broad',[2.06,.54],[
    {size:[.34,1.94,.50],at:[-.90,.86,0]}, {size:[.34,1.94,.50],at:[.90,.86,0]},
    {size:[1.89,.19,.41],at:[0,2.58,0]},
  ],(k,g)=>{
    const inner=new THREE.Group(); arch(k,inner); inner.scale.set(1.40,1.13,1.16); g.add(inner);
  }),
  structure('door-oak',[1.05,.28],[1,2.16,.19],(k,g)=>{
    for(let i=-2;i<=2;i++) box(k,g,.195,2.16,.138,i%2?'oak':'grain',i*.20);
    smithwork(k,g,.98,2.15,.18);
    box(k,g,.19,.16,.053,'iron',.28,1.02,.087);
    ring(k,g,.06,.015,'patina',.28,1.07,.139);
    for(const y of [.41,1.61]) box(k,g,.91,.061,.048,'patina',0,y,.07);
  }),
  structure('portcullis',[1.31,.27],[1.27,2.32,.23],(k,g)=>{
    for(let i=-3;i<=3;i++){
      box(k,g,.044,2.16,.06,'iron',i*.18,.12);
      k.cone(.034,.12,'steel',{parent:g,at:[i*.18,.13,0],rot:[0,0,Math.PI],sides:4});
    }
    for(const y of [.53,1.16,1.85,2.23]) box(k,g,1.26,.084,.085,'patina',0,y);
    for(const x of [-.60,.60]) box(k,g,.095,2.32,.21,'trim',x);
  }),
  structure('pillar-round',[.76,.76],[.71,2.68,.71],(k,g)=>{
    box(k,g,.70,.13,.70,'trim');
    cyl(k,g,.27,.325,.16,'ash',0,.13);
    for(let i=0;i<6;i++) cyl(k,g,.23,.244,.308,i%2?'slate':'ash',0,.286+i*.311);
    cyl(k,g,.32,.25,.16,'trim',0,2.15);
    box(k,g,.70,.34,.70,'trim',0,2.31);
    box(k,g,.75,.041,.75,'ash',0,2.65);
  }),
  structure('pillar-square',[.80,.80],[.76,2.7,.76],(k,g)=>{
    carvedStone(k,g,.71,.71,2.68);
    for(const x of [-.29,.29]) for(const z of [-.29,.29])
      box(k,g,.075,2.38,.075,'ash',x,.14,z);
    box(k,g,.79,.055,.79,'trim',0,2.64);
  }),
  structure('pillar-broken',[.82,.82],[.70,1.2,.70],(k,g)=>{
    box(k,g,.73,.14,.73,'trim');
    for(let i=0;i<4;i++) cyl(k,g,.26,.279,.231,i%2?'ash':'slate',0,.14+i*.234);
    k.blob(.30,'ash',{parent:g,at:[.03,1.04,-.01],scale:[1,.56,1],detail:1});
  }),
  structure('vault-span',[7.24,1],false,(k,g)=>{
    // The thin backing closes the joints between the visible voussoirs.
    const bottom=Array.from({length:17},(_,i)=>vaultPoint(i*Math.PI/16,-.075));
    const top=Array.from({length:17},(_,i)=>vaultPoint((16-i)*Math.PI/16,-.107));
    shape(k,g,[...bottom,...top],1,'grout');
    vaultCourse(k,g,.993);
  },{variants:2}),
  structure('vault-rib',[7.24,.23],false,(k,g)=>vaultCourse(k,g,.225,true)),
  structure('vault-end',[7.24,.34],false,(k,g)=>{
    const outline=Array.from({length:17},(_,i)=>vaultPoint(i*Math.PI/16,-.106));
    shape(k,g,outline,.30,'slate');
    for(let i=1;i<=5;i++){
      const y=i*.265, extent=3.48*Math.sqrt(1-(y/1.76)**2)-.08;
      box(k,g,extent*2,.021,.014,'grout',0,y,.155);
      for(let x=-extent+.31+i%2*.18;x<extent-.10;x+=.64)
        box(k,g,.014,.243,.012,'grout',x,y-.241,.156);
    }
  }),
  structure('ceiling-beam',[3.03,.30],false,(k,g)=>{
    box(k,g,3.015,.19,.24,'oak');
    box(k,g,3.015,.038,.259,'grain');
    for(const x of [-1.27,0,1.27]){
      box(k,g,.12,.199,.267,'iron',x);
      for(const z of [-.137,.137]) k.blob(.018,'patina',{parent:g,at:[x,.104,z],detail:0});
    }
  }),
  structure('wall-relief',[2.33,.27],false,relief),
  prop('wall-medallion',[.82,.20],false,(k,g)=>{
    ring(k,g,.331,.054,'trim',0,.39,.051);
    ring(k,g,.254,.015,'patina',0,.39,.091);
    shape(k,g,[[0,.64],[.072,.45],[.235,.39],[.072,.33],[0,.14],[-.072,.33],[-.235,.39],[-.072,.45]],
      .052,'patina',0,0,.071);
    k.blob(.070,'glowGem',{parent:g,at:[0,.39,.11],scale:[1,1,.62],detail:1});
  }),
  prop('stone-plinth',[.57,.57],[.54,.46,.54],(k,g)=>carvedStone(k,g,.52,.52,.47)),
  prop('fragmented-tablet',[.63,.37],false,(k,g)=>{
    const fragments=[
      [[-.29,0],[-.10,0],[-.14,.20],[-.25,.25],[-.31,.15]],
      [[-.054,0],[.25,0],[.28,.18],[.13,.32],[-.06,.22]],
    ];
    for(const points of fragments) shape(k,g,points,.092,'trim');
    for(const [x,y,w] of [[-.20,.15,.13],[.11,.095,.21],[.13,.157,.16],[.09,.22,.12]])
      box(k,g,w,.012,.008,'soot',x,y,.046);
  }),
  prop('oil-lamp',[.35,.27],false,(k,g)=>{
    profile(k,g,[[0,0],[.069,0],[.119,.061],[.113,.092],[0,.094]],'terracotta',-.035,0,0);
    shape(k,g,[[.015,.05],[.158,.06],[.135,.091],[.019,.089]],.085,'terracotta');
    k.cone(.022,.073,'glowEmber',{parent:g,at:[.133,.083,0],sides:6});
  }),
  prop('supply-tray',[.58,.40],false,(k,g)=>{
    box(k,g,.57,.037,.39,'oak');
    for(const z of [-.185,.185]) box(k,g,.565,.064,.025,'grain',0,.026,z);
    box(k,g,.07,.07,.36,'oak',-.244,.021);
    box(k,g,.07,.07,.36,'oak',.244,.021);
    book(k,g,.20,.045,.247,-.115,.037,0,'leather');
    vessel(k,g,'glass',.14,.037,-.054,.06,.16);
    vessel(k,g,'terracotta',.13,.037,.098,.058,.18);
  }),
  structure('ceiling-flat',[1,1],false,(k,g)=>{
    box(k,g,1,.12,1,'grout');
    for(const x of [-.25,.25]) for(const z of [-.25,.25]) box(k,g,.492,.05,.492,'soot',x,-.03,z);
  }),
  structure('ceiling-vault',[1,1],false,(k,g)=>{
    box(k,g,1,.13,1,'grout',0,.18);
    for(let i=0;i<7;i++){
      const a=i*Math.PI/6, x=.40*Math.cos(a);
      box(k,g,.19,.112,.984,i%2?'soot':'slate',x,.19*Math.sin(a),0);
    }
  }),
  structure('stairs',[1,1],Array.from({length:4},(_,i)=>{
    const height=.14*(i+1)+.019;
    return {size:[1,height,.25],at:[0,height/2,-.375+i*.25]};
  }),(k,g)=>{
    for(let i=0;i<4;i++) {
      box(k,g,1,.14*(i+1),.247,'slate',0,0,-.375+i*.25);
      box(k,g,.995,.019,.251,'trim',0,.14*(i+1),-.375+i*.25);
    }
  }),
  structure('altar',[1.6,.89],[1.57,.96,.85],(k,g)=>{
    carvedStone(k,g,1.51,.79,.88);
    box(k,g,1.46,.049,.79,'trim',0,.88);
    shape(k,g,[[-.45,.91],[.45,.91],[.32,.32],[0,.24],[-.32,.32]],.011,'cloth',0,0,.406);
    ring(k,g,.12,.012,'thread',0,.58,.42);
    candle(k,g,-.53,.929,.14,.17); candle(k,g,.53,.929,.14,.24);
  }),
  structure('sarcophagus',[1.87,.86],[1.79,.67,.81],(k,g)=>{
    carvedStone(k,g,1.73,.79,.64);
    const lid=[[-.86,-.20],[-.57,-.37],[.55,-.33],[.87,-.21],[.87,.21],[.55,.33],[-.57,.37],[-.86,.20]];
    shape(k,g,lid,.105,'trim',0,.682).rotation.x=Math.PI/2;
    for(const x of [-.51,0,.51]) ring(k,g,.095,.013,'patina',x,.688,0,true);
  }),
  structure('burial-recess',[1.33,.75],[1.25,1.53,.68],(k,g)=>{
    carvedStone(k,g,1.21,.62,.48);
    for(const x of [-.51,.51]) box(k,g,.18,1.09,.65,'trim',x,.46);
    box(k,g,1.22,.16,.67,'ash',0,1.41);
    box(k,g,1.01,1.01,.14,'soot',0,.45,-.22);
    vessel(k,g,'terracotta',0,.48,0,.20,.50);
  }),
  structure('cistern',[1.54,1.28],[1.51,.56,1.22],(k,g)=>{
    box(k,g,1.51,.33,1.22,'slate');
    box(k,g,1.26,.014,.96,'water',0,.333);
    for(const z of [-.54,.54]) box(k,g,1.52,.23,.14,'trim',0,.325,z);
    for(const x of [-.69,.69]) box(k,g,.14,.23,.95,'trim',x,.325);
    for(const [x,z] of [[.25,.2],[-.30,-.20],[.39,-.29]])
      box(k,g,.24,.007,.015,'waterLight',x,.347,z);
  }),
  prop('wall-torch',[.28,.34],false,(k,g)=>{
    shape(k,g,[[0,0],[.13,.14],[.10,.42],[-.10,.42],[-.13,.14]],.04,'iron',0,0,.115);
    box(k,g,.09,.08,.20,'patina',0,.22,.036);
    profile(k,g,[[0,0],[.034,0],[.049,.19],[.093,.24],[.085,.30],[0,.30]],'iron',0,.14,-.053);
    k.flame(.069,.21,'glowEmber',{parent:g,at:[0,.427,-.053],tongues:4});
  },{light:true}),
  prop('brazier',[.69,.69],[.55,.72,.55],(k,g)=>{
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3;
      box(k,g,.095,.46,.085,'iron',.185*Math.cos(a),0,.185*Math.sin(a),a);
    }
    profile(k,g,[[0,0],[.11,0],[.21,.055],[.31,.17],[.31,.225],[.282,.225],[.266,.15],[0,.052]],'iron',0,.43);
    ring(k,g,.301,.022,'patina',0,.641,0,true);
    for(const [x,z,r] of [[-.105,.09,.07],[.09,-.08,.085],[.06,.12,.064]]) {
      k.blob(r,'soot',{parent:g,at:[x,.59,z],scale:[1,.8,1],detail:0});
    }
    k.flame(.112,.32,'glowEmber',{parent:g,at:[.02,.617,0],tongues:5});
  },{light:true}),
  prop('candelabra',[.59,.48],[.35,.90,.35],(k,g)=>{
    profile(k,g,[[0,0],[.17,0],[.17,.039],[.055,.084],[.034,.68],[.075,.73],[.075,.77],[0,.77]],'iron');
    box(k,g,.49,.038,.06,'patina',0,.59);
    for(const x of [-.21,.21]) {
      cyl(k,g,.039,.028,.095,'iron',x,.608,0);
      candle(k,g,x,.70,0,.123);
    }
    candle(k,g,0,.767,0,.18);
  },{light:true}),
  prop('candle-trio',[.32,.24],false,(k,g)=>{
    box(k,g,.30,.027,.21,'iron');
    for(const [x,z,h] of [[-.085,-.028,.105],[.004,.036,.165],[.092,-.041,.13]]) candle(k,g,x,.027,z,h);
  }),
  prop('hanging-lantern',[.34,.34],false,(k,g)=>{
    cyl(k,g,.127,.144,.048,'iron');
    cyl(k,g,.100,.102,.248,'gem',0,.044);
    for(const x of [-.09,.09]) for(const z of [-.079,.079]) box(k,g,.027,.275,.027,'iron',x,.035,z);
    cyl(k,g,.038,.145,.096,'patina',0,.294);
    ring(k,g,.048,.011,'iron',0,.421,0);
  }),
  prop('wall-banner',[.77,.27],false,(k,g)=>{
    textile(k,g,.67,1.08,1.12);
    box(k,g,.78,.045,.045,'iron',0,1.108,.005);
    for(const x of [-.39,.39]) k.blob(.039,'patina',{parent:g,at:[x,1.13,0],detail:0});
  }),
  prop('banner',[.74,.61],[.41,2.1,.33],(k,g)=>{
    box(k,g,.46,.086,.40,'trim');
    cyl(k,g,.033,.052,2.13,'iron',0,.085,0);
    textile(k,g,.58,1.01,2.03);
    box(k,g,.69,.038,.052,'patina',0,2.02,.014);
    k.cone(.075,.12,'patina',{parent:g,at:[0,2.205,0],sides:6});
  }),
  prop('table',[1.42,.77],[1.37,.79,.72],(k,g)=>table(k,g,1.38,.73,.79)),
  prop('workbench',[1.73,.80],[1.66,.92,.79],(k,g)=>{
    table(k,g,1.69,.78,.91);
    box(k,g,1.32,.11,.44,'grain',0,.22);
    for(const x of [-.50,.50]) box(k,g,.08,.79,.086,'iron',x,.10,.34);
    box(k,g,.23,.10,.15,'iron',.53,.909,.20);
    box(k,g,.062,.063,.20,'patina',.54,.935,.282);
  }),
  prop('bench',[1.25,.48],[1.21,.46,.43],(k,g)=>{
    table(k,g,1.20,.43,.46);
    for(const x of [-.48,.48]) box(k,g,.086,.32,.073,'oak',x,.44,-.16);
    box(k,g,1.20,.14,.065,'grain',0,.655,-.16);
  }),
  prop('stool',[.46,.46],[.42,.46,.42],(k,g)=>{
    for(const x of [-.14,.14]) for (const z of [-.14,.14])
      box(k,g,.063,.38,.063,'oak',x,0,z);
    if(k.variant) cyl(k,g,.207,.19,.075,'grain',0,.38);
    else boards(k,g,.40,.39,.38);
  },{variants:2}),
  prop('wall-shelf',[1.06,.39],false,(k,g)=>{
    boards(k,g,1.04,.36,.25);
    for(const x of [-.36,.36]) shape(k,g,[[-.044,0],[.044,0],[.044,.26],[-.044,.26]],.25,'oak',x,0,-.17);
  }),
  prop('bookshelf',[1.20,.49],[1.16,1.76,.46],(k,g)=>{
    box(k,g,1.13,1.72,.063,'oak',0,0,-.198);
    for(const x of [-.55,.55]) box(k,g,.08,1.76,.449,'oak',x);
    for(const y of [.04,.59,1.14,1.71]) boards(k,g,1.1,.43,y);
    for(const [x,y,w,h,m] of [[-.39,.09,.14,.29,'cloth'],[-.22,.09,.16,.34,'leather'],[.31,.09,.17,.22,'moss'],
      [-.36,.64,.20,.27,'leather'],[.20,.64,.24,.31,'cloth'],[.41,.64,.13,.36,'moss']])
      book(k,g,w,h,.25,x,y,.036,m);
    vessel(k,g,'terracotta',-.29,1.192,.02,.112,.29);
    for(let j=0;j<3;j++) book(k,g,.33-j*.04,.047,.22,.27,1.193+j*.049,.04,'leather');
  }),
  prop('alchemy-shelf',[1.10,.49],[1.07,1.48,.45],(k,g)=>{
    for(const x of [-.51,.51]) box(k,g,.081,1.46,.42,'oak',x);
    box(k,g,1.07,1.45,.052,'grain',0,0,-.183);
    for(const y of [.09,.57,1.04,1.43]) boards(k,g,1.04,.42,y);
    for(const [x,y,r,h,m] of [[-.32,.142,.12,.31,'gem'],[.10,.142,.18,.35,'terracotta'],
      [-.33,.622,.10,.29,'glass'],[-.02,.622,.11,.23,'gem'],[.34,.622,.10,.28,'glass']])
      vessel(k,g,m,x,y,0,r,h);
    book(k,g,.32,.080,.24,.18,1.092,.028,'cloth');
  }),
  prop('bedroll',[1.48,.73],false,(k,g)=>{
    box(k,g,1.42,.042,.65,'leather');
    box(k,g,1.24,.102,.56,'cloth',-.02,.031);
    k.cyl(.107,.107,.55,'cloth',{parent:g,at:[-.55,.109,-.275],rot:[Math.PI/2,0,0]});
    for(const z of [-.19,.19]) ring(k,g,.11,.012,'thread',-.55,.110,z);
    box(k,g,.32,.068,.37,'wax',.43,.130);
  }),
  prop('chest',[.93,.62],[.88,.47,.56],(k,g)=>chest(k,g)),
  prop('chest-open',[.93,.62],[.89,.43,.56],(k,g)=>chest(k,g,true)),
  prop('crate',[.63,.63],[.60,.62,.60],(k,g)=>{
    box(k,g,.54,.56,.54,'oak');
    for(const x of [-.265,.265]) for(const z of [-.265,.265])
      box(k,g,.072,.605,.072,'grain',x,0,z);
    for(const z of [-.282,.282]){
      for(const y of [.075,.47]) box(k,g,.57,.084,.057,'grain',0,y,z);
      shape(k,g,[[-.235,.15],[-.17,.115],[.219,.415],[.165,.46]],.047,'grain',0,0,z);
    }
  }),
  prop('barrel',[.61,.61],[.60,.72,.60],(k,g)=>{
    profile(k,g,[[0,0],[.205,0],[.234,.09],[.281,.35],[.234,.64],[.205,.72],[0,.72]],'oak');
    for(const [r,y] of [[.244,.11],[.28,.34],[.245,.61]]) ring(k,g,r,.017,'iron',0,y,0,true);
    cyl(k,g,.044,.045,.027,'grain',.090,.719,-.032);
  }),
  prop('sack-pile',[.87,.76],[.71,.38,.60],(k,g)=>{
    for(const [x,z,r] of [[-.17,.13,.25],[.16,-.13,.24],[.20,.19,.19]]) {
      k.blob(r,'canvas',{parent:g,at:[x,.177,z],scale:[.97,.78,.81],detail:1,lumpy:.15});
      cyl(k,g,.035,.071,.061,'canvas',x,.328,z);
      ring(k,g,.042,.009,'thread',x,.352,z,true);
    }
  }),
  prop('urn',[.48,.48],[.43,.69,.43],(k,g)=>vessel(k,g,k.variant?'slate':'terracotta',0,0,0,.22,.684),{variants:2}),
  prop('amphora',[.55,.49],[.43,.72,.43],(k,g)=>{
    vessel(k,g,'terracotta',0,0,0,.21,.70);
    for(const x of [-.187,.187]) ring(k,g,.115,.023,'terracotta',x,.457,.012);
  }),
  prop('ewer',[.43,.37],false,(k,g)=>{
    vessel(k,g,'patina',0,0,0,.137,.355);
    ring(k,g,.104,.018,'iron',-.126,.228,0);
    shape(k,g,[[.068,.235],[.21,.356],[.23,.363],[.081,.309]],.083,'patina');
  }),
  prop('cup-set',[.40,.26],false,(k,g)=>{
    box(k,g,.38,.023,.24,'oak');
    for(const [x,z] of [[-.11,-.042],[.03,.04],[.115,-.047]]) {
      profile(k,g,[[0,0],[.037,0],[.053,.11],[.045,.11],[.039,.021],[0,.019]],'patina',x,.023,z);
    }
  }),
  prop('bowl',[.32,.32],false,(k,g)=>{
    profile(k,g,[[0,0],[.073,0],[.125,.062],[.148,.111],[.13,.111],[.109,.066],[.055,.022],[0,.020]],'terracotta');
    ring(k,g,.142,.009,'ash',0,.109,0,true);
  }),
  prop('bottle',[.16,.16],false,(k,g)=>vessel(k,g,'glass',0,0,0,.070,.211)),
  prop('flask-rack',[.43,.29],false,(k,g)=>{
    box(k,g,.40,.027,.24,'oak');
    for(const x of [-.126,0,.126]) vessel(k,g,x?'glass':'gem',x,.027,0,.053,.19);
    for(const x of [-.194,.194]) box(k,g,.038,.111,.23,'grain',x);
  }),
  prop('book-stack',[.38,.32],false,(k,g)=>{
    book(k,g,.34,.062,.26,0,0,0);
    book(k,g,.29,.06,.22,.018,.062,.019,'leather');
    book(k,g,.26,.049,.20,-.009,.122,-.013,'moss');
  }),
  prop('open-book',[.58,.40],false,(k,g)=>{
    box(k,g,.55,.033,.37,'leather');
    for(const side of [-1,1]) {
      k.box(.247,.043,.34,'wax',{parent:g,at:[side*.127,.033,0],rot:[0,0,side*.075]});
      for(let i=0;i<6;i++) box(k,g,.165-(i%3)*.022,.003,.008,'soot',side*.13,.080,.117-i*.045);
    }
  }),
  prop('scrolls',[.43,.30],false,(k,g)=>{
    for(const [x,z,y] of [[-.115,-.049,.044],[.011,.052,.044],[.121,-.023,.047]]) {
      k.cyl(.044,.045,.25,'wax',{parent:g,at:[x,y,z-.125],rot:[Math.PI/2,0,0]});
      ring(k,g,.046,.006,'cloth',x,y,z-.015);
    }
  }),
  prop('shield-round',[.61,.22],false,(k,g)=>{
    k.cyl(.28,.29,.081,'oak',{parent:g,at:[0,.29,-.027],rot:[Math.PI/2,0,0]});
    ring(k,g,.263,.023,'iron',0,.29,.054);
    k.blob(.084,'patina',{parent:g,at:[0,.29,.060],scale:[1,1,.58],detail:1});
  }),
  prop('shield-kite',[.55,.22],false,(k,g)=>{
    const outline=[[-.26,.62],[0,.71],[.26,.62],[.21,.29],[0,0],[-.21,.29]];
    shape(k,g,outline,.067,'iron');
    shape(k,g,outline.map(([x,y])=>[x*.88,.04+y*.88]),.026,'cloth',0,0,.048);
    shape(k,g,[[0,.54],[.088,.41],[0,.23],[-.088,.41]],.016,'thread',0,0,.075);
  }),
  prop('sword',[.24,.10],false,(k,g)=>sword(k,g,0,.174,0)),
  prop('weapon-rack',[1.06,.48],[.99,1.58,.41],(k,g)=>{
    for(const x of [-.47,.47]) {
      box(k,g,.087,1.54,.123,'oak',x,0,-.10);
      box(k,g,.13,.089,.42,'grain',x);
    }
    for(const y of [.31,1.14]) box(k,g,1.03,.105,.15,'grain',0,y,-.021);
    for(const [x,l] of [[-.33,.80],[0,.96],[.32,.72]]) sword(k,g,x,.47,.077,l);
  }),
  prop('iron-cage',[1.11,1.11],[1.04,1.81,1.04],(k,g)=>{
    for(const x of [-.49,.49]) for (const z of [-.49,.49]) box(k,g,.067,1.76,.067,'iron',x,0,z);
    for(const y of [0,1.67]) box(k,g,1.03,.084,1.03,'trim',0,y);
    for(let i=-2;i<=2;i++){
      for(const z of [-.485,.485]) box(k,g,.024,1.60,.028,'iron',i*.171,.08,z);
      for(const x of [-.485,.485]) box(k,g,.027,1.60,.026,'iron',x,.08,i*.171);
    }
    box(k,g,.109,.131,.054,'patina',.24,.79,.507);
  }),
  prop('shackles',[.45,.19],false,(k,g)=>{
    for(const x of [-.151,.151]) ring(k,g,.061,.014,'iron',x,.08,.022);
    for(let i=-2;i<=2;i++) ring(k,g,.027,.008,'patina',i*.04,.045,.022,i%2===0);
  }),
  prop('bone-pile',[.86,.68],false,(k,g)=>{
    for(let i=0;i<8;i++){
      const x=k.inside(.23),z=k.inside(.18);
      k.cyl(.021,.017,.24+k.rand()*.17,'wax',{parent:g,at:[x,.035+i*.006,z],rot:[0,i*1.6,Math.PI/2-i*.032]});
    }
    k.blob(.115,'wax',{parent:g,at:[-.17,.092,.03],scale:[1,.87,.82],detail:1});
    for(const x of [-.211,-.135]) k.blob(.026,'soot',{parent:g,at:[x,.092,.117],detail:0});
  }),
  prop('burial-bundle',[1.48,.68],false,(k,g)=>{
    k.blob(.70,'canvas',{parent:g,at:[0,.14,0],scale:[1,.23,.42],detail:1});
    for(const x of [-.37,.04,.32]) {
      const r=.22*Math.sqrt(1-(x/.72)**2);
      ring(k,g,r,.013,'thread',x,.115,0).rotation.set(0,Math.PI/2,0);
    }
  }),
  prop('reliquary',[.63,.55],false,(k,g)=>{
    box(k,g,.59,.071,.49,'trim');
    for(const x of [-.215,.215]) for(const z of [-.177,.177])
      box(k,g,.056,.32,.056,'patina',x,.067,z);
    box(k,g,.401,.244,.33,'glass',0,.141);
    crystal(k,g,.077,.235,0,.38,0,'gem');
    box(k,g,.56,.046,.465,'iron',0,.382);
    box(k,g,.52,.041,.44,'patina',0,.426);
  }),
  prop('offering-tray',[.54,.36],false,(k,g)=>{
    box(k,g,.51,.035,.32,'patina');
    for(const z of [-.15,.15]) box(k,g,.49,.033,.023,'iron',0,.027,z);
    for(const x of [-.16,-.049,.077,.134]) cyl(k,g,.037,.038,.016,'thread',x,.037,x*.29);
    for(const x of [-.084,.019,.095]) crystal(k,g,.028,.085,x,.041,-.05,'gem');
  }),
  prop('rope-coil',[.53,.48],false,(k,g)=>{
    for(const [x,z,r,y] of [[0,0,.20,.021],[.007,.006,.162,.024],[-.008,.003,.121,.023],[0,.008,.160,.051]])
      ring(k,g,r,.019,'canvas',x,y,z,true);
    rod(k,g,[-.12,.025,-.13],[-.227,.018,-.179],.015,'canvas');
    rod(k,g,[-.227,.018,-.179],[-.254,.016,-.103],.015,'canvas');
  }),
  prop('key-ring',[.26,.19],false,(k,g)=>{
    ring(k,g,.055,.010,'patina',-.043,.013,0,true);
    for(const [x,z,a] of [[.031,-.032,-.24],[.039,.016,.03],[.027,.058,.40]]) {
      box(k,g,.122,.017,.024,'iron',x,.006,z,a);
      box(k,g,.025,.018,.047,'patina',x+.046,.005,z+.018,a);
    }
  }),
  prop('tool-roll',[.58,.40],false,(k,g)=>{
    box(k,g,.565,.025,.376,'leather');
    for(const z of [-.157,.157]) box(k,g,.54,.008,.020,'thread',0,.024,z);
    for(const [x,z,l,a] of [[-.145,.031,.235,.2],[0,.021,.241,-.14],[.145,.019,.204,.12]]) {
      const dx=Math.sin(a)*l/2, dz=Math.cos(a)*l/2;
      rod(k,g,[x-dx,.045,z-dz],[x+dx,.045,z+dz],.018,'oak');
      box(k,g,.087,.033,.052,'steel',x+dx,.029,z+dz,a);
    }
  }),
  prop('hammer',[.39,.24],false,(k,g)=>{
    rod(k,g,[-.178,.026,0],[.144,.049,0],.023,'grain');
    box(k,g,.105,.094,.206,'iron',.118,0);
    for(const z of [-.092,.092]) box(k,g,.118,.10,.024,'steel',.118,0,z);
  }),
  prop('tongs',[.43,.22],false,(k,g)=>{
    for(const z of [-.049,.049]){
      rod(k,g,[-.19,.018,z],[.026,.018,0],.012,'iron');
      rod(k,g,[.026,.018,0],[.171,.018,z*.76],.012,'iron');
      rod(k,g,[.171,.018,z*.76],[.198,.018,z*.40],.012,'steel');
    }
    cyl(k,g,.022,.025,.014,'patina',.026,.029);
  }),
  prop('repair-kit',[.44,.32],false,(k,g)=>{
    box(k,g,.419,.038,.268,'grain');
    for(const z of [-.125,.125]) box(k,g,.425,.046,.026,'oak',0,.034,z);
    for(const [x,z] of [[-.14,-.066],[-.127,.053],[-.048,-.024],[.054,.049],[.093,-.064],[.145,.03]])
      box(k,g,.093,.017,.014,'iron',x,.038,z,(x+z)*4);
    ring(k,g,.042,.008,'thread',.103,.052,.019,true);
  }),
  prop('chalk-marks',[.51,.39],false,(k,g)=>{
    const strokes=[
      [[-.22,.002,-.16],[-.22,.002,.095]],[[-.14,.002,-.14],[-.15,.002,.092]],
      [[-.065,.002,-.143],[-.08,.002,.10]],[[.004,.002,-.151],[-.013,.002,.09]],
      [[-.237,.002,.059],[.032,.002,-.112]],[[.138,.002,-.138],[.174,.002,.098]],
      [[.216,.002,-.136],[.231,.002,.099]],
    ];
    for(const [from,to] of strokes) rod(k,g,from,to,.008,'silk');
  }),
  prop('cobweb-corner',[.88,.08],false,(k,g)=>cornerWeb(k,g,.86,.75)),
  prop('cobweb-drop',[.58,.09],false,(k,g)=>{
    cornerWeb(k,g,.55,.44);
    rod(k,g,[.015,.32,.001],[.015,.018,.001],.0025,'silk');
    k.blob(.018,'soot',{parent:g,at:[.015,.019,.001],scale:[1,.8,1],detail:0});
  }),
  prop('wax-drips',[.42,.34],false,(k,g)=>{
    for(const [x,z,r] of [[-.11,.055,.066],[.035,.037,.113],[.12,-.07,.041],[.03,-.103,.051]]) {
      k.blob(r,'wax',{parent:g,at:[x,.012,z],scale:[1,.16,.73],detail:1,lumpy:.20});
    }
    for(const [x,z,h] of [[-.095,.067,.054],[.053,-.027,.081]]) {
      cyl(k,g,.022,.030,h,'wax',x,.012,z);
      cyl(k,g,.005,.006,.014,'soot',x,h+.01,z);
    }
  }),
  prop('melted-candle',[.16,.16],false,(k,g)=>{
    cyl(k,g,.067,.075,.016,'patina');
    profile(k,g,[[0,0],[.045,0],[.038,.017],[.038,.102],[.033,.112],[0,.108]],'wax',0,.016);
    for(const x of [-.028,.027]) cyl(k,g,.010,.009,.071,'wax',x,.02,.025);
    rod(k,g,[0,.121,0],[.009,.143,0],.005,'soot');
  }),
  prop('coin-scatter',[.46,.34],false,(k,g)=>{
    for(const [x,z,h] of [[-.16,.07,0],[-.14,-.06,0],[-.065,.033,.013],[.015,.087,0],[.057,-.073,0],[.124,-.086,0],[.173,.073,0]]) {
      cyl(k,g,.025,.026,.012,'thread',x,h,z);
      ring(k,g,.017,.0028,'patina',x,h+.013,z,true);
    }
  }),
  prop('votive-tokens',[.38,.22],false,(k,g)=>{
    for(const [x,z,r,m] of [[-.131,.023,.049,'patina'],[0,-.045,.055,'trim'],[.122,.034,.054,'patina']]){
      cyl(k,g,r,r,.021,m,x,0,z);
      shape(k,g,[[x,z-.023],[x+.021,z],[x,z+.023],[x-.021,z]],.004,'gem',0,.022).rotation.x=Math.PI/2;
    }
  }),
  prop('flower-offering',[.38,.39],false,(k,g)=>{
    box(k,g,.34,.026,.32,'oak');
    for(const [x,z,m] of [[-.11,.06,'petal'],[.03,-.054,'petal'],[.08,.08,'wax'],[-.07,-.091,'wax']]){
      rod(k,g,[0,.026,.09],[x,.049,z],.006,'moss');
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        k.blob(.026,m,{parent:g,at:[x+.026*Math.sin(a),.052,z+.026*Math.cos(a)],scale:[1,.42,1],detail:0});
      }
      k.blob(.013,'thread',{parent:g,at:[x,.061,z],detail:0});
    }
  }),
  prop('broken-pottery',[.61,.48],false,(k,g)=>{
    const profiles=[
      {x:-.20,z:.13,a:.48,w:.19,d:.16},
      {x:.045,z:-.098,a:-.83,w:.21,d:.15},
      {x:.20,z:.11,a:.22,w:.15,d:.13},
      {x:-.18,z:-.12,a:1.04,w:.105,d:.075},
    ];
    for(const {x,z,a,w,d} of profiles){
      const piece=shape(k,g,[[-w*.52,-d*.19],[-w*.33,-d*.50],[w*.20,-d*.30],[w*.52,d*.19],[w*.23,d*.48],[-w*.29,d*.32]],.027,'terracotta',x,.025,z);
      piece.rotation.set(Math.PI/2,0,a);
    }
  }),
  prop('fallen-masonry',[.81,.69],false,(k,g)=>{
    for(const [w,h,d,x,z,a,m] of [[.36,.109,.24,-.19,-.12,.3,'trim'],[.32,.081,.21,.17,.056,-.35,'ash'],
      [.18,.063,.12,.02,.225,.8,'slate'],[.11,.046,.096,.264,-.16,.9,'flag']])
      box(k,g,w,h,d,m,x,0,z,a);
  }),
  prop('dried-herbs',[.28,.14],false,(k,g)=>{
    for(const [x,z,h] of [[-.076,-.023,.21],[0,.01,.27],[.066,-.017,.23],[-.036,.025,.24]]){
      rod(k,g,[.014,0,.002],[x,h,z],.006,'canvas');
      for(let i=0;i<3;i++) k.blob(.030,'moss',{
        parent:g,at:[x+(i-1)*.025,h-.018*Math.abs(i-1),z],scale:[.85,.72,.44],detail:0});
    }
    ring(k,g,.032,.006,'thread',.005,.046,0,true);
  }),
  prop('ink-and-quill',[.43,.23],false,(k,g)=>{
    vessel(k,g,'iron',-.117,0,0,.055,.092);
    box(k,g,.253,.010,.104,'wax',.046,0,.034);
    for(const z of [.015,.048,.077]) box(k,g,.127,.002,.004,'soot',.053,.011,z);
    writingQuill(k,g,-.045,.022,-.051);
  }),
  prop('sealed-letter',[.27,.20],false,(k,g)=>{
    box(k,g,.254,.012,.184,'wax');
    for(const [x,z] of [[-.102,-.072],[.102,-.072],[-.102,.073],[.102,.073]])
      rod(k,g,[x,.013,z],[0,.013,.008],.0021,'canvas');
    cyl(k,g,.034,.039,.010,'petal',0,.011,.008);
    ring(k,g,.021,.003,'cloth',0,.023,.008,true);
  }),
  prop('supply-tag',[.21,.13],false,(k,g)=>{
    box(k,g,.178,.017,.114,'grain',-.017);
    ring(k,g,.029,.005,'canvas',.058,.012,0,true);
    for(const z of [-.028,0,.026]) box(k,g,.067,.004,.008,'soot',-.033,.018,z);
  }),
  prop('incense-burner',[.31,.31],false,(k,g)=>{
    profile(k,g,[[0,0],[.09,0],[.113,.09],[.139,.13],[.129,.176],[.083,.215],[0,.235]],'patina');
    ring(k,g,.133,.01,'iron',0,.137,0,true);
    ring(k,g,.034,.010,'patina',0,.247,0);
  }),
  prop('crystal',[.74,.65],false,(k,g)=>{
    for(const [x,z,r,h] of [[0,0,.14,.59],[-.16,.12,.089,.36],[.17,.13,.084,.32],[.03,-.20,.092,.38]])
      crystal(k,g,r,h*(k.variant?.78:1),x,0,z,r>.1?'gem':'glass');
  },{variants:2}),
  prop('rubble',[.89,.73],false,(k,g)=>{
    for(const [x,z,r] of [[-.25,.12,.171],[.02,-.18,.235],[.22,.01,.14],[.11,.22,.12],[-.23,-.19,.10]]) {
      k.blob(r,r>.15?'slate':'ash',{parent:g,at:[x,r*.40,z],scale:[1,.53,.87],detail:1,lumpy:.19});
    }
  }),
];

export function layout(place) {
  for(let x=0;x<8;x++) for(let z=0;z<6;z++) {
    const floor=z>=2 && x===4?'tile-carpet':x===6 && z===4?'tile-grate':z===1?'tile-cracked':'tile-floor';
    place(floor,[x,z]);
  }
  for(let x=0;x<8;x++) place(x===2?'wall-niche':x===6?'wall-barred':'wall-straight',[x,-.5]);
  place('wall-straight',[-.5,0],Math.PI/2);
  place('wall-scarred',[-.5,1],Math.PI/2);
  place('pillar-square',[.3,.3]);
  place('pillar-round',[7.2,.25]);
  place('altar',[4,1.15]);
  place('reliquary',[4,.35]);
  place('brazier',[2.7,1.45]);
  place('brazier',[5.3,1.45]);
  place('sarcophagus',[6.5,2.45],Math.PI/2);
  place('amphora',[6.45,3.8]);
  place('weapon-rack',[.22,2.35],Math.PI/2);
  place('workbench',[1.04,3.6],Math.PI/2);
  place('stool',[1.8,3.35]);
  place('chest-open',[.63,4.85]);
  place('crystal',[6,5]);
}
