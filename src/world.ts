import { ArcRotateCamera, Color3, Color4, DirectionalLight, Engine, HemisphericLight, Mesh, MeshBuilder, Scene, ShadowGenerator, StandardMaterial, TransformNode, Vector3, VertexBuffer, VertexData } from '@babylonjs/core';
import { heightAt, lakeDistance, pathDistance, MAP_LIMIT, HOME, SPAWN, LAKE, rng } from './terrain';
import { MeadowAudio } from './audio';

export interface World { move(x:number,y:number):void; zoom(amount:number):void; home():void; sound(on:boolean):Promise<boolean>; dispose():void; }
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const color=(s:string)=>Color3.FromHexString(s);
const SAVE='homewood.meadow.v1';
type Obstacle={x:number,z:number,r:number};
export function createWorld(canvas:HTMLCanvasElement,onTime:(s:string)=>void,onTip:(s:string)=>void):World {
  if(!Engine.isSupported())throw new Error('WebGL is unavailable. Check Chrome graphics acceleration and chrome://gpu.');
  const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});
  try {
  const mobile=matchMedia('(pointer:coarse)').matches;
  engine.setHardwareScalingLevel(Math.max(1,devicePixelRatio/(mobile?1.25:1.6)));
  const scene=new Scene(engine);
  scene.clearColor=new Color4(.75,.85,.84,1);
  scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=35;scene.fogEnd=105;scene.fogColor=color('#c5dddc');
  scene.ambientColor=color('#b4be99');
  const camera=new ArcRotateCamera('camera',-Math.PI/2,1.0,mobile?11:14,new Vector3(SPAWN.x,1.2,SPAWN.z),scene);
  camera.lowerRadiusLimit=6;camera.upperRadiusLimit=29;camera.lowerBetaLimit=.43;camera.upperBetaLimit=1.18;
  camera.panningSensibility=0;camera.wheelDeltaPercentage=.025;camera.pinchDeltaPercentage=.007;camera.inertia=.75;camera.minZ=.15;camera.maxZ=160;
  camera.attachControl(canvas,true);camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
  const hemi=new HemisphericLight('sky',new Vector3(0,1,0),scene);hemi.intensity=.86;hemi.groundColor=color('#7d845f');hemi.diffuse=color('#fff4da');
  const sun=new DirectionalLight('sun',new Vector3(-.7,-1,.55),scene);sun.position=new Vector3(25,35,-25);sun.diffuse=color('#ffe0af');sun.intensity=1.55;
  const shadows=new ShadowGenerator(mobile?512:1024,sun);if(engine.webGLVersion>1)shadows.usePercentageCloserFiltering=true;else shadows.usePoissonSampling=true;shadows.bias=.0008;shadows.normalBias=.035;sun.shadowMinZ=1;sun.shadowMaxZ=120;
  const rand=rng(1957);const obstacles:Obstacle[]=[];const batches=new Map<StandardMaterial,Mesh[]>();const cast:Mesh[]=[];
  const mat=(name:string,hex:string,emissive?:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=color(hex);m.specularColor=new Color3(.035,.035,.035);if(emissive)m.emissiveColor=color(emissive);return m;};
  const bark=mat('bark','#896346'),leaf=[mat('leaf sage','#78965a'),mat('leaf moss','#587e4e'),mat('leaf lime','#a2b76a')],grass=[mat('grass light','#a6b96d'),mat('grass dark','#6e9356')],rock=mat('stone','#a0a6a0'),cream=mat('plaster','#f1d8aa'),wood=mat('wood','#a26b47'),trim=mat('trim','#704c35'),roof=mat('terracotta','#b9684b'),roofEdge=mat('roof edge','#914936'),glass=mat('window','#e4b468','#704827'),waterMat=mat('water','#69b4bd'),waterLine=mat('water shimmer','#b9e0d9'),flower=[mat('flower cream','#fff0c1'),mat('flower rose','#d98b87'),mat('flower lavender','#ad9dc8')],soil=mat('garden soil','#8b684e');
  waterMat.specularColor=color('#9abbbb');waterMat.specularPower=40;
  function place(mesh:Mesh,m:StandardMaterial,x:number,y:number,z:number,batch=true,shadow=true){mesh.material=m;mesh.position.set(x,y,z);mesh.isPickable=false;if(batch){const list=batches.get(m)||[];list.push(mesh);batches.set(m,list);}if(shadow)cast.push(mesh);return mesh;}
  function box(n:string,m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,batch=true,shadow=true){return place(MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene),m,x,y,z,batch,shadow);}
  function oval(n:string,m:StandardMaterial,x:number,y:number,z:number,sx:number,sy:number,sz:number,batch=true,shadow=true){const mesh=place(MeshBuilder.CreateSphere(n,{diameter:1,segments:6},scene),m,x,y,z,batch,shadow);mesh.scaling.set(sx,sy,sz);return mesh;}
  function cylinder(n:string,m:StandardMaterial,x:number,y:number,z:number,h:number,top:number,bottom:number,tess=8){return place(MeshBuilder.CreateCylinder(n,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:tess},scene),m,x,y,z);}
  // Sculpted landscape, with softly varying grass, sand and paths painted into the vertex colors.
  const terrain=MeshBuilder.CreateGround('meadow',{width:100,height:100,subdivisions:140,updatable:true},scene);
  const positions=terrain.getVerticesData(VertexBuffer.PositionKind)!;const indices=terrain.getIndices()!;const colors:number[]=[];const normals:number[]=[];
  for(let i=0;i<positions.length;i+=3){const x=positions[i],z=positions[i+2];positions[i+1]=heightAt(x,z);const v=.5+.22*Math.sin(x*.45)*Math.cos(z*.27)+.07*rand();let c=Color3.Lerp(color('#829f59'),color('#b0c47b'),clamp(v,0,1));const p=pathDistance(x,z);if(p<1.4)c=Color3.Lerp(c,color('#d6bb88'),clamp((1.4-p)/.62,0,1));const l=lakeDistance(x,z);if(l>.93&&l<1.24)c=Color3.Lerp(c,color('#d4c29b'),clamp(1-Math.abs(l-1.08)/.16,0,1));colors.push(c.r,c.g,c.b,1);}
  VertexData.ComputeNormals(positions,indices,normals);terrain.updateVerticesData(VertexBuffer.PositionKind,positions);terrain.updateVerticesData(VertexBuffer.NormalKind,normals);terrain.setVerticesData(VertexBuffer.ColorKind,colors);
  terrain.material=mat('ground','#ffffff');terrain.receiveShadows=true;terrain.isPickable=false;
  const lake=MeshBuilder.CreateDisc('lake',{radius:1,tessellation:72,sideOrientation:Mesh.DOUBLESIDE},scene);lake.rotation.x=Math.PI/2;lake.scaling.set(LAKE.rx*1.17,LAKE.rz*1.17,1);place(lake,waterMat,LAKE.x,LAKE.level,LAKE.z,false,false);
  const ripples:Mesh[]=[];for(let i=0;i<14;i++){const a=rand()*Math.PI*2,r=Math.sqrt(rand())*.79;const x=LAKE.x+Math.cos(a)*LAKE.rx*r,z=LAKE.z+Math.sin(a)*LAKE.rz*r;const m=box('ripple',waterLine,x,LAKE.level+.017,z,.45+rand()*1.6,.008,.045,false,false);ripples.push(m);}
  // Cottage faces the path. Gabled roof, exposed beams, shutters, chimney and porch.
  const hx=HOME.x,hz=HOME.z,base=heightAt(hx,hz);const h=(n:string,m:StandardMaterial,x:number,y:number,z:number,w:number,hh:number,d:number)=>box(n,m,hx+x,base+y,hz+z,w,hh,d);
  h('foundation',rock,0,.14,0,5.4,.28,4.6);h('walls',cream,0,1.48,0,5,2.5,4.2);
  for(const x of [-2.43,2.43])for(const z of [-2.03,2.03])h('corner',trim,x,1.48,z,.15,2.6,.15);
  h('front beam',trim,0,2.7,-2.11,5.05,.17,.12);h('base beam',trim,0,.43,-2.11,5.05,.18,.12);
  const angle=.55,span=3.25;for(const side of [-1,1]){const panel=h('roof',roof,side*1.4,3.51,0,span,.16,4.9);panel.rotation.z=-side*angle;const edge=h('eaves',roofEdge,side*1.4,3.48,-2.47,span,.16,.11);edge.rotation.z=-side*angle;}
  const gablePositions=[-2.48,2.7,0,2.48,2.7,0,0,4.42,0];
  for(const z of [-2.105,2.105]){const g=new Mesh('gable',scene);const v=new VertexData();v.positions=gablePositions;v.indices=z<0?[0,1,2]:[2,1,0];const ns:number[]=[];VertexData.ComputeNormals(v.positions,v.indices,ns);v.normals=ns;v.uvs=[0,0,1,0,.5,1];v.applyToMesh(g);place(g,cream,hx,base,hz+z,false,false);g.receiveShadows=true;shadows.addShadowCaster(g);}
  h('ridge',roofEdge,0,4.39,0,.23,.2,4.95);h('chimney',rock,1.55,4.04,.65,.57,1.45,.66);h('chimney cap',trim,1.55,4.8,.65,.75,.18,.82);
  h('door frame',trim,0,1.18,-2.16,1.06,1.94,.12);h('door',wood,0,1.18,-2.24,.88,1.75,.07);h('knob',glass,.28,1.17,-2.29,.09,.09,.07);
  for(const x of [-1.65,1.65]){h('window frame',trim,x,1.73,-2.17,.99,.91,.12);h('window',glass,x,1.73,-2.24,.79,.71,.06);h('mullion',trim,x,1.73,-2.29,.045,.76,.05);h('mullion',trim,x,1.73,-2.29,.83,.05,.05);for(const s of [-1,1])h('shutter',wood,x+s*.59,1.73,-2.21,.2,.87,.09);h('window box',wood,x,1.22,-2.37,1,.24,.32);}
  h('porch',wood,0,.18,-2.85,3.25,.28,1.35);h('step',wood,0,.09,-3.65,1.5,.18,.4);
  // Cottage collision is a rectangle checked separately.
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=hx-5.7+i*.85,z=hz-1.5+j*.95;box('garden bed',soil,x,heightAt(x,z)+.06,z,.74,.13,.82,false,false);for(let k=0;k<2;k++)oval('garden foliage',leaf[(i+j)%3],x+(k-.5)*.22,heightAt(x,z)+.19,z,.24,.31,.24,true,false);}
  // A little lakeside dock.
  for(let i=0;i<12;i++){const x=6.0+i*.65,z=7;box('dock plank',wood,x,.25,z,.61,.14,2.2);if(i%2===0)for(const s of [-1,1])box('dock piling',trim,x,-.15,z+s*.88,.19,1.2,.19);}
  // Fences, trees and rocks.
  for(let i=0;i<8;i++){const x=-14+i*.8,z=-4.8;const y=heightAt(x,z);box('fence post',wood,x,y+.45,z,.14,.9,.14);if(i<7){box('fence rail',wood,x+.4,y+.58,z,.8,.11,.09);box('fence rail',wood,x+.4,y+.28,z,.8,.1,.09);}obstacles.push({x,z,r:.34});}
  function tree(x:number,z:number,size:number,pine:boolean){const y=heightAt(x,z);obstacles.push({x,z,r:.32*size});cylinder('trunk',bark,x,y+size*.75,z,size*1.5,.2*size,.37*size,7);
    if(pine){for(let j=0;j<3;j++)cylinder('pine',leaf[(j+1)%3],x,y+size*(1.25+j*.63),z,size*1.25,0,size*(1.55-j*.32),9);}
    else{for(let j=0;j<4;j++){const a=j*2.4;oval('canopy',leaf[j%3],x+Math.cos(a)*size*.32,y+size*(1.5+(j%2)*.37),z+Math.sin(a)*size*.32,size*1.35,size*1.2,size*1.3);}}
  }
  const clear=(x:number,z:number)=>Math.hypot(x-hx,z-hz)>8&&Math.hypot(x-SPAWN.x,z-SPAWN.z)>5&&pathDistance(x,z)>2.1&&lakeDistance(x,z)>1.28;
  for(let i=0;i<230;i++){const x=(rand()-.5)*96,z=(rand()-.5)*96;if(!clear(x,z)||Math.hypot(x,z)<17&&rand()<.8)continue;if(obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<2.4))continue;tree(x,z,1.0+rand()*1.8,rand()>.42);}
  for(let i=0;i<42;i++){const x=(rand()-.5)*86,z=(rand()-.5)*86;if(!clear(x,z))continue;const s=.4+rand()*.75;oval('rock',rock,x,heightAt(x,z)+s*.2,z,s*1.2,s*.7,s);obstacles.push({x,z,r:s*.48});}
  for(let i=0;i<(mobile?950:1800);i++){const x=(rand()-.5)*90,z=(rand()-.5)*90;if(pathDistance(x,z)<1.6||lakeDistance(x,z)<1.24||Math.abs(x-hx)<3.4&&Math.abs(z-hz)<4.5)continue;const y=heightAt(x,z);const blade=box('grass',grass[i%2],x,y+.12,z,.055,.23+rand()*.23,.055,true,false);blade.rotation.z=(rand()-.5)*.55;if(i%7===0)oval('wildflower',flower[i%3],x,y+.32,z,.17,.12,.17,true,false);}
  // Merge scenery by material, keeping shadow casters separate from tiny decoration.
  const castSet=new Set(cast);
  for(const list of batches.values()){for(const shadow of [true,false]){const subset=list.filter(m=>castSet.has(m)===shadow);if(!subset.length)continue;let merged:Mesh|null=null;try{if(subset.length>1)merged=Mesh.MergeMeshes(subset,false,true,undefined,false,false);}catch(error){console.warn('Homewood: scenery batch could not be merged; keeping individual meshes',error);}if(merged){for(const original of subset)original.dispose();merged.isPickable=false;merged.receiveShadows=true;if(shadow)shadows.addShadowCaster(merged);}else{for(const original of subset){original.receiveShadows=true;if(shadow)shadows.addShadowCaster(original);}}}}
  // Original articulated low-poly avatar. Meshes are procedural, not final character art.
  const player=new TransformNode('player',scene),body=new TransformNode('body',scene);body.parent=player;
  const skin=mat('skin','#e4b88b'),shirt=mat('shirt','#729b87'),pants=mat('pants','#586b80'),shoe=mat('shoe','#745340'),hair=mat('hair','#694831'),hat=mat('hat','#d5ae6e'),eyes=mat('eyes','#39463c');
  function part(n:string,m:StandardMaterial,x:number,y:number,z:number,sx:number,sy:number,sz:number,parent:TransformNode=body){const p=oval(n,m,x,y,z,sx,sy,sz,false,false);p.parent=parent;shadows.addShadowCaster(p);return p;}
  part('torso',shirt,0,.91,0,.66,.72,.42);part('head',skin,0,1.53,.02,.68,.65,.62);part('hair',hair,0,1.74,-.07,.69,.36,.59);part('nose',skin,0,1.5,.325,.11,.11,.1);for(const s of [-1,1])part('eye',eyes,s*.13,1.58,.293,.055,.075,.042);
  part('hat brim',hat,0,1.8,.01,.88,.11,.76);part('hat crown',hat,0,1.93,-.01,.57,.28,.55);
  part('backpack',wood,0,1.02,-.29,.43,.52,.27);
  const legs:TransformNode[]=[],arms:TransformNode[]=[];
  for(const s of [-1,1]){const l=new TransformNode('hip',scene);l.parent=body;l.position.set(s*.19,.61,0);legs.push(l);part('leg',pants,0,-.23,0,.25,.48,.27,l);part('boot',shoe,0,-.47,.075,.29,.23,.42,l);const a=new TransformNode('shoulder',scene);a.parent=body;a.position.set(s*.38,1.19,0);a.rotation.z=s*.12;arms.push(a);part('arm',shirt,0,-.18,0,.22,.37,.23,a);part('hand',skin,0,-.38,0,.21,.22,.21,a);}
  function walkable(x:number,z:number){
    if(Math.abs(x)>MAP_LIMIT||Math.abs(z)>MAP_LIMIT)return false;
    const dock=x>=5.7&&x<=13.5&&Math.abs(z-7)<.94;
    if(!dock&&heightAt(x,z)<LAKE.level+.12)return false;
    if(Math.abs(x-hx)<2.85&&Math.abs(z-hz)<2.4)return false;
    return !obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.25);
  }
  function playerHeight(x:number,z:number){return x>=5.7&&x<=13.5&&Math.abs(z-7)<.94?.34:heightAt(x,z);}
  function teleport(x:number,z:number){player.position.set(x,playerHeight(x,z),z);camera.setTarget(new Vector3(x,player.position.y+1.1,z));}
  teleport(SPAWN.x,SPAWN.z);
  try{const data=JSON.parse(localStorage.getItem(SAVE)||'null');if(data?.version===1&&Number.isFinite(data.x)&&Number.isFinite(data.z)&&walkable(data.x,data.z))teleport(data.x,data.z);}catch{}
  const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify({version:1,x:player.position.x,z:player.position.z}));}catch{}};
  const keys=new Set<string>();const valid=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift']);
  const down=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(valid.has(k)){if(e.target instanceof HTMLButtonElement && k.startsWith('arrow'))return;e.preventDefault();keys.add(k);}};
  const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
  const blur=()=>{keys.clear();touchX=0;touchY=0;save();};
  let touchX=0,touchY=0;window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);window.addEventListener('pagehide',save);const resize=()=>engine.resize();window.addEventListener('resize',resize);
  const visibility=()=>{if(document.hidden)blur();};document.addEventListener('visibilitychange',visibility);
  let elapsed=0,step=0,lastSave=0,lastLabel='',lastTip='';
  const audio=new MeadowAudio();
  engine.runRenderLoop(()=>{
    if(document.hidden)return;
    const dt=Math.min(.05,engine.getDeltaTime()/1000);elapsed+=dt;
    let x=touchX+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
    let z=touchY+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
    const magnitude=Math.hypot(x,z);if(magnitude>1){x/=magnitude;z/=magnitude;}
    const forward=new Vector3(-Math.cos(camera.alpha),0,-Math.sin(camera.alpha));const right=new Vector3(forward.z,0,-forward.x);
    const movement=forward.scale(z).add(right.scale(x));const speed=keys.has('shift')?5.5:3.7;let walking=false;
    if(magnitude>.04){const dx=movement.x*speed*dt,dz=movement.z*speed*dt;const pos=player.position;const oldX=pos.x,oldZ=pos.z;if(walkable(pos.x+dx,pos.z))pos.x+=dx;if(walkable(pos.x,pos.z+dz))pos.z+=dz;walking=Math.hypot(pos.x-oldX,pos.z-oldZ)>.001;
      const yaw=Math.atan2(movement.x,movement.z);const diff=Math.atan2(Math.sin(yaw-player.rotation.y),Math.cos(yaw-player.rotation.y));player.rotation.y+=diff*Math.min(1,dt*14);}
    player.position.y=playerHeight(player.position.x,player.position.z);
    if(walking)step+=dt*9;const swing=walking?Math.sin(step)*.62:0;const smooth=Math.min(1,dt*13);
    for(let i=0;i<2;i++){const sign=i===0?1:-1;legs[i].rotation.x+=(sign*swing-legs[i].rotation.x)*smooth;arms[i].rotation.x+=(-sign*swing*.75-arms[i].rotation.x)*smooth;}
    body.position.y=walking?Math.abs(Math.sin(step))*.055:Math.sin(elapsed*2)*.012;
    const target=new Vector3(player.position.x,player.position.y+1.15,player.position.z);camera.target.copyFrom(Vector3.Lerp(camera.target,target,1-Math.exp(-dt*10)));
    // Gentle daylight variation, never forcing sleep or punishing the player.
    const phase=(elapsed/480+.10)%1;const daylight=.5+.5*Math.cos((phase-.25)*Math.PI*2);const sky=Color3.Lerp(color('#7b92b0'),color('#d3e4d7'),daylight);scene.clearColor.set(sky.r,sky.g,sky.b,1);scene.fogColor.copyFrom(sky);sun.intensity=.45+daylight*1.0;hemi.intensity=.65+daylight*.28;
    const label=phase<.20?'Morning':phase<.43?'Afternoon':phase<.66?'Evening':phase<.88?'Twilight':'Dawn';if(label!==lastLabel){lastLabel=label;onTime(label);}
    const tip=Math.hypot(player.position.x-hx,player.position.z-hz)<6?'Your little cottage':lakeDistance(player.position.x,player.position.z)<1.4?'Take in the lakeside view':'Explore at your own pace';if(tip!==lastTip){lastTip=tip;onTip(tip);}
    for(let i=0;i<ripples.length;i++){ripples[i].scaling.x=.65+.35*Math.sin(elapsed*.8+i);ripples[i].position.y=LAKE.level+.018+.004*Math.sin(elapsed+i);}
    if(elapsed-lastSave>5){lastSave=elapsed;save();}
    scene.render();
  });
  return {move(x,y){touchX=clamp(x,-1,1);touchY=clamp(y,-1,1);},zoom(amount){camera.radius=clamp(camera.radius+amount,6,29);},home(){teleport(SPAWN.x,SPAWN.z);save();},sound(on){return audio.set(on);},dispose(){save();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);window.removeEventListener('pagehide',save);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);audio.dispose();engine.stopRenderLoop();scene.dispose();engine.dispose();}};
  }catch(error){engine.dispose();throw error;}
}
