// The measured north front of Staroměstské náměstí. IPR 79003 and
// 78651 include the bevel and six dormers. Keep both roofs and all
// collision surfaces. Window depths are estimated from oblique photos.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {workshop} from '../inside/stone.js'
import white from './schier.webp'
import corner from './bevel.webp'
import bronze from './amort.webp'
import volume from './amort.bin'
import ministry from './insurance.webp'
import sheet from './sheet.webp'
import red from './mansard.webp'
import shaft from './portico.webp'
import pediments from './pediments.webp'
import outlines from './pediments.bin'
import rescue from './allegories.webp'
import figures from './allegories.bin'

const cs=.779,sn=-.626,a=Math.atan2(sn,cs)
const place=(x,y,d)=>[648+cs*x-sn*d,y,-159+sn*x+cs*d]
const bevel=(x,y,z)=>[644.75+4.1*x-.19151*z,y,-160.5+.8*x+.98149*z]
const taper=T.MathUtils.smoothstep
const at=(x,m,r,s=.067)=>1-taper(Math.abs(x-m),r-s*.5,r+s*.5)
const range=(x,l,r,s=.069)=>at(x,.5*(l+r),.5*(r-l),s)
const round=(x,m,r)=>Math.sqrt(Math.max(0,1-((x-m)/r)**2))
function recess(x,y,w,b,h,r=0){
  const side=Math.abs(x)
  if(side>w+.38||y<b-.413||y>h+.32)return 0
  const e=Math.max(side-w,b-y,y-h,
    r?Math.hypot(x,(w/r)*Math.max(0,y-h+r))-w:-5)
  return .095*at(e,.112,.119)-.163*(1-taper(e,-.093,-.014))
}
function schier(x,y){
  let d=.245
  const u=Math.abs(x-16.15)
  const belt=(m,r,t)=>t*at(y,m,r,.089)
  d+=belt(11.52,.144,.201)+belt(11.712,.051,.089)
    +belt(16.29,.101,.132)+belt(16.54,.036,.086)+belt(21.66,.018,.036)
    +belt(25.69,.071,.108)+belt(26.18,.091,.15)+belt(26.373,.096,.271)
    +belt(6.4,.153,.072)
  if(y<11.51){
    d+=recess(u,y,1.176,6.19,10.289,1.295)
    d+=recess(x-2.842,y,1.225,6.213,10.328,1.222)
    d+=recess(x-29.058,y,1.077,6.176,10.307,1.185)
    d+=recess(x-7.325,y,1.761,6.24,10.528,1.34)
    d+=recess(x-25.073,y,1.77,6.115,10.49,1.294)
    d+=recess(x-11.768,y,1.087,6.263,10.556,1.4)
    d+=recess(x-20.578,y,1.05,6.141,10.564,1.406)
    d+=.22*range(x,13.91,18.446)*taper(y,9.852,11.356)
    return d
  }
  for(const [q,w] of [[2.794,.677],[7.207,1.353],[11.909,.709],[16.125,.82],[20.311,.707],[25.069,1.346],[29.09,.713]]){
    const dx=x-q,ax=Math.abs(dx)
    if(ax>w+.934)continue
    const paired=w>1
    const floor=y<16.361?[12.583,15.369]:y<21.52?[17.32,19.903]:[21.733,24.52]
    const [b,t]=floor
    let contour=paired?.445*round(ax,0,.937):.467*Math.max(0,1-ax/1.083)
    d+=recess(dx,y,w,b,t)
    d+=.166*at(y,t+.45+contour,.117)*at(dx,0,w+.509)
    d+=.162*at(y,b-.088,.093)*at(dx,0,w+.27)
    if(paired)d+=.166*at(dx,0,.097)*range(y,b,t)
    if(y<16.33&&Math.abs(q-16.15)>6.83&&paired){
      d+=.274*at(dx,0,1.775)*range(y,11.213,12.606)+.157*round(dx,0,1.682)*range(y,11.218,12.57)
    }
  }
  // Rusticated first storey, flat pilasters and rebuilt projecting bay.
  const pier=Math.min(Math.abs(x-4.163),Math.abs(x-9.849),Math.abs(x-13.962),
    Math.abs(x-18.401),Math.abs(x-22.42),Math.abs(x-27.83))
  const band=at(pier,0,.366)
  d+=band*(.089+range(y,24.97,25.63)*.238)
  d+=.544*at(x,16.28,2.15)*range(y,11.276,12.603)
  d+=.268*at(u,0,1.001)*range(y,16.33,17.394)
  return d
}
const slope=x=>.32-(x-1.1)*.01647
// Mask the flat front surfaces under the paired mansard slopes and the
// rectangular 2009 dormer outlines. The independent query index retains
// the original vertices also when switching to the all-Prague view.
export function maskSlopes(meshes,header){
  const id=header.features.findIndex(f=>f[0]==='79003')
  const insurance=header.features.findIndex(f=>f[0]==='78651')
  if(id<0||insurance<0)throw Error('Missing north frontage')
  for(const name of ['roofs','wall7','surveyRelief','clayRidge']){
    const m=meshes[name]
    if(!m?.owners)continue
    const {owners,position:p,indices:a}=m
    const remove=m.superseded??=new Uint8Array(owners.length)
    for(let i=0;i<owners.length;i++){
      const who=owners[i]
      if(who!==id&&who!==insurance)continue
      let q=0,y=0,d=0
      for(let j=i*3;j<i*3+3;j++){
        const k=3*a[j],x=p[k]-648,z=p[k+2]+159
        q+=x*cs+z*sn;d+=z*cs-x*sn;y+=p[k+1]
      }
      q/=3;y/=3;d/=3
      if((name==='surveyRelief'||name==='clayRidge')&&
        (who===id&&d> -2.48&&q>-.08||who===insurance&&d> -3.802&&q<64.12)&&y>26.33)remove[i]=1
      if(who===insurance&&name==='surveyRelief'&&q>49.021&&q<55.794&&d> -9.237&&d< -7.263&&
        (q<52.067||q>53.456)&&y>34.425)remove[i]=1
      if(who!==id||y<26.52)continue
      if(name==='wall7'&&d> -2.131&&q>4.995)remove[i]=1
      if(name==='roofs'&&q>1.321&&d> -7.276&&q+d*.969>.229)remove[i]=1
    }
  }
}
function northRoof(k){
  // Front and bevel share the mitre from 1.100 to 1.892.
  const trim=0x845240,lead=0x5e615b
  const lip=(x,y,d)=>place(x,y+.037,d)
  const A=lip(1.1,26.74,-.013),B=lip(31.457,26.24,.022)
  const C=lip(31.469,29.34,-1.827),D=lip(1.892,29.31,-1.557)
  const E=lip(7.226,31.72,-7.078),F=lip(31.551,31.72,-7.274)
  const U=lip(-1.593,26.74,-3.203),V=lip(.6,29.38,-3.3)
  const mix=(p,q,s)=>p.map((n,j)=>n+(q[j]-n)*s)
  const sheetFace=(key,p,q,r,s,units,rows,div=1,col=0xffffff)=>{
    const tile=key==='red'
    k.grid(key,Math.ceil(26*units),tile?76:29,(u,v)=>{
      const pt=mix(mix(p,q,u),mix(s,r,u),v)
      const t=rows*v
      if(tile){
        const ripple=-.009*Math.cos(u*units*14*Math.PI*2)+.014*Math.pow(Math.cos(t*5*Math.PI),6)
        pt[1]+=ripple
      }
      return [...pt,(u+v*div*(1-u))*units,t]
    },col)
  }
  sheetFace('red',A,B,C,D,9.1,1.46,.024)
  sheetFace('red',U,A,D,V,1.28,1.46,0)
  sheetFace('sheet',D,C,F,E,7.979,2.22,.181)
  sheetFace('sheet',V,D,E,E,.677,2.22,0)
  k.rib('stone',[D,C],.102,trim,12)
  k.rib('stone',[V,D],.102,trim,12)
  k.rib('stone',[A,D],.084,0x924739,10)
  k.rib('stone',[E,F],.087,lead,10)
  k.rib('stone',[D,E],.058,lead,9)
  for(let i=1;i<43;i++){
    const t=i/43
    const from=mix(D,C,t)
    const to=t<.18?mix(D,E,t/.18):mix(E,F,(t-.18)/.82)
    k.rib('stone',[from,to.map((x,i)=>i===1?x+.015:x)],.018,0x5d655b,5)
  }
}
function dormers(k){
  const openings=[[5.722,8.64,-.621,5.879,8.695],[10.739,13.041,-.601,11.109,12.854],
    [14.704,17.622,-.711,14.535,17.407],[19.12,21.415,-.662,19.229,21.072],
    [23.475,26.394,-.777,23.739,26.317],[27.923,30.226,-.766,28.334,29.953]]
  for(const [i,[l,r,back,u0,u1]]of openings.entries()){
    const p=(u,v,e=0)=>{
      const x=l+(r-l)*u,h=Math.abs(u-.5)*2
      const triangle=i===2?.565*round(h,0,.541):.529*Math.max(0,1-h*2.57)
      const y1=29.267+triangle
      const y0=26.715+.67*slope(x)
      const y=T.MathUtils.lerp(y0,y1,v)
      const inset=range(u,.152,.836,.075)*range(y,y0,28.48)
      const z=back+.112+.411*(1.-v)-.097*inset+.052*at(y,29.153,.073)
      return [...place(x,y,z-e),(u0+(u1-u0)*u-1.1)/30.36,(26.989+v*(2.012+triangle*.718)-5.51)/24.74]
    }
    k.grid('schier',44,31,p)
    for(const [v0,v1]of [[.963,1],[1,1.03]])
      k.grid('stone',42,1,(u,t)=>p(u,v0+(v1-v0)*t,.034*t-.054),v0===1?0x71695b:0xeee6d7)
    k.grid('sheet',44,5,(u,t)=>[...p(u,1.021,1.439*t-.038).slice(0,3),u,t*.55],0xbdb6b0)
    for(const side of [0,1])k.grid('stone',2,31,(t,v)=>p(side,v,1.473*t),0xf8efde)
  }
}
function sculpt(k){
  const vox=unzlibSync(volume)
  if(vox.length!==175*145*2)throw Error('Old Town relief grid has changed')
  for(const [i,q]of [13.996,18.584].entries()){
    const [x,,z]=place(q,0,.826)
    const pier=(h,w,y,d=.738,col=0x9e8568)=>k.box('stone',x,y,z,w,h,d,col,a)
    pier(1.012,.792,6.06,.773,0x75624d)
    const profile=[[6.903,.391],[7.077,.41],[7.135,.34],[7.219,.367],
      [7.27,.308],[7.314,.338],[7.37,.304],[10.699,.249],[10.731,.281],
      [10.79,.264],[10.861,.318],[10.903,.294],[11.05,.389],[11.104,.419]]
    for(let j=1;j<profile.length;j++){
      const [y0,r0]=profile[j-1],[y1,r1]=profile[j]
      k.grid('shaft',34,1,(u,v)=>{
        const y=y0+v*(y1-y0),r=r0+v*(r1-r0),t=Math.PI*2*(u-.5)
        return [...place(q+r*Math.sin(t),y,.826+r*Math.cos(t)),.5+.46*Math.sin(t),(y-6.028)/6.352]
      },0xbba588)
    }
    for(const h of [-.286,.286]){
      const [cx,,cz]=place(q+h,11,1.117)
      k.lathe('stone',cx,cz,[[10.861,.105],[11.01,.171],[11.138,.166]],10,0x89755b)
    }
    pier(.173,.893,11.103,.87)
    pier(.17,.812,11.276,.861,0x836645)
    pier(.776,.652,11.415,.716,0xb4a283)
    pier(.153,.815,12.18,.876)
    pier(.146,.983,12.322,.972,0x907559)
    for(const [h,h1,w,r] of [[11.14,11.407,.401,.442],[11.42,12.186,.321,.366],[12.19,12.412,.401,.449]]){
      k.grid('shaft',2,1,(u,v)=>[...place(q+(u-.5)*2*w,h+v*(h1-h),.827+r),u,(h+v*(h1-h)-6.028)/6.352],0xb1a080)
    }
    const j=175*145*i
    for(const dir of [1,-1])k.grid('amort',174,144,(u,v)=>{
      const val=vox[j+Math.round(144*v)*175+Math.round(174*u)]
      const r=val/255
      const y=12.243+2.619*v
      const cx=i?18.45:13.956
      const dx=(u-.5)*(i?2.113:1.66)
      const arm=i>0?Math.max(0,.386-u)*.36:0
      const front=.864+arm+.341*r*dir+.161*range(v,.097,.39)*(i?u:(1-u))
      return [...place(cx+dx,y,front),(u+i)/2,v,val?(dir===1?1:.63):0]
    },0xffffff,true)
  }
}
function schierCorner(k){
  k.grid('bevel',92,286,(u,v)=>{
    const y=5.51+21.23*v,x=4.178*(u-.5),o=Math.abs(x)
    let d=.241+.318*round(x,0,1.942)*taper(y,11.36,11.72)
    for(const level of [11.528,16.326,20.984,26.316]){
      d+=.264*at(y,level,.126)+.157*at(y,level+.21,.053)
    }
    d+=recess(x,y,1.295,6.218,10.341,1.263)
    d+=recess(x,y,.741,12.422,14.929,.693)
    d+=recess(x,y,.781,17.041,19.542)+recess(x,y,.818,21.521,24.389)
    d+=.67*round(o,1.361,.367)*range(y,12.48,15.397)
    d+=.691*at(o,1.478,.287)*range(y,12.526,13.31)
    d+=.672*range(y,11.321,12.563)*at(o,0,1.873)
    d+=.495*at(y,16.027-.422*o*o,.245)*range(y,14.751,16.16)
    d+=.424*range(y,15.635,16.534)*at(o,0,1.715)
    d+=.213*at(o,1.463,.282)*range(y,10.588,11.321)
    return [...bevel(u,y,d),u,v]
  })
}
// Osvald Polívka's former insurance building. The left-hand pink frontage
// references the original U zlaté hvězdy. Both parts have the same IPR ID.
function gable(x){
  if(x<41.082)return 30.715
  if(x<47.31||x>58.044){
    const p=Math.abs(x-(x<47.31?44.084:60.438))
    if(p<1.479)return 30.061+.682*Math.max(0,1-p*.952)
    return Math.max(27.617,29.384-2.916*(p-1.479))
  }
  return 30.321
}
function crown(k){
  const profile=unzlibSync(outlines),statues=unzlibSync(figures)
  const trim=0xd9bd8f
  if(profile.length!==242*142*2||statues.length!==132*164*2)throw Error('Insurance gable projection')
  const roof=(q,y,d)=>place(q,y+.073,d+.041)
  k.quad('red',roof(47.269,31.03,-.989),roof(58.156,30.903,-1.215),
    roof(57.207,34.32,-2.747),roof(48.029,34.32,-2.494),0xb48d70,3.25,2.01)
  const plinth=(q,y,d,w,h,t,color)=>{const [x,,z]=place(q,y,d);k.box('stone',x,y,z,w,h,t,color,a)}
  // Two short plastered stacks. Use the two DSM footprints and keep
  // the light-coloured curved returns, dark coping and iron crossbar.
  for(const [q,d,w,b]of [[50.555,-8.217,2.91,1.76],[54.628,-8.252,2.21,1.88]]){
    const rings=[[33.91,-.042],[36.31,-.042],[36.418,-.024],[36.516,.034],[36.671,.067],
      [36.754,.079],[36.949,.047],[37.09,-.015],[37.214,-.057],[37.453,-.062]]
    for(const s of [1,-1]){
      k.grid('stone',1,rings.length-1,(u,t)=>{
        const [h,r]=rings[Math.round(t*(rings.length-1))]
        return place(q+(u-.5)*(w+2*r),h,d+s*(b*.5+r))
      },0xf6f3e4)
      k.grid('stone',1,rings.length-1,(u,t)=>{
        const [h,r]=rings[Math.round(t*(rings.length-1))]
        return place(q+s*(w*.5+r),h,d+(u-.5)*(b+2*r))
      },0xe9e6d9)
    }
    plinth(q,37.445,d,w+.156,.079,b+.141,0x6a6156)
    plinth(q,37.521,d,w-.124,.098,b-.14,0x847e73)
  }
  k.rib('stone',[place(51.759,37.148,-7.6),place(53.639,37.148,-7.61)],.019,0x4e443c,7)
  for(const i of [0,1]){
    const n=i*242*142
    k.grid('pediments',241,141,(u,v)=>{
      const q=(u-.5)*(i?9.643:10.582),x=q+(i?36.411:52.495)
      const y0=i?30.62:30.318,y=y0-.195+(i?6.117:5.285)*v
      const o=Math.abs(q),h=y-y0
      let z
      if(!i){
        const l=Math.hypot(q,Math.max(0,h))
        const cartouche=Math.hypot((o-3.971)/.52,(h-1.254)/.707)
        z=.42+.186*at(l,2.394,.198)-.173*(1-taper(l,1.996,2.098))
        z+=.343*at(o,3.94,1.01)-.237*(1-taper(cartouche,.88,1.107))
        z+=.482*round(o,.078,1.263)*taper(h,3.61,4.014)+.11*at(l,2.077,.047)
      }else{
        z=-.653+.224*at(o,0,2.101)+.26*at(o,0,.353)*range(h,.32,2.98)
        z+=.447*round(o,2.751,.754)*range(h,.379,2.456)
        z+=.165*at(o,1.251,.264)+.18*at(h,4.281,.177)+.262*at(h,.246,.184)
      }
      const id=n+Math.round(u*241)+242*Math.round(v*141)
      return [...place(x,y,z),u,(1+v-i)*.5,profile[id]?1:0]
    },0xffffff,true)
    const base=i?30.65:30.266
    plinth(i?36.392:52.495,base-.168,i?-1.21:-.48,i?9.63:10.463,.147,i?1.038:1.311,trim)
    if(!i)for(let m=0;m<53;m++){
      const x=47.414+m*.195
      k.rib('stone',[place(x,30.207,-.632),place(x,30.157,.565)],.073,0xa3593e,8)
    }
  }
  // Praha s požárem, the 4 × 2 m glass lunette. Keep its plane flat
  // inside a deep reveal, with two separate stone archivolts.
  const x0=52.495,y0=30.318
  for(const [r,depth,width,col]of [[2.012,.332,.021,0xb29569],[2.166,.564,.039,0xe8dfc9],[2.545,.603,.061,0xebdabe]]){
    k.rib('stone',Array.from({length:67},(_,j)=>place(x0+r*Math.cos(j*Math.PI/66),
      y0+r*Math.sin(j*Math.PI/66),depth)),width,col,7)
  }
  // Flanking groups. The photographs are taken from below. Model
  // volume and backs remain estimates from the observed silhouette.
  for(const i of [0,1]){
    const x=i?56.491:48.504
    plinth(x,32.524,-.176,.944,.204,1.167,0xb6a284)
    for(const dir of [-1,1])k.grid('rescue',131,163,(u,v)=>{
      const r=statues[132*164*i+Math.round(131*u)+132*Math.round(163*(1-v))]
      const q=x+(i?-.057:-.033)+(u-.5)*(i?1.941:2.096)
      const y=32.446+v*(i?2.699:2.813)
      return [...place(q,y,.467+dir*(r/255)*.421),.5*(u+i),v,r?dir===1?1:.58:0]
    },0xffffff,true)
  }
}
function insurance(x,y){
  const plaster=x<41.082
  const u=Math.abs(x-52.485)
  const roof=taper(y,27.267,27.461)
  let d=plaster?.248:.302
  const belt=(m,w,r)=>r*at(y,m,w)
  d+=belt(11.936,.097,.118)+belt(12.173,.125,.229)
    +belt(17.061,.115,.23)+belt(22.259,.113,.129)
    +belt(26.801,.105,.113)+belt(27.126,.155,.315)+belt(27.285,.086,.301)
    +belt(30.829,.133,.159)+belt(6.191,.161,.067)
  const axes=plaster?[[33.354,.704],[36.395,.719],[39.349,.675]]:
    [[44.098,1.32],[48.224,.647],[52.482,1.464],[56.728,.636],[60.614,1.326]]
  for(const [m,w] of axes){
    const q=x-m,p=Math.abs(q)
    if(p>w+.773)continue
    const paired=w>1.14
    if(y<11.88){
      d+=recess(q,y,plaster?(m===36.395?.415:1.341):w*1.286,5.623,plaster?11.046:10.493,plaster&&m===36.395?0:1.347)
    }else{
      const [b,t]=y<17.091?[12.934,15.732]:y<22.091?[17.884,20.714]:
        y<27.246?[22.597,25.226]:[27.227,29.982]
      d+=recess(q,y,w,b,t,plaster?0:y<17.091?.785:y>27.246?.63:.12)
      d+=.143*at(y,b-.061,.096)*at(p,0,w+.215)
      if(paired)d+=.168*at(q,0,.089)*range(y,b,t)
      if(plaster){
        const h=y<17?16.423:y<22?21.089:25.786
        d+=.154*at(y,h+.651*Math.max(0,1-p/1.109),.161)*at(p,0,1.285)
      }
    }
  }
  if(plaster){
    d+=.154*at(Math.abs(x-36.42),1.518,.198)*range(y,11.986,27.11)
    d+=.228*at(Math.abs(x-36.42),3.873,.246)*range(y,11.986,27.11)
    d+=.235*at(x,36.413,.511)*range(y,31.076,33.384)
  }else{
    const centre=range(u,0,5.397,.13)
    const col=at(u,4.551,.329)+at(u,2.581,.258)+at(u,5.615,.205)
    d+=.177*col*range(y,6.04,11.416)
    d+=.308*range(u,0,6.36)*range(y,11.449,13.239)
    d+=.322*at(y,11.804+1.295*round(u,0,2.276),.239)*at(u,0,2.467)
    d+=.571*at(u,2.97,.389)*range(y,12.78,14.319)
    d+=.417*centre*range(y,16.757,18.277)
    d+=.282*at(u,8.134,1.635)*range(y,16.802,18.092)
    d+=.927*at(u,0,1.992,.596)*range(y,16.998,22.657)
    d+=.291*at(u,1.464,.178)*range(y,16.97,22.668)
    d+=.31*at(u,0,2.328)*range(y,26.21,27.34)
    d+=.332*at(u,4.206,1.4)*range(y,17.23,27.23)
    d+=.28*at(u,5.238,.338)*range(y,22.397,26.311)
    d+=.126*at(u,0,1.94)*range(y,27.113,30.632)
    // Czech and EU banners on the photographed poles.
    d+=.418*at(u,5.53,.736)*range(y,18.268,24.536)
  }
  if(y>27.303)d=T.MathUtils.lerp(d,.321+(d-.292)*.316,taper(y,27.303,27.386))
  // Separate the stone cornice from the set-back windows above.
  if(plaster||x<47.284||x>58.123)d-=roof*.793
  return d
}

