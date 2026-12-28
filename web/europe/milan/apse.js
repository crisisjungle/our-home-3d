import {ShapeUtils,Vector2} from 'three'
import {arch,oval,curve,marble,lintel,trim,shade,CAND,METAL,EAST_STONE,INCLINED_STONE} from './stone.js'
import {bud} from './carving.js'
import {flower} from './foliage.js'

// Ten equal bays to the parapet between each pair of corner piers.
// Preserve the negative space below and around the open trefoil.
// Profile stations on the rectifications in ornamentSurvey.py.
const mirror=right=>right.slice(1).reverse().map(([x,y])=>[-x,y]).concat(right)
function cusp(n){
  return mirror(curve([0,2.219],[.072,2.19],[.105,2.113],[.064,2.064],n)
    .concat(curve([.064,2.064],[.179,2.008],[.167,1.898],[.132,1.865],n).slice(1))
    .concat(curve([.132,1.865],[.196,1.911],[.26,1.884],[.293,1.802],n).slice(1))
    .concat(curve([.293,1.802],[.44,1.843],[.538,1.724],[.569,1.579],n).slice(1)))
}
function cutouts(n){
  const drop=curve([0,2.91],[.024,2.846],[.095,2.741],[0,2.718],n)
  const holes=[drop.concat(drop.slice(1,-1).reverse().map(([x,y])=>[-x,y]))]
  for(const [x,y] of [[0,2.612],[.098,2.513],[0,2.414],[-.098,2.513]]){
    holes.push(oval(x,y,.047,.044,n*2).slice(1))
  }
  for(const s of [-1,1]){
    holes.push([[.146,2.363],[.181,2.431],[.215,2.446],[.236,2.439],
      [.246,2.403],[.274,2.301],[.202,2.335]].map(([x,y])=>[s*x,y]))
    holes.push([[.159,2.132],[.233,2.083],[.353,1.963],[.294,1.982],
      [.263,1.932],[.236,1.995],[.195,1.981],[.213,2.052]].map(([x,y])=>[s*x,y]))
  }
  return holes
}
function tympanum(b){
  const n=[2,3,5][b.level],mouth=cusp(n)
  const poly=mouth.concat([[.617,1.582],[0,3.359],[-.617,1.582]])
  const holes=b.level?cutouts(n):[]
  const contour=p=>p.map(([x,y])=>new Vector2(x,y))
  const flat=poly.concat(holes.flat())
  const pt=(i,z)=>[...flat[i],z]
  for(const [i,j,k] of ShapeUtils.triangulateShape(contour(poly),holes.map(contour))){
    b.face(pt(i,.099),pt(j,.099),pt(k,.099),null,marble)
    b.face(pt(i,-.095),pt(k,-.095),pt(j,-.095),null,shade)
  }
  for(const loop of [poly,...holes])for(let j=0;j<loop.length;j++){
    const a=loop[j],c=loop[(j+1)%loop.length]
    b.face([...a,.099],[...a,-.095],[...c,-.095],[...c,.099],lintel,CAND)
  }
  // The ogee is one continuous course. A second bead follows the
  // cusps themselves, leaving the central and paired side lights clear.
  b.band(arch(0,1.572,1.163,.714,2*n),.109,.024,.074,trim)
  if(b.level===2)b.band(mouth,.103,.013,.034,marble,CAND,false)
}

function finial(b,y,z){
  b.shaft(0,y,z,[[0,.073],[.049,.095],[.184,.077],[.193,.151],[.254,.149],
    [.285,.101],[.459,.115],[.487,.091],[.579,.079]],6,marble)
  if(b.level===1){
    bud(b,0,y+.334,z,.181)
    return
  }
  flower(b,0,y+.446,z+.078,.134)
  for(const s of [-1,1]){
    flower(b,.166*s,y+.447,z,.116)
    bud(b,s*.171,y+.502,z,.068)
  }
  bud(b,0,y+.536,z,.109)
}

