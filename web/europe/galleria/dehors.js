// Three umbrellas, textile seats and recessed storefront as seen in
// STRAF's façade and oblique photographs. The weave is geometric.
import {IRON,LAMP,BRIGHT,tone} from './stone.js'
import {picture,DISPLAY} from './street-stone.js'
function word(f,c,y,z,w){
  const alphabet={
    S:[1,.1,.85,0,.18,0,0,.16,.07,.41,.88,.59,1,.811,.821,1,.121,1,0,.891],
    T:[0,0,1,0,-1,.5,0,.5,1],R:[0,1,0,0,.779,0,1,.139,1,.364,.773,.508,0,.508,-1,.509,.51,1,1],
    A:[0,1,.471,0,.535,0,1,1,-1,.19,.641,.82,.641],
    F:[0,1,0,0,1,0,-1,0,.482,.805,.482],B:[0,0,0,1,.746,1,1,.86,1,.651,.778,.497,0,.497,-1,
      0,0,.752,0,.953,.116,.953,.357,.77,.497]
  }
  const text='STRAF BAR',s=w/11.23
  for(let j=0;j<text.length;j++){
    let last=null
    const a=alphabet[text[j]]
    if(!a)continue
    for(let i=0;i<a.length;){
      if(a[i]<0){last=null;i++;continue}
      const p=[c+(1.277*(j-4)-.5+a[i++])*s,y+s*(.714-1.428*a[i++])]
      if(last){
        const dx=p[0]-last[0],dy=p[1]-last[1],u=.078*s/Math.hypot(dx,dy)
        const edge=(q,t)=>[q[0]+t*dy*u,q[1]-t*dx*u,z]
        f.q([edge(last,-1),edge(last,1),edge(p,1),edge(p,-1)],null,0xfdf9ef,BRIGHT)
      }
      last=p
    }
  }
}
function stalks(f,x,z,j){
  f.block(x-.169,x+.169,.07,.657,z-.192,z+.192,0x918f85,true)
  for(let i=0;i<(f.detail?29:9);i++){
    const a=i*2.387+j,h=.864+.473*Math.sin(4.141*(i+1))**2
    const r=.105+.173*(1.33-h)
    const side=t=>[x+.096*Math.cos(a)+.025*t*Math.sin(a),.645,z+.097*Math.sin(a)-.025*t*Math.cos(a)]
    f.q([side(-1),side(1),[x+r*Math.cos(a),h,z+r*Math.sin(a)]],null,i%3?0x7d773c:0x918350)
  }
}
function cushion(f,x,z,j,side){
  const l=x-.329,r=x+.329
  f.block(l,r,.11,.342,z-.308,z+.308,0x8f8a76,true)
  f.block(l+.006,r-.006,.342,.474,z-.299,z+.297,0x36434a,true)
  const at=(u,v)=>[x+u*.639,.478,z+v*.592]
  const fringe=side===1?0x987c33:0x506458
  for(let k=0;k<4;k++){
    const p=[at(-.5,-.5),at(.5,-.5),at(.5,.5),at(-.5,.5)]
    const c=[0x23373b,fringe,0x263334,0x637262][(j+k)%4]
    f.q([p[k],p[(k+1)%4],at(.008,.058)],null,c)
  }
  if(!f.detail)return
  const z0=z+.3
  for(const s of [-1,1]){
    f.q([[x,.343,z0],[x+.313*s,.342,z0],[x+.313*s,.464,z0]],null,s>0?fringe:0x6b7152)
    f.block(x+s*.298-.014,x+s*.298+.014,.049,.111,z-.284,z+.272,IRON)
  }
}
export function dehors(f){
  const w=f.w,z=2.976,cloth=0x36343b,steel=0x7e694b
  const covers=[[.005,w*.305],[w*.305,w*.696],[w*.696,w-.012]]
  for(const [j,[a,b]]of covers.entries()){
    const x=(a+b)/2,l=a+.031,r=b-.031,c=[x,3.021,z]
    for(const end of [z-1.46,z+1.46]){
      const n=f.detail?16:4
      for(let k=0;k<n;k++){
        const top=i=>[l+(r-l)*i/n,2.571-.055*Math.sin(Math.PI*i/n),end]
        const low=i=>[top(i)[0],top(i)[1]-.254-.015*Math.sin(1.339*i),end]
        f.q([top(k),top(k+1),c],null,tone(cloth,.91+.11*Math.cos(k*3.12)))
        f.q([low(k),low(k+1),top(k+1),top(k)],null,tone(cloth,1.272+.111*Math.sin(k*3.571)))
      }
    }
    if(f.detail&&j!==2)word(f,x,2.374,z+1.465,1.563)
    for(const t of [l,r]){
      f.q([[t,2.571,z-1.46],[t,2.571,z+1.46],c],null,0x504e5a)
      f.block(t-.016,t+.016,2.339,2.571,z-1.46,z+1.46,cloth,true)
    }
    f.block(x-.121,x+.121,.043,1.871,z-.124,z+.12,steel,true)
    f.block(x-.031,x+.031,1.83,2.991,z-.031,z+.031,IRON,true)
    if(f.detail)for(const d of [-1,1]){
      f.block(x+d*.08-.012,x+d*.08+.012,.246,1.808,z+.119,z+.122,0xfff2d3,true,null,LAMP)
    }
    for(const s of [-1,1]){
      const u=x+s*.885
      cushion(f,u-.338,z+.744,j,s)
      cushion(f,u+.338,z+.744,j+1,s)
      if(j!==1){
        f.block(u-.627,u+.627,.475,.772,z+.478,z+.656,s===1?0x53674d:0x20383d,true)
        for(let i=0;i<3;i++){
          const t=u+(i-1)*.397
          f.q([[t-.195,.475,z+.66],[t+.191,.475,z+.66],[t+.179,.764,z+.66]],null,0x75622a)
        }
        stalks(f,u+s*.38,z+.236,j)
      }else cushion(f,u,z-.104,j+1,s)
      const v=u+s*.22
      f.block(v-.021,v+.021,.047,.491,z-.885,z-.824,IRON,true)
      f.block(v-.313,v+.313,.453,.496,z-1.111,z-.593,0x423534,true)
    }
  }
}

