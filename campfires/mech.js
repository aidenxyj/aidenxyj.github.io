// The gunship and the walker are the same articulated model. Each joint
// carries its children, including the muzzle points used to launch the beams.
export const drawMech = (() => {
  const {sin,cos,PI,max,min,ceil}=Math, tau=2*PI;
  // Use the lake's blue ramp for both the ice and the painted metal.
  const white=['#d9ecf8','#ffffff','#91bddc','#4c728d','#284e60'];
  const steel=['#4c728d','#91bddc','#315f7b','#1b3549','#0a192f'];
  const dark=['#1b3549','#4c728d','#152743','#0a192f','#080f21'];
  const black=['#080f21','#1b3549','#111b2f','#080f21','#080f21'];
  const paint=[
    ['#dc3247','#ff936c','#a91c37','#731e37','#490e2a'],
    ['#31969e','#85e8cd','#226887','#1c4657','#123854'],
    ['#e88a39','#ffdda5','#ae4e29','#a33332','#63233e'],
    ['#9e89c6','#e7dafa','#7163a3','#57487f','#292047']
  ];
  const amber=['#ffb42a','#fff6a6','#ff7532','#ca3e22','#a32036'];
  const pink=['#ff2456','#ffc0a4','#ff123d','#fa002d','#bc123b'];
  const mix=(a,b,v)=>a+(b-a)*v;
  const colors=new Map();
  function index(c){
    if(!colors.has(c)){
      const v=parseInt(c.slice(1),16);
      colors.set(c,new Uint32Array(new Uint8Array([v>>16,v>>8,v,255]).buffer)[0]);
    }
    return colors.get(c);
  }
  // A depth buffer avoids the flicker of overlapping plates switching order
  // during the unfolding shot. Sample the middle of each pixel, like a sprite.
  const tile=document.createElement('canvas'), ctx=tile.getContext('2d');
  let frame,pixels,depth,W,H,X,Y,unit;
  function begin(cam){
    unit=max(1,max(cam.w,cam.h)/480);
    W=ceil((cam.w+.4*cam.h)/unit);H=ceil((cam.h+.4*cam.w)/unit);
    X=Math.round((cam.w/unit-W)*.5);Y=Math.round((cam.h/unit-H)*.5);
    if(tile.width!==W || tile.height!==H || !frame){
      tile.width=W;tile.height=H;
      frame=ctx.createImageData(W,H);
      pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);
    } else {
      pixels.fill(0);depth.fill(0);
    }
  }
  function face(points,c,bias=0){
    const color=index(c);
    let lo=H,hi=0;
    for(const p of points){
      if(p.z<.3)return;
      p.rx=p.x/unit-X-.5;p.ry=p.y/unit-Y-.5;p.iz=1/(p.z+bias);
      lo=min(lo,p.ry);hi=max(hi,p.ry);
    }
    // Each face is convex, so there is at most one span per row.
    for(let y=max(0,ceil(lo));y<min(H,hi);y++){
      let l=Infinity,r=-Infinity,u=0,v=0,a=points[points.length-1];
      for(const b of points){
        if((a.ry<=y)!==(b.ry<=y)){
          const q=(y-a.ry)/(b.ry-a.ry),x=mix(a.rx,b.rx,q);
          if(x<l){l=x;u=mix(a.iz,b.iz,q);}
          if(x>r){r=x;v=mix(a.iz,b.iz,q);}
        }
        a=b;
      }
      const left=max(0,ceil(l)),right=min(W,ceil(r));
      if(left>=right)continue;
      const slope=(v-u)/(r-l);
      let z=u+(left-l)*slope;
      for(let i=y*W+left;i<y*W+right;i++,z+=slope){
        if(z>depth[i]){depth[i]=z;pixels[i]=color;}
      }
    }
  }
  function finish(g){
    const ink=index('#080f21');
    // One continuous dark contour, even on the long diagonal wing blades.
    for(let i=W;i<depth.length-W;i++){
      if(depth[i])continue;
      if(depth[i-1]||depth[i+1]||depth[i+W]||depth[i-W])pixels[i]=ink;
    }
    ctx.putImageData(frame,0,0);
    g.save();g.imageSmoothingEnabled=false;
    g.drawImage(tile,X*unit,Y*unit,W*unit,H*unit);
    g.restore();
  }
  function shift(base,x,y,z,rx=0,ry=0,rz=0) {
    const cx=cos(rx),sx=sin(rx),cy=cos(ry),sy=sin(ry),cz=cos(rz),sz=sin(rz);
    return (a,b,c)=>{
      const j=b*cx-c*sx,k=b*sx+c*cx,l=a*cy+k*sy;
      return base(x+l*cz-j*sz,y+j*cz+l*sz,z+k*cy-a*sy);
    };
  }
  return function drawMech(g,cam,pos,t,deploy,charge,yaw=0,bank=0,variant=0,action={}){
    begin(cam);
    const red=paint[variant&3],guns=[],engines=[],sparks=[];
    const base=shift((x,y,z)=>cam.project(x,y,z),...pos,0,yaw,bank);
    function ramp(a,b){
      const u=min(1,max(0,(deploy-a)/(b-a)));
      return u*u*(3-2*u);
    }
    const wings=ramp(0,.3),hips=ramp(.17,.54),knees=ramp(.28,.62);
    const sweep=[.74,.6,.84,.69][variant&3];
    const arms=ramp(.37,.7),head=ramp(.6,.82),eye=ramp(.76,.83);
    const lock=sin(PI*ramp(.70,.83)), open=ramp(.8,.98)*(.35+.65*charge);
    function stamp(m,x,y,z,w,h,c) {
      const a=w*.5,b=h*.5;
      face([m(x-a,y+b,z),m(x+a,y+b,z),m(x+a,y-b,z),m(x-a,y-b,z)],c,-.002);
    }
    // The little white pine stamped on the port shoulder is drawn a row
    // at a time, like the snow-covered branches in the pass.
    function pine(m){
      block(m,-.11,.23,1.17,.93,.85,.07,black,.12);
      const rows=[1,3,5,3,5,7,1];
      for(let i=0;i<rows.length;i++){
        stamp(m,-.11,.23+(3-i)*.097,1.211,rows[i]*.099,.099,white[1]);
      }
    }
    // Tapered armour with a second bevel around the face, local nose = +Z.
    function block(m,x,y,z,w,h,d,p,cut=.13,taper=1){
      const a=w/2,b=h/2,e=min(w,h)*cut;
      const shape=e>0?[[-a+e,b],[a-e,b],[a,b-e],[a,-b+e],[a-e,-b],[-a+e,-b],[-a,-b+e],[-a,b-e]]:[[-a,b],[a,b],[a,-b],[-a,-b]];
      const front=[],back=[];
      for(const [u,v] of shape){
        front.push(m(x+u*taper,y+v*taper,z+d*.5));
        back.push(m(x+u,y+v,z-d*.5));
      }
      const n=front.length;
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const side=[front[i],front[j],back[j],back[i]];
        const [A,B,C]=side;
        if((B.x-A.x)*(C.y-A.y)-(C.x-A.x)*(B.y-A.y)<=0)continue;
        const index=e?[1,1,2,3,4,3,3,2][i]:[1,2,4,3][i];
        face(side,p[index]);
      }
      const [A,B,C]=front;
      if((B.x-A.x)*(C.y-A.y)<(C.x-A.x)*(B.y-A.y)){
        face(front,p[0]);
        // Bevels keep their highlight as the camera banks past the joints.
        if(e>.06 && min(w,h)*A.s/unit>4){
          const z1=z+d*.5;
          const vertex=(i,f)=>m(x+shape[i][0]*taper*f,y+shape[i][1]*taper*f,z1);
          for(let i=0;i<n;i++){
            const j=(i+1)%n;
            face([front[i],front[j],vertex(j,.79),vertex(i,.79)],
              p[[1,1,2,3,3,2,2,1][i]],-.001);
          }
        }
      }else face(back,p[3]);
    }
    function disk(m,x,y,z,r,c,n=12){
      const points=[];
      for(let i=0;i<n;i++)points.push(m(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z));
      face(points,c,-.015);
    }
    function reactor(m,x,y,z,r,amount) {
      disk(m,x,y,z,r,'#10142c');
      disk(m,x,y,z+.03,r*.88,'#6c819d');
      disk(m,x,y,z+.06,r*.77,'#141633');
      for(let i=0;i<8;i++){
        const a=tau*i/8+t*.9;
        const part=shift(m,x,y,z+.09,0,0,a);
        face([[.53,-.12],[.7,-.22],[.7,.19],[.53,.12]].map(([u,v])=>part(u*r,v*r,0)),i%2?'#fc4a34':'#ffbf45');
      }
      disk(m,x,y,z+.12,r*.47,'#f71944');
      disk(m,x,y,z+.14,r*(.18+.25*amount),'#fff9db');
    }
    block(base,0,.06,-.54,3.6,1.94,2.15,dark,.27);
    block(base,0,-.88,-.18,2.55,1.27,1.85,steel,.18);
    block(base,0,-1.4,-.03,1.76,.6,1.4,dark);
    block(base,0,-1.48,.72,1.22,.64,.54,red,.23,.62);
    // A telescoping cockpit retracts into a recessed reactor.
    const nose=shift(base,0,0,.12+1.3*(1-arms));
    block(nose,0,0,.09,1.7,1.65,1.5,steel,.28,.78);
    reactor(nose,0,0,.85,.69,charge);
    const core=nose(0,0,1);
    for(const s of [-1,1]){
      const step=s*head*(action.step??sin(t*8)*.18);
      const jab=s<0?(action.jab||0):0;
      const aim=action.aim||0;
      const hip=shift(base,s*.81,-1.12,-.35,1.52*(1-hips)+step,0,s*(.16*hips+.09*lock));
      block(hip,0,-.96,0,.98,1.98,1.08,dark);
      block(hip,0,-.9,.26,1.13,1.51,1.03,white,.18,.78);
      const knee=shift(hip,0,-1.87,0,-.19*knees-.44*step+.65*(hips-knees));
      block(knee,0,0,0,1.15,.84,1.18,steel,.22);
      block(knee,0,-.02,.62,1,.94,.58,red,.21,.78);
      block(knee,0,-1.08,0,1.29,1.9,1.3,dark,.16);
      block(knee,0,-1.01,.33,1.17,1.61,.86,white,.18,.78);
      stamp(knee,0,-.61,.77,.69,.15,white[2]);
      stamp(knee,0,-.81,.77,.42,.12,white[1]);
      block(knee,s*.61,-.94,-.12,.27,1.53,.86,steel);
      block(knee,0,-2.04,.28,1.42,.71,2.12,dark,.15,.93);
      block(knee,0,-1.98,.94,1.27,.5,1,red,.15,.9);
      stamp(knee,0,-1.87,1.446,.85,.12,red[1]);
      for(let i=0;i<2;i++)stamp(knee,0,-1.19-i*.24,.772,.63,.122,steel[3]);
      engines.push([knee(0,-2.4,0),knee(0,-3.8-.44*sin(t*57+s),-.25),.37]);
      // Wings split on paired pivots. Inner fins unfold after the main spar.
      const wing=shift(base,s*1.24,.42,-.89,-.12, s*.19,-s*mix(.08,-sweep,wings));
      block(wing,s*2.4,0,-.3,5, .76,1.6,steel,.22);
      block(wing,s*2.62,.14,.36,4.64,.68,.44,white,.14);
      block(wing,s*4.34,.14,.6,.33,.67,.09,red,0);
      block(wing,s*4.78,.16,.59,.11,.6,.1,red,0);
      stamp(wing,s*3.18,.02,.586,1.74,.18,white[2]);
      stamp(wing,s*3.42,.31,.586,1.02,.12,white[1]);
      stamp(wing,s*4.02,.13,.586,.11,.59,dark[2]);
      block(wing,s*3.71,-.36,-.5,2.8,.22,.56,red,.12);
      const blade=shift(wing,s*1.08,.3,-.16,0,0,s*.67*wings);
      block(blade,s*1.55,.03,-.4,3.32,.44,1.19,dark,.15);
      block(blade,s*1.82,.04,.21,2.79,.23,.1,amber,0);
      const jet=shift(wing,s*2,-.27,-.41,-wings*.81);
      block(jet,0,0,-.69,.8,.93,2.28,dark,.25);
      block(jet,0,0,-1.55,.91,1.02,.52,red,.16);
      engines.push([jet(0,0,-1.93),jet(0,0,-4.28-.5*cos(t*54)),.35]);
      const shoulder=shift(base,s*(1.55+.86*arms),.51+.23*lock+.46*jab,-.08+.42*jab,0,0,s*(.11+.19*lock));
      block(shoulder,0,0,0,1.92,1.49,2.06,steel,.18);
      block(shoulder,0,.25,.32,2.06,1.4,1.64,white,.19,.87);
      block(shoulder,s*.62,.23,1.16,.28,1.02,.06,red,0);
      if(s===1)pine(shoulder);
      else{
        block(shoulder,-s*.13,.19,1.17,.85,.67,.06,black,.1);
        for(let i=0;i<3;i++)stamp(shoulder,-s*.12,.4-i*.21,1.22,.68,.11,amber[0]);
      }
      // Snow-catching lip on the upper edge of each pauldron.
      stamp(shoulder,s*.14,.69,1.15,.66,.1,white[1]);
      stamp(shoulder,s*.32,.59,1.15,.13,.1,white[1]);
      stamp(shoulder,s*.62,.63,1.2,.26,.12,red[1]);
      const upper=shift(shoulder,0,-.37,0,1.4*(1-arms)-.26*arms-.82*jab,0,s*.13);
      block(upper,0,-.8,0,.92,1.68,.92,dark);
      block(upper,0,-.86,.26,1.04,.98,.84,steel);
      const gun=shift(upper,0,-1.58,.05+1.32*jab,-1.40*(1-arms)+.30*arms+.29*lock+.82*jab+aim, -s*.1,-s*.25);
      if(jab>0)block(gun,0,0,-.87,.87,.78,1.9,steel);
      block(gun,0,0,.52,1.48,1.49,2.46,dark,.24,.94);
      block(gun,0,.25,.22,1.61,1.23,1.86,white,.21);
      block(gun,0,.36,1.11,1.28,.81,.51,red,.12);
      block(gun,0,0,1.68,1.22,1.22,1.5,steel,.29);
      block(gun,0,0,2.28,1.43,1.43,.5,dark,.29);
      reactor(gun,0,0,2.54,.59,charge);
      guns.push(gun(0,0,2.7));
      const hatch=shift(base,s*(.74+.48*open),.14+.15*open,.98+.68*(1-arms),0,s*.37*open,s*.12);
      block(hatch,0,.12,0,1.47,.99,.61,red,.18,.76);
      block(hatch,0,.44,.34,1.09,.14,.11,amber,0);
      stamp(hatch,-s*.25,.23,.31,.42,.12,red[1]);
      stamp(hatch,s*.26,-.06,.31,.4,.12,red[2]);
      block(hatch,0,-.51,.06,1.15,.48,.52,steel,.11);
      sparks.push(hatch(-s*.52,.12,.38));
    }
    const skull=shift(base,0,.29+1.36*head, .07+.15*head,-.25*(1-head)+.17*lock);
    block(skull,0,0,0,1.63,1.52,1.44,dark,.26);
    block(skull,0,.34,.21,1.78,.95,1.35,white,.25,.84);
    block(skull,0,.04,.86,1.58,.49,.37,black,.22);
    block(skull,0,-.4,.68,.86,.6,.7,steel,.24,.7);
    block(skull,0,-.42,1.07,.35,.5,.18,red);
    for(const s of [-1,1]){
      const horn=shift(skull,s*.29,.36,.9,0,0,-s*mix(1.52,.85,head));
      block(horn,0,.67,0,.2,1.55,.21,amber);
      stamp(horn,0,1.12,.11,.16,.56,amber[1]);
      block(skull,s*.73,-.22,.48,.32,.92,.83,white);
      stamp(skull,s*.73,-.46,.91,.19,.17,white[2]);
      const brow=shift(skull,s*.38,.06,1.09,0,0,s*.19);
      block(brow,0,0,0,.64,.14,.08,eye>.2?pink:steel,0);
      if(eye>.2)stamp(brow,-s*.13,0,.05,.15,.08,amber[1]);
    }
    block(skull,0,.48,.95,.31,.42,.25,red);
    const visor=skull(0,0,1.14);
    finish(g);
    return {guns,core,visor,eye,engines,sparks};
  };
})();
