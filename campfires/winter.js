import { alpineColors } from './sky.js';

// Share the lake's ink, snow and ginger ramps across sprites, terrain, armour
// and laser effects. Map intermediate antialias colours back to the same inks.
export const createWinterPalette = function(variant) {
  const inks = [
    0x10182c,0x1b3549,0x284e60,0x385e73,0x4c728d,0x7294af,0x80adcc,
    0x255683,0x316b99,0x4085ac,0x599db6,0x83bdd0,0xabd3ec,0xb6d4e9,
    0xd9ecf8,0xeff8fd,0xffffff,0xffdda5,0xffc06a,0xe88a39,0xae4e29,
    0x6a3240,0xb02942,0xe13d44,0xff6955,0xff9981,0xffd640,0xfff2ae,
    0x131435,0x1b2850,0x233f70,0x325e9e,0x4989c9,0x7fc5ec,0x94f4f6,
    0x1c4657,0x226887,0x31969e,0x4bc6b7,0x85e8cd,0xc4ffe9,
    0x292047,0x3e3265,0x57487f,0x7163a3,0x9e89c6,0xc4b2e3,0xe7dafa,
    0x552c57,0x824568,0xaa5d7c,0xce7890,0xe9a4ad,0xf9ccc4,0xffe5cd,
    0x413d60,0x66617e,0x918a9e,0xb5aec1,0xd4cfd8
  ];
  for(const color of alpineColors[variant])inks.push(parseInt(color.slice(1),16));
  const lut=new Uint32Array(32768);
  for(let i=0;i<32768;i++){
    const r=(i>>10)*8+4,g=((i>>5)&31)*8+4,b=(i&31)*8+4;
    let best=1e6;
    for(const ink of inks){
      const R=ink>>16,G=(ink>>8)&255,B=ink&255;
      const dist=(R-r)**2*3+(G-g)**2*4+(B-b)**2*2;
      if(dist<best){best=dist;lut[i]=0xff000000|(B<<16)|(G<<8)|R;}
    }
  }
  return function finish(ctx,w,h) {
    const frame=ctx.getImageData(0,0,w,h),p=new Uint32Array(frame.data.buffer);
    for(let i=0;i<p.length;i++){
      const c=p[i];
      if(c>>>24===255)p[i]=lut[((c&248)<<7)|((c>>6)&992)|((c>>19)&31)];
    }
    ctx.putImageData(frame,0,0);
  };
};

// Shuffle the four skies without repeating a sky at the boundary between bags.
// The action is chosen independently. The score and sound effects use the
// same piecewise timing map so an early shot still matches its sound.
export const winterRuns = function(){
  let bag=[],last=-1,previous=-1;
  function shuffle(items){
    for(let i=items.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [items[j],items[i]]=[items[i],items[j]];
    }
    return items;
  }
  function mapTime(input,output,v){
    let i=1;
    while(i<input.length-1&&input[i]<v)i++;
    const p=(v-input[i-1])/(input[i]-input[i-1]);
    return output[i-1]+p*(output[i]-output[i-1]);
  }
  return function next(){
    if(!bag.length){
      bag=last<0?[...shuffle([1,2,3]),0]:shuffle([0,1,2,3]);
      if(bag[3]===last)[bag[3],bag[0]]=[bag[0],bag[3]];
    }
    const variant=last=bag.pop();
    const seed=Math.random()*10000;
    const flip=()=>Math.random()<.5?-1:1;
    const type=previous=(previous+1+Math.floor(Math.random()*3))%4;
    const pattern=[
      [-1,1,-1,1,-1,1],[-1,-1,1,-1,1,1],
      [1,-1,-1,1,1,-1],[-1,1,1,-1,1,-1]
    ][type];
    const direction=flip();
    const lanes=pattern.map(s=>s*direction);
    const score=[0,1.18,1.45,2.04,2.62,3.05,3.58,3.88,4.19,4.50,4.81,5.12,5.44,5.75,7.95,8.42,8.81,9.22,9.75,10.75,12.25,14.54,17.55,18.25,18.70,19.11,19.54,19.90,20.36,20.94,21.44,21.96,22.36,23.13,24.78,25.32,25.88,26.92,28.25];
    const jitter=[0,0,.055,.12,.073,.062,0,.05,.055,.053,.06,.053,.05,0,0,.073,.078,.068,0,0,0,0,0,0,.055,.07,.06,0,.054,.078,.07,0,0,0,0,0,0,0,0];
    const actual=score.map((v,i)=>v+jitter[i]*(Math.random()*2-1));
    return {variant,seed,type,lanes,direction,orbit:flip(),spin:flip(),
      roll:Math.random()*.8+.64, arc:Math.random()*.56+.79,
      offset:Math.random()*2*Math.PI, mirror:flip()<0,
      weather:.4+Math.random()*.7,
      toSound:v=>mapTime(score,actual,v),toScore:v=>mapTime(actual,score,v)};
  };
};
