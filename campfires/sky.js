// Palettes are ordered from pine ink through the blues of the pass to snow.
// The final five swatches are held for the sky and its changing light.
export const alpineColors = [
  ['#1b3549','#284e60','#385e73','#4c728d','#7294af','#80adcc','#abd3ec','#b6d4e9',
   '#d9ecf8','#eff8fd','#ffffff','#6296bf','#96c2de','#cce4f2','#fff7cf','#ffe5aa'],
  ['#28213e','#412e51','#544269','#665584','#9477a4','#b591b7','#d9acce','#e0bddd',
   '#f5d6d3','#ffe5ce','#fff6df','#736292','#ba7696','#ed9392','#ffbc87','#ffda99'],
  ['#0d1936','#14294a','#1d3861','#2a5080','#376da0','#4d8fbb','#67accd','#84c6d4',
   '#a4dfdf','#d6f4ea','#f4fff8','#080f2b','#134462','#1f747c','#34afa4','#6ce8c1'],
  ['#1a133d','#291e53','#382f71','#494088','#655ba8','#8079c0','#9b96d9','#b6b0e3',
   '#d2caf0','#f4e5ff','#fff3ed','#13102e','#633d91','#995aa4','#de83b6','#ffb9b8']
];
export const createNightSky = function createNightSky(variant=0) {
  const {sin,cos,PI,abs,min,max,round,floor}=Math;
  const tau=PI*2,view=400,w=1760,h=420;
  const atlas=document.createElement('canvas');
  atlas.width=w; atlas.height=h;
  const brush=atlas.getContext('2d');
  const frame=brush.createImageData(w,h), pixels=new Uint32Array(frame.data.buffer);
  const colors=alpineColors[variant].map(hex=>{
    const n=parseInt(hex.slice(1),16);
    return (255<<24) | ((n&255)<<16) | (n&65280) | (n>>16);
  });
  const index=(x,y)=>(h-1-y)*w+(x+w)%w;
  let seed=6167+variant*3499;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const band=[
    [9,8,13,6,12,11], [15,14,13,12,11,3],
    [5,4,3,2,1,11], [15,14,13,12,2,1]
  ][variant];
  // A few broken horizontal runs soften the edge of each flat sky colour.
  const breaks=[0,34,51,69,95,147,h];
  for(let k=0;k<band.length;k++){
    const top=breaks[k+1],bottom=breaks[k];
    pixels.fill(colors[band[k]],(h-top)*w,(h-bottom)*w);
    if(!k)continue;
    for(let x=0;x<w;){
      const len=round(4+rand()*20);
      const y=bottom+floor(rand()*2);
      for(let j=0;j<len;j++)pixels[index(x+j,y)]=colors[band[k-1]];
      x+=len+round(3+rand()*41);
    }
  }

  // Curled ribbons of polar light. Draw distinct clusters, with short
  // vertical shafts cutting into the bank of colour from beneath.
  if(variant===2){
    for(let layer=1;layer>=0;layer--){
      const curtain=layer?[4,3,2,1]:[15,14,13,12];
      for(let x=0;x<w;x++){
        const a=tau*x/w;
        const u=a*9+1.6*layer+.9*sin(3*a)+.55*sin(18*a);
        const hem=round(82+23*layer+15*sin(u+.47*sin(2*u))+8*sin(6*a+3*layer));
        const power=.67+.26*sin(7*a+layer*4)+.08*cos(a*41);
        const height=round(power*(54+9*sin(a*116)+rand()*14));
        for(let y=0;y<height;y++){
          const k=y/height;
          const c=k<.036&&power>.72?0:k<.14?1:k<.41?2:3;
          pixels[index(x,hem+y)]=colors[curtain[c]];
        }
      }
    }
  }
  const beacons=[];
  if(variant>=2)for(let i=0;i<1370;i++){
    const x=floor(rand()*w),y=round(65+rand()*(h-67));
    pixels[index(x,y)]=colors[[4,5,7,8,9][floor(rand()*5)]];
    if(rand()<.054)beacons.push([x,y,rand()*tau]);
  }
  const sunX=[244,270,250,258][variant],sunY=[86,68,81,80][variant];
  const radius=[11,16,12,14][variant];
  for(let j=-radius;j<=radius;j++)for(let k=-radius;k<=radius;k++){
    const r2=j*j+k*k;
    if(r2>radius*radius)continue;
    if(variant===2 && (k-6)**2+(j-3)**2<(radius-1)**2)continue;
    if(variant===1 && (j===-5||j===-9||j===-10))continue;
    const id=variant===0&&r2>(radius-2)**2?14:variant===1&&j<0?9:10;
    pixels[index(sunX+k,sunY+j)]=colors[id];
  }
  // Wind-stretched lenticular cloud banks as in the home landscape.
  function cloud(cx,y,span,thick,shade,edge){
    const phase=tau*rand();
    for(let j=0;j<span;j++){
      const u=j/span,x=cx+j;
      const depth=round(thick*sin(PI*u)*(.72+.19*cos(11*u+phase)+.24*cos(23*u)+.11*rand()));
      const base=y+round(.9*sin(u*9+phase));
      for(let k=0;k<=depth;k++)pixels[index(x,base+k)]=colors[k===depth?edge:shade];
      if(j>8&&j<span*.55)pixels[index(x-12,y-2)]=colors[shade];
    }
  }
  const cloudShades=[[8,10],[12,14],[3,4],[12,14]][variant];
  for(let i=0;i<(variant<2?62:31);i++){
    const x=round(rand()*w),y=round(38+rand()*(variant<2?60:34));
    if(y>=sunY-radius&&y<=sunY+radius&&x>sunX-104&&x<sunX+24)continue;
    cloud(x,y,round(18+rand()*74),round(1+rand()*5),...cloudShades);
  }

  // Five solid planes on each peak. Broken ice ridges join up across
  // several scanlines so the lit face still reads in the wide shots.
  const palettes=[
    [4,5,6,7,8],
    [2,3,5,8,10],
    [1,2,3,5,7]
  ];
  if(variant===1)palettes[1]=[2,3,5,8,15];
  if(variant===2)palettes[1]=[1,2,3,6,9];
  if(variant===3)palettes[1]=[1,2,4,6,9];
  function summit(cx,height,left,right,layer){
    const [deep,wall,blue,snow,ice]=palettes[layer];
    const a=rand()*tau,b=rand()*tau, lean=rand()*.52-.36;
    const fault=(z,p)=>sin(z*.27+p)*1.32+sin(z*.76+p)*.66+sin(z*1.19)*.52;
    for(let z=0;z<height;z++){
      const d=z/height,k=min(1,z*.25),y=height-z;
      const seam=round(cx+lean*z+k*(fault(z,a)+sin(z*.17+a)));
      const start=round(cx-left*z+k*(fault(z,b)*1.54+rand()));
      const end=round(cx+right*z+k*(fault(z+4,a)*1.47+rand()));
      const flank=z*.42+3.5*sin(z*.21+b);
      const rib=z*.68+2*cos(z*.4+a)+1.36*sin(z*.78+b);
      for(let x=start;x<=end;x++){
        const u=x-seam, edge=min(x-start,end-x);
        const m=abs(u)+sin((x+z)*.72+b)+rand()*.85;
        let c;
        if(u<=0){
          c=m<flank*.73||m>rib?snow:blue;
          if(m<2||(edge<2&&d<.45)||(m>flank&&m<flank+z*.16))c=ice;
          if(d>.32&&(m>rib*.88&&m<rib*1.24||m<flank*.36))c=wall;
          if(abs(m-z*.9)<1.14&&d<.5)c=ice;
          if(d>.58+rand()*.08)c=blue;
        }else{
          c=m<rib*.49||m>flank*1.32?wall:deep;
          if(abs(m-rib)<1+d*3||edge<2)c=blue;
          if((edge<1&&d<.46)||(m>flank*.42&&m<flank*.72&&d<.32))c=snow;
          if(d>.61+rand()*.07)c=wall;
        }
        pixels[index(x,y)]=colors[z===0?ice:c];
      }
    }
  }
  for(let x=0;x<w;x+=36)summit(x,round(29+rand()*17),1+rand(),1+rand(),0);
  for(let x=23;x<w;x+=round(52+rand()*28)){
    const sunValley=abs(x-sunX)<48;
    const height=round(sunValley?35+rand()*9:42+rand()*25);
    summit(x-26,round(height*.76),1.16,1.23,1);
    summit(x+23,round(height*.78),1.36,1.05,1);
    summit(x,height,1+rand()*.66,1+rand()*.68,1);
  }
  for(let x=0;x<w;x+=59)summit(x,round(13+rand()*17),1.72,1.83,2);
  for(let layer=0;layer<3;layer++){
    const shade=colors[2-layer],glint=colors[4-layer];
    const foothill=x=>{
      const a=x*tau/w;
      return max(1,round(1+(2-layer)*(4+2.9*sin(a*12+layer*2)+2.2*cos(a*7)+sin(a*27))));
    };
    for(let x=0;x<w;x++){
      const hill=foothill(x);
      for(let y=0;y<hill;y++)pixels[index(x,y)]=shade;
    }
    for(let x=0;x<w;){
      const hill=foothill(x),size=round((2+layer*1.75)*(.57+rand()*.91+.37*cos(tau*x*29/w)));
      for(let j=0;j<=size;j++){
        const spread=round(j*.28*(j%3===1?.58:1));
        for(let k=-spread;k<=spread;k++)
          pixels[index(x+k,hill+size-j-1)]=k===-spread&&spread&&rand()<.54?glint:shade;
      }
      x+=1+floor(rand()*(1.3+size*.42));
    }
  }
  brush.putImageData(frame,0,0);
  return function draw(ctx,width,horizonY,yaw,t){
    const scale=width/view,source=round(((yaw/tau*w-view*.5)%w+w)%w);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.translate(-width*.5,horizonY);ctx.scale(scale,scale);
    const first=min(2*view,w-source);
    ctx.drawImage(atlas,source,0,first,h,0,-h,first,h);
    if(first<view*2)ctx.drawImage(atlas,0,0,view*2-first,h,first,-h,view*2-first,h);
    ctx.fillStyle='#ecffff';
    for(const [x,y,phase] of beacons){
      const dx=(w+x-source)%w;
      if(dx>=2*view||sin(4*t+phase)<.22)continue;
      ctx.fillRect(dx-1,-y-1,3,1);ctx.fillRect(dx,-y-2,1,3);
    }
    ctx.restore();
  };
};
