// V30. Surveyed from the 116 lead and sill marks of Interior (67).
// The 3.86 m catalogue width includes stone either side of the glazing.
import {crown,line,tau} from '../stone.js'
import {respond} from '../bases.js'
export const glass=82.6073,sill=6.006,wall=.7198,stage=4.5609
const top=29.55,peak=sill+22.19,spring=peak-3.17,half=1.93
const pitch=.9227,rail=2.535
const light=0xb2a497,mid=0x74695e,dark=0x514942,black=0x26252a
const map=(x,y,d=0)=>[glass+x,y,-38.4-wall+d]
const xmix=(a,b,t)=>a+(b-a)*t
const height=(x,r=half)=>spring+crown(x,r,3.17+r-half)
const lower=(t,h)=>Math.max(stage,xmix(sill,stage,t/(wall+.164)))
const section=[
  [1.746,.019,.51],[1.791,.057,.67],[1.817,.117,.71],[1.84,.153,.526],
  [1.896,.183,.731],[1.92,.263,.893],[1.965,.301,.583],[1.99,.363,.462],
  [2.024,.392,.666],[2.102,.426,.712],[2.184,.483,.877],[2.237,.512,.593],
  [2.273,.565,.439],[2.293,.58,.376],[2.351,.614,.668],[2.425,.684,.831],
  [rail,wall,.766]
]
const span=[glass-rail,glass+rail]

export function archintoWall(k,start,end,color){
  const [a,b]=span
  for(const [l,r,y,h] of [[start,a,0,45.6],[a,b,top,45.6],[b,end,0,45.6],[a,b,0,stage]]){
    k.box('ashlar',(l+r)*.5,y,-38.842,r-l,h-y,.884,color)
  }
  k.grid('ashlar',64,4,(t,v)=>{
    const s=2*t-1,h=xmix(height(s,rail),top,v)
    return [...map(rail*s,h,wall),s*.74,h/3.56,.85]
  },0xc1b3aa)
}

