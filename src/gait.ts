// Sagittal-plane two-link inverse kinematics. Positive X rotation moves a hanging leg backward.
export const UPPER=.44, LOWER=.44, HIP=.93, ANKLE=.10;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export function legPose(phase:number,blend:number,stride:number,bodyOffset:number){
  const p=((phase%1)+1)%1,stance=.60;
  let z:number,lift=0,pitch=0;
  if(p<stance){const t=p/stance;z=stride*(1-2*t);pitch=.13*Math.sin(t*Math.PI)*t;}
  else{const t=(p-stance)/(1-stance),ease=t*t*(3-2*t);z=stride*(2*ease-1);lift=.115*Math.sin(t*Math.PI);pitch=.13*Math.sin(t*Math.PI*2);}
  z*=blend;lift*=blend;pitch*=blend;
  const reach=UPPER+LOWER-.006;const down=Math.min(HIP+bodyOffset-ANKLE-lift,Math.sqrt(Math.max(.01,reach*reach-z*z)));const d=Math.hypot(z,down);
  const knee=Math.PI-Math.acos(clamp((UPPER*UPPER+LOWER*LOWER-d*d)/(2*UPPER*LOWER),-1,1));
  const hip=-Math.atan2(z,down)-Math.acos(clamp((UPPER*UPPER+d*d-LOWER*LOWER)/(2*UPPER*d),-1,1));
  return {hip,knee,ankle:-hip-knee+pitch};
}
