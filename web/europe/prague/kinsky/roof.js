import * as T from 'three'
import {courtRoof,oldCourtBlock} from './court.js'
import {fixtures} from './fixtures.js'
import {mansard,apron} from './mansard.js'
import {mix,TAU,lerp} from '../vitus/mesh.js'
import {along,unproject,west,north,south,portals,tone,unit,uv,patch,interp,displacement} from './mapping.js'

const dark=tone(.509,0,.105)

export function replaceBlocks(entry,owner){
  if(!entry)return 0
  const {indices,position:p,owners}=entry
  let total=0
  const keep=owners.map((id,i)=>{
    if(id!==owner)return 1
    const [a,c,e]=[0,1,2].map(j=>indices[3*i+j]*3)
    const avg=j=>(p[a+j]+p[c+j]+p[e+j])/3
    const [u,d]=unproject(avg(0),avg(2))
    const y=avg(1)
    // Replace the west oculi, vent, solid figures and four old stacks
    // plus the oblong proxies on the four registered east plates.
    if(oldCourtBlock(avg(0),y,avg(2))||(d> -2.64&&d<0&&y>23.05&&y<27.55&&
        ((u>2.38&&u<6.78)||(u>34.02&&u<38.14)||(u>21.04&&u<22.46)))||
       (d> -7.35&&d< -4.7&&u>10.35&&u<12.81&&y>27.99&&y<30.45)||
       (d< -8.8&&d> -14.2&&u>4&&u<36&&y>29.89)){
      total++
      return 0
    }
    return 1
  })
  if(total){
    entry.indices=indices.filter((_,i)=>keep[Math.floor(i/3)])
    entry.owners=owners.filter((_,i)=>keep[i])
    entry.geometry.setIndex(new T.BufferAttribute(entry.indices,1))
  }
  return total
}

