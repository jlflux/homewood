import { Color3, DynamicTexture, FresnelParameters, Mesh, MirrorTexture, Plane, Scene, StandardMaterial, Texture, VertexData } from '@babylonjs/core';
import { LAKE, heightAt, rng } from './terrain';

// Original depth-tinted lake mesh, planar reflection and a generated two-frequency normal map.
export function createLake(scene:Scene,mobile:boolean){
  const material=new StandardMaterial('Willowbank water',scene);material.diffuseColor=Color3.White();material.specularColor=new Color3(.65,.72,.65);material.specularPower=95;material.emissiveColor=new Color3(.025,.045,.042);material.backFaceCulling=false;
  const normal=new DynamicTexture('procedural water normals',{width:128,height:128},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
  const ctx=normal.getContext() as unknown as CanvasRenderingContext2D,im=ctx.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){const a=x/128*Math.PI*2,b=y/128*Math.PI*2,i=(y*128+x)*4;
    const nx=.18*Math.cos(5*a+2*b)+.13*Math.cos(2*a-7*b),ny=.13*Math.cos(5*a+2*b)-.19*Math.cos(2*a-7*b);
    im.data[i]=Math.round(127+nx*127);im.data[i+1]=Math.round(127+ny*127);im.data[i+2]=Math.round(127+127*Math.sqrt(1-nx*nx-ny*ny));im.data[i+3]=255;
  }
  ctx.putImageData(im,0,0);normal.update();normal.uScale=7;normal.vScale=7;normal.level=.55;material.bumpTexture=normal;
  const mirror=new MirrorTexture('lake planar reflection',mobile?256:512,scene,true);
  mirror.mirrorPlane=new Plane(0,-1,0,LAKE.level);mirror.renderList=[];mirror.refreshRate=mobile?4:2;mirror.level=.72;
  material.reflectionTexture=mirror;
  const fresnel=new FresnelParameters();fresnel.leftColor=new Color3(.82,.87,.85);fresnel.rightColor=new Color3(.12,.17,.15);fresnel.power=3;fresnel.bias=.08;material.reflectionFresnelParameters=fresnel;
  const pos:number[]=[],uv:number[]=[],norm:number[]=[],ix:number[]=[],colors:number[]=[];
  const sides=96,rings=18,deep=Color3.FromHexString('#367b80'),shallow=Color3.FromHexString('#8aa994');
  for(let j=0;j<=rings;j++){const radius=j/rings*1.20;for(let k=0;k<=sides;k++){
    const a=k/sides*Math.PI*2,x=LAKE.x+Math.cos(a)*LAKE.rx*radius,z=LAKE.z+Math.sin(a)*LAKE.rz*radius;
    pos.push(x,LAKE.level,z);uv.push(x/28,z/28);norm.push(0,1,0);
    const depth=Math.max(0,LAKE.level-heightAt(x,z));const col=Color3.Lerp(shallow,deep,Math.min(1,depth/.80));colors.push(col.r,col.g,col.b,1);
    if(j<rings&&k<sides){const i=j*(sides+1)+k,n=i+sides+1;ix.push(i,n,i+1,i+1,n,n+1);}
  }}
  const mesh=new Mesh('reflective lake',scene),data=new VertexData();data.positions=pos;data.uvs=uv;data.normals=norm;data.indices=ix;data.colors=colors;data.applyToMesh(mesh);mesh.material=material;mesh.isPickable=false;mesh.receiveShadows=true;
  // Soft drifting highlights: a second transparent surface with original painted linework.
  const glint=new DynamicTexture('water glints',{width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE),gc=glint.getContext() as unknown as CanvasRenderingContext2D,r=rng(45);
  gc.clearRect(0,0,256,256);
  for(let i=0;i<95;i++){const x=r()*256,y=r()*256,w=8+r()*40;gc.fillStyle='rgba(225,244,225,'+(.08+r()*.24)+')';gc.beginPath();gc.ellipse(x,y,w,0.5+r()*1.0,0,0,Math.PI*2);gc.fill();}
  glint.hasAlpha=true;glint.uScale=3;glint.vScale=3;glint.update();
  const surface=mesh.clone('water highlights');const hm=new StandardMaterial('soft water glints',scene);hm.diffuseTexture=glint;hm.useAlphaFromDiffuseTexture=true;hm.disableLighting=true;hm.emissiveColor=new Color3(.5,.65,.62);hm.alpha=.46;hm.backFaceCulling=false;hm.specularColor=Color3.Black();surface.material=hm;surface.position.y=.012;surface.receiveShadows=false;surface.isPickable=false;
  return {mesh,mirror,update(time:number,daylight:number){normal.uOffset=(time*.012)%1;normal.vOffset=(time*.007)%1;glint.uOffset=(time*.018)%1;glint.vOffset=(time*.005)%1;hm.alpha=.20+daylight*.26;}};
}
