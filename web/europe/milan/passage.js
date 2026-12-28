// Upper half of the first five north flying buttresses (Case, DC54 and
// DC196, checked against Moser d). Distances r are from the nave axis.
// Measurements are in the common camera frame, before the conversion
// to the smaller unit of the north gallery. See flank/passage.py.
import {curve,marble,lintel,trim,CARVE,RIDGE,FOIL,CUSP} from './stone.js'
import {base,deckZ,scale} from './north-frame.js'
import {rakingCrown} from './raking-crown.js'

const datum=-deckZ(-31.18)
const at=r=>(datum-r)/scale, height=y=>(y-base)/scale
const steel=0xa7a098
function profile(r0,y0,fall,drop,index,count){
  const rake=drop/fall,cs=1/Math.hypot(1,rake),sn=rake*cs
  const radius=.457*fall/cs,centre=radius+.045
  const run=r0+(count-index-.5)*fall
  const y=r=>y0-(r-r0)*rake
  const axis=(i,h)=>{
    const r=run-i*fall
    return [at(r-h*sn),height(y(r)-h*cs)]
  }
  return {count,radius,centre,axis,
    plateLevel:x=>height(y(datum-x*scale)-centre/cs),
    post:i=>axis(i,-centre-.016),
    between:(i,h)=>axis(i,-centre-.016-h*scale),
    ridge:h=>[axis(-.075,centre-h*scale),axis(count+(index===4?.87:.32),centre-h*scale)]}
}
// DC54 supplies three centres in the nearest field and nine in the
// next. The last nine are checked again on the portrait exposure.
const back=profile(20.257,35.961,.462,.317,1,11)
const front=profile(21.955,34.77,.463,.326,4,10)
export const join=at(24.44),seat=at(19.591)
export const plateLevel=back.plateLevel

// The weathering of the inclined cornice and the darker pierced
// screen was sampled separately, avoiding the intervening sky.
function stain(b,start,bright=false){
  for(let i=start;i<b.p.length;i+=3){
    const x=datum-b.p[i]*scale,y=base+b.p[i+1]*scale
    const d=49.904-.701*x-y
    const across=.184+.71*(.599+d)+.088*b.p[i+2]
    const u=bright?(x-19.55)/4.593:(x-19.35)*.533
    const v=bright?.07+d*1.416+.204*Math.abs(b.p[i+2]):across
    const wrap=t=>1-Math.abs((t+4)%2-1)
    const p=bright?9.5+1261*wrap(u):1289.5+493*wrap(u+2)
    b.uv[i]=p/2048
    b.uv[i+1]=1-(849.5+165*Math.max(0,Math.min(1,v)))/4096
    b.uv[i+2]=bright?RIDGE:FOIL
    const value=Math.round(245+10*Math.cos(9.31*x+19*y))
    b.c[i]=b.c[i+1]=b.c[i+2]=value
  }
}
export function innerLace(b,quatrefoil,near){
  const {count,radius,centre,axis,ridge}=near?front:back
  const first=b.p.length
  const bed=(h,r,d,c)=>b.band(ridge(h),0,r,d,c,CARVE)
  bed(-.198,.221,.509,lintel)
  if(!b.level){
    bed(centre/scale,radius/scale+.067,0,steel)
    return
  }
  // A single, narrower web here. The two outer runs die into the
  // stepped stone above the intervening pier, outside the inner holes.
  const lips=[[-.444,.27],[-.423,.321],[-.386,.351],[-.362,.353],
    [-.332,.31],[-.285,.346],[-.248,.363],[-.206,.329],[-.177,.244],
    [-.128,.174],[-.092,.136],[-.071,.139],[-.052,.166],[-.036,.149],
    [-.033,.109],[.01,.087]]
  for(const sign of [-1,1])
    b.skin(lips.map(([h,d])=>ridge(h).map(p=>[...p,d*sign])),lintel,CARVE,false)
  bed(-.31,.016,.645,0x786858)
  bed(-.24,.011,.721,marble)
  bed(-.075,.015,.343,0xb0a190)
  bed(0,.051,.183,lintel)
  stain(b,first,true)
  // DC196 sees the opposite cornice through the middle of the
  // foils. The common saddle widens only above the narrow web.
  for(const side of [-1,1]){
    const a=[[-.431,.184],[-.37,.231],[-.208,.477],[-.167,.605],
      [-.097,.619],[-.08,.718],[-.023,.729],[.025,.68],[.029,.0]]
    const k=b.p.length
    b.skin(a.map(([h,d])=>ridge(h).map(p=>[...p,d*side])),marble,CARVE,false)
    stain(b,k,true)
  }
  for(const offset of crests)b.at(0,0,offset,0,v=>raised(v,near,quatrefoil))
}
const crests=[-.535/scale,.393/scale]
function raised(b,near,quatrefoil){
  const {count,radius,centre,axis,ridge}=near?front:back
  const bed=(h,r,d,c)=>b.band(ridge(h),0,r,d,c,CARVE)
  const band=b.p.length
  const crown=2*centre/scale
  bed(crown,.066,.18,lintel)
  bed(crown-.034,.018,.22,steel)
  bed(crown+.052,.037,.254,marble)
  for(let i=0;i<count;i++){
    const [x,y]=axis(i+.5,0)
    quatrefoil(b,x,y,radius/scale,.206,false,true,true)
  }
  for(let i=0;i<=count;i++)
    b.band([axis(i,centre-.041),axis(i,-centre+.027)],0,.025,.116,lintel,CARVE)
  stain(b,band)
}