function gable(b,center,name){
  const first=name==='westGable'
  const w=5.10,base=22.615,apex=first?26.153:26.06,rise=apex-23.036
  // The three-view fit is to the white arris just under the tile cap.
  // It is 21/30 cm lower and half a metre further back than the finial.
  const recess=first?.498:.601
  const upper=x=>apex-rise*Math.abs(x)/w
  const q=(x,y,d)=>along(center+x,y,d-recess)
  function point(s,t){
    const x=(2*s-1)*w,r=Math.abs(2*s-1)
    const y=mix(base,upper(x),t)
    const v=mix(first?.943:.996,mix(first?.068:.038,first?.871:.963,r),t)
    const a=(first?.011:.019)+s*(first?.977:.965)
    return {x,y,v,a}
  }
  // The carved scenes have different subjects. Keep the two gables
  // independent all the way to the little acroterion at each apex.
  b.grid('ornament',96,26,(s,t)=>{
    const {x,y,a,v}=point(s,t)
    const model=displacement(name,a,v)
    const band=unit((y-upper(x)+.67)*7)
    return q(x,y,.379+.114*model+.119*band)
  },(s,t)=>{
    const {a,v}=point(s,t)
    return uv(name,a,v)
  },(s,t)=>tone(first?1.11:.986,0,.64+.08*(1-t)))
  b.prism('cream',along,center-w,center+w,22.47,22.69,-.037-recess,.562-recess,.87)
  b.prism('metal',along,center-w+.15,center+w-.15,22.675,22.736,.429-recess,.616-recess,.92)
  // Cappings are related to the measured pitch in depth as well as
  // in elevation. Rear edges run into the steep lower mansard.
  for(const dir of [-1,1]){
    const at=(r,h,d)=>q(w*dir*r,apex-rise*r+h,d)
    b.grid('cream',10,1,(s,v)=>at(s,-.073,mix(-1.91+.86*s,.54,v)),null,.83)
    b.grid('metal',12,1,(s,v)=>at(s,mix(-.036,.025,v),-1.95+.86*s),null,.82)
    for(const [h,d,r,key] of [[-.035,.534,.049,'cream'],[-.137,.543,.021,'plaster'],[-.494,.505,.031,'cream']]){
      b.line(key,at(.003,h,d),at(.999,h,d),r,6,.84)
    }
    const n=31
    b.grid('tiles',n*4,4,(s,t)=>{
      const rise=.032*Math.cos(TAU*s*n)
      return at(s,rise+.038,mix(.594,-1.96+.86*s,t))
    },(s,t)=>[s*n/18,t*.525],tone(.86,0,.24))
    b.line('tileEnd',at(.006,.003,.537),at(1,.003,.537),.056,7,.812)
    // Broad lead saddle returns are legible between the seated figures
    // and the rising lower slope in K36. Their toes hug the roof.
    const side=first?2:3,station=first?center:center-west.turn
    const saddle=(s,t)=>{
      const v=mix(.382,.992,s),height=apex-rise*v+.055
      const x=dir*(w*v+.042+.225*t)
      return lerp(q(x,height,-.894),apron(side,station+x,height,.089),t)
    }
    b.grid('zinc',18,3,saddle,null,.802)
    b.rail('metal',Array.from({length:19},(_,i)=>saddle(i/18,1)),.033,5,.745)
    // Keep the actual pedestals under the surveyed seated figures.
    const cap=(u,t,h)=>{
      const r=mix(.316,.784,u)
      return at(r,h+(26.36-apex)*(1-r)*unit(h/.358),mix(-1.16,-.303,t)+recess)
    }
    b.grid('zinc',4,1,(s,t)=>cap(s,t,.358),null,.796)
    for(const edge of [0,1]){
      b.grid('zinc',4,1,(s,t)=>cap(s,edge,.358*t),null,.722)
      b.grid('zinc',1,1,(s,t)=>cap(edge,s,.358*t),null,.704)
    }
  }
  b.prism('cream',along,center-.367,center+.367,apex-.13,26.37,-1.739,-.48,.93)
  b.prism('metal',along,center-.423,center+.423,26.312,26.379,-1.76,-.408,.96)
}

function attic(b){
  const stations=[16.28,19.14,21.62,24.29]
  const foot=23.51,top=25.35
  for(const u of stations){
    const side=u<west.turn?2:3,x=side===2?u:u-west.turn
    const collar=(s,t)=>apron(side,x+(s-.5)*.902,mix(23.258,23.768,t),.043)
    b.grid('zinc',10,4,collar,null,.776)
    for(let j=0;j<5;j++)b.line('zinc',collar((j+.5)/5,0),collar((j+.5)/5,.59),.024,5,.871)
    b.prism('sandstone',along,u-.365,u+.365,foot,top,-1.46,-.719,.89)
    b.grid('ornament',1,2,(s,t)=>along(u+mix(-.328,.328,s),mix(23.87,25.24,t),-.697),patch('travertine'),dark)
    for(const [y,h,w] of [[23.65,.109,.40],[24.14,.107,.407],[25.18,.098,.414],[25.275,.091,.445]]){
      b.prism(y>25?'metal':'sandstone',along,u-w,u+w,y,y+h,-1.09-w,-1.09+w,.85)
    }
  }
  for(let i=1;i<stations.length;i++){
    const lo=stations[i-1]+.36,hi=stations[i]-.36
    const floor=24.257,cap=25.175
    b.prism('sandstone',along,lo-.04,hi+.04,floor-.092,floor,-1.265,-.824,.89)
    b.prism('metal',along,lo-.06,hi+.06,cap,cap+.105,-1.34,-.768,.83)
    b.prism('sandstone',along,lo-.04,hi+.04,cap-.043,cap+.019,-1.29,-.824,.88)
    // Three tall cartouches and small circular piercings in between.
    // Both faces and the inner edges of every opening are present.
    const at=(s,t,d)=>along(mix(lo,hi,s),mix(floor,cap,t),d)
    const centres=[.158,.324,.488,.653,.818]
    const limits=[0,.242,.406,.57,.736,1]
    for(let j=0;j<5;j++){
      const small=j%2===1
      const s0=centres[j],rx=small?.032:.056,ry=small?.084:.341
      const aperture=(v,exterior)=>{
        const a=TAU*v,c=Math.cos(a),s=Math.sin(a)
        const f=exterior?1/Math.max(Math.abs(c),Math.abs(s)):1
        const x=exterior?f*c*(c<0?s0-limits[j]:limits[j+1]-s0):rx*Math.sign(c)*Math.abs(c)**(small?.95:.674)
        const rim=.5-.091*Math.abs(Math.sin((s0+x-.158)*Math.PI*3))**1.44
        const y=exterior?f*s*rim:ry*Math.sign(s)*Math.abs(s)**(small?.89:.644)
        return [s0+x,.5+y]
      }
      for(const d of [-1.175,-.913]){
        b.grid('ornament',16,1,(s,t)=>at(...aperture(s,t),d),
          (s,t)=>{const [a,c]=aperture(s,t);return uv('attic',a,1-c)},dark)
      }
      b.grid('sandstone',16,1,(s,t)=>at(...aperture(s,false),mix(-1.175,-.913,t)),null,.43)
      const ring=Array.from({length:19},(_,k)=>{
        const [x,y]=aperture(k/18,false)
        return at(s0+(x-s0)*1.19,.5+(y-.5)*(small?1.28:1.06),-.897)
      })
      b.rail('sandstone',ring,.017,5,.78)
    }
  }
}

