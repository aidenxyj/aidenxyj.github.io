import { alpineColors, createNightSky } from './sky.js';
import { drawHero } from './hero.js';
import { createLaserSound } from './sfx.js';
import { chaseCamera } from './camera.js';
import { drawMech } from './mech.js';
import { createAlpine } from './alpine.js';
import { createWinterPalette, winterRuns } from './winter.js';
import { createArena } from './arena.js';
import { drawBattle } from './battle.js';

// A short chase in a single mountain pass. Every effect is sampled from
// elapsed time so a dropped frame doesn't desynchronise the action and audio.
export function createLasers(scene, canvas, sound) {
  const g=canvas.getContext('2d',{willReadFrequently:true});
  const audio=createLaserSound(sound);
  const {min,max,round,abs,sin,cos,PI,sqrt}=Math, tau=PI*2;
  const clamp=x=>min(1,max(0,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  const fract=x=>x-Math.floor(x);
  const rand=i=>fract(sin(i*452.91+run.seed)*93212.81);
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const phase=(a,b,t)=>smooth((t-a)/(b-a));
  const red=['#b02942','#ff6955'],blue=['#255683','#94f4f6'],gold=['#ae4e29','#ffd640'];
  const spectrum=[red,blue,gold,['#57487f','#e7dafa']];
  const nextRun=winterRuns();
  let finish,arena;
  let run=nextRun(),primary,accent;
  const hits=[1.45,2.04,2.62,3.05,3.88,4.19,4.50,4.81,5.12,5.44,7.65,8.42,8.81,9.22,10.75];
  let start=null,still,sky,terrain,w,h,m,cx,cy,t,cam,home;
  let prepared;
  function prepare(){
    if(prepared)return;
    prepared={arena:createArena(run.variant),finish:createWinterPalette(run.variant),sky:createNightSky(run.variant),terrain:createAlpine(run.variant)};
  }
  function prefetch(){
    if(window.requestIdleCallback)requestIdleCallback(prepare);
    else setTimeout(prepare,100);
  }
  prefetch();
  function rect(x,y,a,b,c){
    g.fillStyle=c;g.fillRect(x,y,a,b);
  }
  function line(x,y,X,Y,c,d=1){
    g.strokeStyle=c;g.lineWidth=d;
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  }
  function poly(c,...points){
    g.fillStyle=c;g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fill();
  }
  // A few flat bands and a dashed outer edge replace soft lens bloom.
  function halo(x,y,r,c,strength=1){
    if(r<2||strength<=0)return;
    g.save();
    const alpha=g.globalAlpha;
    for(let i=3;i>=1;i--){
      g.globalAlpha=alpha*clamp(strength)*(i===3?.14:i===2?.22:.46);
      g.fillStyle=c;
      g.beginPath();
      g.arc(round(x),round(y),round(r*i/3),0,tau);
      g.fill();
    }
    g.restore();
  }
  function ring(x,y,r,c,width=1,ratio=1){
    if(r<=0)return;
    g.strokeStyle=c;g.lineWidth=width;g.beginPath();
    g.ellipse(x,y,r,r*ratio,0,0,tau);g.stroke();
  }
  function star(x,y,r,c,wide=1){
    if(r<.4)return;
    const a=round(x),b=round(y),l=max(1,round(r)),k=max(1,round(r*wide));
    rect(a-k,b,2*k+1,1,c);rect(a,b-l,1,2*l+1,c);
    if(l>=3)rect(a-1,b-1,3,3,c);
    if(l>6){
      rect(a-3,b-1,7,3,c);
      rect(a-1,b-3,3,7,c);
    }
  }
  function flare(x,y,r,c){
    if(r<.35)return;
    halo(x,y,r*1.82,c,.74);
    star(x,y,r*.86,'#ffd640',1.6);
    star(x,y,r*.63,'#ffffff',1.82);
    if(r>5){
      const d=round(.66*r);
      for(const side of [-1,1]){
        rect(round(x)+side*d,round(y)-d,2,2,'#fff2ae');
        rect(round(x)+side*(d+2),round(y)+d,1,1,'#ffffff');
      }
    }
  }
  function reticle(x,y,r,rotation,color){
    g.save();g.translate(x,y);g.rotate(rotation);
    for(let i=0;i<4;i++){
      g.rotate(PI/2);
      g.beginPath();g.arc(0,0,r,.15,1.42);g.strokeStyle=color;g.lineWidth=1.6;g.stroke();
      line(r*.8,0,r*1.23,0,'#fff8cf',1.5);
      poly(color,r*.76,0,r*.98,-3,r*.98,3);
    }
    g.restore();
  }
  function beam(a,b,r,palette,age){
    const [hot,light]=palette,dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
    if(L<2||r<.2||L>w*10)return;
    g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(dy,dx));
    const core=max(.5,round(r*.22));
    for(const [width,c] of [[.66,hot],[.49,light],[.26,'#ffffff']]){
      const size=max(.5,round(width*r));
      rect(0,-size,L,size*2,c);
    }
    // Broken double rails, travelling white-hot segments, pixel sparks.
    for(const side of [-1,1]){
      for(let i=0;i<12;i++){
        const p=round(L*fract(i*.618+age*1.7));
        const offset=round(side*r*(.67+i%4*.14));
        rect(p,offset,min(L-p,round(4+r*(i%3))),1,i%2?light:hot);
        if(i%3===0)rect(p-3,offset+side*2,2,1,'#ffffff');
        if(i%4===0)rect(p,side*core-1,min(L-p,r*.9),2,'#ffffff');
      }
    }
    g.restore();
    flare(a.x,a.y,r*.85,hot);
  }
  function burst(x,y,age,r,color,ratio=.25){
    if(age<0||age>=1||r<1)return;
    const v=sqrt(age),air=ratio>.7;
    if(age<.66){
      ring(x,y,r*v,'#ffffff',max(1,round(2*(1-age))),ratio);
      ring(x,y,r*v*1.15,color,1,ratio);
    }
    // Each plume is built out of a few shaded, stepped snow clumps.
    for(let i=1;i<=32;i++){
      const a=i*2.41,u=(.28+rand(i)*.95)*r;
      const px=round(x+cos(a)*v*u),py=round(y+(air?sin(a):-abs(sin(a)))*u*v+age*age*r*.77);
      const size=min(6,round((1-age)*(.016+rand(i+34)*.061)*r));
      if(i%6===0)star(px,py,size*1.4,color);
      else if(size>=2){
        rect(px-size,py-size+1,size*2+1,size*2-1,air?color:'#7294af');
        rect(px-size+1,py-size,size*2-1,size*2,air?'#fff2ae':'#d9ecf8');
        rect(px-size,py-1,size*2,2,'#ffffff');
        rect(px-size+1,py-size,size,size,'#ffffff');
      }else if(size)rect(px,py,2,2,i%2?'#ffffff':color);
    }
  }
  function snow(){
    if(still)return;
    const drift=t<3.55?-.87:-.052*run.direction;
    const count=round(w*h*run.weather/760);
    for(let i=0;i<count;i++){
      const v=rand(i+227),a=(v+.28)*t;
      const x=round(w*fract(rand(i)+a*drift+.02*sin(i+3*t)));
      const y=round(h*fract(rand(i+521)+a*.37));
      const l=v>.9?2:1;
      if(i%19===0 && v>.6)star(x,y,1+round(sin(t*6+i)),'#ffffff');
      else rect(x,y,l,l,i%4?'#ffffff':'#b6d4e9');
    }
  }
  function hero(x,y,height,pose,turn=0,time=t){
    g.save();g.translate(round(x),round(y));g.rotate(turn);
    g.scale(height/32,height/32);
    drawHero(g,pose,time*4.1,time);
    g.restore();
  }
  function backdrop(yaw,horizon){
    const width=max(w,h*1.35);
    rect(-w,-h,w*3,h*3,'#0a1035');
    if(horizon<-w*.22)return;
    g.save();g.translate((w-width)*.5,0);sky(g,width,horizon,yaw,t);g.restore();
  }
  function streaks(x,y,amount,c='#e1ffff'){
    if(amount<=0)return;
    g.save();
    for(let i=1;i<=92;i++){
      const a=i*2.399,u=fract(rand(i)+t*(.61+rand(i+1)*1.46));
      const dx=cos(a)*w,dy=sin(a)*h;
      const r=.19+u*.55, length=.18*rand(i+41)*amount;
      g.globalAlpha=clamp((r-.19)*1.5*amount);
      line(x+dx*r,y+dy*r,x+dx*(r+length),y+dy*(r+length),c,.5+rand(i+22)*1.4);
    }
    g.restore();
  }
  function bank(camera){
    cam=camera;g.save();
    let shake=0;
    for(const beat of hits){
      if(t>=beat && t<beat+.19)shake+=((beat===10.75?1.7:1)-clamp((t-beat)/.19))**2;
    }
    const j=still?0:min(1.6,shake)*m*.018;
    g.translate(cx+sin(142*t)*j,cy+cos(181*t)*j*.65);g.rotate(cam.roll);g.translate(-cx,-cy);
    backdrop(cam.yaw+PI/2,cam.horizon);
    terrain(g,cam,t);
  }
  function armour(pos,deploy,power,yaw,lean){
    const model=drawMech(g,cam,pos,t,deploy,power,yaw,lean,run.variant);
    for(const [a,b,r] of model.engines){
      if(a.z<1||b.z<1)continue;
      const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
      if(length<1)continue;
      const n=a.s*r/length;
      poly('#10ceff98',a.x+dy*n,a.y-dx*n,b.x,b.y,a.x-dy*n,a.y+dx*n);
      line(a.x,a.y,a.x+dx*.65,a.y+dy*.65,'#f5ffff',r*a.s*.54);
      halo(a.x,a.y,r*a.s*3,'#1eeaff',.78);
    }
    const {visor,eye,core}=model;
    if(eye>0){
      flare(visor.x,visor.y,visor.s*.22*eye,'#ff093a');
      line(visor.x-visor.s*.55,visor.y,visor.x+visor.s*.55,visor.y,'#ffded5',1.2);
    }
    if(power>0)flare(core.x,core.y,core.s*1.16*power,'#ff632d');
    return model;
  }

  // A red sight follows the live cat, then smash cut to its eyes.
  function lock(){
    const {x,y,s}=home,p=phase(0,.58,t);
    rect(0,0,w,h,'rgba(6,10,42,'+(.78*p)+')');
    const r=mix(.38*m,15*s,p);
    for(const d of [-1,1]){
      const a={x:cx+d*.36*w,y:-10};
      line(a.x,a.y,x,y-7*s,'#ff1949',1.4);
    }
    reticle(x,y-7*s,r,t*4,'#ff2651');
    if(t>.46){
      const u=phase(.46,.67,t);
      halo(x,y-7*s,u*m*.68,'#ff2346');
      hero(mix(x,cx,u),mix(y-7*s,cy,u),mix(17*s,m*.47,u),'land',-.16*u);
    }
  }
  function eyes(){
    const p=clamp((t-.67)/.51);
    rect(0,0,w,h,'#080622');
    g.save();g.translate(cx,cy);g.rotate(-.11*run.spin);
    const height=mix(.68,.96,p)*m;
    rect(-w,-height*.5,w*2,height,primary[0]);
    for(let i=1;i<=96;i++){
      const x=(fract(rand(i)-5*t)-.5)*w*2;
      const y=(rand(i+20)-.5)*height;
      line(x,y,x+w*rand(i)*.6,y,i%3?primary[1]:'#ffdda5',1+round(rand(i+5)*2));
    }
    const scale=m*(1.21+.7*p**4);
    hero(0,scale*.081,scale,'face');
    for(const d of [-1,1]){
      rect(-w,d*height*.5-(d<0?h*2:0),w*2,h*2,'#080620');
      line(-w,d*height*.5,w,d*height*.5,'#ffbb5f',2);
    }
    flare(mix(-.68,.68,p)*m,0,m*.068,'#fff063');
    g.restore();
  }
  function zAt(v){return (v-1.18)*20}
  function path(v){
    // Each of the six shot lanes has a matching escape lane. A repeated
    // target means the cat can bank wide instead of zigzagging every time.
    const beat=clamp((v-3.88)/1.55)*5;
    const index=Math.floor(beat),next=min(index+1,5),frac=beat-index;
    const slalom=phase(3.36,3.88,v)*(-1.76*mix(run.lanes[index],run.lanes[next],phase(.12,.97,frac))+.28*sin(beat*PI));
    const dash=-run.direction*sin((v-8.29)*PI/.39)*1.68*phase(7.95,8.3,v);
    const x=v<5.75?slalom:dash;
    const jump=clamp((v-2.72)/.75);
    const leap=clamp((v-8.96)/.86);
    const bound=clamp((v-[1.27,1.81,2.42,1.35][run.type])/.39);
    const hop=run.type===3?0:4*bound*(1-bound)*.88;
    const rise=hop+4*jump*(1-jump)*2.82*run.arc+4*leap*(1-leap)*2.8;
    return [x,.68+rise+.09*sin(v*tau*4.1),zAt(v)];
  }
  function trail(pose,angle,scale){
    const [X,Y,Z]=path(t),foot=cam.project(X,.01,Z),p=cam.project(X,Y,Z);
    g.fillStyle='#12144288';g.beginPath();
    g.ellipse(foot.x,foot.y,foot.s*(pose==='run'?1.2:.73),foot.s*.22,0,0,tau);
    g.fill();
    for(let i=0;i<72;i++){
      const a=fract(t*2.94+rand(i+7)),[x,y,z]=path(t-a*.34);
      if(y>1.18)continue;
      const q=cam.project(x+(rand(i)-.5)*3*a,a*(1.4-a)*rand(i+33)*1.5,z);
      if(q.z<1.6)continue;
      const size=q.s*(1-a)*(.03+.17*rand(i+88));
      rect(q.x,q.y,size,size*(i%3?1:.5),i%2?'#dbffff':'#80dfff');
    }
    for(let i=15;i>0;i--){
      const a=cam.project(...path(t-i*.011)),b=cam.project(...path(t-(i-1)*.011));
      if(a.z<.8||b.z<.8)continue;
      const size=(16-i)*.008*a.s;
      line(a.x,a.y,b.x,b.y,'#ff2858',size*2);
      line(a.x,a.y-2,b.x,b.y-2,'#ffdd90',size*.5);
    }
    halo(p.x,p.y,p.s*1.53,'#ffe49a',.48);
    hero(p.x,p.y,p.s*scale,pose,angle);
  }
  function strike(at,point,source,pal,size,duration=.26){
    const age=t-at;
    if(age<-.23||age>.64)return;
    const p=cam.project(...point);
    if(p.z<1.3||p.x<-.5*w||p.x>w*1.5)return;
    const r=p.s*size;
    if(age<0){
      g.save();
      g.globalAlpha=clamp(1+age/.23);
      line(source.x,source.y,p.x,p.y,pal[0],1);
      reticle(p.x,p.y,r*(.65-age*3),-age*6,pal[0]);g.restore();
      return;
    }
    const power=phase(0,.033,age)*phase(duration,duration*.55,age);
    if(power>0){
      beam(source,p,r*power,pal,age);
      flare(p.x,p.y,r*power*1.12,pal[0]);
    }
    burst(p.x,p.y,age/.51,r*2.55,pal[1],min(1,.22+cam.pitch*.73));
  }
  function chase(){
    const z=zAt(t),tall=w<h;
    const closing=phase(3.19,3.93,t);
    const pitch=.055+.055*sin(t*5+run.offset)+closing*(.89+.24*sin((t-3.68)*3.4+run.offset));
    const yaw=-PI/2+closing*(PI/2+.25*run.direction*sin((t-3.93)*3.6));
    const roll=run.roll*(-.065+.077*cos(t*5.1)+closing*.17*sin((t-3.65)*6.2));
    const d=mix(10.4+1.32*sin(t*4.1+run.offset),13.8+1.42*cos(t*4),closing);
    bank(chaseCamera(w,h,[0,mix(2.54,.2,closing),z+mix(tall?-1:-1.6,2.25,closing)],d,yaw,pitch,roll));
    if(closing<.55){
      const ship=armour([-7.2,5.92+.45*sin(t*4.21)+closing*16,z-(tall?4.4:7.45)+sin(t*3+run.offset)],0,0,.61,.12*sin(4*t));
      [1.45,2.04,2.62].forEach((at,i)=>{
        strike(at,[.05,0,zAt(at)-1.52],ship.guns[(i+run.type)%2],i===1?accent:primary,1.12);
      });
      if(t>2.75&&t<3.45){
        const src=ship.guns[0],end=cam.project(0,.6,z+10);
        const power=phase(2.97,3.05,t)*phase(3.33,3.18,t);
        if(power>0){
          const muzzle=cam.project(0,.6,z-3.4);
          beam(src,muzzle,m*.046*power,accent,t);
          beam(muzzle,end,m*.056*power,accent,t);
        }
      }
    }
    if(t>3.57){
      for(let i=0;i<6;i++){
        const at=3.88+.31*i,sign=run.lanes[i];
        const q=cam.project(sign*1.55,0,zAt(at));
        strike(at,[sign*1.55,0,zAt(at)],{x:q.x+sign*w*.38,y:-h*.27},i%2?primary:accent,1.15,.23);
      }
    }
    const u=clamp((t-2.72)/.75);
    const pose=closing>.65?'back':u>.15&&u<.83&&run.type!==2?'tuck':u>0&&u<1||path(t)[1]>1?'jump':'run';
    trail(pose,pose==='back'?(path(t+.02)[0]-path(t-.02)[0])*.48:run.type===2?-.35*sin(tau*u):run.spin*tau*smooth(u),pose==='back'?1.82:1.5);
    g.restore();
    if(t<3.44){
      for(let i=0;i<44;i++){
        const x=w*fract(rand(i+6)-t*(1.5+rand(i)));
        const y=rand(i+1)*h;
        if(abs(y-cy)<h*.26)continue;
        line(x,y,x+w*.14*rand(i+52),y+cam.roll*w*.14*rand(i+52),'#cbf9ff8e',1+rand(i+2));
      }
    }else streaks(cx,h*.22,.61);
  }
  function transform(){
    const u=t-5.75,z=zAt(t);
    const deploy=phase(0,2.16,u)*.56+.44*clamp(u/2.16);
    // Dive over one swept wing into a low orbit, rack in to the visor,
    // then release for the machine's full silhouette on the ignition beat.
    const close=phase(1.1,1.64,u)*phase(1.96,1.68,u);
    const orbit=phase(0,1.67,u);
    const yaw=-PI+run.orbit*(mix(1.19,-.18,orbit)+phase(1.71,2.2,u)*.29);
    const pitch=mix(.38,-.16,phase(0,1.24,u))+.15*close;
    const dist=14.5-3.4*sin(orbit*PI)-7.94*close+1.4*phase(1.85,2.1,u);
    const altitude=7.7+.3*sin(u*3.7);
    const roll=run.orbit*(-.25+.37*orbit-.17*close);
    bank(chaseCamera(w,h,[0,altitude+mix(.15,-.61,orbit)+2.08*close,z],dist,yaw,pitch,roll));
    const p=cam.project(0,altitude,z);
    halo(p.x,p.y,m*.67,'#4ec9ff',.53);
    const mech=armour([0,altitude,z],deploy,phase(1.48,1.91,u),0,.2*(1-orbit));
    for(const q of mech.sparks) {
      for(const at of [.36,.81,1.33])burst(q.x,q.y,(u-at)/.31,m*.16,'#ffbe38',1);
    }
    const eye=mech.visor;
    if(u>1.59&&u<1.98)flare(eye.x,eye.y,m*.1*sin(PI*(u-1.59)/.39),'#ff0441');
    burst(p.x,p.y,(u-1.9)/.43,m*1.22,'#62fdff',1);
    g.restore();
    streaks(cx,cy,.19+.9*phase(1.82,1.98,u));
  }
  function pursuit(){
    const z=zAt(t),u=t-7.95;
    const sway=sin(u*4.7+run.offset),push=phase(1.12,1.8,u);
    bank(chaseCamera(w,h,[0,2.04+.75*push,z],9.4-1.43*push,-PI+.126*sway,.065-.13*push,-.085*sway));
    const mech=armour([.73*sin(t*4),6.64+.24*cos(t*6),z-13.65+u*1.54],1,phase(.6,1.35,u),0,.08*sway);
    for(const [i,at] of [8.42,8.81,9.22].entries()){
      const s=(i===0?1:-1)*run.direction;
      strike(at,[i===2?0:s*1.64,0,zAt(at)-.6],i<2?mech.guns[s>0?1:0]:mech.core,i===2?gold:primary,i===2?1.97:1.33,.36);
    }
    trail(u<1.04?'sprint':'front',.21*run.direction*sin(u*8),1.93+.43*push);
    g.restore();
    streaks(cx,cy,.53+push*.49);
  }
  function breach(){
    const u=t-9.75,charge=phase(0,.96,u),rush=clamp((u-1)/1.5);
    const impact=phase(.98,1.07,u)*phase(1.64,1.03,u);
    const zoom=phase(1.92,2.5,u);
    const x=cx+m*.068*sin(u*4.8),y=cy-m*.053*sin(u*6);
    // The reactor freezes its six beams into a branching snow crystal.
    // The outer facets separate as the cat breaks through the centre.
    const inks=alpineColors[run.variant],dark=inks[0],mid=inks[3],frost=inks[8];
    const speed=.34*charge+rush*2.73;
    const spin=run.spin*(.45*charge+1.7*rush);
    const reach=m*(.27+.05*charge+.17*rush+.62*zoom);
    rect(0,0,w,h,dark);
    for(let i=0;i<96;i++){
      const px=round(w*rand(i+22)),py=round(h*rand(i+82));
      if(i%11===0)star(px,py,round(1.5+sin(t*4+i)),frost);
      else rect(px,py,1,1,i%3?mid:inks[6]);
    }
    if(u<1.11){
      cam=chaseCamera(w,h,[0,0,0],12-2.2*charge,-PI,.04,0);
      const robot=armour([0,0,0],1,1,0,.08*cos(u*4));
      const q=robot.core;
      halo(q.x,q.y,m*.48,primary[1],charge);
      for(const gun of robot.guns)beam(gun,q,m*.039*charge,primary,t);
    }
    g.save();g.translate(cx,cy);g.rotate(spin+run.offset);
    for(let i=0;i<6;i++){
      g.rotate(PI/3);
      const r=reach+sin(u*7+i)*2;
      const a={x:r,y:0},b={x:w+h,y:-m*(.38+run.type*.12)};
      beam(a,b,m*(.062+.042*impact)*phase(0,.32,u),i%2?accent:primary,t);
      // A hexagonal outer rim and three pairs of prismatic branches.
      line(r,0,r*.5,r*.866,inks[6],4);
      line(r,0,r*.5,r*.866,'#ffffff',1.5);
      const len=r*(.64+.33*charge);
      for(const [width,c] of [[5,mid],[3,inks[7]],[1,'#ffffff']]){
        line(.55*r,0,r+len,0,c,width);
        for(const sign of [-1,1]){
          for(let j=0;j<3;j++){
            const start=r*(.72+.34*j),arm=len*(.18+j*.065);
            line(start,0,start+arm,arm*sign,c,width);
          }
        }
      }
      star(r,0,m*.043,'#ffffff');
    }
    g.restore();
    if(u>=1){
      halo(cx,cy,m*.53,inks[6],.78);
      burst(cx,cy,(u-1)/.85,m*.87,'#ffffff',1);
      for(let i=0;i<48;i++){
        const p=fract(rand(i)+speed*.45);
        const r=(p*p+.112)*max(w,h);
        const a=2.4*i+spin;
        const size=round(p*p*m*.044);
        g.save();g.translate(cx+r*cos(a),cy+r*sin(a));g.rotate(t*(2+i%4)+i);
        poly(inks[7],-size,0,0,-size*1.75,size,0,0,size);
        poly('#ffffff',-size,0,0,-size*1.75,0,size);
        g.restore();
      }
    }
    streaks(cx,cy,.4+.75*rush,frost);
    const turn=-run.spin*tau*phase(0,.85,u);
    const size=m*(.28-.078*charge+.36*rush+1.1*zoom);
    if(u<.76)hero(x,y,size*1.18,'tuck',turn);
    else hero(x,y,size,'front',.17*cos(t*5)*(1-zoom));
    if(impact>0)rect(0,0,w,h,'rgba(210,242,255,'+(.31*impact)+')');
    if(u>2.25)rect(0,0,w,h,'rgba(255,255,255,'+phase(2.25,2.5,u)+')');
  }
  function land(cat){
    const age=t-26.92,{s}=home;
    const rectScene=scene.getBoundingClientRect(),[a,b]=cat.position();
    const x=a*s,y=(rectScene.top+b*rectScene.height/scene.height)*h/innerHeight;
    rect(0,0,w,h,'rgba(255,255,255,'+(1-phase(0,.29,age))+')');
    burst(x,y,age/.58,m*.34,'#5dcfff');
    if(age<.38){
      hero(x,y-9*s,mix(m*.24,18*s,phase(0,.38,age)),'land');
    }
    if(age>.33){
      const p=(age-.33)/.82;
      g.save();
      g.globalAlpha=phase(1,.72,p);
      const size=max(1.6,s*1.93);
      g.translate(x,y-26*s-15*s*p);g.scale(size,size);
      ['0110110','1111111','1111111','0111110','0011100','0001000'].forEach((row,j)=>{
        for(let i=0;i<7;i++)if(row[i]==='1')rect(i-3.5,j-6,1.1,1.1,'#ff2557');
      });
      g.restore();
    }
  }
  function quiet(){
    // Static camera and smaller displacements for reduced motion.
    const d=phase(.7,1.24,t)*phase(12,11.38,t);
    backdrop(0,.72*h);
    rect(0,h*.72,w,.3*h,alpineColors[run.variant][6]);
    cam=chaseCamera(w,h,[0,0,0],15,-PI,0);
    const mech=armour([0,1,0],phase(5.75,7.92,t),phase(8,9.8,t),0,0);
    for(const at of hits){
      const age=t-at;
      if(age<0||age>.28)continue;
      for(let i=0;i<2;i++){
        beam(mech.guns[i],{x:cx+(i?1:-1)*m*.28,y:.87*h},m*.046*sin(PI*age/.28),primary,0);
      }
    }
    hero(cx,.85*h-m*.095*d,m*.195,'land',0,0);
  }
  function fitViewport(){
    const k=1/max(1,round(max(innerWidth,innerHeight)/408));
    const width=round(innerWidth*k),height=round(innerHeight*k);
    if(w===width && h===height)return;
    w=canvas.width=width;h=canvas.height=height;
    cx=w/2;cy=h/2;m=min(w,h);g.imageSmoothingEnabled=false;
  }
  function draw(now,cat){
    if(start==null)return;
    fitViewport();
    const elapsed=now-start;
    if(elapsed>=28.25)return reset();
    audio.update(elapsed);
    t=run.toScore(elapsed);
    g.clearRect(0,0,w,h);
    g.save();
    if(run.mirror && t>=.67 && t<26.92){g.translate(w,0);g.scale(-1,1);}
    const bounds=scene.getBoundingClientRect(),[a,b]=cat.position();
    const s=bounds.width/scene.width*w/innerWidth;
    home={x:a*s,y:(bounds.top+b*bounds.height/scene.height)*h/innerHeight,s};
    if(t>=26.92)land(cat);
    else if(t>=12.25){
      drawBattle({g,w,h,t,run,still,arena,backdrop,hero,streaks,beam,star,halo,flare,burst,
        rect,line,poly,ring,phase,mix,clamp,rand});
    }
    else if(still)quiet();
    else if(t<.67)lock();
    else if(t<1.18)eyes();
    else if(t<5.75)chase();
    else if(t<7.95)transform();
    else if(t<9.75)pursuit();
    else breach();
    if(t>=1.18&&t<9.75)snow();
    g.restore();
    if(t>=.67&&t<26.92)finish(g,w,h);
    if(t>27.26)document.body.classList.add('returning');
  }
  function reset(){
    if(start==null)return;
    start=null;
    audio.stop();
    run=nextRun();
    prepared=null;
    prefetch();
    g.clearRect(0,0,w,h);
    document.body.classList.remove('dodging','returning');
  }
  return {draw,reset,get active(){return start!=null},
    flying:now=>start!=null&&now-start>=.46&&now-start<27.30,
    coversScene:now=>start!=null&&now-start>=.67&&now-start<26.92,
    start(now,reduced){
      prepare();
      ({finish,sky,terrain,arena}=prepared);
      primary=spectrum[[0,3,0,2][run.variant]];
      accent=spectrum[[1,0,1,1][run.variant]];
      start=now;still=reduced;
      document.body.classList.add('dodging');
      audio.play(run);
    }
  };
}
