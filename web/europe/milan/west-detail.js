// Project the photographed reliefs back onto the corresponding elements,
// with one image coordinate system for the complete central entrance.
import atlas from './west-carvings.json' with {type:'json'}
import {arch,curve,HALF,marble,trim,lintel,shade,dark,CAND,METAL,DOOR,PORTICO,DECOR} from './stone.js'
import {bud} from './carving.js'
import {flower} from './foliage.js'
import {panelSurvey,height as sampleHeight} from './pier-pair.js'
import {pediment} from './fronton.js'
import {doorFrame} from './jamb.js'
import {portalCarvings} from './portal-carvings.js'

const unit=(u,v)=>[u/atlas.size[0],1-v/atlas.size[1]]
const gateUV=(u,v)=>[(u-atlas.portal[0])/(atlas.portal[2]-atlas.portal[0]),1-(v-atlas.portal[1])/(atlas.portal[3]-atlas.portal[1])]

// Each row is contiguous along local X. A smooth vertex normal between
// relief samples keeps highlights continuous at shallow viewing angles.
function patch(b,key,x0,x1,y0,y1,z,height,type=DECOR,bounds,survey){
  const {rect,grid,depth,levels,range}=atlas.tiles[key]
  const [u,v,a,d]=rect
  const [m,n]=grid,portal=type!==DECOR
  const scale=[.022,.21,1][b.level]
  const width=Math.max(bounds?6:1,Math.round((survey?.n||m)*scale))
  const rows=Math.max(bounds?9:1,Math.round((survey?.m||n)*scale))
  const rings=[],uv=[]
  const first=b.uv.length
  for(let i=0;i<=rows;i++){
    const t=i/rows,h=y1+(y0-y1)*t
    const [left,right]=bounds?bounds(t):[0,1]
    const row=[]
    for(let j=0;j<=width;j++){
      const s=left+(right-left)*j/width
      const at=Math.round(t*n)*(m+1)+Math.round(s*m)
      const relief=levels?levels.indexOf(depth[at])/(levels.length-1):parseInt(depth[at],16)/15
      const taper=Math.min(1,j*.8,(width-j)*.8,i*.8,(rows-i)*.8)
      const px=x0+(x1-x0)*s
      const rise=relief*(range||height)*taper*(b.level===2?1:.47)
      if(levels){
        // Project the frontal photo along the rays used to recover the
        // relief. Do not stamp the visible riser onto the bottom rail.
        const scale=(rise-.098)*Math.min(1,i/5,(rows-i)/5,j/3,(width-j)/3)/20.4
        row.push([px*(1-scale),h-(h-1.61)*scale,z+rise])
      }else if(survey){
        // Only the fine modulation (under one centimetre) is inferred
        // from the photograph. The larger forms use actual first hits.
        row.push([px,h,sampleHeight(survey,s,t)+(relief-.5)*.019*taper])
      }else row.push([px,h,z+rise])
      uv.push(...(portal?gateUV(u+(a-u)*s,v+(d-v)*t):unit(u+a*s,v+d*t)),type)
    }
    rings.push(row)
  }
  b.skin(rings,0xffffff,type,false)
  for(let i=0;i<uv.length;i++)b.uv[first+i]=uv[i]
}

export function mainPortal(b){
  b.box(0,5.16,-.002,5.11,10.44,.326,0x342e27,METAL)
  patch(b,'bronze',-2.5,2.5,0,10.3,.164,.063,DOOR)
  doorFrame(b,gateUV)
  pediment(b)
  if(b.level)portalCarvings(b,gateUV)
}

export function inscription(b){
  // Return both sides of the tablet around the real semicircular head.
  const [u,v,w,h]=atlas.tiles.inscription.rect
  const n=[6,10,18][b.level],r=1.715,spring=24.925
  const header=30.604,shoulder=28.914
  const uv=(x,y,scale=1)=>unit(u+201+x*scale,v+502-(y-20.094)*267/6.546)
  const boundary=[[r,20.094],...arch(0,spring,r*2,r,n).slice(n).reverse(),[0,27.272],[0,shoulder]]
  for(const sign of [-1,1]){
    const side=sign*2.959
    for(let i=1;i<boundary.length;i++){
      const [x,y]=boundary[i-1],[a,c]=boundary[i]
      const points=[[side,y],[sign*x,y],[sign*a,c],[side,c]]
      b.face(...points.map(([u,v])=>[u,v,.276]),0xffffff,DECOR,points.map(([u,v])=>uv(u,v,55)))
    }
    const p=[[0,shoulder],[sign*3.573,shoulder],[0,header]]
    b.face(...p.map(([x,y])=>[x,y,.276]),null,0xffffff,DECOR,
      [unit(u+201,v+108),unit(u+201+sign*199,v+108),unit(u+201,v+19)])
    const edge=side-sign*.083
    b.box(edge,24.485,.086,.174,8.852,.281,lintel,CAND)
    b.box(edge,28.847,.353,.771,.138,.517,trim,CAND)
    b.pin(sign*2.168,20.322,.319,6.62,.078,.081,trim,6)
    b.pin(sign*2.334,20.322,.289,6.72,.068,.056,lintel,5)
  }
  b.band([[-3.578,shoulder],[0,header],[3.578,shoulder]],.426,.069,.31,trim)
  b.box(0,27.272,.366,4.572,.072,.176,marble)
}