function splay(k,rib){
  // Three successively shallower shafts at each jamb, turning without
  // interruption to form the soffit. The sill falls toward the viewer.
  for(const sign of [-1,1]){
    for(let i=1;i<section.length;i++){
      const a=section[i-1],b=section[i]
      const profile=t=>a.map((v,n)=>xmix(v,b[n],t))
      k.grid('ashlar',1,9,(u,v)=>{
        const [x,d,g]=profile(u),h=xmix(lower(d),spring,v)
        return [...map(x*sign,h,d),(x+d)/2.82,h/4.03,g]
      },0xb9afa6)
      k.grid('ashlar',28,1,(u,v)=>{
        const [x,d,g]=profile(v),h=height(u,x)
        return [...map(x*sign*u,h,d),u*1.419,(x+d)*.38,g]
      },0xb9afa6)
      k.grid('ashlar',1,1,(u,v)=>{
        const [x,d,g]=profile(u),h=xmix(stage,lower(d),v)
        return [...map(x*sign,h,d),(x+d)/2.82,h/4.03,g*.72]
      },0xada095)
    }
    for(const [r,d,w] of [[1.81,.139,.054],[1.943,.302,.066],[2.165,.474,.075],[2.397,.656,.083]]){
      rib([[r*sign,lower(d)-.018],...line(25,t=>[r*sign*(1-t),height(1-t,r)])],d,w,mid,8)
    }
  }
  const rows=[0,.236,.443,.628,.817,1]
  const p=(u,v)=>map((2*u-1)*xmix(1.817,rail,v),xmix(sill,stage,v),.021+(wall+.164-.021)*v)
  for(let i=0;i+1<rows.length;i++){
    const a=rows[i],b=rows[i+1]
    k.grid('ashlar',14,1,(u,t)=>{
      const v=xmix(a,b,t),s=2*u-1
      return [...p(u,v),s*.74,.366+v*.584,.746+.17*v-.31*s**8]
    },0xc0b5b1)
    if(i)k.rib('dusk',[p(0,a),p(1,a)],.005,0x685d56,5)
  }
  for(const [r,h,H,d,g] of [[3.051,-.243,-.212,.144,dark],[3.056,-.214,-.128,.168,mid],
    [3.082,-.129,-.084,.235,light],[3.072,-.091,-.046,.212,dark],[3.111,-.048,.001,.331,0xc5b6ac]]){
    k.box('stone',83.0664,stage+h,-38.4+d*.5,2*r,H-h,d,g)
  }
  // West and east engaged piers. The two stone returns continue up
  // from the plinths visible on either side of the altar in 3356.
  for(const x of [78.4,88]){
    respond({grid:(key,n,m,points)=>{
      k.grid(key,n,m,(u,v)=>{
        const [X,y,z,s,t,g]=points(u,v)
        const h=y+7.2*Math.min(1,Math.max(0,(y-1.243)/14.19))
        return [X,h,z,s,h/17.55,g*.87]
      })
    }},x,-1,38.53,.938)
  }
}
function stonework(rib){
  const circle=(x,y,r,n)=>line(n,t=>[x+r*Math.sin(tau*t),sill+y+r*Math.cos(tau*t)])
  const trefoil=(x,y,r,h)=>line(16,t=>{
    const a=2*t-1
    return [x+r*a,sill+y+h*Math.sqrt(1-.87*Math.abs(a)-.13*a*a)]
  })
  const arc=(x,y,w,h)=>{
    rib(trefoil(x,y,w,h),.109,.037,mid)
    rib(trefoil(x,y,w-.038,h-.053),.076,.017,dark,5)
  }
  const quatrefoil=(x,y,r)=>{
    rib(line(32,t=>{
      const a=t*tau,R=r*(.846+.154*Math.cos(a*4))
      return [x+R*Math.sin(a),sill+y+R*Math.cos(a)]
    }),.099,.023,mid,6)
  }
  for(const j of [-1,0,1]){
    const h=sill+(j===0?19.211:19.343),x=j*pitch
    rib([[x,sill-.123],[x,h]],.122,.103,dark,8)
    rib([[x,sill-.23],[x,h-.076]],.206,.046,mid,7)
    rib([[x,sill-.289],[x,h-.144]],.247,.015,light,5)
  }
  for(const j of [-1.5,-.5,.5,1.5]){
    const x=j*pitch,inner=Math.abs(j)<1
    for(let i=1;i<=(inner?6:5);i++)rib([[x-.402,sill+i*1.177],[x+.402,sill+i*1.177]],.05,.019,black,5,'iron')
    for(let i=0;i<8;i++){
      const y=sill+9.4489+i*1.1846
      if(!inner||i>0)rib([[x-.399,y],[x+.399,y]],.052,.021,black,5,'iron')
    }
    const bottom=inner?7.062:5.885
    rib([[x-.422,sill+bottom],[x+.422,sill+bottom]],.122,.037,mid)
    const b=bottom+.453
    arc(x,b,.412,1.351)
    quatrefoil(x,b+.706,.336)
    for(const s of [-1,1]){
      arc(x+.193*s,b+.047,.187,.292)
      const z=inner?10.61:9.431
      rib([[x+s*.383,sill+b+.166],[x+s*.293,sill+z-.441],[x+s*.098,sill+z-.35],
        [x+s*.067,sill+z-.476]],.136,.031,mid,6)
    }
    const t=inner?18.485:19.111
    rib([[x-.411,sill+18.528],[x+.411,sill+18.528]],.088,.027,dark)
    arc(x,t,.417,.84)
    quatrefoil(x,t+.453,.217)
  }
  const rose=20.55
  for(const [r,d,w,c] of [[1.29,.153,.064,mid],[1.224,.171,.037,light],[1.184,.083,.034,dark],[.337,.124,.032,mid]]){
    rib(circle(0,rose,r,48),d,w,c,8)
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5,x=.764*Math.sin(a),y=rose+.764*Math.cos(a)
    rib(circle(x,y,.413,26),.133,.04,mid)
    rib(circle(x,y,.366,26),.095,.021,dark)
    rib(line(31,t=>{
      const phi=t*tau+a,r=.327*(.852+.148*Math.cos(3*phi-3*a))
      return [x+r*Math.sin(phi),sill+y+r*Math.cos(phi)]
    }),.126,.017,mid,5)
    const b=a+tau*.1,pet=(r,t)=>[r*Math.sin(b+t),sill+rose+r*Math.cos(b+t)]
    rib([pet(1.113,-.229),pet(.8,0),pet(1.113,.229)],.137,.035,mid)
  }
}
export function siena(k){
  const rib=(p,d,r,col=dark,n=7,mat='stone')=>k.rib(mat,p.map(([x,y])=>map(x,y,d)),r,col,n)
  splay(k,rib)
  k.grid('sienaLights',56,13,(u,v)=>{
    const x=2*u-1,y=(height(x)-sill)*v
    return [...map(x*half,sill+y,.003),u,y/22.19,1.04]
  })
  stonework(rib)
}
