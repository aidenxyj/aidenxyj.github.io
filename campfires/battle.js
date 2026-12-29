import { alpineColors } from './sky.js';
import { drawMech } from './mech.js';
import { drawFish } from './fish.js';

// The frozen lake. Fish and enemy use a common stage, so contact effects follow
// their moving joints through camera tilts, punch-ins and the final recoil.
export const drawBattle = function drawBattle(fx) {
  const {g,w,h,t,run,still,arena,backdrop,hero,streaks,beam,star,halo,flare,burst,
    rect,line,poly,ring,phase,mix,clamp,rand}=fx;
  const {sin,cos,abs,min,max,round,PI}=Math, tau=PI*2;
  const W=w*.5,H=h*.5,m=min(w,h),tall=h>w*1.25;
  const floor=.81*h;
  const colors=alpineColors[run.variant],aqua=['#226887','#85e8cd'],fire=['#b02942','#ff6955'];
  const gold='#ffd640',white='#ffffff',ink='#10182c',cyan='#94f4f6';
  const step=(a,b)=>phase(a,b,t);
  const pulse=(a,b,c)=>step(a,b)*step(c,b);
  const arc=(a,b)=>{const u=clamp((t-a)/(b-a));return 4*u*(1-u)};
  const recoil=(at,period=.28)=>t<at?0:sin(PI*clamp((t-at)/period))*(1-clamp((t-at)/period))*1.7;
  const beats=[12.6,13.98,14.54,15.05,15.46,15.91,16.3,16.71,17.02,17.55,18.7,19.11,19.54,20.36,20.94,21.44,21.96,23.13,24.78,25.32,25.88];
  const large=[17.55,20.36,20.94,21.44,21.96,25.32,25.88];
  let shake=0,pan=0;
  for(const hit of beats){
    if(t<hit||t>hit+.29)continue;
    const big=large.includes(hit);
    shake+=m*(big?.033:.012)*step(hit+(big?.27:.14),hit);
  }
  // A lamp, a winch and a cable on the jetty give the expanding koi a fixed
  // reference. As the lens pulls back even the entire crane becomes tiny.
  const pull=step(14.36,15.26);
  const lens=mix(3.7,1,pull);
  function jetty(){
    const scale=m/225*lens;
    const X=W-.323*m-.038*m*pull, Y=floor-.044*m*lens;
    g.save();g.translate(X,Y);g.scale(scale,scale);
    const blue=colors[2],shade=colors[4],snow=colors[9];
    rect(-52,0,85,3,blue);rect(-52,-1,85,1,snow);
    for(let x=-46;x<36;x+=12){
      rect(x,-4,2,10,blue);rect(x,-5,2,1,snow);
      line(x,-3,x+10,-2,shade,.5);
    }
    rect(-7,-4,13,4,blue);rect(-6,-4,5,3,shade);rect(-7,-5,13,1,snow);
    line(-4,-5,1,-42,blue,2);line(4,-5,1,-42,blue,2);
    for(let i=0;i<6;i++)line((i%2?-1:1)*(4-i*.52),-5-i*5.9,(i%2?1:-1)*(3.5-i*.5),-11-i*5.9,blue,.85);
    line(-8,-34,27,-39,blue,2);line(-8,-36,27,-41,snow,.75);
    line(1,-45,27,-39,blue,.7);line(1,-45,-8,-34,blue,.7);
    line(25,-39,25,-21,blue,.65);rect(24,-22,3,3,blue);rect(24,-22,2,1,gold);
    rect(-4,-35,7,6,blue);rect(-2,-34,4,2,'#ffdda5');
    rect(0,-47,2,3,ink);rect(0,-48,2,2,sin(t*11)>0?'#ff6955':gold);
    for(const d of [-18,17]){
      rect(d,-14,1,14,blue);rect(d-1,-15,3,4,blue);rect(d,-14,1,2,gold);
    }
    g.restore();
  }
  function stage(zoom,angle,x,y,shift=0){
    if(still){zoom=1;angle=0;x=W;y=H;shake=0;shift=0;}
    pan=shift;
    g.save();
    g.translate(W+shake*sin(t*160),H+shake*cos(t*184)*.75);
    g.rotate(angle);g.scale(zoom,zoom);g.translate(-x,-y);
    backdrop(.08+pan/w*.6,h*.66);
    g.save();
    g.translate(W,floor);
    g.scale(1+.36*(lens-1),1+.36*(lens-1));
    g.translate(-W,-floor);
    arena(g,w,h,t,pan,0);
    g.restore();
    if(t<18.25||!tall)jetty();
  }
  function done(){
    arena(g,w,h,t,pan,1);
    g.restore();
    if(still)return;
    for(let i=0;i<38;i++){
      const x=(rand(72+i)*w+3*w+t*(2+6*rand(41+i)))%w;
      const y=(rand(39+i)*h+t*(3+14*rand(i)))%h;
      const r=rand(29+i)>.84?2:1;
      rect(round(x),round(y),r,r,white);
    }
  }
  function shade(x,y,size){
    g.save();g.fillStyle='#13143577';
    g.beginPath();g.ellipse(x,y,size,size*.113,0,0,tau);g.fill();
    g.restore();
  }
  function water(x,y,at,r){
    const u=(t-at)/.74;
    if(u<0||u>=1)return;
    const lift=r*sin(PI*u);
    for(let i=0;i<32;i++){
      const dx=(rand(i+31)-.5)*r*2.3;
      const a=x+dx*Math.sqrt(u),b=y-lift*(.2+rand(i+20)*.8);
      const d=1+round((1-u)*(.015+.033*rand(i))*r);
      if(i%4===0)ring(a,b,d,white);
      else {
        poly(colors[4],a-d,b+d,a,b-d*2,a+d,b+d*1.5);
        poly(cyan,a-d,b+d,a,b-d*2,a,b+d);
        rect(round(a),round(b-d),d,2,white);
      }
    }
    burst(x,y,u,r,cyan,.15);
  }
  function cracks(x,y,r,at){
    if(t<at)return;
    const length=r*step(at,at+.19);
    for(let i=0;i<11;i++){
      const angle=i*tau/11;
      let a=x,b=y;
      for(let j=1;j<=4;j++){
        const q=angle+.28*(rand(17*i+j)-.5);
        const dx=x+cos(q)*length*j*.25,dy=y+sin(q)*length*j*.043;
        line(a,b,dx,dy,colors[2],1.6);line(a,b-1,dx,dy-1,white,.7);
        a=dx;b=dy;
      }
    }
  }
  function shock(x,y,at,r,c=gold){
    const u=(t-at)/.42;
    if(u<0||u>=1)return;
    const v=1-u;
    if(u<.3&&!still)halo(x,y,r*.84,c,(1-u*3)*.7);
    for(let i=0;i<18;i++){
      const q=i*2.4+run.offset;
      const l=r*(.4+.68*rand(i+21)),a=l*Math.sqrt(u);
      const b=max(0,a-l*.35*v);
      line(x+cos(q)*b,y+sin(q)*b,x+cos(q)*a,y+sin(q)*a,i%2?c:white,1+2*v);
    }
    ring(x,y,r*Math.sqrt(u),c,max(1,3*v));
    if(u<.55)flare(x,y,r*.42*(1-u/.55),c);
  }
  function fish(x,y,size,opt={},tilt=0){
    const a=still?0:tilt;
    g.save();g.translate(x,y);g.rotate(a);g.translate(-x,-y);
    const pts=drawFish(g,x,y,size,t,{deploy:1,pilot:true,hatch:0,punch:0,brace:0,charge:0,variant:run.variant,...opt});
    g.restore();
    const result={};
    for(const [k,p] of Object.entries(pts)){
      const u=p.x-x,v=p.y-y;
      result[k]={x:x+u*cos(a)-v*sin(a),y:y+u*sin(a)+v*cos(a)};
    }
    return result;
  }
  function boarding(){
    const rise=step(12.59,13.02),jump=step(13.42,13.98),lock=step(14.08,14.28);
    const cam=pulse(13.12,14.1,14.98);
    const size=.157*m*lens,x=W+.16*m,y=floor-.26*size+(1-rise)*size*.8-3*sin(t*5);
    const left=W-.286*m,catSize=round(m*.137);
    stage(1.03+(tall?.12:.32)*cam,0,W+cam*m*.089,H+cam*h*.083,0);
    // A dark opening in the ice, bordered by chunks of broken floe.
    shade(x,floor,size*.46*rise);
    if(t<13.2){
      for(let i=0;i<13;i++){
        const p=(t-12.25+rand(i))%1;
        ring(x+(rand(i+14)-.5)*size*.57,floor-p*size*.36,1+i%4,white,1);
      }
    }
    g.save();g.beginPath();g.rect(0,0,w,floor+2);g.clip();
    const pod=fish(x,y,size,{deploy:0,hatch:step(12.98,13.29)*(1-lock),pilot:t>=13.98},.08*sin(6*t)*(1-lock));
    g.restore();
    water(x,floor,12.6,size*.39);
    burst(left,floor,(t-12.25)/.45,m*.23,white);
    if(t<13.98){
      const a=clamp((t-13.42)/.56),{seat}=pod;
      const px=mix(left,seat.x,jump);
      const py=mix(floor-.49*catSize,seat.y,jump)-4*a*(1-a)*m*(still?.095:.261);
      const height=mix(catSize,catSize*.76,phase(.7,1,a));
      hero(px,py,height,a>.04?'jump':t<13.15?'land':'front',a>0?-.45*cos(PI*a):0);
      if(t>13&&t<13.4){
        const top=round(py-height*.98);
        rect(round(px)-1,top,3,8,ink);rect(round(px)-1,top+10,3,3,ink);
        rect(round(px),top+1,1,6,gold);
      }
    }
    burst(left,floor,(t-13.42)/.29,m*.13,cyan);
    if(t>13.97)shock(pod.seat.x,pod.seat.y,13.98,m*.095,white);
    done();
    if(!still)rect(0,0,w,h,'rgba(255,255,255,'+step(12.51,12.25)+')');
  }
  function grow(){
    // Keep the pod at the same waterline while the lower chassis extends.
    // Successive physical extensions are eased separately with a short settle.
    const unfold=.42*step(14.89,15.75)+.34*step(15.77,16.36)+.24*step(16.39,17.05),land=step(17.21,17.55);
    const growth=.22*step(15.08,15.48)+.3*step(15.52,15.94)+.27*step(15.97,16.39)+.21*step(16.53,17.04);
    const size=mix(.157*m*lens,min(h*.74,w*.82),growth);
    const x=W+m*.16*step(15.39,14.53);
    const y=floor-size*(.26+.39*unfold)-.058*m*arc(14.55,17.55)-.03*m*arc(16.86,17.55);
    const slam=recoil(17.55,.48);
    const close=pulse(14.64,15.45,16.03),arm=pulse(15.84,16.31,16.93);
    const zoom=1.04+.135*step(14.97,14.55)+.13*close+.28*arm+.044*step(16.9,17.45)-.06*land;
    stage(zoom,.045*close-.061*arm,W+.06*m*step(15.26,14.55),H+h*(.071*step(15.87,14.55)+.04*arm-.05*arc(16.82,17.55)),m*.036*sin(t*3));
    if(!still&&t>=14.72&&t<17.52){
      for(let j=0;j<4;j++){
        const p=(t*2+j/4)%1;
        const r=size*(.21+.41*p);
        ring(x,y+size*(.61-p*.95),r,p<.55?white:cyan,1,.23);
      }
    }
    shade(x,floor,size*(.35+.12*unfold));
    cracks(x,floor,size*.87,17.55);
    if(t<17.55){
      const boost=step(14.54,15.09)*step(17.55,17.14);
      for(let i=0;i<15;i++){
        const dx=rand(i+9)-.5;
        const a=x+size*dx,b=floor-size*((t*1.3+rand(i))%1)*boost;
        line(a,b,a,b+boost*(3+17*rand(i+20)),i%3?white:cyan,i%2?1:2);
      }
      for(const d of [-1,1]){
        const a=x+d*size*.15;
        poly('#4bc6b7',a-size*.08,y,a+size*.08,y,a+2,floor-2,a,floor,a-4,floor-4);
        line(a,y,a,floor-7,white,3);
      }
    }
    const mech=fish(x,y,size,{deploy:unfold,brace:slam*.85,charge:.52*step(14.54,14.96)+.48*step(17.56,17.78)});
    for(const [i,at] of [15.05,15.46,15.91,16.30,16.71,17.02].entries()){
      const xx=x+size*[.13,-.15,.23,-.31,-.31,.02][i];
      const yy=y+size*[.35,.44,.14,.18,-.07,-.29][i];
      shock(xx,yy,at,.17*size);
    }
    water(x,floor,17.54,size*.48);
    if(!still&&t>17.47) {
      for(let i=0;i<16;i++){
        const flight=clamp((t-17.47-rand(i)*.23)/.76);
        const x=W+m*(.15+.78*flight*rand(i+7))*(i%2?1:-1);
        const y=floor-m*(.08+flight*(.19+.45*rand(i+9)));
        const wing=sin(t*27+i)*2;
        line(x-3,y+wing,x,y,ink);line(x,y,x+3,y+wing,ink);
      }
    }
    if(t>17.69){
      for(let i=0;i<3;i++){
        const p=clamp((t-17.69-i*.102)/.39);
        if(p>0&&p<1)ring(mech.mouth.x+p*.32*size,mech.mouth.y,size*p*.32,white,2-p);
      }
    }
    done();
    if(!still)streaks(W,H,.38*arc(14.55,17.52));
  }
  // Render the original pursuer in a three-quarter fighting stance. The same
  // depth buffer resolves the elbow, shoulder and gun as the piston extends.
  function rival(x,y,size,jab,aim,charge,tilt,hit){
    const s=size/9.85;
    const cam={w,h,project:(X,Y,Z)=>({x:x-X*s,y:y-Y*s,z:50-Z,s})};
    g.save();g.translate(x,y);g.rotate(tilt);g.translate(-x,-y);
    const pose=drawMech(g,cam,[0,0,0],t,1,charge,.88+.18*jab-.17*hit,0,run.variant,
      {jab,aim,step:.19*sin(8*t)+.34*hit});
    for(const [src,dst,r] of pose.engines){
      const f=src.s*r;
      if(src.y>floor-3)continue;
      poly('#31969e',src.x-f,src.y,src.x+f,src.y,dst.x,dst.y);
      line(src.x,src.y,mix(src.x,dst.x,.69),mix(src.y,dst.y,.69),cyan,2);
    }
    flare(pose.visor.x,pose.visor.y,size*.034,'#ff6955');
    if(charge>0)flare(pose.core.x,pose.core.y,size*.12*charge,'#ff6955');
    g.restore();
    function screen(p){
      const a=p.x-x,b=p.y-y;
      return {x:x+a*cos(tilt)-b*sin(tilt),y:y+a*sin(tilt)+b*cos(tilt)};
    }
    return {guns:pose.guns.map(screen),core:screen(pose.core),head:screen(pose.visor)};
  }

  function guard(x,y,r,enemy){
    const on=step(18.43,18.65)*step(19.95,19.69);
    if(!on)return;
    const hitTimes=[18.7,19.11,19.54];
    const flash=max(...hitTimes.map(at=>recoil(at,.26)));
    const d=r*on;
    g.save();
    g.translate(x,y);
    poly('#85e8cd55',0,-d,-d*.26,-d*.75,-d*.26,d*.75,0,d,.21*d,d*.5,.21*d,-d*.5);
    for(let i=0;i<5;i++){
      const j=i*PI/5-PI/2;
      line(.24*d*cos(j),d*sin(j),.24*d*cos(j+PI/5),d*sin(j+PI/5),cyan,3);
    }
    ring(0,0,d*.24,white,1.3,4);
    for(let j=-2;j<=2;j++){
      const a=j*d*.31;
      line(-d*.16,a,d*.17,a+3,cyan,1);
    }
    g.restore();
    for(let i=0;i<3;i++){
      const at=hitTimes[i],age=t-at;
      if(age<-.18||age>.41)continue;
      const end={x:x+d*.22,y:y+run.lanes[i]*r*(.21+i*.07)};
      const start=enemy.guns[(i+run.type)%2];
      if(age<0)flare(start.x,start.y,r*.21*step(at-.18,at),'#ff6955');
      const intensity=step(at-.045,at)*step(at+.23,at+.12);
      if(intensity){
        beam(start,end,r*.38*intensity,fire,age);
        const slope=run.lanes[i]*.35;
        beam(end,{x:end.x+m*.45,y:end.y-h*(.5+slope)},r*.16*intensity,aqua,t);
      }
      shock(end.x,end.y,at,r*.72,cyan);
    }
    if(flash>.02)halo(x,y,d,cyan,flash*.53);
  }

  function clash(fishMouth,heart,size){
    const charge=step(22.36,23.11);
    const power=charge*step(25.61,25.31);
    if(!power)return;
    const lead=step(23.02,23.14),finish=step(24.71,25.32);
    const swing=sin((t-23.13)*6.7)*.14*run.direction+.06*sin(16*t);
    const p=mix(.46+swing,1,finish);
    const x=mix(fishMouth.x,heart.x,p),y=mix(fishMouth.y,heart.y,p);
    const c=size*power;
    const tension=step(23.13,24.78);
    const u=still?0:sin(t*34);
    const wave=.17+.035*u+.11*tension;
    for(const [src,col] of [[fishMouth,cyan],[heart,'#ff6955']]){
      halo(src.x,src.y,c*.33,col,.68);
      for(let j=0;j<17;j++){
        const a=j*2.4+2*t,d=(1-(rand(j)+t*1.86)%1)*c*.34;
        const px=round(src.x+cos(a)*d),py=round(src.y+sin(a)*d);
        rect(px,py,2,2,j%2?col:white);
      }
      flare(src.x,src.y,c*(.09+.035*u),col);
    }
    if(lead<=0)return;
    const join={x,y};
    const dest={x:mix(fishMouth.x,x,lead),y:mix(fishMouth.y,y,lead)};
    if(finish<1)beam(heart,{x:mix(heart.x,x,lead),y:mix(heart.y,y,lead)},c*wave*(1-finish),fire,t);
    const r=c*(wave+.26*finish);
    beam(fishMouth,dest,r,aqua,t);
    // The water cannon carries little chevrons down the length of the jet.
    for(let i=0;i<6;i++){
      const a=(i/6+t*2.24)%1;
      const px=mix(fishMouth.x,dest.x,a),py=mix(fishMouth.y,dest.y,a);
      for(const s of [-1,1]){
        line(px-r*.16,py+r*.58*s,px,py+r*.31*s,white,1.6);
      }
    }
    // Two curling streams spiral around the jet as the cat pushes back.
    if(tension>.1){
      const dx=dest.x-fishMouth.x,dy=dest.y-fishMouth.y;
      const len=max(1,Math.hypot(dx,dy));
      for(const sign of [-1,1]){
        let a=fishMouth.x,b=fishMouth.y;
        for(let j=1;j<=28;j++){
          const z=j/28;
          const offset=sign*r*.86*sin(PI*z)*sin(tau*(z*(2+run.type*.36)-t*1.9));
          const px=fishMouth.x+dx*z-dy/len*offset;
          const py=fishMouth.y+dy*z+dx/len*offset;
          line(a,b,px,py,sign>0?'#4bc6b7':'#226887',3*tension);
          line(a,b-1,px,py-1,white,1);
          a=px;b=py;
        }
      }
    }
    if(lead===1){
      const radius=c*(.13+.056*u+.1*tension);
      halo(join.x,join.y,radius*1.8,gold);
      for(let i=0;i<22;i++){
        const a=i*2.4+3*t,l=1+(i%6)*.25;
        line(x,y,x+cos(a)*radius*l,y+sin(a)*radius*l,i%2?white:gold,1+i%3);
      }
      star(x,y,radius,white,1.72);
      ring(x,y,radius,white,2);
      ring(x,y,radius*1.3,gold,1);
    }
  }
  function explosion(x,y,r,at){
    const age=t-at;
    if(age<0||age>.85)return;
    for(let i=0;i<24;i++){
      const u=clamp((age-rand(i)*.18)/.67);
      if(u<=0||u>=1)continue;
      const a=i*2.4,v=(.23+.48*rand(2*i))*r;
      const px=round(x+cos(a)*v*Math.sqrt(u)),py=round(y+sin(a)*v*Math.sqrt(u)-u*u*r*.45);
      const radius=round((.13+rand(i+57)*.17)*r*sin(u*PI));
      const cloud=u>.52?[ink,colors[2],colors[3],colors[4]]:[ink,'#ae4e29','#ff6955',gold,white];
      for(const [j,color] of cloud.entries()){
        const l=radius*(1-j*.19);
        if(u>.71&&j>2)break;
        const b=py-j;
        poly(color,px-l,b-l*.46,px-l*.56,b-l,px+l*.48,b-l,px+l,b-l*.52,px+l,b+l*.38,px+l*.6,b+l,px-l*.45,b+l,px-l,b+l*.53);
      }
    }
    shock(x,y,at,r,gold);
  }
  function duel(){
    const size=min(h*.64,w*(tall?.52:.418));
    const gap=min(w*.51,size*1.43);
    const left=W-gap*.5,right=W+gap*.5;
    const base=floor-size*.65;
    const ready=step(18.25,18.57);
    const rush=step(19.89,20.36),retreat=step(21.51,22.29);
    const first=pulse(20.16,20.36,20.62),counter=pulse(20.73,20.94,21.22),last=pulse(21.25,21.44,21.76);
    const knock=arc(21.44,21.96),reel=recoil(20.36,.47),stun=recoil(20.94,.48);
    const volley=max(...[18.7,19.11,19.54].map(at=>recoil(at,.29)));
    const power=step(22.36,23.13)*step(25.6,25.32);
    const lift=step(25.32,25.88),fall=step(25.48,25.97);
    const win=step(25.81,26.63);
    const air=tall?h*.25:0;
    const rise=air*(1-step(19.86,20.3)+step(21.51,22.35));
    const windup=step(19.68,19.95)*step(20.15,19.95);
    const walk=step(19.85,20.31)*(1-retreat);
    const swing=run.type%2===0?-.22:.11;
    const close=max(0,gap-.9*size);
    const fx=left+close*.82*walk+size*(-.074*volley-.07*windup-.14*stun+.092*last)+gap*.46*win;
    const fy=base-size*(arc(19.93,20.55)*.115+arc(21.12,21.79)*(.12+.04*run.type)+.08*arc(26.14,26.68));
    const ex=right-close*.18*walk+size*(.12*reel-.08*counter+.22*knock+.08*lift);
    const ey=base-rise-size*(.55*(1-ready)+.035*sin(t*8)+.12*reel+.39*knock+.22*arc(25.32,25.86))+(size*.77+air)*fall;

    const camFight=step(19.79,20.26)*step(22.12,21.53);
    const zoom=1.035+(tall?.095:.22)*camFight+.08*pulse(22.53,24.58,25.23)+.29*win;
    const pan=(rush-retreat)*m*.06+win*m*.034;
    const roll=.036*run.orbit*sin(t*4.4)+.07*(first-counter+last);
    stage(zoom,roll,mix(W,(fx+ex)*.5,camFight),mix(H,mix(fy,ey,.5),tall?.47:.17)+win*size*.054,pan);
    shade(fx,floor,size*.4);shade(ex,floor,size*.34*(1-fall));
    cracks(left,floor,size*.53,18.25);
    cracks(right,floor,size*.66,21.96);
    cracks(fx,floor,size*.43,24.78);
    const machinePower=step(22.36,23.1)*step(25.5,25.3);
    let enemy;
    if(t<25.97){
      g.save();
      g.beginPath();g.rect(-w,-h,3*w,h+floor+.04*size);g.clip();
      enemy=rival(ex,ey,size*1.11,counter,.16+.36*(rise>0?1:0),machinePower,
        .19*reel-.18*counter+.42*knock+.044*volley+lift*1.52,reel+knock+lift);
      g.restore();
    }
    const brace=step(18.33,18.6)*step(20.18,19.78)*(.9+.1*volley)+stun*.67;
    const tilt=first*swing+stun*-.23-last*.23+.094*rush*(1-retreat)-.106*power+.064*sin(t*15)*win;
    const spin=tau*step(21.10,21.44)*run.spin;
    if(!still&&run.type%2&&t>21.1&&t<21.5){
      for(let j=0;j<5;j++){
        g.beginPath();g.strokeStyle=j%2?white:cyan;g.lineWidth=j%2?1:2;
        const p=spin+j*.09;
        g.arc(fx,fy,size*(.42+j*.04),p-2.5,p);g.stroke();
      }
    }
    if(t>19.78&&t<20.38){
      const len=size*arc(19.78,20.38);
      poly('#31969e',fx-.31*size,fy-.09*size,fx-.31*size,fy+.14*size,fx-size*.31-len,fy+.08*size);
      line(fx-size*.3,fy,fx-size*.3-len*.85,fy+.08*size,white,5);
    }
    const koi=fish(fx,fy,size,{brace,punch:first+last+win*.34,charge:power,stride:sin(t*15)*walk},tilt+(run.type%2?spin:0));
    if(t<19.95)guard(fx+size*.43,fy+.027*size,size*.38,enemy);
    if(t>=19.85&&t<20.73){
      water(left,floor,19.9,size*.34);
      shock(koi.fist.x,koi.fist.y,20.36,size*.53,gold);
    }
    if(t>20.74&&t<21.22){
      const front=enemy.guns[0];
      const contact={x:fx+size*.28,y:fy+.08*size};
      beam(front,contact,size*.16*counter,fire,t);
      shock(contact.x,contact.y,20.94,size*.49,'#ff6955');
    }
    if(t>=21.29&&t<21.98){
      shock(koi.fist.x,koi.fist.y,21.44,size*.71,cyan);
      if(last>.22)ring(koi.fist.x,koi.fist.y,size*.24*last,white,2);
    }
    if(t>21.96)water(right,floor,21.96,size*.51);
    if(t>22.36&&t<25.61)clash(koi.mouth,enemy.core,size);
    explosion(right,base-air,size*.85,25.32);
    water(right,floor,25.77,size*.56);
    if(t>26.12){
      const u=arc(26.12,26.91);
      for(let i=0;i<7;i++){
        const a=i*PI/7+.18;
        star(fx+cos(a)*size*.43,fy-sin(a)*size*.47,4*u,i%2?white:gold);
      }
    }
    done();
    if(!still){
      // A quick cut to the pilot before the water cannon wins the clash.
      if(t>24.14&&t<24.88){
        const f=step(24.14,24.27)*step(24.88,24.73);
        const width=min(w*.61,m*1.12),height=.238*m;
        g.save();
        g.translate(mix(-width,0,f),h*.04);
        g.beginPath();g.moveTo(0,4);g.lineTo(width,0);g.lineTo(width-height*.66,height);g.lineTo(0,height+5);g.closePath();
        g.strokeStyle=ink;g.lineWidth=7;g.stroke();g.strokeStyle=gold;g.lineWidth=3;g.stroke();
        g.clip();
        rect(-2,0,width+4,height+5,'#226887');
        for(let j=0;j<22;j++){
          const x=width*((rand(j)+t*3)%1),y=rand(j+20)*height;
          rect(x,y,width*.2,1,cyan);
        }
        hero(width*.434,height*.61,m*.565,'face',-.077);
        flare(width*step(24.27,24.75),height*.54,6,white);
        g.restore();
      }
      const focus=max(.7*arc(19.93,20.48),.74*arc(21.23,21.84),.7*arc(23.02,25.34));
      streaks(W,H,focus);
      if(t>26.59)rect(0,0,w,h,'rgba(255,255,255,'+step(26.59,26.92)+')');
    }
  }
  if(t<14.55)boarding();
  else if(t<18.25)grow();
  else duel();
};
