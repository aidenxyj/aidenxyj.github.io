// The koi's side fins double as the gauntlet covers. The tail forks outward,
// dorsal radiator fans open, and two landing skids roll into walking legs.
export const drawFish = (() => {
  const {PI,cos,sin,round,min,max,hypot,atan2}=Math;
  const clamp=x=>min(1,max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const timer=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
  const ink='#10182c',iron='#1b3549',dark='#284e60',steel='#4c728d',silver='#80adcc';
  const frost='#d9ecf8',white='#ffffff',ice='#94f4f6',sea='#226887',jade='#31969e';
  const sun='#fff2ae',gold='#ffd640',honey='#ffbf65',amber='#e88a39',rust='#ae4e29';
  const cherry='#e13d44',red='#b02942',burgundy='#6a3240',coral='#ff6955';
  const buf=document.createElement('canvas'),c=buf.getContext('2d');
  buf.width=320;buf.height=248;

  // Half-unit drawing grid. Composite at the destination's landscape pitch.
  function slab(fill,edge,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    c.closePath();
    if(edge){c.strokeStyle=ink;c.lineWidth=2.6;c.stroke()}
    c.fillStyle=fill;c.fill();
  }
  const panel=(fill,...p)=>slab(fill,true,...p);
  const patch=(fill,...p)=>slab(fill,false,...p);
  function box(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  function line(x,y,X,Y,width,color){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function disk(x,y,r,color){
    c.fillStyle=color;
    for(let j=.25;j<r;j+=.5){
      const d=round(Math.sqrt(r*r-j*j)*2)*.5;
      c.fillRect(x-d,y-j-.25,2*d,.5);
      c.fillRect(x-d,y+j-.25,2*d,.5);
    }
  }
  function joint(x,y,r){
    disk(x,y,r+1.1,ink);disk(x,y,r,steel);disk(x,y-.6,r-.65,silver);
    disk(x,y,r*.7,iron);disk(x,y,r*.4,ice);
  }
  function piston(a,b,width){
    const [x,y]=a,[X,Y]=b;
    c.save();c.translate(x,y);c.rotate(atan2(Y-y,X-x));
    const d=hypot(X-x,Y-y);
    box(0,-width*.53,d,width*1.06,ink);
    box(0,-width*.36,d,width*.72,steel);
    box(0,-width*.31,d,width*.25,frost);
    box(0,-width*.62,d*.5,width*1.24,ink);
    box(0,-width*.46,d*.5,width*.94,sea);
    box(0,-width*.4,d*.5,width*.2,ice);
    box(d*.4,-width*.54,1.45,width*1.08,silver);
    c.restore();
  }

  // Small dedicated sprite keeps the two ears readable in a 12px canopy.
  const pilotArt=[
    'oo.........oo','olo.......olo','olpoooooooplo',
    'ooollolollooo','olllooloolllo','ollklllllkllo',
    'ollkwlwlwkllo','oocwwpppwwcoo','ocwwwwkwwwwco',
    '.occwwwwwcco.','..rrrrrrrrr..','..oocwcwcoo..'
  ];
  const fur={o:amber,l:honey,p:coral,k:ink,w:white,c:sun,r:cherry,e:silver};
  function cockpit(hatch,pilot,time) {
    c.save();c.translate(6.5,-18);
    panel(dark,-12,6,-10,-3,-7,-8,0,-10,8,-8,11,-2,12,7,7,10,-9,10);
    patch(sea,-10,4,-8,-4,-3,-8,4,-8,9,-4,10,6);
    if(pilot){
      c.save();c.translate(0,round(1.3*sin(time*11))*.5);
      pilotArt.forEach((row,j)=>{
        for(let i=0;i<row.length;i++)if(fur[row[i]])box(i-6.5,j-6,1,1,fur[row[i]]);
      });
      for(const s of [-1,1]){
        box(s*3.5-1,-1.5,2,2.5,ink);
        box(s*3.5-1,.5,2,.5,ice);
        box(s*4-1,5,2.5,2,white);
      }
      c.restore();
    }else{
      panel(steel,-6,7,-6,0,-4,-3,3,-3,6,0,6,7);
      box(-4,0,8,2,iron);
    }
    // Lift the glass away toward the tail. The coaming stays bolted on.
    c.save();c.translate(-11,5);c.rotate(-hatch*1.48);c.translate(11,-5);
    slab(hatch>.45?'#94f4f696':'#94f4f619',true,-11,5,-11,-2,-8,-8,-4,-11,4,-11,9,-8,12,-2,12,5);
    line(-10,-2,-7,-8,1.8,ice);line(-7,-8,-4,-10,1.8,white);
    line(-4,-10,4,-10,1.8,ice);line(4,-10,8,-7,1.8,white);
    line(8,-7,11,-2,1.5,ice);line(10,-2,10,2,1,white);
    box(-9,-3,1.5,4,white);
    c.restore();
    panel(iron,-13,5,-7,7,7,7,13,5,14,9,-12,11);
    box(-7,7,12,1.5,frost);box(-1,7,4,1.5,ice);
    joint(-11,5,2);c.restore();
  }

  function leg(side,a,b,brace,stride,blink){
    const near=side<0;
    const reach=a*(1-b),lift=max(0,-side*stride)*6*b;
    const hip=[side*(5+a*4),12+a*5];
    const ankle=[side*(7+a*8+brace*5)+stride*side*10*b,18+12*a+28*b-lift];
    const knee=[hip[0]+side*3*a+6*b+brace*7+side*stride*6*b,14+15*a+8*b-lift*.6];
    if(a<.025)return;
    piston(hip,knee,10);piston(knee,ankle,10);
    piston([knee[0]-5,knee[1]],[ankle[0]-4,ankle[1]],3.4);
    if(b>.02){
      c.save();c.translate(...ankle);c.rotate(-.45*reach);
      c.scale(.64+.36*b,.33+.67*b);
      // Articulated ski boot and a serrated gunmetal sole.
      panel(iron,-7,-4,5,-5,9,-1,13,0,16,4,16,6,-8,6,-8,1);
      patch(near?frost:silver,-6,-3,4,-4,9,0,13,1,14,3,-6,3);
      patch(near?amber:rust,4,-4,9,-2,13,1,5,1);
      box(-8,4,23,1,steel);
      for(let i=0;i<4;i++)box(-6+i*5,5,2,1.5,ink);
      joint(-2,-1,3);
      c.restore();
    }
    c.save();c.translate(...knee);
    c.rotate(atan2(ankle[1]-knee[1],ankle[0]-knee[0])-PI/2);c.scale(.65+.35*a,.24+.76*b);
    panel(near?frost:silver,-6,0,6,-1,8,11,6,17,-5,17,-8,12);
    patch(near?white:frost,-6,1,1,0,3,15,-3,15,-7,11);
    patch(near?amber:rust,-8,7,-5,10,-4,15,-7,13);
    box(3,5,2,8,iron);box(3,6+blink*3,2,3,ice);
    panel(near?amber:rust,-6,-4,3,-6,7,-2,6,3,1,6,-6,3);
    patch(gold,-5,-3,3,-5,6,-2,1,-2,-4,1);
    joint(1,0,2.5);c.restore();
  }
  function gauntlet(x,y,size,angle,near,charge,accent){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    panel(dark,-14,-6,-9,-9,-4,-9,0,-6,0,6,-8,9,-14,5);
    for(let i=0;i<3;i++)box(-12+i*3,-6,1.4,11,i===1?accent:silver);
    panel(near?cherry:red,-8,-8,4,-10,10,-6,10,6,6,9,-5,9,-9,5);
    patch(near?amber:rust,-7,-7,3,-9,8,-6,6,0,-4,2,-7,0);
    patch(honey,-6,-7,3,-9,7,-6,1,-6,-2,-4,-6,-4);
    patch(burgundy,-8,5,6,4,10,1,10,6,6,9,-5,9);
    for(let i=0;i<3;i++){
      const y=-7+i*5;
      box(5,y,6,5,ink);box(6,y,4.6,4,charge>.63?gold:silver);box(6,y,3,2,white);
    }
    panel(near?frost:silver,-7,1,-2,-1,2,2,0,5,-6,6);
    box(-5,1,4,1.5,white);
    c.restore();
  }

  return function drawFish(g,x,y,height,time,options={}){
    const {deploy=0,hatch=0,pilot=false,punch=0,brace=0,charge=0,variant=0,stride=0}=options;
    const s=height/100;
    const phase=(a,b)=>timer(a,b,deploy);
    const tail=phase(.13,.46),skids=phase(.16,.53),legs=phase(.39,.78);
    const spread=phase(.34,.7), arms=phase(.58,.96), snap=sin(phase(.85,1)*PI);
    const pulse=round((sin(time*17)+1)/2);
    const accent=[ice,'#85e8cd',gold,'#e7dafa'][variant%4];
    const shutter=round(charge*3);
    c.setTransform(2,0,0,2,140,92);
    c.clearRect(-70,-46,160,124);
    c.lineJoin='round';c.lineCap='square';
    // The rear fin splits into two vanes driven by a rack and central piston.
    c.save();c.translate(-22,1);c.rotate(.055*sin(time*5)+.06*punch);
    const link=-12-tail*4;
    piston([0,0],[link,0],8);
    for(const side of [-1,1]){
      c.save();c.translate(link,0);c.rotate(side*(.07-tail*.45));
      c.scale(1,side);
      panel(cherry,0,-3,-9,-2,-15,4,-18,14,-10,12,-4,9,1,4);
      patch(amber,0,-2,-7,-1,-13,5,-16,12,-3,6);
      patch(gold,-4,0,-9,1,-13,6,-5,3);
      patch(white,-18,14,-15,5,-14,9,-9,11);
      line(-9,8,-3,4,1.4,rust);c.restore();
    }
    joint(link,0,4);c.restore();

    // Heat-exchange plates pivot up as a dorsal crest.
    for(let i=0;i<3;i++){
      const f=phase(i*.064,.26+i*.064);
      c.save();c.translate(-18+i*6,-8-i*2);
      c.rotate(-1.21+f*(1.09-.16*(2-i)));
      panel(red,-3,0,-4,-11,1,-16-i,4,-9,4,1);
      patch(amber,-3,-4,-2,-11,1,-15,3,-9,1,-4);
      patch(sun,0,-14,1,-16,3,-10,1,-10);c.restore();
    }
    leg(1,skids,legs,brace,stride,pulse);leg(-1,skids,legs,brace,stride,pulse);
    if(spread>.02){
      const a=[16,6],b=[22+6*spread,8+13*arms],hand=[22+14*arms-8*punch,11+4*arms-12*brace];
      piston(a,b,10);piston(b,hand,8);joint(...b,5);
      gauntlet(...hand,spread*.86,-.6-.4*brace,false,charge,accent);
    }

    // Scale courses and a pearl-white lower jaw above the landing gear.
    panel(iron,-26,-4,-10,-15,12,-15,26,-10,32,-3,34,9,27,15,12,21,-7,20,-18,15,-29,6,-29,-3);
    panel(amber,-28,-3,-20,-10,-12,-14,9,-16,22,-13,30,-8,34,-1,33,8,26,14,12,18,-7,17,-20,12,-27,7);
    patch(honey,-27,-3,-17,-11,-10,-13,9,-15,23,-12,30,-7,2,-6,-12,-2,-21,3);
    patch(sun,-18,-9,-12,-13,2,-14,4,-11,-10,-10);
    patch(rust,-25,6,-16,7,-10,11,21,9,28,12,14,17,-6,17);
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const x=-21+i*7-j*2,y=-5+j*6;
      patch(i%2?rust:cherry,x-2,y,x+1,y+3,x+5,y+2,x+4,y+4,x,y+5,x-3,y+2);
      box(x,y,3,1.4,sun);
    }
    patch(frost,-19,10,-4,12,12,8,25,7,32,8,27,14,12,18,-7,17);
    patch(silver,-13,14,11,15,26,12,18,16,12,18,-5,17);
    patch(white,9,10,19,8,28,8,25,11,14,12);
    for(let i=0;i<3;i++)line(7+i*3,12,6+i*3,14,1.5,steel);

    cockpit(hatch,pilot,time);

    // Bright gill markings, a lens with a black pupil, and cannon lips.
    line(11,-8,9,-2,1.6,rust);line(9,-2,10,5,1.6,rust);
    line(10,5,16,10,1.6,rust);
    patch(cherry,12,-10,21,-13,29,-8,24,-8,19,-6,15,-4);
    patch(sun,18,-11,22,-12,27,-9,21,-9);
    disk(21,-1,8.5,ink);disk(21,-1,7.4,sun);disk(22,-1,6.5,white);
    disk(23,-1,5.7,sea);disk(23.5,-1.5,4.8,ink);
    box(20,-5,3,3,white);box(25,-1,1.5,1.5,ice);box(22,2,3,1.5,accent);
    if(charge>.2||punch>.2){
      patch(amber,13,-8,19,-10,29,-8,29,-2,22,-5);
      line(17,-7,28,-2,1.7,ink);
    }
    panel(ink,30,2-shutter,35,2-shutter,35,8+shutter,29,8+shutter);
    box(30,2-shutter,5,6+2*shutter,charge>.55?accent:iron);
    if(shutter)box(32,4-shutter,3,2+2*shutter,white);
    line(29,1-shutter,35,1-shutter,3,amber);
    line(29,8+shutter,35,8+shutter,3,amber);
    box(31,-shutter,4,1.5,sun);box(31,7.5+shutter,4,1.5,honey);
    // Hinged pectoral shield becomes the piledriver's shoulder guard.
    const shoulder=[-7-3*spread,6+4*arms];
    const elbow=[mix(-14,-12,spread)+33*punch,8+17*spread-17*punch+2*snap];
    const fist=[mix(-7,6,arms)+23*brace*(1-punch)+57*punch,9+18*arms-17*brace*(1-punch)-20*punch];
    if(spread>.02){
      piston(shoulder,elbow,11);
      joint(...elbow,6);
      piston(elbow,fist,9);
      if(punch>.2){
        const r=elbow[0]+6;
        box(r,3,18*punch,2,accent);box(r,5,16*punch,1,white);
      }
      if(arms>.015)gauntlet(...fist,arms*(1+snap*.12),-.24*(1-punch)-.35*brace*(1-punch),true,charge,accent);
    }
    c.save();c.translate(...shoulder);c.rotate(-.52*spread-.23*punch);
    panel(steel,5,-5,-7,-5,-16,1,-17,6,-12,9,-1,8,5,3);
    patch(frost,3,-4,-6,-4,-14,1,-16,5,-11,6,2,3);
    patch(cherry,-2,-2,-7,-2,-14,3,-9,4);
    line(-14,6,-8,6,1,ice);
    joint(0,0,6);disk(0,0,4.2,amber);disk(0,0,3.2,iron);
    box(-2,-1,4,2,charge>.4?white:accent);box(-1,-2,2,4,accent);
    c.restore();

    g.save();g.imageSmoothingEnabled=false;
    g.drawImage(buf,round(x-70*s),round(y-46*s),160*s,124*s);
    g.restore();
    const point=(u,v)=>({x:x+u*s,y:y+v*s});
    return {mouth:point(35,5),seat:point(6.5,-18),foot:point(0,18+12*skids+35*legs),
      fist:point(fist[0]+11*arms,fist[1])};
  };
})();
