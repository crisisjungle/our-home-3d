import {line} from '../inside/stone.js'

const linear=(x,r)=>{
  for(let i=1;i<r.length;i++){
    const [b,z]=r[i]
    if(x<=b){
      const [a,d]=r[i-1]
      return d+(z-d)*(x-a)/(b-a)
    }
  }
  return r.at(-1)[1]
}
const rear=[[0,-.32],[1.562,-.2],[1.851,.167],[2.054,.369],[2.671,.475],[3.3,.546],[4.632,.597],[5.395,.416],[5.83,.231],[6.431,.16],[7.604,.976],[8.512,.738],[9.54,.51],[9.696,.281],[11.73,.305],[12.12,.711],[13.52,.823],[14.749,1.179],[15.516,.616]]
const depth=x=>linear(Math.abs(x),rear)
const eave=x=>20.716+1.166*Math.max(0,1-(x/1.747)**2)**.697
const gray=0xb6ac9c,bright=0xc5b8a6
export function upperFront({k,relief,topDepth}){
  // One calibrated elevation for the actual swept wall. The pier returns
  // are orthogonal to the local tangent. No planes rotate with the viewer.
  function mapped(a,b,y0,y1,front,n=1,m=1,gain=1){
    k.grid('upper',n,m,(u,v)=>{
      const x=a+u*(b-a)
      const h=typeof y0==='number'?y0:y0(x),t=typeof y1==='number'?y1:y1(x)
      const y=h+(t-h)*v
      return [x,y,typeof front==='number'?front:front(x,y),.5+x/32,(y-11)/26,gain]
    })
  }
  function rim(a,b,n,curve,r,tint=gray,sides=6){
    k.rib('rock',line(n,t=>curve(a+t*(b-a))),r,tint,sides)
  }
  function rail(a,b,count,base,span,offset,h,r){
    const tint=0xb6a896
    for(let i=0;i<count;i++){
      const x=a+(i+.5)*(b-a)/count,z=span(x)+offset
      const profile=[[0,.94],[.14,.94],[.177,.67],[.284,.363],[.44,.536],[.57,.883],[.675,1],[.748,.87],[.831,.529],[.886,.516],[.905,.922],[1,.922]]
      k.lathe('rock',x,z,profile.map(([dy,w])=>[base+h*dy,w*r]),9,tint)
    }
    for(const [y,t,w] of [[base-.065,.146,.191],[base+h-.044,.115,.172],[base+h+.064,.067,.198]]){
      const path=line(count*2,v=>{const x=a+(b-a)*v;return [x,span(x)+offset]})
      for(let j=1;j<path.length;j++){
        const [x0,d0]=path[j-1],[x1,d1]=path[j]
        const pos=(x,d,Y,s)=>[x,Y,d+s*w]
        for(const sign of [-1,1])k.quad('rock',pos(x0,d0,y,sign),pos(x1,d1,y,sign),pos(x1,d1,y+t,sign),pos(x0,d0,y+t,sign),gray)
        k.quad('rock',pos(x0,d0,y+t,-1),pos(x1,d1,y+t,-1),pos(x1,d1,y+t,1),pos(x0,d0,y+t,1),bright)
      }
    }
  }
  // The central opening and two lights begin behind the balcony parapet.
  mapped(-15.403,15.403,11.078,eave,depth,200,18,1.136)
  const front=x=>.229+depth(x)
  for(const s of [-1,1]){
    for(const [u,w,y] of [[2.057,.474,19.45],[4.35,.645,19.61],[5.676,.652,19.488],[7.566,.948,19.55],[14.146,1.056,19.57]]){
      const x=u*s,q=depth(x)+.097
      k.box('rock',x,11.266,q-.365,w,y-10.986,.71,0xb6ac9e)
      mapped(x-w/2,x+w/2,11.227,y+.344,q,.0+2,2,1.16)
      k.box('rock',x,y-.216,q-.119,w+.244,.778,.469,0xb0a595)
      mapped(x-w*.636,x+w*.636,y-.214,y+.553,q+.134,2,1,1.193)
      for(const [h,r] of [[11.796,.061],[12.537,.062],[y-.267,.042],[y+.497,.086]]){
        k.box('rock',x,h,q+.064,w+.154,r,.162,0xb6a695)
      }
    }
    const c=10.75*s
    for(const sign of [-1,1]){
      const x=c+sign*1.333
      k.box('rock',x,12.441,.461,.439,4.727,.47,0xb7ad9b)
      mapped(x-.224,x+.224,12.428,17.184,.711,2,1,1.094)
    }
    for(const [r,y,h,d,tint] of [[1.067,16.52,.594,.629,0xbeb2a2],[1.663,17.972,.909,.953,gray],[1.625,18.152,.98,.973,bright]]){
      rim(-1,1,33,t=>[c+t*r,y+Math.max(0,1-t*t)**.832*h,d],.078,tint)
    }
    k.grid('rock',2,2,(u,v)=>[15.39*s,10.349+10.6*v,-2.34+u*3.094],0xb7ad9d)
    // Survey returns, terminating in two diagonal piers against the roofs.
    for(const level of [19.986,20.13,20.369,20.62]){
      rim(s*1.829,s*15.39,74,x=>[x,level,front(x)],.056,bright,5)
    }
    for(const sign of [-1,1]){
      const x=(6.27+sign*.209)*s
      for(let j=0;j<3;j++)k.box('iron',x,16.312+1.142*j,.348,.036,.655,.044)
    }
  }
  rim(-1,1,52,a=>[1.739*Math.sin(a*Math.PI/2),19.702+1.985*Math.cos(a*Math.PI/2),.042],.106,gray)
  // The plinths, articulated gable, rail openings and roof are built in
  // crest.js and registered along with the measured top of the church.
  // Retain four distinct reliefs from the previous W53 atlas.
  for(const side of [-1,1]){
    for(const [a,name,h] of [[7.456,side<0?'keys':'halo',2.676],[13.978,side<0?'volume':'southCorner',2.837]]){
      const x=side*a,d=a<9?1.246:1.286
      relief(name,x,24.844,d,h,.374,1.053)
      // The pale cross on the southern inner figure is already in
      // the close-up. V38 shows only the one staff at this position.
    }
    rail(2.276*side,4.147*side,6,11.273,topDepth,-.217,.883,.117)
    rail(4.914*side,5.515*side,2,11.273,topDepth,-.217,.91,.134)
    rail(6.296*side,7.453*side,3,11.273,topDepth,-.217,.925,.136)
    for(const x of [2.085*side,7.367*side])k.box('rock',x,11.178,topDepth(x)-.222,.365,1.103,.394,gray)
  }
  // The middle of the curved W57 gallery has another spindle. There
  // are solid end piers but no solid centre pier at the main window.
  rail(-1.907,1.907,7,11.273,topDepth,-.217,.883,.132)
}