function blindTrefoil(b){
  // Stepped rectangular recess around the lower finial.
  b.box(0,.803,.095,1.431,.061,.348,marble)
  b.box(0,.715,.137,1.219,.043,.154,trim)
  b.box(0,.01,.132,1.228,.064,.161,marble)
  for(const s of [-1,1]){
    const x=s*.703
    b.box(s*.584,.366,.132,.052,.708,.159,trim)
    const ogee=curve([x,-1.11],[x,-.24],[s*.284,-.406],[0,.074],8)
    b.band(ogee,.154,.055,.173,marble)
    if(b.level===2){
      b.band(ogee.map(([u,y])=>[u*.884,y-.057]),.222,.025,.076,trim)
      b.band(curve([s*.567,-.752],[s*.562,-.459],[s*.219,-.543],[s*.279,-.296],5),
        .199,.024,.129,trim)
      b.band(arch(.31*s,-.954,.559,.311,5),.186,.036,.121,marble)
      bud(b,s*.175,-.022,.2,.079)
    }
  }
  finial(b,.065,.222)
  if(b.level===2){
    b.band(arch(0,-.582,.492,.355,5),.187,.029,.115,marble)
    bud(b,0,-.983,.183,.064)
  }
}

function parapetBay(b){
  b.box(0,.341,.005,1.436,.893,.234,shade)
  b.box(0,.898,.027,1.438,.104,.416,trim)
  // One complete post per bay, so neighbouring instances do not
  // draw coplanar pairs of shafts. The end is closed by its wall pier.
  const x=-.718
  b.box(x,.864,.074,.143,1.729,.245,marble)
  b.box(x,-.541,.074,.143,1.086,.245,marble)
  b.pin(x,-1.237,.184,1.241,.061,.057,trim,6)
  b.pin(x,0,.184,1.754,.057,.057,trim,6)
  b.pin(x,1.52,.026,1.619,.116,.089,marble,8)
  b.pin(x,3.135,.026,.484,.087,.046,trim,6)
  for(const s of [-1,1])b.band([[s*.709,1.417],[0,3.416]],.011,.089,.288,marble)
  tympanum(b)
  if(!b.level)return
  b.pin(x,.956,.187,.811,.053,.059,trim,6)
  b.rod([x,1.591,-.144],[-x,1.591,-.144],.013,0x797067,5,.013,METAL)
  b.rod([x,3.46,-.137],[-x,3.46,-.137],.012,0x87807c,5,.012,METAL)
  for(const s of [-1,1]){
    b.band([[s*.698,1.529],[0,3.434]],.168,.032,.079,trim)
    if(b.level===2){
      b.band([[s*.601,1.478],[0,3.173]],.118,.018,.079,lintel)
      for(const t of [.42,.637,.844])bud(b,s*((1-t)*.735+.084),1.444+1.982*t,.066,.083)
    }
  }
  blindTrefoil(b)
  b.shaft(x,3.058,.026,[[0,.122],[.044,.117],[.183,.063],[.306,.099],
    [.377,.05],[.427,.061],[.516,.083],[.566,0]],6,marble)
  finial(b,3.296,.074)
}

// Centres of the 30 real flowers, then the pixel rows of the cap
// and lower points of each ogee in the two upper and one axial plates.
// Unwrap each oblique exposure separately: the sky, rails and visitors
// above each photographed panel must stay outside its sampled region.
const panels=[
  [[20,134,241,345,452,558,664,772,881,993],43,18,110,84,182,157],
  [[64,276,487,698,909,1119,1332,1540,1750,1973],79,93,198,213,340,354],
  [[34,138,244,349,456,561,664,772,878,984],42,19,113,83,180,151]
]
function faceplate(side){
  const [centers,hi,hj,mid,mj,lo,lj]=panels[side]
  const blend=(x,y,t)=>x+(y-x)*t
  return (axis,h)=>{
    const t=Math.max(0,Math.min(1,(axis-.5)/9)),i=Math.max(0,Math.min(8,Math.floor(axis-.5)))
    const pixel=blend(centers[i],centers[i+1],axis-i-.5)
    const a=blend(hi,hj,t),b=blend(mid,mj,t),d=blend(lo,lj,t)
    const row=h>.052?blend(b,a,(h-.052)/.801):blend(b,d,(.052-h)/.985)
    const q=Math.min(.993,Math.max(.007,pixel/(side===1?2048:1024)))
    return [side===1?.25+.5*q:q,1-Math.max(row,side===2?19:5)/2048]
  }
}

