import { DynamicTexture, Mesh, Scene, Texture, VertexData } from '@babylonjs/core';
import { rng } from './terrain';

// Every texture and mesh here is original and generated locally; no network or asset pack.
export type Ring = [y:number,rx:number,rz:number,ox?:number,oz?:number];
export function profile(scene:Scene,name:string,rings:Ring[],sides=8,seed=1,roughness=0):Mesh {
  const random=rng(seed),positions:number[]=[],uvs:number[]=[],indices:number[]=[],normals:number[]=[];
  const variations=Array.from({length:sides},()=>1+(random()-.5)*roughness);const ringJitter=rings.map((_,j)=>Array.from({length:sides},()=>j===0||j===rings.length-1?1:1+(random()-.5)*roughness*.48));
  for(let j=0;j<rings.length;j++){
    const [y,rx,rz,ox=0,oz=0]=rings[j];
    for(let i=0;i<=sides;i++){
      const a=(i%sides)*Math.PI*2/sides, r=variations[i%sides]*ringJitter[j][i%sides];
      positions.push(ox+Math.cos(a)*rx*r,y,oz+Math.sin(a)*rz*r);uvs.push(i/sides,j/(rings.length-1));
      if(j<rings.length-1&&i<sides){const k=j*(sides+1)+i,n=k+sides+1;indices.push(k,k+1,n,k+1,n+1,n);}
    }
  }
  // Rings may terminate at a point. Degenerate cap triangles are harmless.
  VertexData.ComputeNormals(positions,indices,normals);
  const m=new Mesh(name,scene),v=new VertexData();v.positions=positions;v.indices=indices;v.normals=normals;v.uvs=uvs;v.applyToMesh(m);return m;
}
export function paintedTexture(scene:Scene,kind:'ground'|'bark'|'wood'|'roof'|'plaster'|'stone'|'water'|'cloth'|'foliage',seed=21):DynamicTexture {
  const n=256,t=new DynamicTexture(kind+' original paint',{width:n,height:n},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const ctx=t.getContext(),r=rng(seed);ctx.fillStyle='#e7e4d7';ctx.fillRect(0,0,n,n);
  const stroke=(x:number,y:number,w:number,h:number,shade:number,a:number)=>{ctx.fillStyle='rgba('+shade+','+shade+','+shade+','+a+')';ctx.fillRect(x,y,w,h);};
  if(kind==='ground'||kind==='plaster'||kind==='cloth'||kind==='stone'){
    const count=kind==='ground'?18000:5500;
    for(let i=0;i<count;i++){const x=r()*n,y=r()*n,s=r()<.94?1+r()*2:3+r()*7;stroke(x,y,s,kind==='cloth'?1:s*.64,r()<.5?120:255,.08+r()*.22);}
    if(kind==='ground')for(let i=0;i<1300;i++){const x=r()*n,y=r()*n;stroke(x,y,1,2+r()*4,80,.12+r()*.16);}
    if(kind==='stone')for(let i=0;i<180;i++){stroke(r()*n,r()*n,3+r()*14,1,70,.16);}
  }
  if(kind==='bark'||kind==='wood'){
    for(let i=0;i<260;i++){let x=r()*n,y=r()*n;const length=15+r()*150;stroke(x,y,1+r()*2,length,r()<.65?55:255,.10+r()*.24);}
    for(let i=0;i<28;i++){let x=r()*n,y=r()*n;for(let j=0;j<12;j++)stroke(x+Math.sin(j*.6)*2,y+j*3,1,3,75,.22);}
  }
  if(kind==='roof'){
    for(let row=0;row<8;row++){for(let col=-1;col<8;col++){const x=col*42+(row%2)*21,y=row*32;stroke(x,y,40,31,80,r()*.14);stroke(x,y,40,1,255,.28);stroke(x,y+29,42,3,45,.42);stroke(x,y,1,30,65,.26);}}
    for(let i=0;i<2500;i++)stroke(r()*n,r()*n,1,1,r()<.5?60:255,.12);
  }
  if(kind==='foliage'){
    for(let i=0;i<5200;i++){const x=r()*n,y=r()*n;stroke(x,y,1+r()*4,1+r()*3,r()<.45?95:255,.07+r()*.20);}
    for(let i=0;i<480;i++){const x=r()*n,y=r()*n;stroke(x,y,2+r()*6,1.5,255,.12);}
  }
  if(kind==='water'){
    ctx.fillStyle='#aebfc0';ctx.fillRect(0,0,n,n);
    for(let i=0;i<280;i++){const x=r()*n,y=r()*n,len=6+r()*42;stroke(x,y,len,1+r()*1.5,255,.06+r()*.13);stroke(x,y+2,len*.7,1,50,.07);}
  }
  t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;t.update();return t;
}

export function meadowDetails(scene:Scene,name:string,points:{x:number;y:number;z:number;size:number;seed:number}[]):Mesh {
  const p:number[]=[],u:number[]=[],ix:number[]=[],normals:number[]=[];
  const triangle=(a:number[],b:number[],c:number[])=>{const k=p.length/3;p.push(...a,...b,...c);u.push(0,0,1,0,.5,1);ix.push(k,k+1,k+2);normals.push(0,1,0,0,1,0,0,1,0);};
  for(const point of points){const {x,y,z,size}=point,r=rng(point.seed);for(let j=0;j<7;j++){
    const a=r()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),px=x+(r()-.5)*size,pz=z+(r()-.5)*size,hh=size*(.35+r()*.6),width=size*(.037+r()*.035);
    const l=[px-dz*width,y,pz+dx*width],rr=[px+dz*width,y,pz-dx*width],ml=[px-dz*width*.42+dx*hh*.23,y+hh*.55,pz+dx*width*.42+dz*hh*.23],mr=[px+dz*width*.42+dx*hh*.23,y+hh*.55,pz-dx*width*.42+dz*hh*.23],tip=[px+dx*hh*.48,y+hh,pz+dz*hh*.48];
    triangle(l,rr,ml);triangle(rr,mr,ml);triangle(ml,mr,tip);
  }}
  const m=new Mesh(name,scene),v=new VertexData();v.positions=p;v.indices=ix;v.uvs=u;v.normals=normals;v.applyToMesh(m);return m;
}