export function northDoor(x,z){
  if(x<644||x>701||z< -201||z> -157.18)return false
  const q=cs*(x-648)+sn*(z+159),d=-sn*(x-648)+cs*(z+159)
  if(q<1.1){
    const p=(x-644.75)*.98149+(z+160.5)*.19151
    const r=(z+160.5)*.98149-(x-644.75)*.19151
    return p>-.23&&p<4.29&&r>-.2&&r<.436
  }
  if(q>63.764||d<-.1||d>1.374)return false
  const post=Math.min(Math.abs(q-13.996),Math.abs(q-18.584))
  return d<.466||Math.hypot(post,d-.826)<.626||q>46.506&&q<58.309&&d<.742
}
export async function northRow(prague){
  const group=new T.Group()
  group.name='老城广场北侧 · 希尔楼与市保险宫'
  const materials={}
  await Promise.all(Object.entries({schier:white,amort:bronze,bevel:corner,ministry,sheet,red,shaft,pediments,rescue}).map(async([key,url])=>{
    const map=await new T.TextureLoader().loadAsync(url)
    if(key==='sheet'||key==='red')map.wrapT=map.wrapS=T.RepeatWrapping
    map.anisotropy=12;map.colorSpace=T.SRGBColorSpace
    materials[key]=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,side:T.DoubleSide,vertexColors:true})
  }))
  materials.stone=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const k=workshop(materials,group.name)
  k.grid('schier',391,283,(u,v)=>{
    const x=1.1+30.357*u,y=5.514+20.962*v
    return [...place(x,y+slope(x)*v,schier(x,y)),u,(y-5.51)/24.74]
  })
  k.grid('schier',158,1,(u,t)=>{
    const x=1.1+30.357*u
    return [...place(x,26.476+slope(x),schier(x,26.476)-t*.839),u,.8475]
  })
  northRoof(k)
  dormers(k)
  schierCorner(k)
  sculpt(k)
  crown(k)
  for(const [l,r,n]of [[31.457,41.082,121],[41.082,47.303,82],[47.303,58.044,143],[58.044,63.764,72]]){
    const front=(x,y,away=0)=>[...place(x,y,insurance(x,y)-away),(x-31.457)/32.307,(y-5.31)/30.17]
    k.grid('ministry',n,391,(u,v)=>{
      const x=l+(r-l)*u,y=5.31+v*30.264,b=gable(x)
      return [...front(x,Math.min(y,b)),+(y<b+.096)]
    },0xffffff,true)
    k.grid('ministry',n,2,(u,v)=>{
      const x=l+(r-l)*u
      return front(x,gable(x),v*.933)
    },0xd4d3d1)
    for(const x of [l+.002,r-.002])k.grid('ministry',2,99,(u,v)=>front(x,5.31+v*(gable(x)-5.31),u*1.016))
  }
  k.finish(group)
  for(const m of group.children){
    m.receiveShadow=true
    m.castShadow=m.material===materials.stone||m.material===materials.amort
  }
  prague.group.add(group)
  return(n,camera)=>{
    const {x,z}=camera.position
    group.visible=(x-672)**2+(z+178)**2<615**2
    for(const [key,m] of Object.entries(materials)){
      const t=key==='amort'?.375:key==='ministry'?.312:.217
      const lime=key==='schier'||key==='bevel'||key==='ministry'||key==='pediments'
      const sky=lime?.318*(1-n):.05
      m.emissive.setRGB(sky+n*t,sky*.931+n*t*.612,sky*.833+n*t*.332)
      if(key==='stone')m.emissive.setRGB(.021+n*.045,.014+n*.025,.007+n*.012)
    }
  }
}
