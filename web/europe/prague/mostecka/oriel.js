// Dům U Petržilků, 272/1. All stations are metres along the registered
// arcade baseline. V0 shows three lights across the east face of the bay,
// E2 and U0 show two across the front. See oriel_check.mjs for the marks.
import * as T from 'three'
import {masonry,mix,TAU} from '../vitus/mesh.js'
import {roofs272,spindle,vane} from './gables.js'
import {axis,arcades,arcadeBack,eastExit,station,depth} from './passage.js'

const at=(u,d,y)=>axis(u,y,-d)
const amber=[.86,0,.526],plaster=[.94,0,.722],soot=[.28,0,.58]
const CX=-1.438,CZ=.905,R=1.576
const start=108.86*Math.PI/180,delta=Math.PI/4
const ground=9.466
export const tiers=[[17.387,19.31],[21.431,23.226],[25.268,27.019]]
export function octagon(i,y,r=R){
  const angle=start+i*delta
  return at(CX+r*Math.cos(angle),CZ+r*Math.sin(angle),y)
}
const facet=(i,s,y,depth=0)=>octagon(i,y,R+depth).map((a,k)=>mix(a,octagon(i+1,y,R+depth)[k],s))
function section(b,key,ring,values,steps,shade,uv=null){
  b.grid(key,steps,values.length-1,(s,_t,_i,j)=>ring(s,...values[j]),uv,shade)
}

function passage(b){
  const {u,d0:a,d1:c,spring,crown}=eastExit
  const sill=15.874
  const arch=(s,r=0)=>{
    const angle=Math.PI*(s-.5)
    return [(a+c)/2+Math.sin(angle)*((c-a)/2+r),spring+Math.cos(angle)*(crown-spring+r)]
  }
  const shade=(s,t)=>[.283+.415*(1-t)**2+.136*Math.sin(Math.PI*s),0,.562]
  // Blend into the transverse barrel of the first vault. The two ends
  // have different rises. Use identical knots along its inside edge.
  const above=(s,t)=>{
    const [d,y]=arch(s)
    const q=Math.min(1,(d-1.188)/(arcadeBack-1.188))
    const adjacent=arcades[0].arches[0][2]+2.72*Math.sqrt(Math.max(0,q*(1-q)))
    const blend=t*t*(3-2*t)
    return at(mix(u,.018,t),d,mix(y,adjacent-.026,blend))
  }
  b.grid('petVault',40,13,above,null,shade)
  b.grid('plinth',40,3,(s,t)=>{
    const [d,y]=arch(s)
    return at(u,d,mix(y,sill,t))
  },null,plaster)
  b.grid('petVault',40,2,(s,t)=>{
    const p=above(s,1);p[1]=mix(p[1]-.004,sill,t)
    return p
  },null,[.424,0,.44])
  const nearFace=(s,t,d)=>at(mix(u,.018,s),d,mix(ground,spring,t))
  b.grid('petVault',11,5,(s,t)=>nearFace(s,t,a),null,(s,t)=>shade(t,s))
  b.grid('arcVault',11,5,(s,t)=>nearFace(s,t,c),null,(s,t)=>shade(t,s))
  // Return the three jamb surfaces right into the main arcade.
  b.grid('arcVault',6,8,(s,t)=>at(.016,mix(1.128,a,s),mix(ground,sill,t)),null,[.494,0,.591])
  b.grid('petVault',6,8,(s,t)=>at(.017,mix(c-.043,5.48,s),mix(ground,sill,t)),null,[.48,0,.39])
  b.grid('petVault',3,2,(s,t)=>at(mix(u,.018,s),a,mix(spring,sill,t)),null,soot)
  b.grid('arcVault',3,2,(s,t)=>at(mix(u,.018,s),c,mix(spring,sill,t)),null,soot)
  // The edge pieces above the impost, on either side of the arch, are
  // pink plaster. The right pier steps back under the projecting bay.
  function block(l,r,base,top,out,hue){
    b.prism('plinth',axis,u+out,.009,base,top,-r,-l,hue)
  }
  block(c+.017,5.452,ground,sill,-.011,plaster)
  block(.011,a-.015,ground,spring-.112,.032,[.861,0,.603])
  block(-.012,a-.015,spring-.112,sill,-.004,plaster)
  block(-.04,.642,ground,spring-.112,.372,[.878,0,.602])
  for(const [d,sign] of [[a,-1],[c,1]]){
    b.grid('plinth',1,5,(s,t)=>at(u-.027,d+sign*s*.04,mix(ground,sill,t)),null,plaster)
    const l=sign<0?Math.max(a-.863,d-1.131):d-.041,r=sign<0?d+.041:d+.141
    for(const [y,z,k] of [[-.129,-.074,.143],[-.074,.013,.089],[.013,.049,.125]])
      b.prism('plinth',axis,u-k,u+.075,spring+y,spring+z,-r,-l,[1.122,0,.613])
    b.grid('plinth',3,8,(s,t)=>at(u-.017,mix(d,d+sign*.098,s),mix(ground,spring-.127,t)),null,[1.023,0,.59])
  }
  // Alternating convex rolls and grooves around the open extrados.
  for(const [lo,hi,k] of [[.012,.044,.046],[.052,.107,.105],[.138,.171,.059],[.19,.221,.076]]){
    const points=[[lo,.004],[lo+.009,k*.766],[(lo+hi)*.5,k],[hi-.007,k*.88],[hi,.004]]
    section(b,'plinth',(s,r,h)=>at(u-h,...arch(s,r)),points,40,[1.094,0,.65])
  }
  b.grid('plinth',3,4,(s,t)=>at(u-.124,mix(-1,1,s)*(.083+.078*t)+(a+c)*.5,
    mix(crown-.042,sill-.041,t)),null,[1.123,0,.697])
  for(const edge of [-1,1])b.grid('plinth',2,2,(s,t)=>at(u-.124*s,(a+c)*.5+edge*(.083+.078*t),
    mix(crown-.042,sill-.041,t)),null,amber)
}

