// Coordinates in the pass: +Z along the chase, +Y skyward. The lens orbits
// the point of interest. Bank the canvas after projecting to keep sprites level.
export const chaseCamera = function(w,h,focus,distance,yaw,pitch,roll=0,lens=1) {
  const f=Math.min(h*1.03,w*1.18)*lens;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x=focus[0]-distance*sy*cp, y=focus[1]+distance*sp, z=focus[2]-distance*cy*cp;
  function project(X,Y,Z) {
    const a=X-x,b=Y-y,c=Z-z, along=a*sy+c*cy;
    const depth=along*cp-b*sp, s=f/Math.max(.05,depth);
    return {x:w*.5+(a*cy-c*sy)*s, y:h*.5-(along*sp+b*cp)*s, z:depth, s};
  }
  return {x,y,z,yaw,pitch,roll,w,h,f,project,horizon:h*.5-f*Math.tan(pitch)};
};