// Bring the lower relief back to the true plane of the spandrel.
// The rail projects beyond the glazing, but there is no deep flat
// soffit suspended over the blind tracery in plates 50, 51 or 54.
const plane=side=>.714406-(side===1?1.45:1.18)+.098
const batter=side=>(.238-plane(side)-.009)/1.242
function rakedBay(b,side){
  const begin=b.p.length,k=batter(side)
  parapetBay(b)
  const e=b.matrix.elements,ca=e[10],sa=e[8]
  for(let j=begin;j<b.p.length;j+=3){
    const h=b.p[j+1]-e[13]
    if(h>=0)continue
    b.p[j]+=sa*h*k
    b.p[j+2]+=ca*h*k
    const a=b.n[j],c=b.n[j+2],d=b.n[j+1]-k*(sa*a+ca*c)
    const scale=127/(Math.hypot(a,d,c)||1)
    b.n[j]=Math.round(scale*a)
    b.n[j+1]=Math.round(scale*d)
    b.n[j+2]=Math.round(scale*c)
  }
}
function returns(b,y,bay,side){
  // Continuous shoulder behind the overhanging blind arcade. Keep the
  // two central bays clear of the higher axial window tip.
  const at=faceplate(side)
  const mode=side===1?EAST_STONE:INCLINED_STONE+side/2
  const count=[4,10,18][b.level]*10
  const height=b.level?[ -.018,.052,.128,.233,.43,.636,.692,.796,.851]:[-.018,.128,.692,.851]
  const below=[4,9,16][b.level]
  const field=Array.from({length:count+1},(_,i)=>{
    const axis=10*i/count,x=(axis-5)*bay
    const low=side===1?-Math.min(1.242,.634+Math.abs(x)*.78):-1.242
    const r=Math.abs((axis-Math.floor(axis)-.5)*1.436)
    const sections=Array.from({length:below},(_,j)=>low+(-.018-low)*j/below).concat(height)
    const row=sections.map(h=>{
      const cap=h>.07&&h<.697
      let z=cap?.231:.238
      if(h<.04){
        const bloom=(c,w)=>Math.max(0,1-Math.pow(c/w,2))
        z+=.106*bloom(r,.132)*bloom(h+.504,.137)
        z+=.085*bloom(r-.306,.127)*bloom(h+.861,.13)
        z+=.036*bloom(r-.314,.265)*bloom(h+.712,.249)
      }
      return [x,y+h,z+batter(side)*Math.min(0,h)]
    })
    return {row,uv:sections.map(h=>at(axis,h)),low}
  })
  let j=b.uv.length
  b.skin(field.map(({row})=>row),0xffffff,mode,false)
  for(const {uv} of field)for(const [u,v] of uv){
    b.uv[j]=u;b.uv[j+1]=v
    j+=3
  }
  // Exposed soffit slopes back into the wall. Continue the same stone
  // over the short return. Sample only the bottom of the same panel.
  for(let i=1;i<=count;i++){
    const a=field[i-1].row[0],c=field[i].row[0]
    const u=(i-1)*10/count,v=i*10/count
    const l=field[i-1].low,h=field[i].low
    b.face(a,[a[0],a[1]-.033,plane(side)-.022],[c[0],c[1]-.033,plane(side)-.022],c,0xd5cbbb,mode,
      [at(u,l),at(u,l-.13),at(v,h-.13),at(v,h)])
  }
}
export function apseCrest(b,y,w,side=1){
  const bay=(w-2.144)/10
  returns(b,y,bay,side)
  for(let i=0;i<10;i++)b.repeat(side===1?'后殿石栏':'后殿斜窗石栏',bay*(i-4.5),y,.098,0,
    q=>rakedBay(q,side),bay/1.436,1,1)
}