function column(b){
  // E2 sees the carrier in profile, including the intermediate shadow
  // courses. Each circular station at the neck connects to eight corners
  // at the sill. The concealed back intersects the masonry of the pier.
  const shaft=[[ground,.846],[9.84,.842],[9.866,.818],[14.922,.784],
    [14.955,.817],[14.978,.873],[15.014,.862],[15.043,.802],
    [15.074,.807],[15.112,.865],[15.137,.882],[15.153,.893]]
  const circle=(t,y,r)=>at(-1.557+r*Math.cos(start+t*TAU),.793+r*Math.sin(start+t*TAU),y)
  section(b,'plinth',circle,shaft,48,
    (_s,t)=>[.653+.243*Math.sin(Math.PI*t),0,.67],(s,t,p)=>[s,(p[1]-ground)/5.6])
  const profile=[
    [15.141,.887],[15.184,.894],[15.22,1.006],[15.246,1.079],[15.285,1.111],[15.353,1.124],
    [15.401,1.19],[15.42,1.25],[15.48,1.248],[15.549,1.46],[15.594,1.497],
    [15.633,1.497],[15.652,1.541],[15.734,1.561],[15.759,1.63],[15.813,1.639],
    [15.856,1.687],[15.939,1.691],[15.974,1.669],[16.016,1.626],[16.034,R]]
  // Avoid smoothing through the vertical arrises. The same radii and
  // exact edge coordinates are used by both faces at every change.
  for(let i=0;i<8;i++){
    section(b,'petOriel',(s,y,r)=>{
      const v=Math.max(0,Math.min(1,(y-15.15)/.36))
      const p=facet(i,s,y,r-R),q=circle((i+s)/8,y,r)
      return q.map((x,j)=>mix(x,p[j],v))
    },profile,6,[.87,0,.47],(s,t)=>[(8+94*s)/244,1-(1112-t*56)/1115])
  }
}

// One complete, unobstructed E2 sash per facet. The original photograph
// also contains half of a second window and sky to the left of the pier.
// Interpolate the arrises and the verticals of the frame independently.
const courses=[
  // y, left reveal, right reveal, left panel and right panel image ordinates
  [16.01,17,89,1051,1043],[16.992,17,89,968,960],
  [17.315,18,89,944,936],[17.387,22,89,931,925],[18.42,22,89,831,822],
  [19.31,21,89,754,743],[19.468,22,89,736,723],[20.16,25,96,665,652],
  [21.307,32,95,560,549],[21.431,33,95,546,535],[22.747,34,96,430,418],
  [23.226,32,96,390,377],[23.394,31,96,369,355],[24.159,33,97,299,286],
  [25.268,42,98,197,185],[26.563,43,98,88,74],[27.019,40,101,53,38],
  [27.628,41,101,34,19],[27.932,41,101,29,15]]
const levels=Array.from(new Set([...courses.map(a=>a[0]),...tiers.flatMap(
  ([a,b])=>[a-.042,a+.036,b-.036,b+.032])])).sort((a,b)=>a-b)
