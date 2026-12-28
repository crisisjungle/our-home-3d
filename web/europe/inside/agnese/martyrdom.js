// Sant'Agnese. Dimensions are in metres and refer to the south wall
// evidence (Annali fig.2, Chabe01 12 / 13 and Dall’Orto 5873 / 5874). The blocked returns
// of the entablature and the concealed back of the altar are estimates.
import study from './martyrdom.json' with {type:'json'}
import carved from './martyrdom.bin'
import trim from './marmi.json' with {type:'json'}
import surface from './marmi.bin'
import {ivory,soft,shadow,black,rust,pi,mix,both} from '../tecla/stonework.js'
import {kneeler} from './kneeler.js'
import {attic} from './attic.js'
import {grille} from './grille.js'
import {makeStone} from './stone.js'

const p=trim.measures
const h=p.sill,base=h+p.foot,neck=base+p.ss,top=neck+p.cap
export const agnes={z:24,half:3.117,d:3.819,gate:p.gate,gateR:p.gateWidth}

function baseCourse(a){
  const {block,surround,courses,tablet,rib,k,at,depth}=a
  // Narrow granite riser of the railing, black lower panels flanking
  // a white mensa and a continuous band of running wave scrolls.
  for(const [lo,hi,r,d,c] of [
    [.001,.077,1.671,3.821,shadow],[.077,.146,1.684,3.797,soft],
    [.003,.38,3.111,1.008,shadow],[.145,.277,1.504,2.681,ivory],
    [.277,.406,1.291,2.169,soft],[.379,1.568,3.11,.868,ivory],
    [1.566,h-.17,3.011,.876,soft]
  ])block(-r,r,lo,hi,.01,d,c)
  for(let i=0;i<3;i++){
    const x0=-1.641+i*1.094
    k.grid(a.mat,1,1,(u,v)=>at('riser'+i,x0+1.094*u,.003+.145*v,3.823,u,v,1.271))
    k.grid(a.mat,1,1,(u,v)=>at('tread'+i,x0+1.094*u,.149,mix(3.801,3.483,v),u,v,1.146))
  }
  courses(0,3.112,.039,[[.368,.427,1.004,soft],[.427,.466,1.048,ivory],
    [1.304,1.338,.938,shadow],[1.338,1.383,.986,ivory],[1.383,1.49,.958,soft],
    [1.49,1.527,1.017,soft],[1.527,1.581,1.044,ivory],[1.581,1.604,1.001,soft]])
  // Running wave, p.204 fig.9. A turn of just over two revolutions
  // contracts into the middle of each volute. The tangent connects to
  // the low edge of the next one in the same stone band.
  for(let j=0;j<32;j++){
    const x=(j-15.5)*.193
    const scroll=[[x+.084,1.388,.963],[x+.059,1.412,.963],[x+.019,1.476,.963]]
    for(let i=0;i<=23;i++){
      const t=i/23,r=.048*(1-.94*t)
      scroll.push([x-r*Math.sin(4.25*pi*t),1.436+r*Math.cos(4.25*pi*t),.962])
    }
    rib(scroll,.0048,shadow,'dusk',4)
    rib(scroll.map(([u,v,d])=>[u,v-.0055,d+.003]),.0024,ivory,'dusk',3)
  }
  for(const sign of both){
    for(const [u,w] of [[2.747,.551],[2.137,.51],[1.416,.726]])
      surround(u*sign,.489,.881,w,.791,.016)
    const axes=[p.cx,1.704,2.247,p.outside]
    const mark=sign<0?'L':'R'
    for(const [j,x0] of axes.entries()){
      const x=x0*sign,r=[.267,.244,.224,.236][j],d=[1.083,1.028,.969,1.034][j]
      block(x-r,x+r,1.582,h-.079,.127,d-.018,ivory)
      const key=['inside'+mark,sign<0?'left slab':'right slab',null,'side'+mark][j]
      if(key)tablet(key,x-r*.828,x+r*.824,1.658,h-.167,d,1.398)
      surround(x,1.64,d+.004,1.69*r,h-1.795,.013)
      if(j===2){
        for(const side of both)surround(x+side*.147,2.248,d+.007,.042,.046,.008)
        surround(x,1.722,d+.003,.265,.488,.012,ivory)
      }
    }
  }
  courses(0,p.outer-.045,.119,[[h-.16,h-.123,1.004,soft],
    [h-.123,h-.091,1.039,ivory],[h-.091,h-.056,1.051,soft,.03],
    [h-.056,h-.032,1.077,ivory,.047],[h-.032,h,p.trim,ivory,.028]])
  block(-.861,.861,1.571,h-.044,.208,1.019,ivory)
  tablet('central slab',-.641,.641,1.744,2.187,1.043,1.493)
  surround(0,1.732,1.052,1.289,.467,.021)
  surround(0,1.641,1.069,1.407,.589,.027)
  surround(0,1.596,1.044,1.511,.694,.025,soft)
  block(-1.073,1.073,.386,1.374,.814,1.947,ivory)
  courses(0,1.076,.881,[[.393,.46,1.987,soft],[.46,.54,1.956,ivory],
    [1.244,1.283,1.961,soft],[1.283,1.334,1.989,ivory,.051],[1.334,1.385,2.002,soft,.064]])
  surround(0,.569,1.954,1.897,.629,.023)
  // Giovanni Strazza, 1863. The complete 2022 view has no candles.
  // The upper third of this front is concealed by the iron crest in
  // that photograph. Its unsupported areas stay flat and unfigured.
  const [w,n]=trim.fields.strazza
  k.grid(a.mat,w-1,n-1,(u,v)=>at('strazza',mix(-.927,.927,u),
    mix(.551,1.269,v),1.979+depth('strazza',u,v),u,v,5.82))
  surround(0,.543,1.981,1.883,.735,.016)
  surround(0,.515,1.968,1.937,.776,.011,soft)
}