// Return the photographed jambs, leaving the centre open for roundLight.
export function classicalWindow(b){
  if(!b.level)return
  const r=1.23,spring=16.907
  for(const s of [-1,1]){
    b.box(2.883*s,18.933,.061,1.055,.851,.049,marble,CAND)
    b.box(1.076*s,18.898,.106,.153,.81,.179,lintel,CAND)
  }
  b.band(arch(0,spring,2*r+.239,r+.119,12),.183,.033,.304,lintel)
  for(const k of [-1,1]){
    const u=k*1.824
    b.box(u,15.628,.166,.457,5.318,.311,marble,CAND)
    b.box(u,13.084,.209,.624,.239,.489,trim)
    b.box(u,17.815,.215,.508,.761,.512,lintel)
    b.box(u,18.284,.311,.668,.147,.713,trim)
    if(b.level===2){
      b.pin(u-k*.169,13.107,.336,4.405,.052,.057,trim,6)
      b.pin(u+k*.169,13.107,.336,4.405,.052,.057,trim,6)
      flower(b,u,17.846,.52,.153)
    }
  }
  b.box(0,18.53,.179,4.341,.156,.44,trim)
  for(const k of [-1,1])b.box(k*1.891,19.16,.198,1.591,.287,.614,marble)
}

function panel(b,key,x,y,z,w,h){
  b.box(x,y,z-.042,w+.14,h+.112,.157,shade,CAND)
  patch(b,String(key),x-w/2,x+w/2,y-h/2,y+h/2,z+.054,.089)
  if(!b.level)return
  for(const s of [-1,1]){
    b.box(x+s*(w*.5+.034),y,z+.085,.083,h+.162,.19,marble,CAND)
    b.box(x,y+s*(h*.5+.043),z+.093,w+.216,.096,.216,marble,CAND)
    if(b.level===2){
      b.pin(x+s*(w*.5+.095),y-h/2,z+.137,h,.032,.032,trim,4)
      b.box(x,y+s*(h*.5+.129),z+.069,w+.249,.053,.207,trim,CAND)
    }
  }
}

// Plates XVII–XIX show a triplet of trefoils on every plinth. Small
// projecting heads support the two inner springings, leaves the ends.
function plinthFrieze(b,x){
  const spring=3.901,step=.829,z=3.002
  for(const j of [-1,0,1]){
    const u=x+j*step
    b.band(arch(u,spring,step,.393,5),z,.039,.252,lintel)
    if(b.level!==2)continue
    b.band(arch(u,spring,step-.084,.337,5),z+.071,.017,.128,trim)
    const p=curve([u-.323,spring],[u-.338,spring+.145],[u-.215,spring+.205],[u-.103,spring+.119],4)
    const mid=curve([u-.103,spring+.119],[u-.184,spring+.366],[u+.184,spring+.366],[u+.103,spring+.119],8)
    b.band([...p,...mid.slice(1),...p.slice(0,-1).reverse().map(([a,y])=>[2*u-a,y])],z+.032,.022,.169,marble)
  }
  for(const e of [-1,1]){
    const a=x+e*step*.5
    b.shaft(a,3.768,z+.059,[[0,.062],[.039,.106],[.178,.096],[.217,.124]],6,marble)
    if(b.level!==2)continue
    b.shaft(a,3.795,z+.143,[[0,.016],[.056,.058],[.111,.077],[.142,.047]],7,marble,0,CAND)
    b.rod([a,3.911,z+.196],[a,3.856,z+.225],.013,trim,4,.019)
    for(const s of [-1,1]){
      b.rod([a,3.906,z+.195],[a+s*.062,3.923,z+.195],.014,marble,4)
      b.rod([a+s*.064,3.918,z+.15],[a+s*.082,3.814,z+.151],.022,lintel,4,.028)
    }
    for(const k of [-1,0,1]){
      const c=x+e*step*1.5
      b.sweep([[c,3.891,z-.048],[c+k*.068,3.842,z+.091],[c+k*.107,3.926,z+.171]],
        [.044,.051,.022],marble,CAND,5,1)
    }
  }
}
export function westPanels(b,columns){
  const positions=columns.slice().reverse().map(x=>-x).concat(columns)
  for(let i=0;i<positions.length;i++){
    const x=positions[i]
    if(i>=3&&i<=6){
      for(const top of [0,10]){
        const n=i+top,q=panelSurvey((i<5?9-i:i)+top),c=x>0?q.x:-q.x
        patch(b,String(n),c-q.w/2,c+q.w/2,q.y-q.h/2,q.y+q.h/2,3.234,top?.347:.205,DECOR,null,panelSurvey(n))
        if(!top&&b.level)b.at(0,-.079,.559,0,v=>plinthFrieze(v,c))
      }
      continue
    }
    panel(b,i,x,2.971,2.866,1.549,1.254)
    if(i!==0)panel(b,i+10,x,5.963,2.861,1.389,1.086)
    if(b.level)plinthFrieze(b,x)
  }
}
export function smallLintel(b,x){
  if(Math.abs(x)<20)panel(b,x<0?20:21,x,7.896,.601,1.857,1.107)
}