const cols=[0,.033,.153,.193,.224,.485,.515,.776,.807,.847,.967,1]
function surface(t,y){
  const j=Math.max(1,courses.findIndex(a=>a[0]>=y)),a=courses[j-1],c=courses[j]
  const [,l,r,lo,hi]=a.map((v,i)=>mix(v,c[i],(y-a[0])/(c[0]-a[0])))
  const x=t<.193?mix(Math.max(y>24?20:13,l-12),l,t/.193):t>.807?mix(r,r+9,(t-.807)/.193):mix(l,r,(t-.193)/.614)
  const v=mix(lo,hi,t)
  return [x/244,1-v/1115]
}
function flutes(b,i){
  const coeff=(s,y)=>{
    const band=tiers.find(([a,b])=>y>=a&&y<=b)
    const margin=Math.min(s,1-s)
    const jamb=margin>.14&&margin<.2
    const window=band&&margin>.2
    return [window?-.085:jamb?.022:margin<.031?.019:0,window]
  }
  b.grid('petOriel',cols.length-1,levels.length-1,(_s,_t,k,j)=>{
    const s=cols[k],y=levels[j]
    return facet(i,s,y,coeff(s,y)[0])
  },(_s,_t,_p,k,j)=>surface(cols[k],levels[j]),(_s,_t,_p,k,j)=>{
    const s=cols[k],y=levels[j],isGlass=coeff(s,y)[1]
    return [isGlass?.563:.672,isGlass?.24:0,.396]
  })
  // The paired half-lights have central stiles and a high transom.
  // The narrow lower bars remain visible through the pane material.
  const stile=[.271,.238,.197],edge=[.145,.109,.089]
  const rail=(l,r,a,c,d,e,color)=>{
    const p=(x,y,k)=>facet(i,x,y,k)
    for(const k of [d,e])b.face('joinery',p(l,a,k),p(r,a,k),p(r,c,k),p(l,c,k),color)
    for(const y of [a,c])b.face('joinery',p(l,y,d),p(l,y,e),p(r,y,e),p(r,y,d),color)
    for(const t of [l,r])b.face('joinery',p(t,a,d),p(t,a,e),p(t,c,e),p(t,c,d),color)
  }
  for(const [a,c] of tiers){
    rail(.478,.522,a+.018,c-.018,-.129,-.053,stile)
    rail(.202,.798,c-.502,c-.441,-.118,-.048,stile)
    for(const h of [.332,.665]){
      const y=mix(a,c-.512,h)
      rail(.212,.788,y-.012,y+.012,-.109,-.073,stile)
    }
    rail(.202,.798,a-.014,a+.045,-.117,.042,edge)
  }
}

function oriel(b){
  for(let i=0;i<5;i++){
    flutes(b,i)
    for(const [y,w] of [[17.347,.055],[20.147,.089],[21.393,.065],[24.112,.091],[25.241,.071],[27.61,.074]]){
      const band=[[-1,-.012],[-.928,.032],[-.72,.043],[-.35,.048],[-.22,.078],[.37,.091],[.64,.086],[1.12,.143],[1.49,.147],[1.77,-.014]]
      section(b,'petOriel',(s,t,r)=>facet(i,s,y+t*w,r),band,1,[.61,0,.405],
        (s,t)=>[(32+65*s)/244,1-(668-21*t-7*s)/1115])
    }
  }
  // Tie the end facets into both walls, returning to the survey planes.
  for(const [i,u,d] of [[0,-1.852,2.186],[5,.044,-.117]]){
    b.grid('petOriel',2,3,(s,t)=>{
      const y=mix(15.846,27.96,t),p=octagon(i,y),q=at(u,d,y)
      return p.map((a,k)=>mix(a,q[k],s))
    },(s,t)=>[(119+14*s)/244,.069+.91*t],[.734,0,.471])
  }
  cup(b)
}