// Five bays seen from the architrave across the street. The inner pair
// have low blue upholstered benches, the end pair have bronze doors.
export function barFront(f,l,r,j){
  const c=(l+r)*.5
  if(j===0||j===4){
    for(let i=-1;i<=1;i++){
      const a=c+(i-.5)*(r-l)/3
      f.block(a+.006,a+(r-l)/3-.006,.086,3.169,.039,.105,i===1?0x785441:0x6c4a33)
    }
    if(f.detail)f.block(c+.31,c+.344,.736,1.585,.104,.204,0xb8a379,true)
    return
  }
  picture(f,j===2?'glassDoor':'vision',l,r,.186,3.141,.11,0xb9b6a5,[.08,.091,.947,.681],DISPLAY)
  for(const x of [l,r,c])f.block(x-.019,x+.019,.126,3.119,.112,.146,0x282725)
  if(j===2){
    for(const x of [c-.107,c+.107])f.block(x-.014,x+.014,.707,1.34,.137,.221,0x858277)
    f.block(l,r,1.354,1.462,.143,.153,0x753831)
    f.pillar(c,.27,[[2.514,.073],[2.533,.379],[2.602,.449],[2.663,.385],[2.711,.171]],0xcfab30,12)
    for(let k=0;k<12;k++){
      const p=i=>[c+.369*Math.sin(i*Math.PI/6),2.529,.27+.369*Math.cos(i*Math.PI/6)]
      f.q([[c,2.509,.27],p(k),p(k+1)],null,0xffef9c,LAMP)
    }
  }else{
    f.block(l+.028,r-.028,.032,.331,.126,.683,0x564638,true)
    for(let k=0;k<3;k++){
      const a=l+.042+k*(r-l-.071)/3,b=a+(r-l-.071)/3-.016
      f.block(a,b,.311,.454,.131,.702,0x287399,true)
      f.block(a,b,.452,.835,.142,.318,0x2686aa,true)
    }
    f.block(l,r,1.164,1.197,.11,.147,0xa5a19a)
    for(const x of [l+.179,r-.179])f.block(x-.014,x+.014,1.229,2.422,.119,.146,0x8c7459)
  }
}