function columns(a){
  const {block,shaft,capital,lathe,portrait,tablet,surround,ring}=a
  for(const [i,u] of [-p.outside,-p.inside,p.inside,p.outside].entries()){
    block(u-.229,u+.229,h,top+.001,.046,.296,shadow)
    block(u-.246,u+.246,h,h+.057,.431,1.081,black)
    lathe(u,p.dc,[[h+.049,.229],[h+.067,.226],[h+.089,.207],
      [h+.112,.184],[h+.132,.193],[h+.154,.181],[base,.168]],black,'dusk',18)
    shaft('shaft'+i,u,p.dc,.179,base,neck,0xd4c7bb)
    lathe(u,p.dc,[[neck-.041,.16],[neck-.026,.166],[neck-.001,.152],[neck+.037,.171]],black,'dusk',16)
    capital('acanthus'+i,u,p.dc,neck,top)
  }
  for(const sign of both){
    const u=sign*p.ax
    block(u-.437,u+.437,h,top,.017,.237,shadow)
    block(u-.308,u+.308,h,h+.141,.226,1.124,soft)
    block(u-.255,u+.255,h+.138,h+.249,.244,1.101,ivory)
    surround(u,h+.074,1.115,.476,.119,.013)
    tablet(sign<0?'ambrose':'satyrus',u-.231,u+.223,h+.154,h+.241,1.116,.978)
    tablet(sign<0?'tabletL':'tabletR',u-.235,u+.239,4.554,5.438,.281,1.051)
    surround(u,4.559,.297,.49,.91,.018)
    surround(u,5.549,.322,.421,.254,.019)
    tablet(sign<0?'sideL':'sideR',u-.174,u+.174,5.591,5.769,.312,.776)
    ring(u,h+p.oy,.308,.126,.125,.013,soft)
    portrait(sign<0?'bishop':'deacon',19,1.025)
  }
}
function scene(a){
  const {block,k,depth,at,rib}=a
  const [w,n]=study.fields.martyrdom
  block(-.871,.871,h,top,.001,.495,soft)
  block(-.887,.887,h,h+.056,.402,1.106,ivory)
  block(-.851,.851,h+.043,h+.085,.377,1.07,ivory)
  const low=h+.062,high=top-.027
  k.grid(a.mat,w-1,n-1,(u,v)=>{
    const d=depth('martyrdom',u,v)
    // Camera at the nave side of the grille. Move the raised parts along
    // the observed ray instead of smearing their outlines over the lower
    // edge. The two image planes share the same sightline within a few cm.
    const s=(6.97-d)/(6.97-.778)
    const x=-.227+((2*u-1)*.834+.227)*s
    const y=1.62+(mix(low,high,v)-1.62)*s
    // The two front views show a deep reveal beneath the cornice.
    const shadow=1-.278*Math.min(1,Math.max(0,(y-3.71)/1.085))
    return at('martyrdom',x,y,d,u,v,1.244*shadow)
  },0xffecd3)
  for(const sign of both){
    const x=sign*.868
    block(x-.039,x+.039,h,top,.338,.797,soft)
    rib([[x,h+.055,.792],[x,top,.792]],.023,ivory)
  }
}
function terms(a){
  const {block,portrait,k,courses,at,rib}=a
  const lo=h+.176,hi=h+p.dy
  for(const [i,sign] of both.entries()){
    const x=sign*p.cx
    block(x-.166,x+.166,h,top+.03,.028,.823,soft)
    block(x-.196,x+.196,hi-.093,top+.072,.193,1.037,soft)
    courses(x,.145,.517,[[h,h+.046,1.186,ivory,.023],
      [h+.046,lo,1.121,soft],[hi-.016,hi+.025,1.179,ivory,.034]])
    k.grid('dusk',17,7,(u,v)=>{
      const t=u*2*pi
      return [...a.point(x+Math.sin(t)*(.114+.036*v),mix(lo,hi,v),.914+.137*Math.cos(t)),u,v]
    },ivory)
    k.grid(a.mat,36,9,(u,v)=>{
      const r=.111+.027*v+.039*v**9
      return at('flute',x+(2*u-1)*r,mix(lo-.006,hi,v),
        p.da-.056+.071*v**7+.011*Math.cos(12*pi*u),u,v)
    })
    portrait(i?'termR':'termL',18,1.02)
    rib([[x-sign*.159,hi+.293,1.082],[x-sign*.234,hi+.627,1.022],
      [x-sign*.271,hi+1.073,1.042],[x-sign*.205,hi+1.308,1.087]],
    [.057,.086,.064,.047],soft)
  }
}
function pediment(a){
  const {block,courses,rake,face,k,at,depth}=a
  courses(0,3.099,.024,[[top,6.114,1.021,ivory],[6.114,6.174,1.093,soft,.06],
    [6.174,6.222,1.103,ivory,.084],[6.222,6.273,1.073,soft,.057],
    [6.273,6.566,1.018,rust],[6.566,6.632,1.076,ivory,.043],
    [6.632,6.69,1.104,soft,.069],[6.69,6.873,1.043,shadow,.084],
    [6.873,6.907,1.171,soft,.131],[6.907,6.968,1.191,ivory,.14]])
  // The porphyry band is interrupted by projecting stone brackets.
  for(const [x,X] of [[-3.088,-1.287],[-.919,.919],[1.287,3.088]]){
    face('frieze',x,X,6.276,6.568,1.026,[0,1,0,1],.741)
    face('dentils',x,X,6.598,6.667,1.09,[0,1,0,1])
  }
  for(let j=-17;j<=17;j++){
    const x=j*.18
    block(x-.049,x+.049,6.707,6.876,1.004,1.127,ivory)
  }
  for(const sign of both){
    const x=sign*p.cx
    courses(x,.18,.41,[[top-.046,top+.023,1.371,soft,.025],
      [top+.021,6.116,1.423,ivory,.051],[6.116,6.192,1.346,soft,.031],
      [6.192,6.24,1.394,ivory,.038],[6.24,6.568,1.357,rust,.019],
      [6.568,6.647,1.403,ivory,.058],[6.647,6.867,1.454,shadow,.091],
      [6.866,6.925,1.494,soft,.131],[6.925,7.029,1.528,ivory,.156]])
    face('bracket',x-.159,x+.159,6.133,6.217,1.411,[0,1,0,1])
    face(sign<0?'marbleL':'marbleR',x-.158,x+.158,6.259,6.54,1.368,[0,1,0,1])
    for(let i=0;i<5;i++){
      const z=x+(i-2)*.097
      block(z-.027,z+.027,6.669,6.882,1.424,1.49,soft)
    }
  }
  block(-1.497,1.497,7.023,7.115,.224,1.525,ivory)
  // The large central flower is on the underside of the projection.
  const [w,h]=trim.fields.soffit
  k.grid(a.mat,w-1,h-1,(u,v)=>at('soffit',mix(-.792,.792,u),
    6.891-depth('soffit',u,v),mix(1.172,1.522,v),u,v,1.093))
  for(const q of both){
    const lo=q<0?-1.478:.791,hi=q<0?-.791:1.478
    k.grid(a.mat,10,5,(u,v)=>at('fascia',mix(lo,hi,u),6.846,
      mix(1.215,1.539,v),q<0?.234*u:.766+.234*u,v,1.373))
  }
  for(const sign of both){
    const left=sign<0?-1.581:.533,right=sign<0?-.533:1.581
    for(const [dy,h,d,col] of [
      [0,.111,1.271,shadow],[.106,.031,1.378,soft],
      [.137,.082,1.417,ivory],[.218,.063,1.349,rust],
      [.279,.071,1.461,soft],[.348,.034,1.507,ivory]
    ]){
      const curve=t=>{
        const f=sign<0?t:1-t
        return 7.101+.892*f-.286*f*f+dy
      }
      rake(left,right,curve,u=>curve(u)+h,.363,d,col,12)
    }
    const low=t=>7.098+.892*t-.286*t*t
    k.grid(a.mat,16,1,(u,v)=>{
      const t=sign<0?u:1-u
      const y=mix(7.095,low(t)+.004,v)
      return at(sign<0?'left pediment':'right pediment',mix(left,right,u),y,1.228,u,v,1.026)
    })
    for(let i=0;i<8;i++){
      const t=i/8
      const u=sign*(1.493-t*.937)
      const y=7.109+.815*t-.292*t*t
      block(u-.03,u+.03,y-.049,y+.031,1.196,1.335,ivory)
    }
  }
}
export function santaAgnese(k){
  const a=makeStone(k,agnes.z,'agnesCarving',trim,surface,1.548)
  baseCourse(a)
  columns(a)
  scene(makeStone(k,agnes.z,'agneseMarble',study,carved,1.759))
  terms(a)
  pediment(a)
  attic(a,trim.profiles)
  kneeler(a)
  grille(a,p.gateWidth,p.gate,p.rail)
}