function oculus(b,f,center,bottom,top,profile,name){
  const width=name==='northOval'?3.45:3.61,h=top-bottom
  const side=f===north.first?0:f===west.first?2:f===west.second?3:5
  const shape=[[0,.468],[.114,.464],[.186,.354],[.305,.30],[.61,.285],[.721,.303],[.792,.335],[.86,.344],[.909,.436],[1,.437]]
  const half=t=>width*interp(shape,t)
  const crown=x=>top-.289*unit(Math.abs(x/.99)**1.69)
  // Real zinc cheeks slope back to the sash, then flare out under
  // the crown. The three depth breaks are from the 2023 I3S points.
  const depth=[[0,profile[0]],[.17,profile[1]],[.50,profile[2]],[.71,profile[3]],[.91,profile[4]],[1,profile[5]]]
  const a=(x,y,d)=>f(center+x,y,interp(depth,(y-bottom)/h)+d)
  function edge(u,t){
    const x=half(t)*(2*u-1)
    return [x,mix(bottom,crown(x),t)]
  }
  const axis=name==='northOval'?.519:name==='southOval'?.504:.515
  const ellipse=(x,y)=>Math.hypot(x/.529,(y-bottom-axis*h)/.722)
  const rim=(x,y)=>{
    const r=ellipse(x,y)
    return .082+.108*unit((r-.912)*12)*unit((1.46-r)*5)-.095*unit((.94-r)*14)
  }
  b.grid('ornament',32,34,(s,t)=>{
    const [x,y]=edge(s,t)
    return a(x,y,rim(x,y))
  },(s,t)=>{
    const [x,y]=edge(s,t)
    const skew=name==='returnOval'?.09:0
    return uv(name,.5+x/width*.957+skew*((y-bottom)/h-.5),1-(y-bottom)/h*(name==='northOval'?.945:.962))
  },(s,t)=>{
    const [x,y]=edge(s,t)
    return tone(.97,.84*unit((1-ellipse(x,y))*13),.35)
  })
  // Tin lining surrounds the stone window and steps back under the
  // flared crown. Keep this dark return separate from the stone rim.
  const sill=(s,t)=>apron(side,center+(s-.5)*(2*half(0)+.25),mix(bottom-.158,bottom+.362,t),.061)
  b.grid('zinc',18,4,sill,null,.816)
  for(let j=0;j<17;j++)b.line('zinc',sill((j+.5)/17,0),sill((j+.5)/17,.463),.019,4,.779)
  for(const sign of [-1,1]){
    const cheek=t=>edge((sign+1)*.5,t)
    b.grid('cream',2,19,(s,t)=>{
      const [x,y]=cheek(t)
      return a(x,y,mix(.103,-.158,s))
    },null,.803)
    b.grid('zinc',4,19,(s,t)=>{
      const [x,y]=cheek(t)
      return a(x,y,mix(-.157,-1.882,s))
    },null,.716)
    const strip=(s,t)=>{
      const [x,y]=cheek(t*.79)
      return apron(side,center+x+sign*mix(-.078,.183,s),y,.041)
    }
    b.grid('zinc',3,21,strip,null,.819)
    b.rail('metal',Array.from({length:22},(_,j)=>strip(.989,j/21)),.021,5,.74)
    const foot=(v,y,d)=>a(v*sign*half(0),y,d)
    b.face('metal',foot(0,bottom-.022,.125),foot(1,bottom-.022,.125),
      foot(1,bottom-.022,-1.74),foot(0,bottom-.022,-1.74),.8)
    const path=Array.from({length:22},(_,i)=>{
      const [x,y]=edge((sign+1)*.5,i/21)
      return a(x,y,.072)
    })
    b.rail('plaster',path,.033,5,.93)
  }
  const hood=(u,v)=> {
    const x=mix(-1.628,1.628,u)
    const part=Math.cos(TAU*(u*17+(u>.5?-1:1)*.344*v))
    return a(x,crown(x)+.033*part+.029+.038*v,mix(.213,-2.114,v))
  }
  b.grid('tiles',68,5,hood,(s,t)=>[s*.94,t*.495],tone(.79,0,.16))
  const eave=Array.from({length:33},(_,i)=>{
    const x=mix(-1.62,1.62,i/32)
    return a(x,crown(x)-.038,.145)
  })
  b.rail('cream',eave,.067,6,.92)
  for(const sign of [-1,1]){
    const edge=(sign+1)*.5
    b.line('zinc',hood(edge,0),hood(edge,1),.055,6,.887)
    b.line('tileEnd',hood(.50,.046),hood(edge,.746),.056,6,.845)
  }
  b.line('tileEnd',hood(.50,.013),hood(.50,.992),.067,6,.853)
  for(const rad of [1,1.29]){
    const ring=Array.from({length:33},(_,i)=>{
      const a0=TAU*i/32
      return a(.529*rad*Math.cos(a0),bottom+axis*h+.722*rad*Math.sin(a0),.173)
    })
    b.rail('cream',ring,.041,6,.96)
  }
  b.line('sash',a(-.54,bottom+axis*h,.086),a(.54,bottom+axis*h,.086),.027,5)
  b.line('sash',a(0,bottom+axis*h-.706,.086),a(0,bottom+axis*h+.706,.086),.028,5)
}

export function rooftop(b,entry,owner){
  const facets=mansard(b,entry,owner)
  gable(b,11.67,'westGable')
  gable(b,portals[1],'eastGable')
  attic(b)
  oculus(b,west.first,4.533,23.55,27.40,[-.67,-.94,-1.403,-1.22,-.72,-.49],'northOval')
  oculus(b,west.second,36.131-west.turn,23.68,27.34,[-.803,-1.16,-1.392,-1.28,-.89,-.664],'southOval')
  oculus(b,north.first,6.155,23.58,27.54,[-.57,-.89,-1.219,-.985,-.604,-.434],'northOval')
  oculus(b,south.second,7.69,23.71,27.39,[-.788,-1.128,-1.363,-1.267,-.922,-.681],'returnOval')
  fixtures(b)
  return {...facets,court:courtRoof(b,entry,owner)}
}
