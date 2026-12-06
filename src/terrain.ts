// Seeded terrain and authored landmarks, separate from rendering.
export const MAP_LIMIT=46;
export const LAKE={x:20,z:9,rx:12,rz:10,level:-0.12};
export const HOME={x:-8,z:-1};
export const SPAWN={x:-8,z:-8};
export function rng(seed:number){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function lakeDistance(x:number,z:number){return Math.hypot((x-LAKE.x)/LAKE.rx,(z-LAKE.z)/LAKE.rz);}
export function heightAt(x:number,z:number){
  const edge=Math.max(0,Math.hypot(x,z)-17)/30;
  const hills=(Math.sin(x*.11)*Math.cos(z*.10)*3.4+Math.cos(z*.19)*1.0+1.5)*Math.min(1,edge);
  const d=lakeDistance(x,z);
  if(d<1.22){const shore=Math.max(0,Math.min(1,(d-.84)/.38));return -1.25+shore*(1.25+hills);}
  return hills;
}
export function pathDistance(x:number,z:number){
  const points=[[-8,-1],[-8,-8],[-4,-12],[3,-10],[8,-5],[11,2]];
  let dist=Infinity;
  for(let i=1;i<points.length;i++){const [ax,az]=points[i-1], [bx,bz]=points[i];const dx=bx-ax,dz=bz-az;const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));dist=Math.min(dist,Math.hypot(x-ax-t*dx,z-az-t*dz));}
  return dist;
}
