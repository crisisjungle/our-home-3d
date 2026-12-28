import {line,tau} from '../stone.js'
import {px,py,screen,front,point,mix,gold,shadow,pale,ivory,salt,grey,bronze} from './yard.js'

function open(f,x,y,r,h,cross=false){
  const {k,rod,beam}=f
  const h1=cross?h*.84:h
  // Four petals measured in rectified plate F. The central return
  // is thin, so it reads as a perforation even from the left aisle.
  const quadrant=[[0,42],[4,39],[8,34],[10,28],[9,22],[7,18],[13,19],[18,18],
    [24,16],[28,13],[30,9],[31,4],[31,0]]
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const rx=(cross?31.1:30.3)/31,ry=(cross?39.4:41.4)/42
      const arc=quadrant.map(([u,v])=>[x+s*u*rx,y+t*v*ry])
      const outer=arc.map(([a,b],i)=>{
        if(i<=5)return [x+s*r*i/5,y+t*h1]
        return [x+s*r,y+t*h1*(12-i)/7]
      })
      k.grid(front,5,12,(u,v)=>{
        const i=Math.round(v*12)
        const a=mix(arc[i][0],outer[i][0],u),b=mix(arc[i][1],outer[i][1],u)
        return point(a,b,.481+.017*Math.sin(u*Math.PI),1.458)
      })
      k.grid('stone',1,12,(u,v)=>{
        const [a,b]=arc[Math.round(v*12)]
        return screen(a,b,mix(.424,.482,u))
      },ivory)
      rod(arc,.483,.005,0xd1a45d)
    }
    beam(x+s*r-1.5,x+s*r+1.5,y-h1,y+h1,.237,.482,gold,'gold')
    const h2=y+s*h1
    beam(x-r,x+r,h2-1.8,h2+1.8,.239,.48,pale)
  }
  if(cross){
    beam(x-1.43,x+1.43,y-36,y+36,.46,.486,0xd7b46e,'gold')
    beam(x-16.1,x+16.1,y-9.8,y-6.9,.46,.486,0xd7b46e,'gold')
  }
}
function head(f,x){
  const {k,rod,plaque}=f
  const base=404
  plaque(x-86,x+86,base,433,.491,4,2,1.269)
  for(const s of [-1,1]){
    // Three rounded lobes separated by two short cusps. The outer
    // edge and both returns of the marble arch stay fully connected.
    const inside=[[0,404],[11,404],[12,397],[15,389],[19,384],[15,380],[13,373],
      [16,366],[21,363],[27,362],[34,365],[31,358],[32,351],[37,344],[42,340],
      [47,344],[52,351],[53,358],[50,365],[57,362],[63,363],[68,366],
      [71,373],[69,380],[65,384],[69,389],[72,397],[73,404],[85,404]]
    const outside=[[0,288],[9,297],[19,304],[34,311],[48,318],[58,325],[68,335],
      [76,349],[81,364],[85,384],[87,404]]
    const outer=t=>{
      const u=t*(outside.length-1),j=Math.min(outside.length-2,Math.floor(u))
      return outside[j].map((z,i)=>mix(z,outside[j+1][i],u-j))
    }
    const p=([a,b])=>[x+s*a,b]
    const rib=outside.map(p),trim=inside.map(p)
    k.grid(front,28,5,(u,v)=>{
      const a=trim[Math.round(28*u)],b=p(outer(u))
      return point(mix(a[0],b[0],v),mix(a[1],b[1],v),.475+.013*Math.sin(v*Math.PI),1.364)
    })
    k.grid('stone',28,1,(u,v)=>{
      const [a,b]=trim[Math.round(28*u)]
      return screen(a,b,mix(.409,.475,v))
    },ivory)
    rod(rib,.457,.014,pale,'stone')
    rod(rib,.478,.006,0xd2ac68)
    rod(trim.slice(1,-1),.476,.0057,0xc9a263)
  }
  rod(line(17,t=>[x+18*Math.cos(tau*t),328+18*Math.sin(tau*t)]),.486,.0047,gold)
}
function tips(f){
  const {k,rod,cap,beam,figure}=f
  for(const [x,d,l,h] of [[44,.537,233,462],[298,.631,54,446],[318,.637,79,428],
    [638,.606,81,428],[667,.619,77,442],[923,.586,241,467]]){
    const [X,,Z]=screen(x,h,d),a=py(h),b=py(l),e=py(l+45)
    k.lathe('gold',X,Z,[[a,.027],[a+.05,.035],[e-.056,.026],[e,.023],
      [e+.031,.025],[b-.064,.014],[b-.022,.018],[b,.001]],7,bronze)
    rod([[x-5,h],[x-5,l+58]],d+.029,.004,0xd0a858)
    rod([[x+5,h],[x+5,l+58]],d+.029,.004,0xd0a858)
  }
  for(const x of [168,791]){
    const [X,,Z]=screen(x,278,.425)
    k.lathe('stone',X,Z,[[py(296),.031],[py(272),.042],[py(264),.053],[py(257),.054]],11,pale)
    rod([[x,264,.434],[x,388,-.348]],.31,.009,shadow,'iron')
  }
  figure([[113,157,173,.4],[123,153,176,1],[136,156,174,.82],[149,146,182,.956],
    [172,143,185,1],[196,150,186,.949],[228,151,187,.883],[252,150,186,1],[261,150,185,.83]],.408,.06,pale,1.312,8)
  figure([[112,784,798,.431],[126,781,801,.932],[138,781,802,.812],[146,774,808,.943],
    [167,768,811,1],[193,771,812,.976],[218,773,808,.921],[247,772,807,1],[258,772,801,.799]],.411,.063,pale,1.214,8)
  // Disc and supporting spurs are visible against the sloping sill.
  const centre=481,y=112
  beam(471,492,153,211,.309,.424,bronze,'gold')
  for(const s of [-1,1]){
    rod([[centre+s*49,119,.406],[centre+s*134,236,.436]],.411,.009,0x392d1c,'iron')
    rod([[centre+s*31,144,.415],[centre+s*196,288,.181]],.401,.007,0x403425,'iron')
  }
  for(const [r,d,m,c] of [[56,.439,.009,gold],[48,.444,.006,bronze],[43,.44,.006,gold]]){
    rod(line(34,t=>[centre+Math.sin(tau*t)*r,y+Math.cos(tau*t)*r]),d,m,c)
  }
  k.grid(front,20,20,(u,v)=>{
    const a=2*u-1,b=1-2*v,X=a*Math.sqrt(1-b*b*.5),Y=b*Math.sqrt(1-a*a*.5)
    return point(centre+52*X,y+52*Y,.429+.023*(1-X*X-Y*Y),1.19)
  })
  for(const x of [340,408,483,557,628]){
    const y=x===483?169:x===340||x===628?194:185
    cap(x,y,.019,.069,.473,ivory,'stone')
    beam(x-5,x+5,y+19,249,.375,.483,pale)
    const b=y+19
    for(const s of [-1,1]){
      rod([[x,b],[x+s*5,b-8],[x+s*7,b-13],[x+s*3,b-14]],.484,.0055,ivory,'stone')
    }
  }
  const end=[340,408,483,557,628]
  for(let i=1;i<end.length;i++){
    const a=end[i-1],b=end[i],top=t=>214+32*Math.sqrt(Math.max(0,1-(t*2-1)**2))
    k.grid(front,14,2,(u,v)=>point(mix(a,b,u),mix(top(u),262,v),.471,1.387))
    k.grid('stone',14,1,(u,v)=>screen(mix(a,b,u),top(u),mix(.409,.472,v)),pale)
    rod(line(14,t=>[mix(a,b,t),top(t)]),.485,.008,gold)
  }
}
function statuettes(f){
  const {figure,rod,k}=f
  // Six statuettes in each of four tiers flank the alcoves. Positions
  // follow E and F; each crop is unique, including the four ends.
  const bands=[
    [[54,86,320,456],[246,303,272,434],[321,360,302,437],[617,664,288,439],[688,724,313,435],[896,931,311,448]],
    [[58,89,500,638],[249,299,488,642],[333,366,488,635],[624,665,497,644],[705,736,485,640],[897,930,528,642]],
    [[68,102,710,854],[260,302,699,849],[328,366,691,852],[621,674,690,853],[701,731,711,858],[883,939,702,850]],
    [[67,102,915,1066],[250,301,904,1066],[333,371,907,1067],[632,678,915,1061],[700,733,915,1064],[890,934,915,1068]]
  ]
  for(const band of bands)for(const [x,X,y,Y] of band){
    const w=X-x,h=Y-y
    const rows=[[0,.313,.659,.512],[.048,.237,.759,.897],[.11,.226,.778,1],
      [.157,.23,.703,.818],[.207,.125,.865,.949],[.341,.029,.981,1],
      [.472,.015,.963,.981],[.59,.117,.915,1],[.8,.085,.923,.931],
      [.94,.057,.889,.874],[.985,.157,.804,.866],[1,.134,.87,.685]]
    const d=x<145||x>850?.449:.511
    figure(rows.map(([t,a,b,z])=>[y+t*h,x+a*w,x+b*w,z]),d,.046,ivory,1.489,7)
    const X0=px((x+X)*.5)
    k.lathe('gold',83.2+X0,-38.4+d,[[py(Y+33),.035],[py(Y+19),.061],[py(Y+14),.058],
      [py(Y+9),.077],[py(Y+6),.075],[py(Y),.065]],7,bronze)
  }
  for(const x of [46,318,689,949]){
    const [X,,Z]=screen(x,461,.589)
    k.lathe('gold',X,Z,[[py(1114),.051],[py(1083),.033],[py(476),.031],[py(449),.042],[py(443),.036]],10,0x896839)
    rod([[x,1109],[x,474]],.621,.005,0xd7b366)
  }
}
export function canopy(f){
  const {beam,plaque}=f
  for(const [x,l,r] of [[170,91,261],[792,709,889]]){
    head(f,x)
    open(f,x,520,43,84)
    for(const [a,b] of [[l,x-43],[x+43,r]]){
      beam(a,b,431,610,.11,.448,shadow,'dusk')
      plaque(a,b,431,610,.488,3,2,1.33)
    }
    beam(l,r,402,435,.199,.482,pale)
    beam(l,r,603,612,.11,.401,grey)
  }
  for(const x of [397,558])open(f,x,378,47,99,true)
  for(const [a,b] of [[327,352],[444,511],[605,635]]){
    beam(a,b,290,464,.123,.454,pale)
    plaque(a,b,290,464,.486,4,4,1.244)
  }
  beam(325,637,254,290,.123,.492,ivory)
  plaque(325,637,254,290,.5,4,3,1.162)
  beam(326,636,455,465,.125,.477,salt)
  for(const [a,b] of [[37,88],[257,330],[631,717],[888,948]]){
    beam(a,b,436,1118,.071,.318,0x573c28,'dusk')
    beam(a+9,b-9,324,441,.081,.31,shadow,'dusk')
  }
  tips(f)
  statuettes(f)
}
