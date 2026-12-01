import * as THREE from 'three';
import {createModelKit,COLORS,clamp,approach} from './water-model-kit.mjs';
import {createSpringScene} from './water-spring.mjs';
import {createDepositionScene} from './water-deposition.mjs';

// Geological process illustrations: geometry is conceptual, not a site survey.
export const PROCESS_IDS=['flow','dissolution','emergence','deposition'];
export function createProcessScene(id){
  if(!PROCESS_IDS.includes(id))throw new Error('Unknown water process');
  if(id==='deposition')return createDepositionScene();
  if(id==='flow')return createFlowScene();
  if(id==='dissolution')return createDissolutionScene();
  return createSpringScene();
}

/* 叶片形状：平铺在 XZ 平面上（叶尖朝 -z），三种对应三消里的三种落叶 */
function leafShapes(){
  const broad=new THREE.Shape();broad.moveTo(0,.34);broad.bezierCurveTo(.2,.18,.2,-.12,0,-.32);broad.bezierCurveTo(-.2,-.12,-.2,.18,0,.34);
  const maple=new THREE.Shape(),lobes=5;
  for(let i=0;i<=lobes*2;i++){const a=Math.PI/2+i*Math.PI/lobes,r=i%2?.13:.3+(i%4===0?.03:0);const x=Math.cos(a)*r,y=Math.sin(a)*r-.02;i?maple.lineTo(x,y):maple.moveTo(x,y);}
  const fan=new THREE.Shape();fan.moveTo(0,-.3);fan.lineTo(-.06,-.06);fan.bezierCurveTo(-.32,.02,-.28,.3,-.02,.3);fan.lineTo(0,.24);fan.lineTo(.02,.3);fan.bezierCurveTo(.28,.3,.32,.02,.06,-.06);fan.lineTo(0,-.3);
  return [broad,maple,fan].map(shape=>{const g=new THREE.ShapeGeometry(shape,6);g.rotateX(-Math.PI/2);return g;});
}

/* 斜坡侧面的土层：按高度分层上色，每条边按段采样，地面以下的部分才画 */
function slopeStrata(k,outline,groundY,beds,colors,parent){
  for(let layer=0;layer<beds.length-1;layer++){
    const low=beds[layer],high=beds[layer+1],v=[];
    outline.forEach((a,i)=>{const b=outline[(i+1)%outline.length];
      for(let s=0;s<6;s++){
        const t0=s/6,t1=(s+1)/6,x0=a[0]+(b[0]-a[0])*t0,z0=a[1]+(b[1]-a[1])*t0,x1=a[0]+(b[0]-a[0])*t1,z1=a[1]+(b[1]-a[1])*t1;
        const h0=Math.min(high,groundY(z0)),h1=Math.min(high,groundY(z1));if(h0<=low&&h1<=low)continue;
        const y0=Math.max(low,h0),y1=Math.max(low,h1);
        v.push(x0,low,z0,x1,low,z1,x0,y0,z0,x0,y0,z0,x1,low,z1,x1,y1,z1);
      }
    });
    k.surface(v,colors[layer],parent);
  }
}

