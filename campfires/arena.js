import { alpineColors } from './sky.js';

// Far shore, broken lake ice and a near bank for the two giants.
// Static pixel maps do the heavy lifting. The moving water samples the
// actual skyline of timber roofs and their window lights in reverse.
export const createArena = function createArena(variant=0) {
  const {round, floor, min, max, abs, cos, sin}=Math;
  const c=alpineColors[variant];
  const top=[10,9,7,8][variant],bright=[10,10,9,9][variant];
  const ice=[6,6,5,5][variant];
  const ink='#10182c', lamp='#ffd640',glow='#fff2ae';
  let layers;
  function build(w,h) {
    let seed=12098+variant*547;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const n=round(w*3),pad=w,shore=round(h*.66),rim=round(h*.75);
    function tile(){
      const a=document.createElement('canvas');
      a.width=n; a.height=round(h*1.26);
      return a;
    }
    const bay=tile(), floes=tile(),front=tile(),smoke=[],waves=[];
    let ctx=bay.getContext('2d');
    function paint(x,y,dx,dy,id){
      ctx.fillStyle=typeof id==='number'?c[id]:id;
      ctx.fillRect(round(x),round(y),round(dx),round(dy));
    }
    // Span fill on integer scanlines keeps the ice faces on the pixel grid.
    function facet(vertices,id) {
      let start=Infinity,end=-Infinity;
      for(const [x,y] of vertices){start=min(start,y);end=max(end,y);}
      for(let y=round(start);y<round(end);y++){
        let left=Infinity,right=-Infinity,a=vertices[vertices.length-1];
        for(const b of vertices) {
          if((a[1]<=y+.5)!==(b[1]<=y+.5)){
            const x=a[0]+(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1]);
            left=min(left,x);right=max(right,x);
          }
          a=b;
        }
        if(right>left)paint(round(left),y,round(right)-round(left),1,id);
      }
    }
    function fir(x,base,H,near=false) {
      const wide=max(1,round(H*.045));
      paint(x-floor(wide*.5),base-H,wide,H,near?ink:0);
      const rows=max(4,round(H*.17));
      for(let i=rows;i>=1;i--){
        const u=i/rows,origin=base-H+H*.74*(u-.09);
        for(const d of [-1,1]){
          const r=round((.032+.164*u)*H*(.78+.38*rand()));
          for(let k=0;k<=r;k++){
            const a=k/max(r,1),xx=x+k*d;
            const yy=origin+(r*.62)*a**.65+rand()*(near?1.7:.85);
            const span=round((.038+.12*(1-a))*H);
            paint(xx,yy,1,span,near?ink:0);
            if(near){
              paint(xx,yy,1,max(1,span*.61),d<0?1:0);
              if(rand()>.25)paint(xx,yy-1,1,max(1,span*.28),d<0?4:2);
              if(rand()>.45)paint(xx,yy-1,1,1,d<0?ice:3);
            } else if(rand()>.5)paint(xx,yy,1,1,d<0?4:2);
          }
        }
      }
    }
    // Little clusters of houses at different distances along the shore.
    paint(0,shore,n,h,1);
    for(let x=0;x<n;x++) {
      const y=shore-round(3+2*sin(x*.049)+1.6*sin(x*.084+2));
      paint(x,y,1,shore-y,2);
      if(rand()>.45)fir(x,y+1,round(3+rand()*8));
      paint(x,y,1,1+rand(),ice);
    }
    for(let x=8;x<n-18;x+=round(20+rand()*56)){
      const y=shore-2-round(rand()*3),k=4+floor(rand()*4);
      const wall=rand()<.65?'#6a3240':c[1];
      const side=round(k*.77),roof=x-k;
      paint(x-k,y-k,k*2+side,k,0);
      paint(x-k+1,y-k,2*k-2,k-1,wall);
      paint(x+side,y-k*2,2,k,0);
      smoke.push([x+side,y-k*2,rand()*7]);
      for(let j=0;j<=k;j++){
        paint(x-j,y-2*k+j,2*j+side+1,1,3);
        paint(x-j,y-2*k+j,2*j+1,1,wall);
        paint(x-j-1,y-2*k+j-1,3,2,bright);
        paint(x+j,y-2*k+j-1,side+1,2,ice);
      }
      paint(x-1,y-k-2,2,2,lamp);
      paint(roof-1,y-k,2*k+side+3,1,1);
      for(let i=0;i<2;i++) {
        const tx=x-k+1+(k+1)*i;
        paint(tx,y-4,3,3,0);
        paint(tx,y-4,2,2,lamp);
        paint(tx,y-4,1,1,glow);
      }
      paint(x-1,y-5,2,5,0);
      paint(x+k+1,y-4,2,2,'#ff9981');
      paint(x-k-2,y,2*k+side+4,1,ice);
      if(rand()>.34)fir(x+k+side+2,y+1,round(11+rand()*9));
    }
    for(let i=0;i<n*.05;i++) {
      const x=round(rand()*n);
      for(let j=0;j<3;j++)fir(x+j*4,shore-1,round(6+rand()*12));
    }
    for(let i=0;i<n*.63;i++){
      const x=floor(rand()*n),y=round(shore+rand()*(rim-shore+6));
      waves.push([x,y,1+floor(rand()*8),rand()*6.28]);
    }
    ctx=floes.getContext('2d');
    // The dark water between the seams is visible under the pale broken
    // lips. A zigzag crack subdivides some plates into smaller splinters.
    const pitch=round(h*.054);
    paint(0,rim+round(pitch*.42),n,h,ice-1);
    for(let row=0;row<6;row++){
      const base=rim+row*pitch;
      let x=-30,previous=base;
      while(x<n){
        const length=round(24+rand()*51),end=x+length;
        const b=base+round((rand()-.5)*pitch*.95);
        const mid=x+length*(.25+rand()*.45),step=round((rand()-.5)*pitch*.53);
        const mouth=[[x,previous],[mid,base+step],[end,b]];
        const inset=round((rand()-.5)*min(pitch,12));
        facet([...mouth,[end+inset,base+pitch*2],[x+inset,base+pitch*2]],ice-3);
        const offset=floor(rand()*4)-2;
        const seam=mouth.map(([x,y])=>[x+offset,y+1]);
        facet([...seam,[end+offset+inset,base+pitch*1.7],[x+offset+inset,base+pitch*1.7]],ice-1);
        const lip=seam.map(([x,y])=>[x,y+1]);
        facet([...lip,[end+offset+inset,base+pitch*1.6],[x+offset+inset,base+pitch*1.6]],rand()<.3?top-1:top);
        for(let i=0;i<6;i++){
          const px=x+rand()*length,py=base+pitch*(.5+rand()*.58);
          paint(px,py,3+rand()*11,1,rand()>.36?bright:ice+1);
        }
        if(rand()>.21){
          const k=rand()>.5?1:-1;
          facet([[mid,base+step+2],[mid+k*5,base+step+2],[mid+k*13,base+pitch*.69]],ice-1);
          facet([[mid+k*12,base+pitch*.65],[mid+k*15,base+pitch*.65],[mid+k*8,base+pitch]],ice-1);
        }
        x=end;previous=b;
      }
    }
    // Snowy foreground ridge with the tallest trees outside the fighters.
    ctx=front.getContext('2d');
    const ridge=x=>{
      const side=abs((x-pad)/w-.5);
      return round(h*(.963-min(.074,.72*max(0,side-.34)))+2*sin(x*.117)+sin(x*.28));
    };
    for(let x=0;x<n;x++){
      const y=ridge(x);
      paint(x,y,1,h,1);
      paint(x,y,1,5+rand()*5,3);
      paint(x,y,1,1+rand()*3,ice);
      if(rand()<.64)paint(x,y,1,1,top);
    }
    for(let i=0;i<n*.11;i++){
      const x=floor(rand()*n),y=ridge(x)+4+floor(rand()*12),s=round(4+rand()*13);
      facet([[x-s,y],[x-s*.6,y-4],[x,y-6],[x+s,y],[x+s*.7,y+3],[x-s*.5,y+4]],0);
      facet([[x-s,y],[x-s*.6,y-4],[x,y-6],[x+s*.4,y-1],[x-s*.4,y+1]],3);
      paint(x-s*.62,y-5,s*.9,2,ice);
      paint(x-s*.5,y-6,s*.65,2,top);
    }
    for(const d of [-1,1]) {
      const x=pad+(d===1?w:0);
      const near=min(h,w*.79);
      fir(x-d*w*.09,ridge(x-d*w*.09)+6,round(near*.14),true);
      fir(x-d*w*.04,ridge(x-d*w*.04)+6,round(near*.22),true);
      fir(x+d*w*.012,ridge(x)+10,round(near*.37),true);
      for(let i=1;i<16;i++)fir(x+d*(8+16*i),ridge(x)+12,round(near*(.19+rand()*.27)),true);
    }
    return {w,h,bay,floes,front,shore,rim,n,smoke,waves};
  }

  return function draw(g,w,h,t,pan=0,layer=0){
    if(!layers||layers.w!==w||layers.h!==h)layers=build(w,h);
    const {bay,floes,front,shore,rim,n,smoke,waves}=layers;
    const far=round(-pan*.22)-w;
    g.save();g.imageSmoothingEnabled=false;
    if(layer===0){
      g.drawImage(bay,far,0);
      g.globalAlpha=.63;
      for(let y=0;y<rim-shore+round(h*.04);y++){
        const drift=round(1.4*sin(t*2+y*1.4)+.7*cos(3*t-y*1.83));
        const row=shore-1-round(y*.73);
        g.drawImage(bay,0,row,n,1,far+drift,y+shore, n,1);
      }
      for(const [x,y,l,f] of waves){
        if(x+far<-.43*w||x+far>w*1.43)continue;
        const flicker=sin(t*2+f);
        if(flicker<-.35)continue;
        g.fillStyle=flicker>.94?c[8]:c[4];
        g.fillRect(x+far+round(flicker*2),y,l,1);
      }
      g.fillStyle=c[7];
      for(const [x,y,phase] of smoke){
        for(let i=0;i<3;i++){
          const a=(phase+t*3+i*3)%9;
          g.fillRect(x+far+round(.27*a+sin(phase+t+a*.76)),y-round(a),2,1);
        }
      }
      g.globalAlpha=1;
      g.drawImage(floes,-w-round(pan),0);
    }else{
      // Keep the foreground framing the fight even on a long pan.
      g.drawImage(front,-w-round(w*.053*Math.tanh(pan*1.3/(w*.053))),0);
    }
    g.restore();
  };
};
