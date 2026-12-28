import {TAU,mix} from '../vitus/mesh.js'
import {axis,arm,chapel,crossing,nave} from './hallPlan.js'
import {curve,sheet,skin,image,profile,bead} from './hallParts.js'

function outline(b,key,f,rows,w,y,h,d,tint){
  b.grid('panels',12,rows.length-1,(s,t,i,j)=>{
    const [v,r]=rows[j]
    const u=(2*s-1)*r
    return f(w*u,y+h*(1-v),d+.034*Math.sin(s*6.283)**2)
  },(s,t,p,i,j)=>sheet(key,.5+(s-.5)*rows[j][1],rows[j][0]),tint)
}

function sideAltar(b,t){
  const a=arm(0,t)
  const f=(u,y,d=0)=>a(chapel+u,y,d)
  const left=t<0
  // I17 on the left. The matching carved surround on the opposite
  // side is partly hidden by the pier in I38. The paintings differ.
  const width=2.316,low=2.475,top=10.576
  const rows=[[.028,.147],[.065,.238],[.112,.339],[.132,.266],[.182,.633],
    [.231,.792],[.299,.745],[.389,.837],[.444,.877],[.529,.922],[.611,.856],
    [.736,.811],[.812,.767],[.881,.823],[.942,.981],[1,.688]]
  outline(b,'carvedSide',f,rows,width,low,top-low,.543,[1.017,0,.13])
  const xOffset=.034
  const x0=xOffset-1.245,x1=xOffset+1.245,bot=4.129,head=8.08
  b.prism('bruno',f,x0-.145,x1+.145,bot-.126,head+.146,.071,.577)
  image(b,left?'altarL':'altarR',f,x0,x1,bot,head,.617,[1.073,0,.356])
  for(let j=0;j<3;j++){
    const r=j*.046,w=1.243+r
    const at=(u,h)=>f(u+xOffset,h,.633+.018*j)
    b.rail(j===2?'bruno':'gold',[at(-w,bot-r),at(w,bot-r),at(w,head+r),
      at(-w,head+r),at(-w,bot-r)],.021+.012*j,7,1.022)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++){
      const curveY=bot-.294+i*.816
      b.rail('gold',curve(19,k=>f(sign*(1.465+.093*Math.sin(k*TAU)),curveY+.82*k,.648+.053*Math.cos(k*TAU))),
        t=>.013+.012*Math.abs(Math.sin(t*TAU)),6,.957)
    }
    b.rail('gold',curve(26,k=>{
      const t=k*TAU*1.62,r=.243*(1-k)
      return f(sign*(1.444+Math.cos(t)*r),8.427+Math.sin(t)*r,.677)
    }),.029,6,.95)
  }
  b.prism('bruno',f,-1.558,1.558,.08,2.82,.016,.669)
  image(b,'sideBase',f,-1.674,1.674,.163,3.478,.713,[1.107,0,.308])
  profile(b,'wood',f,-1.418,1.418,[[.017,1.18],[.126,1.204],[.182,1.158],[.229,1.13],
    [.923,1.137],[.996,1.223],[1.062,1.241],[1.117,1.236]],.65,.841)
  image(b,'sideBase',f,-1.355,1.355,.166,.999,1.166,.797)
  b.prism('bronze',f,-1.49,1.49,1.069,1.133,.691,1.293)
  for(const x of [-1.884,1.884]){
    const [u,,v]=f(x,0,1.007)
    b.lathe('black',u,0,v,[[0,.123],[.156,.17],[.172,.102],[.311,.082],[.34,.055],
      [.962,.043],[1.018,.096],[1.076,.123],[1.096,.168],[1.137,.168]],9,.927)
    b.post('wax',u,v,.033,1.126,1.356,8)
    bead(b,'flame',[u,1.403,v],.029,1,1.369)
  }
}

function positive(b){
  const f=(u,y,d)=>[crossing-u+.143,y,7.936-d]
  b.prism('black',f,-.651,.651,.005,.145,-.362,.236,.883)
  b.prism('wood',f,-.51,.51,.114,1.631,-.373,.163,.926)
  b.prism('bronze',f,-.564,.564,1.604,1.667,-.416,.194,.967)
  image(b,'positive',f,-.677,.677,.139,1.642,.231,1.04)
  for(const u of [-.226,0,.226]){
    for(let i=0;i<5;i++){
      const [x,,z]=f(u+(i-2)*.024,0,.241)
      b.post('silver',x,z,.011,1.105,(u?1.383:1.477)-.015*Math.abs(i-2),7,.827)
    }
  }
}