function createFlowScene(){
  const k=createModelKit('01 • Forest runoff, leaf matching and infiltration'),{root}=k;k.base();
  const groundY=z=>2.08-.46*z,rocks=[4,5,14,20,29],branches=[9,15,24],slope=Math.atan(.46);
  const outline=[[-2.6,-3.8],[1.95,-3.95],[2.65,-2.45],[2.75,.4],[2.15,2.6],[.65,3],[-2.1,2.65],[-2.85,.8],[-2.8,-1.7]],top=[];
  outline.forEach((a,i)=>{const b=outline[(i+1)%outline.length],av=[a[0],groundY(a[1]),a[1]],bv=[b[0],groundY(b[1]),b[1]];top.push(0,groundY(0),0,...bv,...av);});
  k.surface(top,0x8fa576);
  // 坡体侧面：表层腐殖土、黄土、砂砾、底下的灰白岩层
  slopeStrata(k,outline,groundY,[.09,.42,.9,1.6,2.5,9],[0x9a9384,0xc8b48e,0xb59c77,0xa0835f,0x6f5a43],root);
  // 背后的雪山和融雪：水从这里来
  const backdrop=k.group('flow-snow-peaks');
  for(const [x,z,r,h] of [[-1.35,-4.45,1.45,1.5],[.95,-4.6,1.2,1.25],[2.35,-4.15,.8,.9]]){
    const y=groundY(z)-.55,peak=k.mesh(new THREE.ConeGeometry(r,h,7),0x8d9a8e,[x,y+h/2,z],backdrop);peak.rotation.y=x;
    const cap=k.mesh(new THREE.ConeGeometry(r*.46,h*.42,7),0xf4f6f1,[x,y+h*.79,z],backdrop);cap.rotation.y=x;
  }
  // 林下：苔藓、草丛、灌木
  const mossColors=[0x6f9a5c,0x86a96a,0x5e8551,0xa1b27a];
  for(let i=0;i<26;i++){
    const side=i%2?1:-1,x=side*(2.18+((i*37)%17)/40),z=-3.3+((i*53)%61)/10;if(Math.abs(x)>2.75)continue;
    const m=k.rock([x,groundY(z)+.03,z],.16+(i%3)*.05,mossColors[i%4]);m.scale.set(1.5,.32,1.2);
  }
  for(let i=0;i<14;i++){const x=(i%2?1:-1)*(2.2+(i%3)*.18),z=-3+i*.42,g=k.group('flow-grass-'+i);g.position.set(x,groundY(z),z);
    for(let j=0;j<3;j++){const b=k.mesh(new THREE.ConeGeometry(.04,.32+j*.06,4),[0x7fa462,0x99b26c,0x6b8f55][j],[(j-1)*.06,.15,(j%2)*.05],g);b.rotation.z=(j-1)*.35;}}
  // 针叶林夹几棵秋天的白桦
  for(const [x,z,scale] of [[-2.5,-2.9,.78],[2.35,-2.6,.86],[-2.55,-.25,.66],[2.5,.65,.62],[-2.3,2.15,.54],[-2.15,-3.55,.6],[1.6,-3.55,.7]])k.pine(x,groundY(z),z,scale);
  for(const [x,z,s] of [[2.45,-1.05,.82],[-2.55,1.0,.74],[2.2,1.95,.62]]){
    const b=k.group('autumn-birch');b.position.set(x,groundY(z),z);
    k.mesh(new THREE.CylinderGeometry(.05*s,.07*s,1.15*s,5),0xefece2,[0,.55*s,0],b);
    for(let j=0;j<3;j++)k.box([0,(.3+j*.28)*s,.06*s],[.09*s,.025*s,.02],0x4a4038,b);
    for(const [cx,cy,cz,cr] of [[0,1.25,0,.38],[.18,1.05,.08,.28],[-.16,1.1,-.06,.3]]){const c=k.mesh(new THREE.IcosahedronGeometry(cr*s,0),cr>.35?0xd9b44a:cx>0?0xe6c45c:0xc99a3e,[cx*s,cy*s,cz*s],b);c.rotation.set(x,z,cx);}
  }
  // 棋盘：每格是一块倾斜的土，上面躺一片叶子；格子顺着坡面放
  const positions=Array.from({length:30},(_,i)=>{const x=(i%5-2)*.82,z=-2.65+Math.floor(i/5)*.91;return [x,groundY(z)+.07,z];});
  const cells=[],interactables=[],edges=[];
  const leafColors=[0x6f9e4f,0xc97b3a,0xd9b44a],dry=new THREE.Color(0xbba57c),open=new THREE.Color(0xe3d4a6),wet=new THREE.Color(0x5fb3ad);
  const shapes=leafShapes(),leafMats=leafColors.map(c=>k.material(c,{roughness:.7,side:THREE.DoubleSide})),veinMat=k.material(0xf3e6bd,{roughness:.6});
  positions.forEach((point,i)=>{
    const tile=k.group('forest-cell-'+i);tile.position.fromArray(point);tile.rotation.x=slope;
    const mat=k.material(0xbba57c,{roughness:.95},true);
    const ground=k.mesh(new THREE.CylinderGeometry(.43,.46,.08,6),mat,[0,-.03,0],tile);ground.scale.set(.95,1,1.04);ground.rotation.y=Math.PI/6;
    const leaf=k.group('forest-leaf-'+i,tile),blades=shapes.map((g,t)=>{const m=k.mesh(g,leafMats[t],[0,.035,0],leaf);m.rotation.y=(i*.9)%1.2-.6;m.castShadow=true;return m;});
    const vein=k.box([0,.045,0],[.016,.012,.4],veinMat,leaf);vein.rotation.y=blades[0].rotation.y;
    const leafMat=leafMats[0],blade=blades[0];
    const stone=k.rock([0,.12,0],.34,0x8f978a,tile);stone.scale.set(1.05,.7,.95);stone.visible=rocks.includes(i);stone.name='forest-fixed-rock-'+i;
    const moss=k.rock([.1,.2,.05],.18,0x6f9a5c,stone);moss.scale.set(1.3,.45,1.1);
    const twig=k.group('forest-branch-'+i,tile);for(const [j,angle] of [-.65,.5].entries()){const stick=k.box([j*.12,.08,0],[.06,.06,.62],0x7a5c40,twig);stick.rotation.y=angle;}
    k.box([.16,.1,.12],[.03,.03,.22],0x7a5c40,twig).rotation.y=1.2;twig.visible=branches.includes(i);
    cells.push({tile,mat,leaf,leafMat,blade,blades,vein,twig,stone,amount:0});interactables.push({object:tile,action:'pick',value:i});
    for(const next of [i+1,i+5]){if(next>=30||(next===i+1&&next%5===0))continue;const p=positions[next],start=[point[0],point[1]+.06,point[2]],end=[p[0],p[1]+.06,p[2]];
      const stream=k.stream([start,[(start[0]+end[0])/2,(start[1]+end[1])/2,(start[2]+end[2])/2],end],{name:'forest-water-'+i+'-'+next,width:.18,count:3,bed:false,steps:5,speed:.32});edges.push({i,next,stream});}
  });
  const source=k.stream([[0,4.1,-4.15],[0,3.9,-3.7],[0,3.55,-3.1],positions[2]],{name:'flow-source',width:.27,count:14,steps:18});
  const outlet=positions[27],recharge=k.stream([outlet,[0,.79,2.95],[0,.36,3.1],[.3,.09,3.55],[1.05,.09,3.86]],{name:'flow-aquifer-entry',width:.25,count:17,steps:20,bed:false});
  recharge.particles.name='flow-aquifer-particles';
  k.rock([-.48,.64,3.05],.42,0xcdbb94).scale.set(.65,1.1,.65);k.rock([.5,.62,3.03],.4,0xcdbb94);
  const aquifer=k.pool([.78,.015,3.57],1.25,.58,{name:'flow-underground-aquifer',color:0x3b9ba5});
  aquifer.water.material.emissive?.setHex(0x0d3a3c);
  // 坡脚的一点水汽
  const mist=k.group('flow-mist'),mistMat=k.material(0xf3fbf7,{roughness:1,transparent:true,opacity:.34,depthWrite:false},true);
  for(let i=0;i<5;i++){const m=k.mesh(new THREE.IcosahedronGeometry(.28+(i%2)*.1,1),mistMat,[.2+i*.32,.32,3.45+(i%2)*.25],mist);m.scale.y=.45;}
  // 飘落的叶子
  const falling=k.group('flow-falling-leaves'),fallers=[];
  for(let i=0;i<9;i++){const m=k.mesh(shapes[i%3],leafMats[i%3],[0,0,0],falling);m.scale.setScalar(.4);fallers.push({m,x:-2.4+(i*53%48)/10,z:-3+(i*31%55)/10,phase:i*1.7});}
  const drop=k.droplet([0,4.25,-3.45],.62),target=new THREE.Vector3(),burst=k.group('forest-leaf-scatter'),bits=[];
  for(let i=0;i<36;i++){const bit=k.mesh(shapes[i%3],leafMats[i%3],[0,0,0],burst);bit.scale.setScalar(.32);bits.push(bit);}
  let lastSerial=-1,age=1;const initial=positions.map((_,i)=>rocks.includes(i)?-1:branches.includes(i)?-2:([0,0,1,0,2][i%5]+Math.floor(i/5))%3);
  function update(time,p={},delta=1/60,snap=false){
    const tiles=p.tiles||initial,water=new Set(p.wet||[]),connected=water.has(27),cleared=p.lastClear||[];
    if(lastSerial!==(p.serial||0)){lastSerial=p.serial||0;age=0;}age=snap?1:Math.min(1,age+delta*1.65);
    source.update(time,1,delta,snap);
    cells.forEach((c,i)=>{
      c.amount=approach(c.amount,water.has(i)?1:0,delta,snap,5);c.mat.color.copy(p.open?.[i]?open:dry).lerp(wet,c.amount);c.mat.emissive.setHex(p.selectedCell===i?0x92752c:p.hintCells?.includes(i)?0x4e542b:0x000000);
      c.leaf.visible=tiles[i]>=0;c.twig.visible=tiles[i]===-2;c.stone.visible=tiles[i]===-1;
      if(tiles[i]>=0)c.blades.forEach((b,t)=>{b.visible=t===tiles[i];});c.vein.visible=tiles[i]===0;
      const impact=cleared.includes(i)?Math.sin(age*Math.PI):0;c.leaf.position.y=impact*.28;c.leaf.rotation.y=impact*.7;c.leaf.scale.setScalar((1-c.amount*.35)*(1-impact*.55));
    });
    edges.forEach(({i,next,stream})=>stream.update(time,water.has(i)&&water.has(next)?1:0,delta,snap));
    recharge.update(time,connected?1:0,delta,snap);aquifer.water.scale.y=1+(p.runoff||0)*.5;
    mistMat.opacity=.22+.14*(connected?1:0)+.04*Math.sin(time*.8);mist.position.x=Math.sin(time*.25)*.12;
    fallers.forEach(({m,x,z,phase})=>{const u=((time*.07+phase/9)%1+1)%1;m.position.set(x+Math.sin(time*.9+phase)*.25,groundY(z)+2.2-u*2.1,z+u*.4);m.rotation.set(Math.sin(time+phase)*.8,time*.6+phase,Math.cos(time*.7+phase)*.6);m.visible=u<.96;});
    const far=(p.wet||[]).reduce((best,i)=>Math.floor(i/5)>Math.floor(best/5)?i:best,2);
    if(connected){recharge.path.getPoint(Math.min(1,p.runoff||0),target);target.y+=.38;}
    else if(water.size){target.fromArray(positions[far]);target.y+=.42;}
    else target.set(0,4.12,-3.4);
    if(snap)drop.position.copy(target);else drop.position.lerp(target,1-Math.exp(-delta*3.5));drop.rotation.y=.2;
    burst.visible=age<1&&cleared.length>0;
    bits.forEach((bit,j)=>{const point=positions[cleared[j%cleared.length]??2],angle=j*2.4;bit.position.set(point[0]+Math.cos(angle)*age*.6,point[1]+Math.sin(age*Math.PI)*.65,point[2]+Math.sin(angle)*age*.4);bit.scale.setScalar(.32*(1-age));bit.rotation.set(age*3,j,age*5);});
  }
  update(0,{},0,true);
  return {root,markers:[],interactables,dropTarget:drop,update,dispose:k.dispose};
}

