import { alpineColors } from './sky.js';

// A 64-metre seamless snowfield. Looking down at the pass and skimming its
// surface use the same perspective, including the stones and tree shadows.
export const createAlpine = function createAlpine(variant=0) {
  const { min, max, floor, round, sin, cos, abs } = Math;
  const c=alpineColors[variant];
  const ramp=[[10,9,8,7,5],[9,8,7,5,3],[7,6,5,3,2],[8,7,6,4,2]][variant];
  const haze=c[[7,7,4,5][variant]];
  let seed = 152897+6583*variant;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed / 4294967296;
  }
  function surface(w,h) {
    const result=document.createElement('canvas');
    result.width=w;
    result.height=h;
    return result;
  }
  function fir() {
    const tree=surface(30,60), g=tree.getContext('2d');
    function patch(x,y,w,h,id) {
      g.fillStyle=c[id];
      g.fillRect(x+15,round(y),w,h);
    }
    patch(-1,1,2,59,0);
    patch(-1,21,1,39,2);
    // Keep snow caps contiguous at distance, with a short break where
    // one branch overlaps the next. Darker snow on the moonlit routes.
    const sun=variant<2?8:6;
    for(let row=10;row>=0;row--){
      const y=1+row*4.42;
      for(const side of [-1,1]){
        const len=round((2+row*1.18)*(.77+.28*random()));
        const curl=random()*1.2;
        const gap=round(len*random());
        const snow=row<2||random()>.2;
        for(let x=0;x<len;x++){
          const u=x/len, a=side*x;
          const b=y+u*(2+row*.59)+sin(4*u)*curl;
          const depth=round((1-u)*(4+row*.32)+random()*1.4);
          patch(a,b,1,depth+1,0);
          patch(a,b,1,round(depth*.65),side<0?2:1);
          if(snow&&x!==gap){
            patch(a,b,1,1+floor(depth*.3),side<0?4:3);
            if(x>=1&&x<len-1)patch(a,b,1,1,side<0?sun:5);
          }
        }
      }
    }
    patch(0,0,1,3,sun);
    return tree;
  }
  const trees=Array.from({length:10},fir);
  const stone=surface(24,18);
  const rock=stone.getContext('2d');
  const slate={s:c[1],d:c[2],v:c[4],b:c[6],i:c[9]};
  [
    '     iiiii        ',
    '   iiiiiiibbbb    ',
    '  iibbbbbbvvvbb   ',
    '  bbbvbbbvvvddd   ',
    ' bvvvvvvdvdddssd  ',
    ' bvvdvddvdddsss   ',
    ' dvdddddsssss    iibb',
    '   dsssssss     bvvssd'
  ].forEach((line,j)=>{
    for(let i=0;i<line.length;i++){
      if(line[i]===' ')continue;
      rock.fillStyle=slate[line[i]];
      rock.fillRect(i,j+4,1,1);
    }
  });
  const items=[];
  const frost=surface(1024,1024), snow=frost.getContext('2d');
  // Rounded snow banks and grouped patches stay readable on the low-res
  // grid. Their scalloped edges loop at the same period as the firs.
  for(let z=0;z<1024;z+=2){
    snow.fillStyle=c[ramp[4]];
    snow.fillRect(0,z,1024,2);
    for(let layer=3;layer>=0;layer--){
      const distance=[22,63,96,170][layer];
      const drift=z*Math.PI/512;
      const width=round(distance+6*sin(drift*9+layer)+4*sin(drift*16)+2*random());
      const x=round(512+15*sin(drift*3+layer)+4*cos(drift*19));
      snow.fillStyle=c[ramp[layer]];
      snow.fillRect(x-width,z,width*2,2);
    }
  }
  function streak(x,z,w,len,fill) {
    snow.fillStyle=fill;
    const start=round(x), y=round(z);
    snow.fillRect(start,y,w,len);
    if(y+len>1024)snow.fillRect(start,y-1024,w,len);
    if(y<0)snow.fillRect(start,y+1024,w,len);
  }
  for(let i=0;i<1370;i++) {
    const x=512+(random()-.5)*416, z=random()*1024;
    const layer=abs(x-512)<64?1:abs(x-512)<128?2:3;
    const fill=c[ramp[layer+(random()<.57?-1:1)]];
    const width=round(2+random()*5),length=round(3+random()*13);
    streak(x,z,width,length,fill);
    streak(x+2,z+length*.37,width+2,length*.52,fill);
    if(random()<.35)streak(x-3,z-2,1,length*.5,fill);
  }
  for(let i=0;i<2200;i++){
    const x=512+(random()-.5)*384, z=random()*1024;
    const fill=c[random()<.42?ramp[2]:9];
    streak(x,z,1,1+floor(random()*3),fill);
  }
  for(const side of [-1,1]) {
    // Keep the racing line clear, reserving tall firs for the outer banks.
    for(let layer=0;layer<8;layer++) {
      for(let z=0;z<64;z+=1.59+random()*2.6) {
        const x=side*(8+layer*5.6+random()*(layer?6:3.6));
        const size=1.3+random()**.8*(3.3+layer*.57);
        const sprite=trees[floor(random()*trees.length)];
        items.push({x,z,size,sprite});
        if(layer<4)for(let i=0;i<12;i++)
          streak(512+x*16-size*2+i*.83,z*16-size*2+i*.46,round(size*3),round(size*4),c[1]+'14');
      }
    }
    for(let i=0;i<68;i++) {
      const x=side*(3.1+random()*6), z=random()*64;
      items.push({x,z,size:.045+.31*random()**2});
    }
  }

  // Smaller mip levels prevent distant snow detail from crawling. Further
  // out, blue haze softens the transition into the painted mountains.
  const levels=[];
  for(let l=0;l<6;l++) {
    const n=1024>>l, mip=surface(n,n), m=mip.getContext('2d');
    m.drawImage(frost,0,0,n,n);
    if(l) {
      m.fillStyle=haze+['','2d','63','a6','d1','ff'][l];
      m.fillRect(0,0,n,n);
    }
    levels.push(new Uint32Array(m.getImageData(0,0,n,n).data.buffer));
  }
  const ground=surface(1,1), raster=ground.getContext('2d');
  let frame, pixels;
  function paintPlane(g,c,cy,sy,cp,sp) {
    const padX=round(c.h*.15)+3, padY=round(c.w*.15)+3;
    const w=c.w+2*padX,h=c.h+2*padY;
    const step=max(1,w/900,h/670);
    const cols=Math.ceil(w/step), rows=Math.ceil(h/step);
    if(ground.width!==cols || ground.height!==rows) {
      ground.width=cols;
      ground.height=rows;
      frame=raster.createImageData(cols,rows);
      pixels=new Uint32Array(frame.data.buffer);
    }
    const first=max(0,min(rows,floor((c.horizon+padY)/step)));
    if(first===rows)return;
    // Across one scanline, world positions lie at a constant camera depth.
    // Increment texture coordinates instead of projecting every snow pixel.
    for(let j=first;j<rows;j++) {
      const v=((j+.5)*step-h*.5)/c.f;
      const depth=c.y/max(.00001,sp+v*cp);
      const i=j*cols, end=i+cols;
      if(depth>128) {
        pixels.fill(levels[5][0],i,end);
        continue;
      }
      const ahead=(cp-v*sp)*depth;
      const l=depth<19?0:depth<34?1:depth<52?2:depth<70?3:depth<94?4:5;
      const scale=16>>l, shift=10-l, mask=(1<<shift)-1;
      const spacing=depth*scale/c.f;
      const texture=levels[l];
      const dx=spacing*cy*step,dz=-spacing*sy*step;
      let x=(c.x+sy*ahead+32)*scale+(.5*step-w*.5)*spacing*cy;
      let z=(c.z+cy*ahead)*scale-(.5*step-w*.5)*spacing*sy;
      for(let k=i;k<end;k++,x+=dx,z+=dz) {
        pixels[k]=texture[((floor(z)&mask)<<shift)+min(mask,max(0,floor(x)))];
      }
    }
    raster.putImageData(frame,0,0,0,first,cols,rows-first);
    g.drawImage(ground,0,first,cols,rows-first,-padX,first*step-padY,cols*step,(rows-first)*step);
  }

  return function drawTerrain(g,c,t) {
    const cy=cos(c.yaw),sy=sin(c.yaw),cp=cos(c.pitch),sp=sin(c.pitch);
    g.save();
    g.imageSmoothingEnabled=false;
    paintPlane(g,c,cy,sy,cp,sp);
    const visible=[];
    const margin=c.w*.13+c.h*.13;
    for(const item of items) {
      const {x,z,size,sprite}=item;
      const clearance=x*c.x>0 ? min(1,max(0,(6.8-abs(c.x))*.4)) : 1;
      if(sprite && !clearance) continue;
      for(let Z=z+64*Math.ceil((c.z-76-z)/64);Z<c.z+76;Z+=64) {
        const p=c.project(x,0,Z);
        if(p.z<.4 || p.z>76 || p.y < -margin)continue;
        const radius=size*p.s*(sprite?.27:1);
        if(p.x+radius < -margin || p.x-radius > c.w+margin) continue;
        if(sprite) {
          const q=c.project(x,size,Z);
          if(q.z<.4 || q.y>c.h+margin) continue;
          visible.push({p,q,sprite,clearance,radius});
        } else if(radius>.7 && p.y<c.h+margin && p.z<37) {
          visible.push({p,radius});
        }
      }
    }
    visible.sort((a,b)=>b.p.z-a.p.z);
    for(const {p,q,sprite,clearance,radius} of visible) {
      const x=round(p.x),y=round(p.y);
      if(sprite) {
        g.globalAlpha=clearance*min(1,(76-p.z)*.05,max(.27,1.3-p.z*.018));
        const height=max(1,round(p.y-q.y));
        const width=round(1.82*radius);
        const lean=(p.x-q.x)/height;
        g.save();
        g.translate(x,y);
        g.transform(1,0,lean,1,0,0);
        g.drawImage(sprite,round(-width/2),-height,width,height);
        g.restore();
      } else {
        g.globalAlpha=min(1,(37-p.z)*.12);
        g.fillStyle=haze;
        g.fillRect(x-radius,y,radius*3,radius*.38);
        g.drawImage(stone,x-radius,y-radius*1.1,radius*2.4,radius*1.8);
      }
    }
    g.restore();
  };
};