function cup(b){
  // Copper roof visible in U0 and V0. Keep its flared foot and eight
  // actual arrises, with individual seams leading to the neck below the ball.
  const roof=[
    [27.573,1.57],[27.751,1.691],[27.794,1.702],[27.852,1.784],[27.919,1.806],
    [27.964,1.884],[28.036,1.891],[28.079,1.791],[28.138,1.702],[28.308,1.58],
    [28.607,1.512],[28.921,1.438],[29.22,1.276],[29.42,1.056],[29.607,.752],
    [29.76,.478],[29.886,.303],[30.041,.186],[30.124,.12],[30.194,.085]]
  const shift=at(spindle[0],spindle[1],0).map((a,k)=>a-at(CX,CZ,0)[k])
  const lifted=(p,y)=>{
    const m=Math.min(1,Math.max(0,(y-28.17)/2.01))
    const s=m*m*(3-2*m)
    return p.map((v,k)=>v+s*(k===1?.262:shift[k]))
  }
  for(let i=0;i<8;i++){
    const pos=(s,y,r)=>lifted(facet(i,s,y,r-R),y)
    section(b,'petRoof',pos,roof,3,[.72,0,.22],(s,t)=>[s,t])
    b.rail('joinery',roof.slice(5).map(([y,r])=>lifted(octagon(i,y,r+.009),y)),.015,5,[.084,.022,.014])
  }
  vane(b)
}

// The side elevation is almost square-on in V0. The middle hood is
// pointed, the lower one bowed. Only the first has a flower box. The
// paired windows on the house front supply single matching sashes and
// plaster, remapped here to the single openings seen from the tower.
function side(b){
  const u=eastExit.u,centre=4.039,left=5.429,right=2.257
  const map=(s,y,d=0)=>at(u-d,s,y)
  const colour=[.806,0,-.497]
  const patch=(l,r,a,c,d,lo,hi,x0,x1,k=colour)=>{
    b.grid('pet',3,2,(s,t)=>map(mix(l,r,s),mix(a,c,t),d),
      (s,t)=>[mix(x0,x1,s)/1092,1-mix(lo,hi,t)/997],k)
  }
  const strip=(l,r,a,c,d,x0=71,x1=88,v0=430,v1=216,k=colour)=>{
    patch(l,r,a,c,d,v0,v1,x0,x1,k)
    for(const j of [l,r])b.grid('pet',1,1,(s,t)=>map(j,mix(a,c,t),mix(d,-.118,s)),
      (s,t)=>[mix(x0,x1,s)/1092,1-mix(v0,v1,t)/997],[.532,0,-.471])
    for(const h of [a,c])b.grid('pet',1,1,(s,t)=>map(mix(l,r,s),h,mix(d,-.118,t)),
      (s,t)=>[mix(x0,x1,s)/1092,1-mix(v0,v1,t)/997],[.662,0,-.455])
  }
  const intervals=[
    [15.817,17.387,691,625],[17.387,19.31,620,514],
    [19.31,21.431,512,404],[21.431,23.226,401,299],
    [23.226,25.268,295,192],[25.268,27.019,188,96],[27.019,27.952,94,11]]
  const l=centre+.478,r=centre-.478
  for(const [i,[a,c,lo,hi]] of intervals.entries()){
    patch(left,l,a,c,0,lo,hi,61,92)
    patch(r,right,a,c,0,lo,hi,94,61)
    if(!(i%2)){
      patch(l,r,a,c,0,lo,hi,68,91)
      continue
    }
    // Deep jambs, two shutter leaves, projecting mullion and sill.
    patch(l,r,a,c,-.026,lo,hi,360,414,[.72,.208,.36])
    const details=[[.004,.013],[.021,.131],[.071,.134],[.092,.116],[.123,.122],[.158,.08],[.181,-.006]]
    for(const [x,sign] of [[l,1],[r,-1]]){
      section(b,'pet',(s,w,k)=>map(x+sign*w,mix(a-.027,c+.043,s),k),
        [[-.006,-.035],...details],3,[.929,0,-.538],
        (s,t)=>[mix(351,338,t)/1092,1-mix(lo,hi,s)/997])
      b.grid('pet',2,2,(s,t)=>map(x,mix(a,c,t),mix(-.073,.015,s)),
        (s,t)=>[mix(99,108,s)/1092,1-mix(lo,hi,t)/997],[.447,0,.461])
    }
    strip(l+.238,r-.238,a-.061,a+.028,.181,358,468,626,618)
    strip(l+.147,r-.147,a-.118,a-.059,.113,357,494,630,625)
    strip(l+.139,r-.139,c,c+.072,.123,359,458,511,505)
    strip(l+.163,r-.163,c+.079,c+.13,.141,362,459,504,497)
    const value=[.143,.103,.07]
    b.prism('joinery',axis,u-.021,u+.038,a+.01,c-.01,-centre-.021,-centre+.021,value)
    for(const height of [c-.476,a+.417,a+.861]){
      b.prism('joinery',axis,u-.014,u+.028,height-.016,height+.018,-l,-r,value)
    }
    if(i===5){
      b.prism('joinery',axis,u-.25,u-.064,a+.019,a+.172,-l+.015,-r-.012,[.195,.026,.019])
    }
  }
  // Return the gable strip behind the drainpipe and inside the adjoining
  // wall. Continued plaster closes the narrow left edge under the oriel.
  for(const q of [left,right])b.grid('pet',1,3,(s,t)=>map(q,mix(15.802,27.937,t),mix(-.138,.012,s)),
    (s,t)=>[mix(69,87,s)/1092,1-mix(682,72,t)/997],colour)
  for(const [y,offset,h] of [[15.824,.117,.104],[17.331,.093,.074],[25.219,.072,.051],
    [27.52,.156,.093],[27.674,.245,.099],[27.85,.288,.168]]){
    strip(left,right,y-h*.4,y+h*.6,offset,74,236,199,189)
  }
  for(const i of [0,1]){
    const a=i?23.976:20.165,rise=i?.532:.453,w=.826
    const curve=s=>a+rise*(i?(1-Math.abs(s))**1.74:Math.sqrt(Math.max(0,1-s*s)))
    const contour=(s,y,d)=>map(centre-w*s,curve(s)+y,d)
    b.grid('pet',36,2,(s,t)=>map(centre+(1-2*s)*w,mix(tiers[i][1]+.052,curve(s*2-1)+.019,t),.026),
      (s,t)=>[mix(450,482,s)/1092,1-mix(497,487,t)/997],colour)
    const profile=[[-.021,0],[.026,.098],[.091,.123],[.11,.206],[.142,.225],[.176,.174],[.189,-.011]]
    section(b,'pet',(s,y,d)=>contour(s*2-1,y,d),profile,40,colour,
      (s,t)=>[(mix(373,462,s))/1092,1-mix(199,189,t)/997])
    for(const j of [-1,1]){
      const x=centre+j*w
      strip(x+.081,x-.083,a-.104,a+.139,.198,100,118,205,191)
    }
  }
}

