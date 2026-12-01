import * as THREE from 'three';
import journal from '../../../vendor/huanglong-water/follow-state.js'; // 和网页加载的状态机是同一份
import {createModelKit,approach,clamp} from './water-model-kit.mjs';

// A geological illustration: the movable slabs are a puzzle, not movable real strata.
export function createSpringScene(){
  const k=createModelKit('03 • Find the spring, connected fractures and open air'),{root}=k;
  k.base();
  const mountain=k.group('mountain-cutaway');
  const xs=[-3.4,-2.9,-2.2,-1.45,-.65,.25,1.2,2.15,2.9,3.4];
  const heights=[.3,2.6,4.2,5.0,4.65,3.9,3.35,2.75,1.4,.25];
  const layers=[0,.42,.95,1.55,2.15,2.8,3.5,4.2,5.2];
  const colors=[0x777d78,0x9c9b87,0xc9bba2,0xe0ceb1,0xbdb399,0xd6c6ac,0xb9b7a2,0xdfe4d4];
  for(let band=0;band<layers.length-1;band++){
    const vertices=[],low=layers[band],high=layers[band+1];
    for(let i=0;i<xs.length-1;i++){
      const a=heights[i],b=heights[i+1];if(Math.max(a,b)<=low)continue;
      const left=a<low?THREE.MathUtils.lerp(xs[i],xs[i+1],(low-a)/(b-a)):xs[i];
      const right=b<low?THREE.MathUtils.lerp(xs[i],xs[i+1],(low-a)/(b-a)):xs[i+1];
      const ay=Math.min(high,Math.max(low,a)),by=Math.min(high,Math.max(low,b));
      vertices.push(left,low,.3,right,low,.3,left,ay,.3,left,ay,.3,right,low,.3,right,by,.3);
    }
    k.surface(vertices,colors[band],mountain);
  }
  // Faceted forested roof recedes behind the readable cutaway face.
  const roof=[],back=[];
  for(let i=0;i<xs.length-1;i++){
    const a=[xs[i],heights[i],.3],b=[xs[i+1],heights[i+1],.3],c=[xs[i],heights[i]+.25,-1.55],d=[xs[i+1],heights[i+1]+.25,-1.55];
    roof.push(...a,...c,...b,...b,...c,...d);
    back.push(...c,xs[i],0,-1.55,...d,...d,xs[i],0,-1.55,xs[i+1],0,-1.55);
  }
  k.surface(roof,0x79957a,mountain);k.surface(back,0x8f9c83,mountain);
  k.surface([-2.2,4.2,.31,-1.45,5.0,.31,-.65,4.65,.31,-2.2,4.2,.31,-.65,4.65,.31,-1.55,4.4,.32],0xeaf0e4,mountain);
  for(const [x,y,z,size] of [[-2.8,2.9,-.5,.65],[-2.2,4.35,-.8,.5],[.8,3.65,-.5,.63],[1.7,3.1,-.7,.7],[2.6,1.9,-.5,.5],[-3.3,.1,1.3,.68]])k.pine(x,y,z,size);
  // Dark low-permeability bedding visibly underlies the groundwater puzzle.
  k.box([-.6,.42,.42],[4.4,.18,.16],0x717d77,mountain);
  for(let i=0;i<14;i++)k.rock([-2.8+i*.4,.17,1.5+Math.sin(i)*.35],.12+(i%3)*.035,0xa2ad91).scale.set(1.6,.5,1);
  const centers=Array.from({length:6},(_,i)=>[-1.5+(i%2)*1.4,3.65-Math.floor(i/2)*1.3,.64]);
  const slabs=[],interactables=[],connections=[];
  const port=(i,d)=>{const [x,y,z]=centers[i];return [x+[0,.54,0,-.54][d],y+[.54,0,-.54,0][d],z+.16];};
  centers.forEach((center,i)=>{
    const socket=k.group('spring-socket-'+i);socket.position.fromArray(center);
    k.box([0,0,-.08],[1.29,1.19,.18],0x8e9385,socket);
    const pivot=k.group('spring-slab-'+i,socket),mat=k.material(0xe0d3bb,{roughness:.9},true);
    k.box([0,0,0],[1.2,1.12,.18],mat,pivot);
    // Shallow bedding etchings add texture without covering the active crack.
    for(const y of [-.4,-.3,.3,.4])k.box([-.12,y,.101],[.82,.012,.009],0xc3b79d,pivot);
    const coords=i===5?[[0,.54,.13],[.02,.23,.14],[0,0,.15],[-.015,-.25,.14],[0,-.54,.13]]:[[0,.54,.13],[-.03,.23,.14],[0,0,.15],[.25,-.02,.14],[.54,0,.13]];
    const path=k.curve(coords);
    k.tube(path,.083,0x6c766c,pivot,16);
    const waterMat=k.material(0x63dddc,{roughness:.18,metalness:.08,emissive:0x1c706e,transparent:true,opacity:0,depthWrite:false},true);
    const water=k.tube(path,.052,waterMat,pivot,16);water.name='spring-fracture-water-'+i;
    // Bring the water above the opaque fracture bed so its flow stays readable.
    water.position.z=.075;
    const particles=k.group('spring-fracture-particles-'+i,pivot);
    const particleGeo=new THREE.IcosahedronGeometry(.032,0);
    for(let j=0;j<5;j++)k.mesh(particleGeo,0xdffff0,[0,0,0],particles);
    const rimMat=k.material(0xe1b36d,{emissive:0x7c481e,transparent:true,opacity:0,depthWrite:false},true);
    const rim=k.mesh(new THREE.TorusGeometry(.62,.022,4,28),rimMat,[0,0,.12],socket);rim.scale.y=.94;
    slabs.push({socket,pivot,mat,waterMat,water,particles,path,rim,rimMat,amount:0,angle:0});
    interactables.push({object:socket,action:'rotateRock',value:i});
  });
  const route=journal.SPRING.route;
  for(let n=0;n<route.length-1;n++){
    const i=route[n],next=route[n+1],d=next===i+1?1:next===i-1?3:2;
    const a=port(i,d),b=port(next,(d+2)%4);
    const stream=k.stream([a,[(a[0]+b[0])/2,(a[1]+b[1])/2,a[2]],b],{name:'spring-bridge-'+n,width:.12,count:3,bed:false,underground:true,steps:6});
    connections.push({stream,i,next});
  }
  const source=k.stream([[-2.05,4.7,.55],[-1.5,4.48,.65],port(0,0)],{name:'spring-source',width:.16,count:10,bed:false,underground:true,steps:15});
  const end=port(5,1),mouth=[1.5,.99,.86];
  const outlet=k.stream([end,[.83,1.05,.8],mouth],{name:'spring-outlet-fracture',width:.19,count:12,bed:false,underground:true,steps:15});
  const spring=k.stream([mouth,[1.85,.83,1.2],[2.02,.38,1.8],[1.8,.25,2.45],[1.1,.22,3.0]],{name:'emergence-spring',width:.4,count:22,steps:22});
  const arch=k.rock([1.48,1.12,.6],.43,0xa9aa8f);arch.scale.set(1.2,.75,.6);
  k.rock([1.18,.76,.81],.17,0xc5c6a7);k.rock([1.83,.88,.69],.23,0xd7c9a6);
  const basin=k.pool([1.4,.10,2.9],1.35,.85,{name:'spring-jade-pool',color:0x70b8ad});
  const ripples=[],rippleGeo=new THREE.TorusGeometry(.2,.014,4,32);
  for(let i=0;i<3;i++){const mat=k.material(0xd5fff1,{transparent:true,opacity:0,depthWrite:false},true),ring=k.mesh(rippleGeo,mat,[1.7,.25,2.55]);ring.rotation.x=-Math.PI/2;ripples.push(ring);}
  const bubbles=k.group('emergence-co2-bubbles'),bubbleMat=k.material(0xebfff0,{transparent:true,opacity:0,depthWrite:false},true),bubbleGeo=new THREE.IcosahedronGeometry(.052,1);
  for(let i=0;i<17;i++)k.mesh(bubbleGeo,bubbleMat,[0,0,0],bubbles);
  const spray=k.group('spring-splash'),sprayGeo=new THREE.IcosahedronGeometry(.025,0);
  for(let i=0;i<18;i++)k.mesh(sprayGeo,0xc7f8e9,[0,0,0],spray);
  const markerMat=k.material(0xf2bf68,{emissive:0x89501b,transparent:true,opacity:.9},true);
  const blocked=k.mesh(new THREE.TorusGeometry(.15,.025,5,24),markerMat,[0,0,1]);blocked.name='spring-blocked-point';
  const drop=k.droplet([-1.5,4.4,.97],.55);let flow=0,focus=0;
  const target=new THREE.Vector3(),dry=new THREE.Color(0xe0d3bb),wet=new THREE.Color(0xa3d7cb);
  function update(time,p={},delta=1/60,snap=false){
    const info=journal.springInfo(p),rotations=p.rotations||journal.SPRING.initial;
    slabs.forEach((s,i)=>{
      const angle=-rotations[i]*Math.PI/2;
      let difference=THREE.MathUtils.euclideanModulo(angle-s.angle+Math.PI,Math.PI*2)-Math.PI;
      s.angle=snap?angle:s.angle+difference*(1-Math.exp(-delta*12));s.pivot.rotation.z=s.angle;
      const at=info.path.indexOf(i),previous=at>0?slabs[info.path[at-1]].amount:1;
      const aligned=Math.abs(difference)<.13||snap;
      s.amount=approach(s.amount,at>=0&&aligned&&(previous>.5||snap)?1:0,delta,snap,7);
      s.mat.color.copy(dry).lerp(wet,s.amount*.55);
      s.water.visible=s.amount>.01;s.waterMat.opacity=s.amount*.96;
      s.particles.visible=s.amount>.1;
      const segment=info.segments.find(x=>x.index===i),basePorts=journal.springPorts(i,0);
      const incoming=segment?(segment.entry-rotations[i]+4)%4:basePorts[0],reverse=incoming!==basePorts[0];
      s.particles.children.forEach((o,j)=>{let u=(time*.35+j/5)%1;if(reverse)u=1-u;s.path.getPoint(u,o.position);o.position.z+=.13;o.scale.setScalar(s.amount);});
      const highlight=p.hintIndex===i||p.selectedRock===i,stop=info.blocked===i;
      s.rimMat.opacity=highlight?1:stop?.5+.2*Math.sin(time*4):0;
      s.rimMat.color.setHex(highlight?0xffe8ad:0xe6ab58);
      s.socket.scale.setScalar(highlight?1.025:1);
    });
    source.update(time,1,delta,snap);
    connections.forEach(({stream,i,next})=>stream.update(time,info.path.includes(i)&&info.path.includes(next)?Math.min(slabs[i].amount,slabs[next].amount):0,delta,snap));
    const flowing=info.connected&&(snap||slabs[5].amount>.8);
    flow=approach(flow,flowing?1:0,delta,snap,4);outlet.update(time,flow,delta,snap);spring.update(time,flow,delta,snap);
    const exposure=clamp(p.exposure,0,6);focus=approach(focus,info.connected?clamp(exposure/2):0,delta,snap,3);
    bubbleMat.opacity=flow*.85;bubbles.visible=flow>.01;spray.visible=flow>.01;
    bubbles.children.forEach((o,i)=>{const u=(time*.25+i/17)%1;o.position.set(1.62+Math.sin(i*2.4)*(.12+u*.35),1+u*1.5,1.02+Math.cos(i)*.16);o.scale.setScalar(flow*(.4+u));});
    spray.children.forEach((o,i)=>{const u=(time*.65+i/18)%1;o.position.set(1.8+Math.sin(i*2.4)*u*.38,.25+Math.sin(u*Math.PI)*.35,2.35+Math.cos(i*1.8)*u*.25);o.scale.setScalar(flow*(1-u));});
    ripples.forEach((o,i)=>{const u=(time*.45+i/3)%1;o.scale.setScalar(.5+u*3.3);o.material.opacity=flow*(1-u)*.8;});
    basin.water.material.color.setRGB(.44-flow*.1,.72+flow*.06,.68+flow*.06);
    blocked.visible=!info.connected;
    if(info.blocked!==null){const c=centers[info.blocked];blocked.position.set(c[0],c[1],c[2]+.26);blocked.scale.setScalar(.9+Math.sin(time*4)*.12);}
    if(info.connected){spring.path.getPoint(clamp(exposure/5),target);target.y+=.34;target.z+=.12;}
    else if(info.path.length){const i=info.path.at(-1);target.fromArray(centers[i]);target.z+=.45;}
    else target.set(-1.5,4.45,.85);
    if(snap)drop.position.copy(target);else drop.position.lerp(target,1-Math.exp(-delta*4));
    drop.rotation.y=.12;
  }
  update(0,{},0,true);
  return {root,markers:[],interactables,dropTarget:drop,get focus(){return focus;},update,dispose:k.dispose};
}