function createDissolutionScene(){
  const k=createModelKit('02 • CO₂ enriched water dissolves fractured limestone');const {root}=k;k.base();
  const mountain=k.mountain();
  const points=[[-1.5,2.95,.10],[-1.34,2.53,.60],[-.65,2.18,.82],[.28,1.89,1.03],[-.35,1.27,1.52],[.5,.65,2.17],[1.4,.16,3.02]];
  // A grounded limestone section continues beneath the exposed lower fissure.
  // Its sides retain bedding, so the water reads as travelling inside a cutaway.
  const ledge=k.group('dissolution-lower-rock-section');
  const rows=[[-.05,2.25,.60,.95],[-.08,1.76,1.05,1.03],[-.20,1.10,1.62,.80],[.51,.48,2.24,.78],[1.17,.10,2.91,.66]],top=[];
  const beds=[.04,.48,.98,1.48,1.98,2.5],bedColors=[0x8a7d68,0xc0a982,0xe0cca6,0xae9675,0xe6d5b3];
  for(let i=0;i<rows.length-1;i++){
    const [x,y,z,w]=rows[i],[nx,ny,nz,nw]=rows[i+1];
    top.push(x-w,y,z,x+w,y,z,nx-nw,ny,nz,x+w,y,z,nx+nw,ny,nz,nx-nw,ny,nz);
    for(const sign of [-1,1])for(let layer=0;layer<beds.length-1;layer++){
      const low=beds[layer],high=beds[layer+1];if(Math.max(y,ny)<=low)continue;
      let a=[x+sign*w,z,y],b=[nx+sign*nw,nz,ny];
      if(a[2]<low){const t=(low-a[2])/(b[2]-a[2]);a=[THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t),low];}
      if(b[2]<low){const t=(low-b[2])/(a[2]-b[2]);b=[THREE.MathUtils.lerp(b[0],a[0],t),THREE.MathUtils.lerp(b[1],a[1],t),low];}
      k.surface([a[0],low,a[1],b[0],low,b[1],a[0],Math.min(a[2],high),a[1],a[0],Math.min(a[2],high),a[1],b[0],low,b[1],b[0],Math.min(b[2],high),b[1]],bedColors[layer],ledge);
    }
  }
  k.surface(top,0xc8b38c,ledge);
  const fracture=k.curve(points),fissure=k.tube(fracture,.16,0x4d473f,root,38);fissure.position.z=-.12;
  const wet=k.stream(points,{name:'dissolution-stream',width:.3,count:27,bed:false,speed:.15,underground:true});
  const wetMat=wet.water.material;wetMat.emissive=new THREE.Color(0x1d8f8c);wetMat.emissiveIntensity=0; // 带上 CO₂ 以后，裂隙里的水发出一点青光
  const sites=[],minerals=[],startAt=[.2,.43,.68];
  startAt.forEach((u,i)=>{
    const position=fracture.getPoint(u);position.x+=(i%2?.17:-.17);position.z+=.15;
    const stone=k.rock(position.toArray(),.40,[0xf0e0bf,0xe4d1ab,0xf6e6c4][i]);stone.name='dissolving-limestone-'+i;stone.scale.set(1.2,.87,.87);stone.material=k.material([0xf0e0bf,0xe4d1ab,0xf6e6c4][i],{roughness:.8,emissive:0x7a5a18,emissiveIntensity:0},true);sites.push(stone);
    for(let j=0;j<3;j++)k.rock([position.x+Math.cos(j*2.1)*.33,position.y+Math.sin(j*2.1)*.23,position.z-.12],.10,0xd3c3a7);
    const g=k.group('dissolved-minerals-'+i),material=k.material(COLORS.solute,{roughness:.24,transparent:true,opacity:0,depthWrite:false,emissive:0xb8892a,emissiveIntensity:.8},true),geometry=new THREE.OctahedronGeometry(.045,0);
    for(let j=0;j<10;j++)k.mesh(geometry,material,[0,0,0],g);
    minerals.push({group:g,material,amount:0});
  });
  const minPool=k.pool([1.05,.08,3.0],1.62,.65,{name:'dissolution-mineral-bearing-water'});minPool.water.material=k.material(0x6fd3cf,{roughness:.16,metalness:.08,emissive:0x1a6d6a,emissiveIntensity:0},true);
  // 山顶飘雪：融雪是这滴水的来处
  const snow=k.group('dissolution-snowfall'),snowMat=k.material(0xffffff,{roughness:.5,transparent:true,opacity:.9,depthWrite:false},true),flakes=[];
  for(let i=0;i<16;i++){const f=k.mesh(new THREE.OctahedronGeometry(.035,0),snowMat,[0,0,0],snow);flakes.push({f,x:-2.6+(i*37%40)/10,z:-2.6+(i*23%30)/10,phase:i*.61});}
  const drop=k.droplet([-1.50,3.7,.62],1.05),body=drop.getObjectByName('water-drop-body');
  body.material=k.material(0x78e3e4,{roughness:.22,metalness:.08},true);
  const plain=new THREE.Color(0x78e3e4),charged=new THREE.Color(0xa6e8d0),halo=k.group('dissolution-charge-glow',drop);
  const haloMaterial=k.material(0xe5f5c0,{roughness:.4,transparent:true,opacity:.0,depthWrite:false},true);
  const ring=k.mesh(new THREE.TorusGeometry(.49,.018,4,22),haloMaterial,[0,.07,0],halo);ring.rotation.x=Math.PI/2;
  // CO₂ is an illustrative gas puff, separate from the recurring water character.
  // Its model position is never read back from the renderer's temporary drag pose.
  const cloud=k.group('dissolution-co2-cloud'),cloudHome=new THREE.Vector3(2.55,3.55,.52),cloudDestination=new THREE.Vector3(-1.5,3.86,.62),cloudPosition=cloudHome.clone();
  const cloudMaterials=[0xeaf3f1,0xc9e3e3,0xfbfaf3].map(color=>k.material(color,{roughness:.9,transparent:true,opacity:.97,depthWrite:false,emissive:0x8fb9b6,emissiveIntensity:.18},true));
  // 气团边上绕着几颗小气泡，看得出是一团气
  const bubbles=k.group('dissolution-co2-bubbles',cloud),bubbleMat=k.material(0xdff4f2,{roughness:.15,metalness:.1,transparent:true,opacity:.75,depthWrite:false},true);
  for(let i=0;i<7;i++)k.mesh(new THREE.SphereGeometry(.05+(i%3)*.025,8,6),bubbleMat,[0,0,0],bubbles);
  const puffGeometry=new THREE.IcosahedronGeometry(1,1),puffs=[];
  for(const [i,[x,y,z,s]] of [[-.41,-.02,0,.30],[-.13,.13,-.04,.41],[.22,.20,.0,.36],[.48,.02,.01,.27],[.08,-.09,.17,.35],[-.26,-.09,.18,.30],[.26,-.07,-.15,.26]].entries()){
    const puff=k.mesh(puffGeometry,cloudMaterials[i%3],[x,y,z],cloud);puff.name='co2-cloud-puff-'+i;puff.rotation.set(i*.63,i*.47,i*.28);puff.scale.set(s,s*.85,s*.86);puffs.push({puff,x,y,z,s});
  }
  const wisps=k.group('dissolution-co2-wisps'),wispGeometry=new THREE.IcosahedronGeometry(.10,0),wispMaterial=k.material(0xe3eed2,{roughness:.85,transparent:true,opacity:0,depthWrite:false},true);
  for(let i=0;i<9;i++){const wisp=k.mesh(wispGeometry,wispMaterial,[0,0,0],wisps);wisp.rotation.set(i*.52,i*.31,i*.17);}
  for(let i=0;i<6;i++)k.rock([-1.84+i*.13,mountain.height(-1.84+i*.13,.12)+.025,.12],.075,0x786f50).scale.set(1.3,.6,.9);
  let charge=0;const progress=[0,0,0];
  function update(time,p={},delta=1/60,snap=false){
    const elapsed=p.charged?clamp(p.elapsed,0,8):0;
    charge=approach(charge,p.charged?1:0,delta,snap,6);wet.update(time,p.charged?1:0,delta,snap);
    body.material.color.copy(plain).lerp(charged,charge);haloMaterial.opacity=charge*.65;halo.rotation.y=time*.3;
    wetMat.emissiveIntensity=charge*(.55+.15*Math.sin(time*2.2));minPool.water.material.emissiveIntensity=charge*.35;
    bubbles.children.forEach((b,i)=>{const a=time*.9+i*.9;b.position.set(Math.cos(a)*.62,.05+Math.sin(time*1.3+i)*.18,Math.sin(a)*.32);});
    flakes.forEach(({f,x,z,phase})=>{const u=((time*.06+phase)%1+1)%1;f.position.set(x+Math.sin(time*.7+phase*3)*.2,mountain.height(x,z)+1.6-u*1.5,z);f.rotation.set(time+phase,time*.7,0);f.visible=u<.95;});
    const gasClock=p.charged?elapsed:time,travel=p.charged?THREE.MathUtils.smoothstep(elapsed,0,.9):0;
    const dissolve=p.charged?THREE.MathUtils.smoothstep(elapsed,.28,1):0;
    cloudPosition.copy(cloudHome).lerp(cloudDestination,travel);
    cloudPosition.x+=Math.sin(gasClock*.42)*.055*(1-travel);
    cloudPosition.y+=Math.sin(gasClock*.8)*.055*(1-travel)+Math.sin(travel*Math.PI)*.26;
    cloud.position.copy(cloudPosition);cloud.rotation.set(0,Math.sin(gasClock*.48)*.07,Math.sin(gasClock*.6)*.025);
    cloud.scale.setScalar((1+Math.sin(gasClock*.9)*.025)*(1-THREE.MathUtils.smoothstep(elapsed,.12,1)));
    cloud.visible=!p.charged||elapsed<1;cloudMaterials.forEach(material=>material.opacity=.97*(1-dissolve));
    puffs.forEach(({puff,x,y,z,s},i)=>{const breath=1+Math.sin(gasClock*.85+i*.7)*.035;puff.position.set(x,y+Math.sin(gasClock*.72+i)*.012,z);puff.scale.set(s*breath,s*.85*breath,s*.86*breath);});
    const wispAmount=p.charged?THREE.MathUtils.smoothstep(elapsed,.05,.25)*(1-THREE.MathUtils.smoothstep(elapsed,.7,1.15)):0;
    wisps.visible=wispAmount>.01;wispMaterial.opacity=wispAmount*.72;
    wisps.children.forEach((wisp,i)=>{const u=clamp((elapsed-.05-i*.035)/.68),bend=Math.sin(u*Math.PI);wisp.position.copy(cloudHome).lerp(cloudDestination,u);wisp.position.x+=Math.sin(i*2.3)*.19*bend;wisp.position.y+=.15+bend*(.17+Math.sin(i*1.7)*.16);wisp.position.z+=Math.cos(i*2.2)*.16*bend;wisp.scale.setScalar((.65+(i%3)*.16)*(1-u*.87));});
    sites.forEach((stone,i)=>{
      const target=clamp((elapsed-i*2.35)/2.7);progress[i]=approach(progress[i],target,delta,snap,7);
      const shrink=1-.62*progress[i];stone.scale.set(1.2*shrink,.87*shrink,.87*shrink);stone.material.emissiveIntensity=target>0&&target<1?.35+.2*Math.sin(time*5+i):0;
      const mineral=minerals[i];mineral.amount=approach(mineral.amount,target>0?.45+.55*target:0,delta,snap,7);mineral.group.visible=mineral.amount>.01;mineral.material.opacity=mineral.amount;
      mineral.group.children.forEach((o,j)=>{const v=((time*.13+j/10)%1+1)%1,u=startAt[i]+v*(1-startAt[i]);fracture.getPoint(u,o.position);o.position.x+=Math.sin(j*2.4)*.10;o.position.z+=.12+Math.cos(j*1.7)*.06;o.scale.setScalar(.8+v*.32);});
    });
    drop.position.set(-1.5,3.7+Math.sin(time*2)*.06,.62);drop.rotation.y=.16;
  }
  update(0,{},0,true);
  return {root,markers:[],interactables:[],dragSource:cloud,dropTarget:drop,update,dispose:k.dispose};
}