export function corner(b){
  passage(b)
  side(b)
  column(b)
  oriel(b)
  roofs272(b)
}

export function orielRoof(meshes,header){
  const owner=header.features.findIndex(f=>+f[0]===77638)
  if(owner<0)throw Error('Missing IPR 272/1')
  // Remove the gabled proxy mistakenly laid across the copper cap.
  // Ridges have 26 triangles each. Test the entire piece including
  // both end caps, so the long hip of the neighbouring slope survives.
  for(const [key,size,expected] of [['surveyRelief',1,82],['clayRidge',26,78]]){
    const m=meshes[key]
    if(!m)continue
    let count=0
    const {owners,indices,position:p}=m
    for(let i=0;i<owners.length;i+=size){
      if(owners[i]!==owner)continue
      let match=true
      for(let k=i*3;k<(i+size)*3&&match;k++){
        const j=indices[k]*3,u=station(p[j],p[j+2]),d=depth(p[j],p[j+2])
        const turret=u<.054&&u> -3.166&&d> -1.08&&d<2.548&&p[j+1]>27.718
        // Four front dormers and two of the three back covers were
        // coarse proxies. Keep the long clay hip and the ridge stacks.
        const front=u>1.96&&u<17.19&&d>1.57&&d<3.95&&p[j+1]>28.61
        const rear=u>8.795&&u<14.17&&d>6.34&&d<8.63&&p[j+1]>31.81
        match=turret||key==='surveyRelief'&&(front||rear)
      }
      if(!match)continue
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.superseded.fill(1,i,i+size)
      m.retired.fill(1,i,i+size)
      count+=size
    }
    if(count!==expected)throw Error('Check the oriel on IPR 77638 '+key+' '+count)
  }
  // Reuse the visible profile including the rod and ball for aerial
  // heights. Both city modes keep the same municipal look-up.
  const group=new T.Group(),basic=new T.MeshBasicMaterial()
  const b=masonry(group,{petRoof:basic,joinery:basic,iron:basic,squareRoof:basic})
  cup(b)
  roofs272(b)
  b.finish()
  const coords=[],faces=[]
  for(const child of group.children){
    const g=child.geometry,start=coords.length/3
    coords.push(...g.attributes.position.array)
    for(const j of g.index.array)faces.push(start+j)
    g.dispose()
  }
  basic.dispose()
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  const position=new Float32Array(coords),indices=new Uint32Array(faces)
  geometry.setIndex(new T.BufferAttribute(indices,1))
  const owners=new Uint16Array(indices.length/3).fill(owner)
  return {geometry,position,indices,owners}
}
