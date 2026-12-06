import { ArcRotateCamera, Color3, Color4, DirectionalLight, Engine, HemisphericLight, Mesh, MeshBuilder, Quaternion, Scene, ShadowGenerator, StandardMaterial, TransformNode, Vector3, VertexBuffer, VertexData } from '@babylonjs/core';
import { heightAt, lakeDistance, pathDistance, MAP_LIMIT, HOME, SPAWN, LAKE, rng } from './terrain';
import { MeadowAudio } from './audio';
import { legPose } from './gait';
import { createPlants, type Plant, type PlantKind } from './vegetation';
import { createLake } from './water';
import { profile, paintedTexture, type Ring } from './art';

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
  scene.clearColor=new Color4(.64,.75,.77,1);
  scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=22;scene.fogEnd=88;scene.fogColor=color('#aebfc2');
  scene.ambientColor=color('#828a79');
  scene.imageProcessingConfiguration.contrast=1.09;scene.imageProcessingConfiguration.exposure=1.04;
  const camera=new ArcRotateCamera('camera',-1.34,1.02,mobile?10:13,new Vector3(SPAWN.x,1.2,SPAWN.z),scene);
  camera.lowerRadiusLimit=6;camera.upperRadiusLimit=29;camera.lowerBetaLimit=.43;camera.upperBetaLimit=1.18;
  camera.panningSensibility=0;camera.wheelDeltaPercentage=.025;camera.pinchDeltaPercentage=.007;camera.inertia=.75;camera.minZ=.15;camera.maxZ=160;
  camera.attachControl(canvas,true);camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
  const hemi=new HemisphericLight('sky',new Vector3(0,1,0),scene);hemi.intensity=.55;hemi.groundColor=color('#59685c');hemi.diffuse=color('#e8f1ef');
  const sun=new DirectionalLight('sun',new Vector3(-.85,-.80,.65),scene);sun.position=new Vector3(22,34,-27);sun.diffuse=color('#ffe1b5');sun.intensity=.86;
  const shadows=new ShadowGenerator(mobile?1024:2048,sun);if(engine.webGLVersion>1)shadows.usePercentageCloserFiltering=true;else shadows.usePoissonSampling=true;shadows.bias=.0008;shadows.normalBias=.025;shadows.setDarkness(.32);sun.shadowMinZ=1;sun.shadowMaxZ=120;
  const rand=rng(1957);const obstacles:Obstacle[]=[];const batches=new Map<StandardMaterial,Mesh[]>();const cast:Mesh[]=[];
  const mat=(name:string,hex:string,emissive?:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=color(hex);m.specularColor=new Color3(.035,.035,.035);if(emissive)m.emissiveColor=color(emissive);return m;};
  const bark=mat('bark','#655344'),leaf=[mat('leaf fern','#466846'),mat('leaf pine','#345642'),mat('leaf oak','#70814f'),mat('leaf canopy','#547344')],grass=[mat('grass light','#819951'),mat('grass dark','#647d49')],rock=mat('stone','#85867a'),cream=mat('plaster','#e2d3b6'),wood=mat('wood','#926d4e'),trim=mat('trim','#544435'),roof=mat('weathered terracotta','#95543e'),roofEdge=mat('roof edge','#643d33'),glass=mat('window','#d9b780','#3c2919'),waterMat=mat('water','#477f82'),waterLine=mat('water shimmer','#a8c9c3'),flower=[mat('flower cream','#e6dcc4'),mat('flower rose','#ba827b'),mat('flower lavender','#9385a4')],soil=mat('garden soil','#6c5540');
  const texture=(m:StandardMaterial,kind:Parameters<typeof paintedTexture>[1],scale=1)=>{const tex=paintedTexture(scene,kind);tex.uScale=scale;tex.vScale=scale;m.diffuseTexture=tex;return tex;};
  texture(bark,'bark');texture(wood,'wood');texture(trim,'wood');texture(cream,'plaster');texture(roof,'roof',2);texture(rock,'stone');texture(soil,'ground',2);
  // The lake uses its own depth-aware reflective material.
  waterLine.alpha=.45;waterLine.disableLighting=true;
  for(const m of [...leaf,...grass])m.backFaceCulling=false;
  for(const m of grass)m.emissiveColor=color('#15200d');
  for(const m of leaf){texture(m,'foliage',2);m.emissiveColor=color('#0b130a');}
  function place(mesh:Mesh,m:StandardMaterial,x:number,y:number,z:number,batch=true,shadow=true){mesh.material=m;mesh.position.set(x,y,z);mesh.isPickable=false;if(batch){const list=batches.get(m)||[];list.push(mesh);batches.set(m,list);}if(shadow)cast.push(mesh);return mesh;}
  function box(n:string,m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,batch=true,shadow=true){return place(MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene),m,x,y,z,batch,shadow);}
  function oval(n:string,m:StandardMaterial,x:number,y:number,z:number,sx:number,sy:number,sz:number,batch=true,shadow=true){const mesh=place(MeshBuilder.CreateSphere(n,{diameter:1,segments:6},scene),m,x,y,z,batch,shadow);mesh.scaling.set(sx,sy,sz);return mesh;}
  function cylinder(n:string,m:StandardMaterial,x:number,y:number,z:number,h:number,top:number,bottom:number,tess=8){return place(MeshBuilder.CreateCylinder(n,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:tess},scene),m,x,y,z);}
  // Sculpted landscape, with softly varying grass, sand and paths painted into the vertex colors.
  const terrain=MeshBuilder.CreateGround('meadow',{width:100,height:100,subdivisions:140,updatable:true},scene);
  const positions=terrain.getVerticesData(VertexBuffer.PositionKind)!;const indices=terrain.getIndices()!;const colors:number[]=[];const normals:number[]=[];
  for(let i=0;i<positions.length;i+=3){const x=positions[i],z=positions[i+2];positions[i+1]=heightAt(x,z);const v=.5+.22*Math.sin(x*.45)*Math.cos(z*.27)+.07*rand();const moss=.20*Math.sin(x*.72+Math.sin(z*.44))*Math.cos(z*.61);let c=Color3.Lerp(color('#4f7040'),color('#92a363'),clamp(v+moss,0,1));const p=pathDistance(x,z);if(p<1.4)c=Color3.Lerp(c,color('#af9270'),clamp((1.4-p)/.62,0,1));const l=lakeDistance(x,z);if(l>.93&&l<1.24)c=Color3.Lerp(c,color('#a49b7b'),clamp(1-Math.abs(l-1.08)/.16,0,1));colors.push(c.r,c.g,c.b,1);}
  VertexData.ComputeNormals(positions,indices,normals);terrain.updateVerticesData(VertexBuffer.PositionKind,positions);terrain.updateVerticesData(VertexBuffer.NormalKind,normals);terrain.setVerticesData(VertexBuffer.ColorKind,colors);
  const groundMaterial=mat('ground','#ffffff');texture(groundMaterial,'ground',24);terrain.material=groundMaterial;terrain.receiveShadows=true;terrain.isPickable=false;
  const lake=createLake(scene,mobile);
  // Cottage faces the path. Gabled roof, exposed beams, shutters, chimney and porch.
  const hx=HOME.x,hz=HOME.z,base=heightAt(hx,hz);const h=(n:string,m:StandardMaterial,x:number,y:number,z:number,w:number,hh:number,d:number)=>box(n,m,hx+x,base+y,hz+z,w,hh,d);
  h('foundation',rock,0,.14,0,5.4,.28,4.6);h('walls',cream,0,1.48,0,5,2.5,4.2);
  for(const x of [-2.43,2.43])for(const z of [-2.03,2.03])h('corner',trim,x,1.48,z,.15,2.6,.15);
  h('front beam',trim,0,2.7,-2.11,5.05,.17,.12);h('base beam',trim,0,.43,-2.11,5.05,.18,.12);
  const angle=.55,span=3.25;for(const side of [-1,1]){const panel=h('roof',roof,side*1.4,3.51,0,span,.16,4.9);panel.rotation.z=-side*angle;const edge=h('eaves',roofEdge,side*1.4,3.48,-2.47,span,.16,.11);edge.rotation.z=-side*angle;}
  const gablePositions=[-2.48,2.7,0,2.48,2.7,0,0,4.42,0];
  for(const z of [-2.105,2.105]){const g=new Mesh('gable',scene);const v=new VertexData();v.positions=gablePositions;v.indices=z<0?[0,1,2]:[2,1,0];const ns:number[]=[];VertexData.ComputeNormals(v.positions,v.indices,ns);v.normals=ns;v.uvs=[0,0,1,0,.5,1];v.applyToMesh(g);place(g,cream,hx,base,hz+z,false,false);g.receiveShadows=true;shadows.addShadowCaster(g);}
  h('ridge',roofEdge,0,4.39,0,.23,.2,4.95);
  // Individual roof courses, offset ridge tiles, foundation masonry and timber siding.
  for(const side of [-1,1])for(let row=0;row<8;row++){const x=.19+row*.36,y=4.36-x*Math.tan(angle);const tile=h('roof course',roof,side*x,y+.05,0,.47,.065,4.95);tile.rotation.z=-side*angle;}
  for(let row=0;row<2;row++)for(let i=0;i<12;i++){const x=-2.5+i*.43+(row%2)*.1;h('foundation stone',rock,x,.09+row*.15,-2.29,.38,.13,.17);}
  for(const side of [-1,1]){for(let i=0;i<8;i++)h('side siding',wood,side*2.51,.42+i*.29,0,.05,.055,4.2);for(let i=0;i<7;i++)h('gable timber',trim,-1.8+i*.6,2.72+(1.8-Math.abs(-1.8+i*.6))*.31,-2.12,.045,.12,.06);}