// The 1702 instrument sits on the right of the presbytery (I15,
// I39 and I43). Measurements below use the 600-wide I39 print, so
// that the projecting towers and their mouths stay in registration.
function organ(b,f){
  const pos=(x,y,d=0)=>f((x-308)*.00864,5.024+(398-y)*.00991,d)
  const keyUV=(name,x,y)=>{
    const [a,c,w,h]=name==='pipes'?[117,96,382,265]:name==='organTop'?[218,8,177,157]:
      name==='organTrim'?[89,148,90,194]:[115,320,355,75]
    return sheet(name,(x-a)/w,(y-c)/h)
  }
  const field=(key,rows,depth,gain,flip=false)=>{
    const p=(u,i)=>{
      const [v,a,z]=rows[i]
      return [mix(a,z,u),v]
    }
    b.grid('panels',34,rows.length-1,(s,t,i,j)=>{
      const [x,y]=p(s,j)
      return pos(flip?616-x:x,y,depth(x,y))
    },(s,t,q,i,j)=>keyUV(key,...p(s,j)),[gain,0,.179])
  }
  const relief=x=>Math.max(0,1-((x-308)/57)**2,1-((x-193)/38)**2,1-((x-423)/35)**2)
  const lid=x=>1.121+.214*relief(x)
  const back=x=>.899+.045*relief(x)
  b.prism('bruno',f,-1.432,1.432,5.048,7.591,.059,.892,.819)
  b.prism('brown',f,-.576,.576,6.873,8.454,.049,.879,.897)
  field('pipes',[[96,237,477],[112,183,476],[139,131,484],[155,151,482],
    [174,145,483],[212,149,486],[254,142,478],[295,147,479],[323,140,479],[357,126,475]],back,1.09)
  for(const flip of [false,true]){
    field('organTrim',[[151,164,176],[176,138,178],[198,124,174],[224,99,171],[252,92,169],
      [276,104,176],[302,118,166],[331,120,168],[341,121,134]],x=>1.196+.117*Math.cos((x-122)*.044),1.024,flip)
  }
  // Each metallic pipe has a lip, a shadowed mouth and a slight
  // setback at the outside edges of the projecting ranks.
  for(const [a,c,n,head,drop,foot]of [[266,352,7,91,67,324],[168,208,5,177,24,331],
    [405,450,5,161,37,323],[217,260,8,183,15,334],[356,397,8,171,21,327]]){
    const pitch=(c-a)/n
    for(let j=0;j<n;j++){
      const u=a+pitch*(j+.5),q=Math.abs((j+.5)*2/n-1)
      const r=pitch*.00386
      const y=head+drop*q
      const [x,base,z]=pos(u,foot,.987+.199*relief(u))
      const top=pos(u,y)[1]
      b.post('silver',x,z,r,base,top,12,.856)
      b.post('steel',x,z,r+.001,base+.197,base+.251,12,.729)
      b.post('silver',x,z,r+.002,base+.181,base+.196,12,.803)
    }
  }
  // Carved tracery drops in front of the cylindrical pipes. The
  // two flat diagonal bands belong to the intermediate fields.
  for(const [a,z,h,y]of[[156,170,158,322],[207,221,156,334],[250,270,104,335],
    [348,364,103,332],[394,413,141,332],[445,463,141,325]]){
    field('pipes',[[h,a,z],[h+35,a-3,z+4],[y-25,a+2,z-1],[y,a,z]],x=>lid(x)+.041,1.029)
  }
  for(const [a,z]of[[217,255],[360,400]]){
    const u=a===217?1:-1
    const band=(s,t)=>[mix(a,z,s),218+45*(s-.5)*u+23*t]
    b.grid('panels',8,2,(s,t)=>pos(...band(s,t),1.197),(s,t)=>keyUV('pipes',...band(s,t)),1.058)
  }
  field('organTop',[[12,277,327],[18,264,373],[28,239,384],[35,218,387],[51,226,385],
    [72,242,377],[92,252,364],[112,254,361],[132,258,354]],x=>lid(x)+.014,1.059)
  field('organBase',[[320,153,459],[329,133,465],[346,118,468],[363,138,463],
    [378,148,460],[392,161,460]],lid,1.055)
  for(const [a,z,top]of [[143,224,133],[366,484,101],[227,384,36]]){
    const cap=(u,h)=>pos(mix(a,z,u),top-13*Math.sin(Math.PI*u)+h,lid(mix(a,z,u))+.013)
    for(const [v,w,k]of[[0,.031,'bruno'],[6,.014,'gilt'],[9,.028,'brown']]){
      b.rail(k,curve(25,s=>cap(s,v)),w,6,.829)
    }
  }
  // Narrow backing in the sound box, standing on the balcony.
  b.prism('wood',f,-1.318,1.318,4.162,5.17,.091,1.016,.69)
  b.prism('bruno',f,-1.396,1.396,5.019,5.119,.071,1.122,.817)
}

