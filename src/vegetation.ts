import { DynamicTexture, Mesh, Scene, StandardMaterial, Texture, VertexBuffer, VertexData, Color3 } from '@babylonjs/core';
import { rng, heightAt } from './terrain';

export type PlantKind='grass'|'fern'|'clover'|'flowers'|'reeds';
export type Plant={x:number;z:number;size:number;seed:number};
const palette=['#4c6537','#627b42','#7b914a','#91a55c','#a8b970'];
// Hand-painted foliage cards: individual silhouettes are painted into a shared alpha texture,
// not modeled as isolated 3D spikes. The crossed cards are batched by species.
function paint(scene:Scene,kind:PlantKind){
  const t=new DynamicTexture('original '+kind,{width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const ctx=t.getContext() as unknown as CanvasRenderingContext2D,r=rng(501+kind.length*192);
  ctx.clearRect(0,0,256,256);
  const blade=(x:number,y:number,tipX:number,tipY:number,width:number,fill:string)=>{
    const dx=tipX-x,dy=tipY-y,mag=Math.hypot(dx,dy)||1,nx=-dy/mag,ny=dx/mag;
    ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(x-width*nx,y-width*ny);
    ctx.quadraticCurveTo(x+dx*.33-width*nx,y+dy*.28-width*ny,tipX,tipY);
    ctx.quadraticCurveTo(x+dx*.57+width*nx,y+dy*.43+width*ny,x+width*nx,y+width*ny);ctx.closePath();ctx.fill();
  };
  const ellipse=(x:number,y:number,rx:number,ry:number,angle:number,fill:string)=>{
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
  };
  if(kind==='grass'||kind==='reeds'){
    const reed=kind==='reeds';
    for(let i=0;i<(reed?46:145);i++){
      const x=25+r()*206,y=241+r()*10,h=(reed?70:25)+r()*(reed?165:145),lean=(r()-.5)*(reed?54:118);
      blade(x,y,Math.max(3,Math.min(253,x+lean)),y-h,reed?2+r()*3:1.3+r()*4,palette[Math.floor(r()*palette.length)]);
      if(reed&&i%5===0){ellipse(x+lean,y-h-3,3.6,13,-lean/h,'#76563a');}
    }
  }else if(kind==='fern'){
    for(let i=0;i<8;i++){const a=(i-3.5)*.18,ex=128+Math.sin(a)*140,ey=20+r()*55;
      ctx.strokeStyle='#667d40';ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(128,246);ctx.quadraticCurveTo(128+(ex-128)*.30,ey+30,ex,ey);ctx.stroke();
      for(let j=1;j<12;j++){const k=j/12,x=128+Math.pow(k,1.8)*(ex-128),y=246-(246-ey)*(1-Math.pow(1-k,1.45));const len=5+20*Math.sin(k*Math.PI);
        for(const s of [-1,1])blade(x,y,x+s*len,y-12-len*.3,3.8,palette[(i+j)%palette.length]);}
    }
  }else if(kind==='clover'){
    for(let i=0;i<56;i++){const x=16+r()*224,y=16+r()*224,s=3+r()*9;if(Math.hypot(x-128,y-128)>116)continue;
      for(let j=0;j<3;j++){const a=j*2.094+r()*.3;ellipse(x+Math.cos(a)*s*.60,y+Math.sin(a)*s*.60,s,s*.72,a,palette[1+i%4]);}
    }
  }else{
    for(let i=0;i<16;i++){const x=24+r()*208,y=55+r()*125,base=x+(r()-.5)*40;
      blade(base,248,x,y,1.8,palette[1]);blade(base,232,base-15,198,5,palette[2]);blade(base,216,base+18,184,5,palette[3]);
      const colors=['#f5e5c1','#e8c56d','#d7a7bc','#c4bbdc'],col=colors[i%4],s=3+r()*4;
      for(let k=0;k<5;k++){const a=k*Math.PI*2/5;ellipse(x+Math.cos(a)*s,y+Math.sin(a)*s,s*.86,s*.65,a,col);}
      ellipse(x,y,s*.55,s*.55,0,'#b89342');
    }
  }
  t.hasAlpha=true;t.wrapU=Texture.CLAMP_ADDRESSMODE;t.wrapV=Texture.CLAMP_ADDRESSMODE;t.update();return t;
}
export function createPlants(scene:Scene,kind:PlantKind,plants:Plant[],mobile:boolean){
  const mat=new StandardMaterial(kind+' painted plants',scene);
  mat.diffuseTexture=paint(scene,kind);mat.diffuseColor=Color3.White();mat.emissiveColor=new Color3(.065,.075,.035);
  mat.specularColor=Color3.Black();mat.backFaceCulling=false;mat.transparencyMode=1;mat.alphaCutOff=.36;
  const pos:number[]=[],uv:number[]=[],norm:number[]=[],idx:number[]=[],cols:number[]=[],motion:{i:number;x:number;z:number;weight:number}[]=[];
  for(const plant of plants){
    const {x,z,size}=plant,r=rng(plant.seed),y=heightAt(x,z)+.035,angle=r()*Math.PI,tint=.78+r()*.22;
    const card=(vertices:number[][],flat:boolean)=>{
      const index=pos.length/3;
      for(let k=0;k<4;k++){const v=vertices[k];pos.push(...v);norm.push(0,1,0);cols.push(tint,tint,tint,1);if(!flat&&k>=2)motion.push({i:(index+k)*3,x,z,weight:size});}
      uv.push(0,0,1,0,0,1,1,1);idx.push(index,index+1,index+2,index+1,index+3,index+2);
    };
    if(kind==='clover'){
      const dx=Math.cos(angle)*size*.5,dz=Math.sin(angle)*size*.5;
      const coords=[[x-dx+dz,z-dz-dx],[x+dx+dz,z+dz-dx],[x-dx-dz,z-dz+dx],[x+dx-dz,z+dz+dx]];
      card(coords.map(([xx,zz])=>[xx,heightAt(xx,zz)+.055,zz]),true);
    }else{
      const h=size*(kind==='grass'?.58:kind==='fern'?.88:kind==='flowers'?1.0:1.35);
      for(let j=0;j<2;j++){const a=angle+j*Math.PI/2,dx=Math.cos(a)*size*.50,dz=Math.sin(a)*size*.50;
        card([[x-dx,y,z-dz],[x+dx,y,z+dz],[x-dx,y+h,z-dz],[x+dx,y+h,z+dz]],false);}
    }
  }
  const mesh=new Mesh(kind+' meadow layer',scene),v=new VertexData();v.positions=pos;v.indices=idx;v.uvs=uv;v.normals=norm;v.colors=cols;v.applyToMesh(mesh,true);
  mesh.material=mat;mesh.isPickable=false;mesh.receiveShadows=true;
  const base=Float32Array.from(pos),working=base.slice();let last=-1;
  return {mesh,wind(time:number){if(kind==='clover'||mobile&&kind==='grass')return;const tick=Math.floor(time*(mobile?7:12));if(tick===last)return;last=tick;
    for(const p of motion){const wave=Math.sin(time*1.5+p.x*.23+p.z*.17)*.055+Math.sin(time*2.8+p.z*.4)*.021;working[p.i]=base[p.i]+wave*p.weight;working[p.i+2]=base[p.i+2]+wave*p.weight*.48;}
    mesh.updateVerticesData(VertexBuffer.PositionKind,working,false,false);
  }};
}