h('chimney',rock,1.55,4.04,.65,.57,1.45,.66);h('chimney cap',trim,1.55,4.8,.65,.75,.18,.82);
  h('door frame',trim,0,1.18,-2.16,1.06,1.94,.12);h('door',wood,0,1.18,-2.24,.88,1.75,.07);h('knob',glass,.28,1.17,-2.29,.09,.09,.07);
  for(const x of [-1.65,1.65]){h('window frame',trim,x,1.73,-2.17,.99,.91,.12);h('window',glass,x,1.73,-2.24,.79,.71,.06);h('mullion',trim,x,1.73,-2.29,.045,.76,.05);h('mullion',trim,x,1.73,-2.29,.83,.05,.05);for(const s of [-1,1])h('shutter',wood,x+s*.59,1.73,-2.21,.2,.87,.09);h('window box',wood,x,1.22,-2.37,1,.24,.32);}
  h('porch',wood,0,.18,-2.85,3.25,.28,1.35);for(let i=0;i<10;i++)h('porch board',wood,-1.46+i*.325,.33,-2.85,.31,.055,1.35);
  h('step',wood,0,.09,-3.65,1.5,.18,.4);
  for(let i=0;i<5;i++)h('door plank seam',trim,-.33+i*.165,1.18,-2.282,.014,1.68,.014);
  for(const side of [-1,1])for(let i=0;i<4;i++)h('window planter leaves',leaf[i%4],side*1.65-.35+i*.23,1.41,-2.4,.17,.23,.17);
  h('lantern bracket',trim,.77,2.03,-2.24,.08,.23,.17);h('lantern',glass,.77,1.86,-2.37,.18,.28,.18);h('lantern cap',trim,.77,2.02,-2.37,.24,.06,.24);

  // Cottage collision is a rectangle checked separately.
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=hx-5.7+i*.85,z=hz-1.5+j*.95;box('garden bed',soil,x,heightAt(x,z)+.06,z,.74,.13,.82,false,false);for(let k=0;k<2;k++)oval('garden foliage',leaf[(i+j)%3],x+(k-.5)*.22,heightAt(x,z)+.19,z,.24,.31,.24,true,false);}
  // A little lakeside dock.
  for(let i=0;i<12;i++){const x=6.0+i*.65,z=7;box('dock plank',wood,x,.25,z,.61,.14,2.2);if(i%2===0)for(const s of [-1,1])box('dock piling',trim,x,-.15,z+s*.88,.19,1.2,.19);}
  // Fences, trees and rocks.
  for(let i=0;i<8;i++){const x=-14+i*.8,z=-4.8;const y=heightAt(x,z);box('fence post',wood,x,y+.45,z,.14,.9,.14);if(i<7){box('fence rail',wood,x+.4,y+.58,z,.8,.11,.09);box('fence rail',wood,x+.4,y+.28,z,.8,.1,.09);}obstacles.push({x,z,r:.34});}
  function shaped(n:string,m:StandardMaterial,x:number,y:number,z:number,rings:Ring[],sides=8,roughness=0,shadow=true){return place(profile(scene,n,rings,sides,Math.floor(rand()*1e8),roughness),m,x,y,z,true,shadow);}
  function branch(x:number,y:number,z:number,dx:number,dy:number,dz:number,width:number){const direction=new Vector3(dx,dy,dz),len=direction.length(),up=Vector3.Up();direction.normalize();const axis=Vector3.Cross(up,direction);const m=cylinder('branch',bark,x+dx/2,y+dy/2,z+dz/2,len,width*.35,width,7);if(axis.lengthSquared()>.0001)m.rotationQuaternion=Quaternion.RotationAxis(axis.normalize(),Math.acos(clamp(Vector3.Dot(up,direction),-1,1)));return m;}
  function tree(x:number,z:number,size:number,pine:boolean){const y=heightAt(x,z),s=size,lean=(rand()-.5)*s*.19;obstacles.push({x,z,r:.27*s});
    const height=pine?s*3.1:s*2.65;
    shaped('tapered bark trunk',bark,x,y,z,[[0,.25*s,.21*s],[s*.25,.16*s,.15*s],[s*1.1,.11*s,.1*s,lean*.45],[height,.025*s,.025*s,lean]],8,.35);
    for(let k=0;k<3;k++){const a=k*2.094+rand()*.4;branch(x+Math.cos(a)*s*.28,y+.07,z+Math.sin(a)*s*.28,-Math.cos(a)*s*.27,s*.3,-Math.sin(a)*s*.27,s*.16);}
    if(pine){
      // Irregular overlapping skirts with drooping outer edges, not stacked perfect cones.
      for(let j=0;j<7;j++){const sy=s*(.65+j*.32),r=s*(1.06-j*.13)*(1+rand()*.20),hh=s*(.91-j*.055),ox=lean*j/6+(rand()-.5)*.27*s,oz=(rand()-.5)*.25*s;
        shaped('needle bough',leaf[j===0?1:3],x+ox,y+sy,z+oz,[[0,.18*r,.16*r],[hh*.11,r,r*.92],[hh*.24,r*.90,r*.82],[hh*.49,r*.62,r*.56],[hh*.77,r*.29,r*.27],[hh,0,0]],14,.64);
      }
    }else{
      // Forked deciduous trunk; wide, asymmetrical foliage masses with faceted irregular edges.
      for(let j=0;j<5;j++){const a=j*2.399+rand()*.45,dx=Math.cos(a)*s*(.42+rand()*.36),dz=Math.sin(a)*s*(.42+rand()*.36),dy=s*(.65+rand()*.45);branch(x+lean*.3,y+s*1.12,z,dx,dy,dz,s*.18);
        const r=s*(.67+rand()*.26),hh=s*(.78+rand()*.29);
        shaped('oak foliage',leaf[j%3===0?2:3],x+dx,y+s*1.10+dy*.6,z+dz,[[0,.15*r,.16*r],[hh*.18,.88*r,.69*r],[hh*.44,1.14*r,.93*r],[hh*.71,.75*r,.78*r,r*.14],[hh*.93,.38*r,.33*r],[hh,0,0]],14,.65);
      }
      shaped('oak crown',leaf[2],x+lean,y+s*2.0,z,[[0,.22*s,.2*s],[s*.18,.8*s,.75*s],[s*.45,.65*s,.62*s],[s*.68,.33*s,.3*s],[s*.77,0,0]],10,.42);
    }
  }
  const clear=(x:number,z:number)=>Math.hypot(x-hx,z-hz)>8&&Math.hypot(x-SPAWN.x,z-SPAWN.z)>5&&pathDistance(x,z)>2.1&&lakeDistance(x,z)>1.28;
  for(let i=0;i<230;i++){const x=(rand()-.5)*96,z=(rand()-.5)*96;if(!clear(x,z)||Math.hypot(x,z)<17&&rand()<.8)continue;if(obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<2.4))continue;tree(x,z,1.0+rand()*1.8,rand()>.42);}
  for(let i=0;i<65;i++){const x=(rand()-.5)*86,z=(rand()-.5)*86;if(!clear(x,z))continue;const s=.35+rand()*.9;shaped('weathered stone',rock,x,heightAt(x,z)-.04,z,[[0,s*.55,s*.42],[s*.18,s*.68,s*.52],[s*.49,s*.44,s*.38],[s*.58,s*.20,s*.18,s*.07],[s*.61,0,0]],7,.55);obstacles.push({x,z,r:s*.50});}
  // Layered, painted vegetation: the ground cover sits underneath dense grass cards,
  // fern beds and wildflowers. A shared atlas per species avoids thousands of separate meshes.
  const plantSets:Record<PlantKind,Plant[]>={grass:[],fern:[],clover:[],flowers:[],reeds:[]};
  const floraRng=rng(19772);
  const plantsAllowed=(x:number,z:number)=>Math.abs(x)<46&&Math.abs(z)<46&&pathDistance(x,z)>1.12&&lakeDistance(x,z)>1.13&&!(Math.abs(x-hx)<3.6&&Math.abs(z-hz)<4.7)&&!(x<hx-2.7&&x>hx-6.5&&Math.abs(z-hz)<2.4);
  function add(kind:PlantKind,x:number,z:number,size:number){if(plantsAllowed(x,z))plantSets[kind].push({x,z,size,seed:Math.floor(floraRng()*1e8)});}
  for(let i=0;i<(mobile?230:430);i++){
    const near=i%4!==0,x=near?hx+(floraRng()-.5)*47:(floraRng()-.5)*90,z=near?hz+(floraRng()-.5)*47:(floraRng()-.5)*90;
    const radius=1.1+floraRng()*2.0;
    for(let k=0;k<(mobile?11:16);k++){const a=floraRng()*Math.PI*2,d=Math.sqrt(floraRng())*radius,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;
      add('grass',xx,zz,.61+floraRng()*.52);if(k%3===0)add('clover',xx,zz,.48+floraRng()*.62);}
    if(i%4===0)for(let k=0;k<5;k++)add('flowers',x+(floraRng()-.5)*1.8,z+(floraRng()-.5)*1.8,.43+floraRng()*.3);
    if(i%5===0)for(let k=0;k<3;k++)add('fern',x+(floraRng()-.5)*1.6,z+(floraRng()-.5)*1.6,.72+floraRng()*.65);
  }
  // Meadow edges and cottage garden intentionally framed with herbs and wildflowers.
  for(let i=0;i<110;i++){const x=-8+(floraRng()-.5)*16,z=-8+(floraRng()-.5)*10;if(pathDistance(x,z)>1.15&&pathDistance(x,z)<3.1){add('grass',x,z,.65+floraRng()*.42);if(i%3===0)add('flowers',x,z,.48);}}
  for(let i=0;i<65;i++){const a=floraRng()*Math.PI*2,d=1.08+floraRng()*.10,x=LAKE.x+Math.cos(a)*LAKE.rx*d,z=LAKE.z+Math.sin(a)*LAKE.rz*d;if(x<14&&Math.abs(z-7)<2.0)continue;if(heightAt(x,z)<LAKE.level-.13)continue;plantSets.reeds.push({x,z,size:.65+floraRng()*.53,seed:i*37+931});}
  const vegetation=(Object.keys(plantSets) as PlantKind[]).map(kind=>createPlants(scene,kind,plantSets[kind],mobile));
  // Authored understory and a few homestead details, deliberately clustered instead of scattered.
  for(let i=0;i<34;i++){const a=rand()*Math.PI*2,d=8+rand()*20,x=hx+Math.cos(a)*d,z=hz+Math.sin(a)*d;if(!clear(x,z))continue;const y=heightAt(x,z),s=.35+rand()*.35;for(let k=0;k<3;k++){const a=k*2.39;shaped('understory shrub',leaf[(i+k)%4],x+Math.cos(a)*s*.38,y,z+Math.sin(a)*s*.38,[[0,.12,.12],[s*.26,s*.53,s*.45],[s*.64,s*.42,s*.37],[s,0,0]],9,.48,false);}}
  for(let i=0;i<5;i++){const x=hx+2.95+i*.19,z=hz-1.5+i*.36,y=heightAt(x,z);shaped('cottage herb',leaf[2],x,y,z,[[0,.07,.07],[.16,.20,.18],[.34,.12,.10],[.43,0,0]],8,.5,false);}
  h('firewood rack',trim,2.85,.23,1.0,.55,.12,1.3);
  for(let row=0;row<3;row++)for(let i=0;i<4;i++){const log=cylinder('split firewood',wood,hx+2.85,base+.37+row*.19,hz+.55+i*.25,.58,.19,.22,6);log.rotation.z=Math.PI/2;}
  // Merge scenery by material, keeping shadow casters separate from tiny decoration.
  const castSet=new Set(cast);
  for(const list of batches.values()){for(const shadow of [true,false]){const subset=list.filter(m=>castSet.has(m)===shadow);if(!subset.length)continue;let merged:Mesh|null=null;try{if(subset.length>1)merged=Mesh.MergeMeshes(subset,false,true,undefined,false,false);}catch(error){console.warn('Homewood: scenery batch could not be merged; keeping individual meshes',error);}if(merged){for(const original of subset)original.dispose();merged.isPickable=false;merged.receiveShadows=true;if(shadow)shadows.addShadowCaster(merged);}else{for(const original of subset){original.receiveShadows=true;if(shadow)shadows.addShadowCaster(original);}}}}
  // Reflect the world itself, excluding the transparent vegetation and water surfaces.
  lake.mirror.renderList=scene.meshes.filter(m=>m!==lake.mesh&&m.name!=='water highlights'&&!m.name.includes('meadow layer')&&m.isEnabled());
  // Tailored, tapered human silhouette; overlapping joint rings instead of floating spheres.
  const player=new TransformNode('player',scene),body=new TransformNode('body',scene);body.parent=player;
  const skin=mat('skin','#cda07c'),shirt=mat('shirt','#627d72'),pants=mat('pants','#4d5a65'),shoe=mat('shoe','#514035'),hair=mat('hair','#4d3a30'),hat=mat('hat','#b29b6d'),eyes=mat('eyes','#352e29'),strap=mat('canvas strap','#9b805c');
  texture(shirt,'cloth');texture(pants,'cloth');texture(hat,'cloth');
  function garment(n:string,m:StandardMaterial,x:number,y:number,z:number,rings:Ring[],parent:TransformNode=body,sides=10){const mesh=profile(scene,n,rings,sides,41,0);mesh.material=m;mesh.parent=parent;mesh.position.set(x,y,z);mesh.isPickable=false;mesh.receiveShadows=true;shadows.addShadowCaster(mesh);return mesh;}
  function detail(n:string,m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,parent:TransformNode=body){const mesh=box(n,m,x,y,z,w,h,d,false,false);mesh.parent=parent;shadows.addShadowCaster(mesh);return mesh;}
  garment('trousers waist',pants,0,.83,0,[[0,.23,.15],[.12,.24,.16],[.22,.21,.14]]);
  garment('linen jacket',shirt,0,.94,0,[[0,.22,.14],[.10,.245,.16],[.33,.29,.18],[.45,.285,.155],[.50,.15,.10],[.51,.10,.085]]);
  garment('neck',skin,0,1.40,0,[[0,.082,.075],[.19,.085,.078]],body,10);
  garment('face',skin,0,1.49,.015,[[0,.085,.10],[.055,.14,.127],[.16,.17,.145],[.27,.165,.14],[.32,.115,.11],[.35,0,0]],body,12);
  garment('cropped hair',hair,0,1.66,-.013,[[0,.171,.148],[.08,.181,.149],[.18,.146,.129],[.21,0,0]],body,12);
  for(const s of [-1,1]){detail('eye',eyes,s*.062,1.664,.155,.033,.021,.014);detail('eyebrow',hair,s*.061,1.701,.151,.052,.013,.013);}
  detail('nose',skin,0,1.625,.166,.043,.045,.048);
  garment('felt hat brim',hat,0,1.83,0,[[0,.28,.24],[.035,.29,.25],[.055,.26,.23],[.065,.17,.14]],body,12);
  garment('felt hat crown',hat,0,1.88,0,[[0,.175,.145],[.115,.151,.13],[.15,.11,.09],[.15,0,0]],body,12);
  garment('hat band',trim,0,1.885,0,[[0,.178,.148],[.035,.176,.145]],body,12);
  detail('satchel',wood,0,1.15,-.20,.30,.37,.18);detail('satchel flap',trim,0,1.30,-.28,.31,.09,.05);
  for(const s of [-1,1])detail('backpack strap',strap,s*.16,1.25,.156,.034,.37,.026);
  detail('belt',trim,0,.97,.14,.40,.045,.035);detail('buckle',glass,0,.97,.166,.065,.057,.026);
  const legs:TransformNode[]=[],knees:TransformNode[]=[],ankles:TransformNode[]=[],arms:TransformNode[]=[],elbows:TransformNode[]=[];
  for(const s of [-1,1]){
    const l=new TransformNode('hip',scene);l.parent=body;l.position.set(s*.126,.93,0);legs.push(l);
    garment('upper trouser leg',pants,0,-.45,0,[[0,.105,.105],[.06,.109,.108],[.25,.121,.118],[.46,.132,.13]],l,12);
    const k=new TransformNode('knee',scene);k.parent=l;k.position.y=-.44;knees.push(k);
    garment('lower trouser leg',pants,0,-.44,0,[[0,.075,.078],[.10,.084,.085],[.29,.101,.10],[.46,.109,.108]],k,12);
    const foot=new TransformNode('ankle',scene);foot.parent=k;foot.position.y=-.44;ankles.push(foot);
    garment('leather boot',shoe,0,-.10,.045,[[0,.094,.15],[.035,.10,.17],[.085,.093,.145],[.17,.078,.084,0,-.04],[.20,.077,.08,0,-.04]],foot,12);
    detail('boot sole',trim,0,-.085,.048,.17,.035,.27,foot);
    const a=new TransformNode('shoulder',scene);a.parent=body;a.position.set(s*.27,1.34,0);a.rotation.z=s*.10;arms.push(a);
    garment('upper sleeve',shirt,0,-.29,0,[[0,.078,.078],[.10,.09,.09],[.28,.11,.107],[.34,.055,.06]],a,12);
    const elbow=new TransformNode('elbow',scene);elbow.parent=a;elbow.position.y=-.28;elbows.push(elbow);
    garment('forearm sleeve',shirt,0,-.24,0,[[0,.066,.066],[.11,.075,.074],[.25,.082,.08]],elbow,12);
    garment('hand',skin,0,-.36,0,[[0,.045,.038],[.045,.067,.059],[.13,.066,.059],[.17,.055,.05]],elbow,12);
  }
  // Small crafted details make the silhouette read as a person at normal camera distance.
  detail('jacket seam',strap,0,1.23,.181,.012,.32,.012);
  for(let i=0;i<3;i++)detail('jacket button',trim,.027,1.15+i*.10,.185,.025,.025,.014);
  detail('chest pocket',shirt,-.12,1.25,.185,.13,.10,.023);
  detail('pocket flap',strap,-.12,1.30,.197,.14,.025,.02);
  // Independent pelvis, chest and head pivots. The upper body counter-rotates
  // around the waist, not around the character's feet.
  const pelvis=new TransformNode('pelvis',scene);pelvis.parent=body;pelvis.position.y=.93;
  const chest=new TransformNode('chest',scene);chest.parent=body;chest.position.y=.96;
  const headPivot=new TransformNode('head pivot',scene);headPivot.parent=chest;headPivot.position.y=.51;
  const headNames=new Set(['neck','face','cropped hair','eye','eyebrow','nose','felt hat brim','felt hat crown','hat band']);
  for(const child of body.getChildren()){if(!(child instanceof Mesh))continue;
    if(headNames.has(child.name)){child.parent=headPivot;child.position.y-=1.47;}
    else if(['trousers waist','belt','buckle'].includes(child.name)){child.parent=pelvis;child.position.y-=.93;}
    else{child.parent=chest;child.position.y-=.96;}
  }
  for(const leg of legs){leg.parent=pelvis;leg.position.y=0;}
  for(const arm of arms){arm.parent=chest;arm.position.y-=.96;}
  function walkable(x:number,z:number){
    if(Math.abs(x)>MAP_LIMIT||Math.abs(z)>MAP_LIMIT)return false;
    const dock=x>=5.7&&x<=13.5&&Math.abs(z-7)<.94;
    if(!dock&&lakeDistance(x,z)<1.22&&heightAt(x,z)<LAKE.level+.12)return false;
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
  const blur=()=>{keys.clear();touchX=0;touchY=0;velocityX=0;velocityZ=0;save();};
  let touchX=0,touchY=0;window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);window.addEventListener('pagehide',save);const resize=()=>engine.resize();window.addEventListener('resize',resize);
  const visibility=()=>{if(document.hidden)blur();};document.addEventListener('visibilitychange',visibility);
  let elapsed=0,step=0,lastSave=0,lastLabel='',lastTip='',gaitBlend=0,velocityX=0,velocityZ=0;
  const audio=new MeadowAudio();
  engine.runRenderLoop(()=>{
    if(document.hidden)return;
    const dt=Math.min(.05,engine.getDeltaTime()/1000);elapsed+=dt;
    let x=touchX+(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
    let z=touchY+(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
    const magnitude=Math.hypot(x,z);if(magnitude>1){x/=magnitude;z/=magnitude;}
    const forward=new Vector3(-Math.cos(camera.alpha),0,-Math.sin(camera.alpha));const right=new Vector3(forward.z,0,-forward.x);
    const movement=forward.scale(z).add(right.scale(x));const speed=keys.has('shift')?4.45:2.90;
    const response=1-Math.exp(-dt*(magnitude>.04?12:17));
    velocityX+=(movement.x*speed-velocityX)*response;velocityZ+=(movement.z*speed-velocityZ)*response;
    const pos=player.position,oldX=pos.x,oldZ=pos.z;
    if(walkable(pos.x+velocityX*dt,pos.z))pos.x+=velocityX*dt;
    if(walkable(pos.x,pos.z+velocityZ*dt))pos.z+=velocityZ*dt;
    const actualSpeed=Math.hypot(pos.x-oldX,pos.z-oldZ)/Math.max(dt,.001);
    if(actualSpeed>.035){const yaw=Math.atan2(pos.x-oldX,pos.z-oldZ),diff=Math.atan2(Math.sin(yaw-player.rotation.y),Math.cos(yaw-player.rotation.y));player.rotation.y+=diff*(1-Math.exp(-dt*14));}
    player.position.y=playerHeight(pos.x,pos.z);
    const cadence=1.15+Math.min(1.95,actualSpeed*.53),stride=Math.min(.43,actualSpeed*.60/(2*cadence));
    gaitBlend+=(Math.min(1,actualSpeed/1.2)-gaitBlend)*(1-Math.exp(-dt*10));
    if(actualSpeed>.035)step=(step+dt*cadence)%1;
    const swing=Math.sin(step*Math.PI*2),counter=Math.cos(step*Math.PI*2);
    // Higher hips and shorter swing-foot lift remove the crouching look.
    const standingHeight=.042;
    const bob=standingHeight*(1-gaitBlend)+(.006-.035*Math.cos(step*Math.PI*4))*gaitBlend;
    body.position.y=bob+Math.sin(elapsed*1.7)*.007*(1-gaitBlend);
    body.position.x=swing*.035*gaitBlend;
    pelvis.rotation.y=swing*.13*gaitBlend;pelvis.rotation.z=counter*.036*gaitBlend;
    chest.rotation.y=-swing*.20*gaitBlend;chest.rotation.z=-counter*.06*gaitBlend;
    chest.rotation.x=.055*gaitBlend+Math.max(0,actualSpeed-3.0)*.035;
    headPivot.rotation.y=swing*.085*gaitBlend;headPivot.rotation.z=counter*.035*gaitBlend;headPivot.rotation.x=-chest.rotation.x*.72;
    for(let i=0;i<2;i++){
      const phase=(step+i*.5)%1,pose=legPose(phase,gaitBlend,stride,bob);
      legs[i].rotation.x=pose.hip;knees[i].rotation.x=pose.knee;ankles[i].rotation.x=pose.ankle;
      const armSwing=Math.cos(phase*Math.PI*2)*.48*gaitBlend;
      arms[i].rotation.x=armSwing;arms[i].rotation.z=(i===0?-1:1)*(.10+.035*counter*gaitBlend);
      elbows[i].rotation.x=-.14-.43*gaitBlend*Math.max(0,armSwing+.45);
    }
    const target=new Vector3(player.position.x,player.position.y+1.15,player.position.z);camera.target.copyFrom(Vector3.Lerp(camera.target,target,1-Math.exp(-dt*10)));
    // Gentle daylight variation, never forcing sleep or punishing the player.
    const phase=(elapsed/480+.10)%1;const daylight=.5+.5*Math.cos((phase-.25)*Math.PI*2);const golden=Math.max(0,1-Math.abs(daylight-.65)/.40);const sky=Color3.Lerp(color('#637987'),color('#c2d4cb'),daylight);sky.copyFrom(Color3.Lerp(sky,color('#e5c6a0'),golden*.22));scene.clearColor.set(sky.r,sky.g,sky.b,1);scene.fogColor.copyFrom(sky);scene.fogStart=19+daylight*11;scene.fogEnd=68+daylight*30;sun.intensity=.20+daylight*1.02;sun.diffuse.copyFrom(Color3.Lerp(color('#fff0d5'),color('#edbc88'),golden*.70));hemi.intensity=.40+daylight*.34;lake.update(elapsed,daylight);for(const layer of vegetation)layer.wind(elapsed);
    const label=phase<.20?'Morning':phase<.43?'Afternoon':phase<.66?'Evening':phase<.88?'Twilight':'Dawn';if(label!==lastLabel){lastLabel=label;onTime(label);}
    const tip=Math.hypot(player.position.x-hx,player.position.z-hz)<6?'Your little cottage':lakeDistance(player.position.x,player.position.z)<1.4?'Take in the lakeside view':'Explore at your own pace';if(tip!==lastTip){lastTip=tip;onTip(tip);}
    if(elapsed-lastSave>5){lastSave=elapsed;save();}
    scene.render();
  });
  return {move(x,y){touchX=clamp(x,-1,1);touchY=clamp(y,-1,1);},zoom(amount){camera.radius=clamp(camera.radius+amount,6,29);},home(){velocityX=0;velocityZ=0;gaitBlend=0;teleport(SPAWN.x,SPAWN.z);save();},sound(on){return audio.set(on);},dispose(){save();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);window.removeEventListener('pagehide',save);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);audio.dispose();engine.stopRenderLoop();scene.dispose();engine.dispose();}};
  }catch(error){engine.dispose();throw error;}
}
