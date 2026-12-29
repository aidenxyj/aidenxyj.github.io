// Marmalade at action scale. All anatomy is posed on a small pixel grid before
// compositing, so rotating the camera never opens seams between the pixels.
export const drawHero = (() => {
  const tile = document.createElement('canvas');
  const W = tile.width = 104, H = tile.height = 84;
  const paint = tile.getContext('2d');
  const image = paint.createImageData(W,H);
  const pixels = new Uint32Array(image.data.buffer);
  const { sin,cos,PI,round,abs,min,max,sqrt } = Math;
  const tau = 2*PI;
  const palette = {
    k:0x1b3549, b:0x87442b, s:0xae4e29, o:0xe88a39, l:0xffc06a,
    h:0xffda78, y:0xfff6c1, c:0xffdda5, w:0xfffdf3, i:0xcbb5ae,
    p:0xfa8586, n:0xd44650, r:0xe7133e, d:0x8a1137, f:0xff5b4d,
    a:0x123c58, t:0x189baf, m:0x7ffbff
  };
  for (const name in palette) {
    const v=palette[name];
    palette[name] = new Uint32Array(new Uint8Array([v>>16,v>>8,v,255]).buffer)[0];
  }
  function rect(x,y,w,h,c) {
    const pos=(round(y)+H/2)*W+round(x)+W/2;
    for(let row=0;row<h;row++) pixels.fill(palette[c],pos+row*W,pos+row*W+w);
  }
  function oval(x,y,rx,ry,c) {
    for(let j=-ry;j<=ry;j++){
      const d=Math.floor((rx+.4)*sqrt(1-(j/(ry+.2))**2));
      rect(x-d,y+j,2*d+1,1,c);
    }
  }
  function stroke(x0,y0,x1,y1,r,c){
    const steps=max(1,Math.ceil(max(abs(x1-x0),abs(y1-y0))));
    for(let n=0;n<=steps;n++){
      const u=n/steps;
      oval(x0+(x1-x0)*u,y0+(y1-y0)*u,r,r,c);
    }
  }
  function art(rows,x,y) {
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]!=='.')rect(x+i,y+j,1,1,row[i]);
    });
  }
  // A loose tongue and a longer, double-striped tongue on the scarf.
  function banner(x,y,dx,dy,wave,time,len,thick){
    for(let j=len;j>=0;j--){
      const u=j/len;
      const px=x+dx*u, py=y+dy*u;
      const ripple=wave*sin(u*8-time*13)*(.25+.75*u);
      const vx=abs(dx)>=abs(dy)?0:1,vy=1-vx;
      const h=thick+(j>len-4?1:0);
      const end=len-j;
      const c=end===3||end===5?'h':'r';
      for(let k=-h;k<=h;k++){
        if(end<2 && abs(k)<2-end) continue;
        rect(px+vx*(ripple+k),py+vy*(ripple+k),1,1,
          k===h?'d':k===-h?'k':k===1-h?(c==='h'?'y':'f'):c);
      }
    }
  }
  const sideHead = [
    '.bb...........bb....',
    '.blo.........blb....',
    '.blpo......ohllb....',
    '.blppoohhhhlbolb....',
    '..lopcloolblolob....',
    '..olllsbolsllool....',
    '.sollloosolllhhl....',
    '.boolloosolllooll...',
    '.ooooolllllbbllhl...',
    'ssoooohlllllkkkohl..',
    'oobbslloolllkwkkll..',
    'soooooolllllkakkwwck',
    'bbssollllollkttkwckb',
    '.sooolpppllcwmmwcww.',
    '.soooccwwwwwwwwwkkw.',
    '..boocwccwwwwwwkww..',
    '...bbicwwwwwwwwww...',
    '.....biccccccccc....'
  ];
  // Paws relative to the shoulder and hip. The long planted stroke travels
  // backward at a constant rate. During recovery the wrist folds under.
  const fore=[[16,6],[10,13],[2,15],[-6,15],[-9,10],[-7,8],[-2,7],[10,5]];
  const hind=[[-16,5],[-11,8],[-5,9],[5,12],[8,15],[1,15],[-6,14],[-12,9]];
  function side(pose,phase,time){
    const run=pose==='run', land=pose==='land', curl=pose==='tuck';
    const stride=phase*tau;
    const bob=run?round(-1.5*cos(stride*2)):0;
    const arch=run?round(2-2*cos(stride)):curl?4:0;
    const hx=curl?5:land?13:14;
    const hy=curl?1:land?1:-5+bob;
    const hipX=-10+arch,hipY=land?6:curl?-1:1+bob;
    const shoulderX=curl?2:7,shoulderY=land?8:curl?3:1+bob;
    // The hind pair gathers underneath the stomach as the wrists fold.
    function leg(front,near) {
      const rootX=front?shoulderX:hipX,rootY=front?shoulderY:hipY;
      const u=(phase+(near?0:.11))%1;
      const reach=front?1:-1;
      let x,y;
      if(run) {
        const path=front?fore:hind, slot=Math.floor(u*8);
        const from=path[slot], to=path[(slot+1)%8];
        x=rootX+mix(from[0],to[0],u*8-slot);
        y=mix(from[1],to[1],u*8-slot);
      } else if(land) {
        x=(front?22:-17)-(near?0:8)*reach; y=14;
      } else if(curl) {
        x=front?0:4; y=10;
      } else {
        x=rootX+reach*(near?18:13); y=near?1:6;
      }
      const bend=front?-1:1;
      const kneeX=mix(rootX,x,.53)+bend*(2+arch);
      const kneeY=mix(rootY,y,.56)+3;
      const ankleX=mix(kneeX,x,.45)-bend*2;
      const ankleY=mix(kneeY,y,.62);
      stroke(rootX,rootY,kneeX,kneeY,3,near?'o':'s');
      stroke(kneeX,kneeY,ankleX,ankleY,2,near?'o':'s');
      stroke(ankleX,ankleY,x,y,2,near?'l':'b');
      if(near){
        stroke(kneeX,kneeY+2,ankleX,ankleY+1,1,'s');
        stroke(ankleX,ankleY-1,x,y-1,0,'h');
      }
      oval(x,y,3,2,near?'w':'c');
      rect(x-2,y+2,5,1,near?'c':'i');
      rect(x+1,y+1,1,1,'i');
    }
    // The tail waves independently of the stride and curls around a roll.
    for(let i=0;i<25;i++){
      const u=i/24;
      const px=hipX-(curl?11*sin(PI*u):24*u);
      const py=hipY+(curl?13*u:land?-7*u:-2*u)+2.3*sin(7*u-9*time);
      oval(px,py,2,2,i>21?'c':i%8<3?'b':'o');
      rect(px-1,py-2,3,1,i>21?'w':i%8<3?'s':'l');
    }
    leg(false,false);leg(true,false);
    for(let i=0;i<=18;i++){
      const u=i/18;
      const x=mix(hipX,shoulderX,u),y=mix(hipY,shoulderY,u)-arch*sin(u*PI);
      oval(x,y,5,5,'o');
      oval(x,y-2,4,3,'l');
      oval(x,y+4,3,1,'c');
    }
    leg(false,true);leg(true,true);
    oval(hipX,hipY,5,5,'o');
    oval(hipX,hipY-2,4,2,'l');
    for(let i=0;i<3;i++){
      const x=hipX+i*5-1;
      const y=hipY-4-(i>0?arch:0);
      stroke(x,y,x+2,y+3,1,'s');
    }
    oval(shoulderX+1,shoulderY+1,4,3,'w');
    const sx=hx-8,sy=hy+5;
    if(!curl)banner(sx,sy,-33,land?-12:-9,2,time+.3,33,1);
    banner(sx,sy,curl?-23:-43,curl?-13:land?-19:-15,3,time,curl?23:43,2);
    stroke(sx-2,sy-3,sx+4,sy+5,2,'d');
    stroke(sx-1,sy-3,sx+5,sy+4,2,'r');
    stroke(sx,sy-4,sx+5,sy+2,1,'f');
    oval(sx+4,sy+5,2,2,'b');
    oval(sx+4,sy+4,2,2,'l');
    rect(sx+3,sy+3,2,2,'y');
    art(sideHead,hx-10,hy-9);
    stroke(hx+2,hy+5,hx-4,hy+6,0,'c');
    stroke(hx+2,hy+6,hx-3,hy+8,0,'w');
  }
  function mix(a,b,u){return a+(b-a)*u}
  // The face uses a larger grid than the running frames. Its glint travels
  // across the eyes independently of the head, like a passing beam.
  function portrait(time){
    banner(-7,16,-37,-3,3,time,37,4);
    oval(0,24,15,11,'s');oval(0,24,11,11,'c');
    oval(0,19,18,6,'d');oval(0,17,18,6,'r');
    stroke(-15,17,-6,21,1,'f');
    stroke(5,20,16,17,1,'d');
    oval(0,24,4,4,'b');oval(0,23,4,4,'l');oval(-1,22,2,2,'y');
    rect(-3,24,7,1,'s');rect(0,24,1,3,'s');
    for(const d of [-1,1]){
      for(let j=0;j<19;j++){
        const edge=17+round(j/6), start=16-round(j*.9);
        const y=j-19;
        for(let k=start;k<=edge;k++){
          const border=min(k-start,edge-k);
          rect(k*d,y,1,1,border===0?'b':border===1?'h':border===2?'l':border===3?'s':j<10?'n':'p');
        }
      }
    }
    oval(0,3,21,14,'b');oval(0,2,21,14,'o');oval(0,0,20,12,'l');
    oval(0,-2,13,9,'h');
    for(const d of [-1,1]){
      stroke(9*d,-10,7*d,-6,1,'s');
      stroke(9*d,-11,7*d,-8,0,'b');
      stroke(20*d,1,15*d,3,1,'s');
      stroke(20*d,6,15*d,7,1,'b');
      stroke(18*d,9,15*d,10,1,'s');
    }
    stroke(0,-11,0,-5,2,'s');rect(-1,-11,3,5,'b');rect(0,-3,1,1,'s');
    oval(0,7,6,7,'c');oval(0,9,8,7,'w');
    for(const d of [-1,1]){
      oval(7*d,10,8,4,'w');
      oval(14*d,8,3,1,'p');
      const x=9*d;
      oval(x,3,5,5,'w');
      oval(x,2,4,5,'k');
      for(let j=0;j<=4;j++) {
        const w=j===4?2:3;
        rect(x-w,2+j,w*2+1,1,['a','a','t','t','m'][j]);
      }
      oval(x-d,1,2,4,'k');
      rect(x+2*d,3,1,2,'m');
      rect(x-2,-1,2,2,'w');
      rect(x-1,0,2,2,'w');
      stroke(x+5*d,-4,x-d,-3,1,'s');
      stroke(x-d,-3,x-5*d,0,1,'k');
      stroke(x+4*d,-4,x-d,-3,0,'b');
      const glint=round(8*sin(9*time));
      if(abs(glint)<4)stroke(x+glint,3,x+glint-1,5,0,'w');
      stroke(0,10,d*2,11,0,'k');rect(d*3,11,1,1,'k');rect(d*4,10,1,1,'k');
      rect(7*d,9,1,1,'i');rect(9*d,10,1,1,'i');
      stroke(11*d,10,24*d,8,0,'w');
      stroke(12*d,11,22*d,13,0,'c');
    }
    rect(-2,7,5,2,'b');rect(-1,8,3,2,'k');rect(-1,7,3,1,'p');
  }
  const frontHead = [
    '.bb.................bb.',
    '.bhb...............bhb.',
    '.blhb....bhhhb....bhlb.',
    '.bloobbhhbslsbhhbboolb.',
    '.blppllllbslsbllllpplb.',
    '.blpnollsblslbsllonplb.',
    '.bloolholllslllohloolb.',
    '.sollllhhllsllhhllllos.',
    '.ollbbllhhhhhhhllbbllo.',
    'oollkkkblhhchhlbkkklloo',
    'sllkwkkklhlclhlkwkkklls',
    'bslkwwkkwlwcwlwkwwkklbs',
    'oolkakkawwwwwwwkakkaolo',
    'sllkttttwwcpcwwkttttlls',
    'bbswmmmwwwwbwwwwmmmwsbb',
    '.opppcwwwbwbwbwwwcpppo.',
    '..occwwwwwbwbwwwwwcco..',
    '...bccwwwwwwwwwwwccb...',
    '.....bicccccccccib.....'
  ];
  function front(phase,time,sprint) {
    if (sprint) {
      for (const d of [-1,1]) {
        const step=cos(phase*tau)*d;
        const toe=13+round(4*step);
        stroke(5*d,5,7*d,toe,3,'s');
        oval(7*d,toe,3,2,'c');
      }
    }
    banner(7,0,23,-9,3,time,23,2);
    banner(7,1,19,-2,2,time+.3,19,1);
    oval(0,6,9,8,'s');oval(0,6,7,8,'c');oval(0,6,6,7,'w');
    oval(0,3,10,3,'d');oval(0,2,10,3,'r');
    stroke(-8,2,0,4,0,'f');
    oval(0,6,2,2,'l');rect(-1,5,2,2,'y');
    art(frontHead,-11,-17);
    for(const d of [-1,1]) {
      stroke(d*7,-2,d*14,-3,0,'w');stroke(d*7,-1,d*14,1,0,'c');
      if (sprint && cos(phase*tau)*d>0) {
        const y=11+round(6*sin(phase*tau)*d);
        stroke(8*d,4,10*d,y,3,'o');
        oval(10*d,y,4,3,'c');
        oval(10*d,y+1,4,2,'w');
        continue;
      }
      const x=11*d,y=9+round((sprint?4:1.7)*sin(phase*tau)*d);
      stroke(d*7,4,x,y,4,'o');
      oval(x,y,5,5,'b');oval(x,y,5,4,'c');oval(x,y-1,5,4,'w');
      for(let i=-1;i<=1;i++){
        oval(x+i*3,y-2+abs(i),1,1,'p');
      }
      oval(x,y+1,2,1,'p');rect(x-1,y,3,1,'n');
    }
  }
  function back(phase,time) {
    const stride=phase*tau;
    for(const d of [-1,1]) {
      const foot=11+round(3*cos(stride+d*.5));
      stroke(d*4,3,d*7,foot,2,'o');oval(d*7,foot,2,2,'c');
      const reach=-8+round(6*cos(stride+d*.5));
      stroke(d*4,-4,d*9,reach,2,'l');oval(d*9,reach,2,2,'w');
    }
    oval(0,1,7,10,'s');oval(0,-1,6,10,'l');
    for(const d of [-1,1]){
      stroke(d*6,1,d*3,3,1,'s');
      stroke(d*6,5,d*4,6,1,'s');
      for(let i=0;i<6;i++){
        rect(d*8-(d>0?i:0),-17+i,i+1,1,'b');
        if(i>1)rect(d*7-(d>0?i-2:0),-17+i,i-1,1,'l');
      }
    }
    oval(0,-9,8,6,'o');oval(0,-11,7,4,'l');
    for(let j=-1;j<=1;j++)stroke(j*4,-13,j*3,-9+abs(j),1,'s');
    for(let j=0;j<14;j++){
      const x=sin(j*.31+time*10)*j*.45;
      oval(x,7+j,2,2,j>10?'w':j%6<2?'b':'o');
    }
    oval(0,-4,8,2,'d');oval(0,-5,8,2,'r');
    banner(3,-4,11,19,2,time+.3,19,1);
    banner(3,-4,9,25,3,time,25,2);
  }
  return function drawHero(ctx,pose,phase=0,time=0){
    pixels.fill(0);
    phase=phase-Math.floor(phase);
    if(pose==='face')portrait(time);
    else if(pose==='front'||pose==='sprint')front(phase,time,pose==='sprint');
    else if(pose==='back')back(phase,time);
    else side(pose,phase,time);
    // A light-proof, single-pixel keyline separates the sprite from the snow.
    for(let p=W;p<pixels.length-W;p++){
      if(pixels[p] && pixels[p]!==palette.k){
        if(!pixels[p-1])pixels[p-1]=palette.k;
        if(!pixels[p+1])pixels[p+1]=palette.k;
        if(!pixels[p-W])pixels[p-W]=palette.k;
        if(!pixels[p+W])pixels[p+W]=palette.k;
      }
    }
    paint.putImageData(image,0,0);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    const scale=pose==='face'?.875:pose==='back'?.875:1;
    ctx.scale(scale,scale);
    ctx.drawImage(tile,-W/2,-H/2);
    ctx.restore();
  };
})();