// The west overview shows two open side entrances with dark vestibules.
// The wood panels, grating and lintel follow the open Ambrose-door detail.
// Only the visible Ambrosian bronze is used. The opposite leaf remains
// dark as in the overview, without transplanting any narrative panels.
export function sideRecess(b,north){
  const wood=0x522f21,edge=0x754b35,brass=0xab9159
  b.box(0,3.45,-1.424,3.25,6.907,.114,0x181413,METAL)
  b.box(0,-.065,-.365,3.295,.141,2.186,lintel,CAND)
  b.box(0,5.47,-.309,3.249,2.914,.126,0x241c17,METAL)
  b.box(0,3.94,-.163,3.25,.259,.303,wood,METAL)
  if(!b.level)return
  for(const s of [-1,1]){
    b.box(s*1.524,3.43,-.433,.202,6.857,.591,wood,METAL)
    b.box(s*1.359,1.891,-.292,.14,3.786,.163,edge,METAL)
    b.box(s*1.591,3.354,.014,.104,6.714,.266,0x36413a,METAL)
    b.at(s*1.281,0,-.365,-s*1.197,v=>{
      const cx=-s*.576
      v.box(cx,1.905,0,1.147,3.813,.093,wood,METAL)
      for(const [y,h] of [[.449,.623],[1.788,1.739],[3.211,.812]]){
        v.box(cx,y,.048,.846,h,.061,edge,METAL)
        v.box(cx,y,.084,.76,h-.097,.032,0x412a21,METAL)
      }
      v.box(-s*1.021,1.081,.119,.063,.223,.063,brass,METAL)
    })
  }
  // The bronze is folded back against the reveal in the open view.
  // The published close-up ends partway up the leaf. Continue only the
  // sheet and frame beyond that line without inventing additional scenes.
  if(north)b.at(1.227,0,-.251,-HALF+.236,v=>{
    v.box(.531,3.432,-.061,1.073,6.874,.136,0x37403a,METAL)
    patch(v,'ambrose',.006,1.057,.037,4.539,.013,.056)
    for(const x of [.014,1.047])v.box(x,3.432,.041,.042,6.864,.128,0x5e6050,METAL)
    for(const h of [4.56,6.774])v.box(.529,h,.035,1.056,.061,.102,0x696555,METAL)
  })
  for(const s of [-1,1]){
    const p=[]
    for(let i=0;i<23;i++){
      const t=i/22,r=.272-.231*t,a=1.42+7.84*t
      p.push([s*(1.285+r*Math.cos(a)),6.529+r*Math.sin(a)])
    }
    b.band(p,.231,.047,.292,marble)
    b.box(s*1.545,6.34,.151,.174,1.052,.372,lintel)
    b.box(s*1.419,6.801,.213,.572,.175,.431,trim)
  }
  b.box(0,3.772,-.181,2.721,.084,.241,edge,METAL)
  b.box(0,3.806,-.024,.998,.073,.051,brass,METAL)
  if(b.level===2){
    for(let i=-15;i<=15;i++)b.box(i*.091,5.423,-.23,.013,2.878,.025,0x44372e,METAL)
    for(let i=0;i<=29;i++)b.box(0,4.112+i*.091,-.216,2.799,.012,.012,0x44372e,METAL)
    for(const x of [-1.35,1.35]){
      b.pin(x,.091,-.108,3.682,.031,.031,edge,5,METAL)
      for(const y of [.35,1.927,3.261])b.pin(x,y,-.063,.144,.028,.026,brass,5,METAL)
    }
  }
}