function gallery(b,side){
  const center=25.448
  const offset=1.017
  const wall=(u,h,d=0)=>[center-side*u,h,axis+side*(5.536-d)]
  const f=(u,h,d=0)=>wall(u,h+offset,d)
  const front=s=>1.01+.928*Math.sin(Math.PI*s)
  const at=(s,y,d=0)=>f((2*s-1)*2.246,y,front(s)+d)
  const band=(a,lo,hi,r,key,shade)=>b.grid(key,40,1,(s,t)=>at(s,mix(lo,hi,t),a+r*t),null,shade)
  b.grid('panels',40,8,(s,t)=>f((2*s-1)*2.246,3.669,mix(.017,front(s),t)),skin('soffit'),.973)
  b.grid('brown',40,7,(s,t)=>f((2*s-1)*2.246,4.131,mix(.02,front(s),t)),null,.804)
  b.grid('panels',40,4,(s,t)=>at(s,3.711+t*.367,.009+.053*Math.sin(t*Math.PI)),
    skin('gallery'),1.029)
  for(const [y,z,r,k,mat]of[[3.644,3.718,-.009,.046,'gold'],[3.691,3.731,.024,.057,'bronze'],
    [4.003,4.074,.013,.007,'bruno'],[4.061,4.134,.016,.034,'trim'],
    [4.961,5.017,.011,.041,'brown'],[5.012,5.093,.04,.01,'bruno']]){
    band(r,y,z,k,mat,.99)
    for(const h of [y,z])b.grid(mat,40,1,(s,t)=>at(s,h,mix(-.237,r+k,t)),null,.941)
  }
  for(let i=0;i<=16;i++){
    const [x,,z]=at(i/16,0,-.098)
    b.lathe('bruno',x,4.13+offset,z,[[0,.084],[.127,.089],[.149,.068],[.211,.049],[.296,.084],
      [.482,.113],[.578,.059],[.682,.042],[.733,.082],[.841,.084]],9,.936)
  }
  for(let i=0;i<12;i++){
    const atS=(s,y,r)=>at((i+s)/12,y,r)
    b.rail('bronze',curve(11,s=>atS(s,3.917-.116*Math.sin(Math.PI*s),.064)),.023,6,.86)
    bead(b,'gold',atS(0,3.919,.078),.039,.862,1.81)
  }
  for(const x of [-2.229,2.229]){
    b.prism('bruno',f,x-.046,x+.046,3.674,4.144,.003,1.036,.91)
    b.prism('bruno',f,x-.064,x+.064,4.119,5.074,.879,1.043,.865)
    b.prism('bruno',f,x-.078,x+.078,4.019,4.14,.017,1.078,.904)
  }
  if(side>0)organ(b,f)
  if(side>0){
    b.prism('brown',wall,-1.189,-.455,2.062,3.022,.011,.101)
    image(b,'sidePortrait',wall,-1.154,-.498,2.094,2.978,.115,.882)
    const fore=(u,y,d)=>[21.907-u,y,axis+nave-d]
    b.prism('bruno',fore,-.054,.054,1.96,4.199,.015,.101,.965)
    b.prism('bruno',fore,-.428,.428,3.562,3.664,.025,.103,.948)
    const outline=[[0,.108],[.045,.984],[.079,1.],[.139,.471],[.209,.28],
      [.336,.207],[.48,.256],[.581,.273],[.663,.187],[.814,.127],[.957,.114],[1.,.087]]
    b.grid('panels',12,outline.length-1,(s,t,i,j)=>{
      const [v,w]=outline[j]
      return fore((s-.5)*.849*w,3.621-v*1.386,.141+.048*Math.sin(Math.PI*s))
    },(s,t,p,i,j)=>sheet('sideCross',.5+(s-.5)*outline[j][1],outline[j][0]),1.094)
  }
}
export function chapels(b){
  for(const side of [-1,1]){
    sideAltar(b,side)
    gallery(b,side)
  }
  positive(b)
}