export function innerCrest(b,near){
  const {count,post,between}=near?front:back
  for(const shift of crests)b.repeat(near?'北廊内拱花柱 G54':'北廊内拱花柱',0,0,shift,0,v=>rakingCrown(v,'common',post,between,count-21,0))
}

export function pivot(near){
  return near?[at(22.244),height(32.234)]:[at(22.057),height(32.278)]
}

// The close curl projects farther out than the next one. Preserve the
// two different endpoints without moving either of the adjacent piers.
export function innerArch(b,g,web,near){
  const a=g.spans[1][0],c=seat,L=c-a,y0=g.sill(a),y1=g.sill(c)
  const clearance=u=>(near?front:back).plateLevel(a+u*L)-.308-y0-u*(y1-y0)
  const point=(x,y)=>{
    const u=(x-a)/L
    return [u,(y-y0-u*(y1-y0))/clearance(u)]
  }
  const pt=(r,y)=>point(at(r),height(y))
  const hook=pt(23.615,31.327),tip=point(...pivot(near))
  const spur=near?pt(21.375,33.643):pt(21.328,33.821)
  const line=n=>curve([.008,0],pt(23.909,30.348),pt(23.851,31.171),hook,n)
    .concat(curve(hook,pt(23.79,32.109),pt(23.118,32.681),tip,n).slice(1),
      curve(tip,near?pt(22.664,32.62):pt(22.552,32.72),
        near?pt(22.401,33.77):pt(22.291,33.951),spur,n).slice(1),
      curve(spur,pt(21.273,34.287),pt(20.676,34.473),pt(19.669,34.713),n).slice(1),
      [[.986,0]])
  const hood=()=>curve([0,0],pt(23.945,32.45),pt(22.711,34.732),pt(19.658,35.26),24)
  const start=b.p.length
  b.at(a,0,0,0,v=>web(v,L,y0,y1,clearance,.409,line,true,hood,null,true))
  dressWeb(b,start,near)
}

// The two masks contain only stone, in an orthographic projection
// sheared along the rake. Attach the same metre to a projecting bead
// as to the adjacent flat stone. Each underside remains a real reveal.
function dressWeb(b,first,near){
  const width=near?1134:878,start=near?9:1161
  for(let j=first;j<b.p.length;j+=3){
    const r=datum-b.p[j]*scale
    const y=base+b.p[j+1]*scale
    const u=Math.min(1,Math.max(0,(r-19.42)/4.76))
    const d=49.904-.701*r-y
    const v=Math.min(1,Math.max(0,(d-.094)/4.18))
    const z=Math.abs(b.p[j+2])*scale
    if(b.uv[j+2]===CUSP)continue
    const t=(!near&&r>21.48?.857:1)
    const tint=z>.218?1.1:z>.187?1:.91
    const tone=Math.min(255,Math.round(253*t*tint))
    b.uv[j]=(start+.5+u*(width-1))/2048
    b.uv[j+1]=1-(9.5+v*821)/4096
    b.uv[j+2]=RIDGE
    b.c[j]=tone;b.c[j+1]=tone;b.c[j+2]=tone
  }
}

