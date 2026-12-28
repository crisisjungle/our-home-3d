// G12/G17. In the full west photographs the return above the corbel band
// is a trefoil opening with a statue. The triangular gable belongs above
// that opening, not in front of it. Local Z points towards the piazza.
import {TAU,marble,lintel,trim,arch,curve,CARVE,CAND,FRONT} from './stone.js'
import {carving} from './west-jambs.js'
import {edgeSurface} from './west-returns.js'
import atlas from './west-returns.json' with {type:'json'}

const piers=[-1,1],step=TAU/8
const chalk=0xe4dbce
// Front stone on both towers. The narrow bed under the tablet and the
// two stepped shoulders read darker than the adjacent masonry on both
// Sk19 and Pa8. Use the same stone palette across all orientations of
// these pieces. No new texture, lamp or per-view exposure correction.
// See west-aisle-light.py for the paired brightness ratios.
const weather={
  capFace:0xcec3b4,face:0xbfb5a8,frame:0xafa597,under:0xa49a90,joint:0xaba299,
  head:0xb4ab9f,cheek:0xaca397,post:0xb7ac9e,bed:0x8e8378
}
const ring=(b,p,col=marble)=>b.shaft(0,0,0,p,8,col,step/2,CARVE)
const slab=(b,w,lo,hi,back,d,col=marble)=>b.box(0,(lo+hi)/2,(back+d)/2,w,hi-lo,d-back,col,CAND)

// Two diagonal cloth edges on G17 can be followed from Pe5 (x 1492-1509,
// y 915-949) into Sk19. The north image only resolves the shoulder band
// and the crossing near the belt. The two upper garments have distinct
// shoulder and hem edges in Sk19 and Pa8. Relief depth is estimated.
const ridges=[
  [[.77,2.9,550,472,553,470,556,469],[.79,3.2,549,476,553,475,556,472],
   [.74,3.4,550,487,551,483,555,478],[.71,2.3,552,490,555,484,556,481]],
  [[.51,1.5,558.5,363.4,560.3,363.8,561.6,365.1],
   [.49,1.4,561.7,365.2,560.3,366.8,559.5,368.7]],
  [[.82,3.2,1266,480,1270,481,1274,479],[.86,4.2,1266,484,1270,483,1274,480],
   [.87,4.4,1267,487,1271,484,1274,481],[.82,3.1,1267,493,1272,489,1275,485],
   [.68,2.3,1267,474,1269,473,1272,473]],
  [[.64,1.9,1261.5,364.2,1263.3,364.3,1265.2,364.8],
   [.57,1.6,1263.7,367.6,1264.2,369.3,1263.9,370.1],
   [.5,1.2,1261.7,375.6,1263.6,375.4,1265.2,375.9]]
]

// Two different outlines per site, measured on Skarkkai's full CC0 frame.
// Depth and hidden backs are estimates. The smaller upper outlines span
// as little as four pixels. Do not substitute polished detail from G13–16.
export function towerImage(b,index,parts=atlas.aisle[index][1]){
  const [[axis,head,foot],,[u,v,w,h],[l,t,n,m]]=atlas.aisle[index]
  const upper=index%2,base=upper?40.847:34.20,d=upper ? .798 : .744
  const sx=upper ? .054 : .052,sy=(upper ? .995 : 1.834)/(foot-head)
  const scale=3.75
  const point=(x,y)=>[(x/scale-axis)*sx,base+(foot-y/scale)*sy]
  const tex=(x,y)=>[(l+.5+(x/scale-u)*(n-1)/(w-1))/atlas.size[0],
    1-(t+.5+(y/scale-v)*(m-1)/(h-1))/atlas.size[1]]
  if(!b.level){
    const rows=parts[0][3]
    const profile=rows.filter((p,i)=>i%2===0||i===rows.length-1).reverse().map(([y,a,c])=>
      [(foot-y)*sy,(c-a)*sx*.5,marble,(c-a)*sx*.39,((a+c)*.5-axis)*sx])
    b.shaft(0,base,d,[[0,0],...profile,[sy*(foot-head),0]],6,marble)
    return
  }
  for(const [name,center,depth,rows] of parts){
    const folds=name==='body'?ridges[index].map(([r,h,...path])=>[r*scale,h,...path.map(p=>p*scale)]):[]
    const section=[name,center,depth,rows.map(([y,a,c])=>[y*scale,a*scale,c*scale]),folds]
    b.at(0,0,d,0,r=>carving(r,point,section,tex,edgeSurface))
  }
}

function trefoil(n){
  const side=curve([-.537,36.109],[-.54,36.37],[-.348,36.48],[-.199,36.389],n)
  const centre=curve([-.199,36.389],[-.207,36.748],[.207,36.748],[.199,36.389],n)
  return [...side,...centre.slice(1),...side.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
}

// A deep opening between two blocks. Its rear surface stays behind the
// sculpture. Adjacent square ribs continue up into the outer half-gables.
function statueBay(b,index){
  const lo=32.415,sill=33.68,top=37.282,d=1.045,back=.315
  slab(b,3.142,lo,top,-1.048,back,lintel)
  slab(b,3.142,lo,sill,back,d)
  slab(b,1.083,sill,36.682,back-.012,back+.014,0x9e8d7e)
  const path=trefoil(b.level===2?8:4)
  for(const side of piers){
    b.box(side*1.054,(top+sill)/2,(back+d)/2,1.034,top-sill,d-back,marble,CAND)
    if(!b.level)continue
    for(const [x,w] of [[.732,.046],[.86,.066],[1.427,.048],[1.533,.044]]){
      b.box(side*x,(lo+top)/2,d+.023,2*w,top-lo,.159,chalk,CARVE)
      if(b.level===2)b.pin(side*x,lo,d+.106,top-lo,.027,.028,trim,5,CARVE)
    }
  }
  b.polygon([...path,[.537,top],[-.537,top]],(d+back)/2,d-back,marble,CAND)
  slab(b,1.166,sill-.052,sill+.082,.27,1.132,trim)
  slab(b,.716,sill+.081,34.159,.416,1.043,marble)
  slab(b,.761,34.114,34.20,.414,1.067,trim)
  towerImage(b,index)
  if(!b.level)return
  b.band([[-.538,sill+.05],...path,[.538,sill+.05]],d+.011,.031,.084,chalk)
  b.band(arch(0,36.235,1.293,.902,7),d+.047,.046,.102,trim)
  if(b.level===2){
    b.band(arch(0,36.281,1.244,.691,6),d+.041,.021,.073,marble)
    for(const y of [32.643,33.151,33.553]){
      b.box(0,y,d+.001,1.435,.012,.005,0xb9ab99,CAND)
    }
  }
}

function opening(b,d,width,lo,head,hi,depth,half=d*Math.tan(step/2),sheltered=false){
  const stone=sheltered?weather.frame:marble
  const a=d-depth,side=half-width/2
  const stem=head-width*.711
  const edge=arch(0,stem,width,head-stem,b.level===2?5:3)
  for(const s of piers)b.box(s*(width+side)/2,(hi+lo)/2,(a+d)/2,side,hi-lo,depth,stone,CARVE)
  b.polygon([...edge,[width*.5,hi],[-width*.5,hi]],(a+d)/2,depth,stone,CARVE)
  if(!b.level)return
  const r=width*.073
  b.band([[-width/2,lo],...edge,[width/2,lo]],d,r,2.3*r,sheltered?weather.frame:trim,CARVE)
  if(b.level===2){
    b.band(arch(0,stem,width+r*3,head-stem+r*5,5),d+.006,r*.53,r*2,lintel,CARVE)
    for(const s of piers)b.pin(s*(width/2+side*.63),lo,d+.018,hi-lo,r*.94,r*.74,chalk,5,CARVE)
  }
}

// The band around the second recess has two projecting corners, visible
// in both Sk19 and Pa8. The old bevel between the principal faces removed
// those folds completely. Local +X side of one quadrant. The last two
// vertices run back into the next jamb and the cylindrical core.
const profile=[[.297,.289],[.276,.659],[.360,.670],[.617,.883],
  [.870,.697],[.746,.463],[.658,.281]]
function foldedStone(b,sign,front){
  // The first point sees every other edge. Keep it as the fan origin
  // while reversing the winding of the reflected return.
  const chain=sign>0?profile:[profile[0],...profile.slice(1).reverse()]
  const row=([y,r])=>chain.map(([x,d])=>[sign*r*x,y,r*d])
  const ledges=[
    [40.262,1.014],[40.319,1.026],[40.377,.952],[41.304,.954,weather.face],[41.376,1,weather.joint],
    [41.442,1,weather.joint],[41.477,.965,weather.face],[42.344,.965,weather.face],
    [42.391,1,weather.under],[42.473,1.052,weather.under],
    [42.532,1.053,weather.joint],[42.598,.948,weather.cheek],[43.355,.927,weather.capFace,.475],
    [43.450,.968,weather.joint],[43.544,.971,weather.cheek]
  ]
  let old
  for(const e of ledges){
    const v=row(e)
    const color=front&&e[2]?e[2]:(e[1]>=1?marble:lintel)
    if(old)for(let i=0;i<v.length;i++){
      const k=(i+1)%v.length,begin=b.c.length
      b.face(old[i],old[k],v[k],v[i],color,CARVE)
      // Both towers darken towards the underside of the upper lip.
      // Interpolate to the two top vertices only in the long course.
      if(front&&e[3])for(let j=begin+6;j<b.c.length;j++)b.c[j]=Math.round(b.c[j]*e[3])
    }
    old=v
  }
  const bottom=row(ledges[0])
  for(let j=1;j<profile.length-1;j++){
    b.face(bottom[j+1],bottom[j],bottom[0],null,lintel,CARVE)
    b.face(old[0],old[j],old[j+1],null,marble,CARVE)
  }
}

// The rectified CC0 plate pre-dates our 1920-wide working copy. Here it
// retains 14–18 pixels across each stone tablet below the small high
// openings. Keep the cut inside its frame and away from the silhouette.
const tablets=[[510,100,528,133],[1787,106,1801,138]]
export const aisleCourses=[
  [[44.184,43.899,43.671,43.472,43.158,42.988,42.732],
   [44.156,43.900,43.643,43.444,43.131]],
  [[44.235,43.868,43.670,43.500,43.218,43.020,42.823],
   [44.237,43.954,43.614,43.417,43.191,42.993,42.767]]
]

function tablet(b,site){
  const [l,t,r,u]=tablets[site]
  const uv=(x,y)=>[(x+.5)/2312,1-(y+.5)/1632]
  const corners=(w,y,h,d)=>[[-w,y,d],[w,y,d],[w,h,d],[-w,h,d]]
  const a=corners(.246,42.542,43.483,.921),c=corners(.2735,42.3525,43.4895,.877)
  b.box(0,42.921,.616,.547,1.137,.522,marble,CARVE)
  b.face(...a,0xffffff,FRONT,[uv(l,u),uv(r,u),uv(r,t),uv(l,t)])
  for(let j=0;j<4;j++){
    const i=(j+1)%4
    b.face(c[j],c[i],a[i],a[j],marble,CARVE)
  }
  if(b.level!==2)return
  for(const [i,side] of piers.entries()){
    for(const y of aisleCourses[site][i])aisleLobe(b,side,y)
  }
}

// Alternating lobes are visible across the arris in the original
// overview. Heights follow their local highlights. No leaf anatomy
// or pattern on the hidden rear is resolved by that source.
export function aisleLobe(b,side,y){
  const d=y>43.54?.814:.839
  const shape=[
    [-.092,-.122,.018,.031,0],[-.035,-.022,.046,.062,-.009],
    [.016,.009,.069,.071,.007],[.048,-.012,.062,.057,.015],[.072,-.122,.019,.029,0]
  ]
  const rows=shape.map(([dy,dz,r,h,x])=>Array.from({length:6},(_,j)=>{
    const a=-TAU*j/6
    return [side*(.607+x)+r*Math.sin(a),y+dy,d+dz+h*Math.cos(a)]
  }))
  b.skin(rows,marble,CARVE)
  for(const edge of [rows[0],rows.at(-1).reverse()]){
    for(let j=2;j<edge.length;j++)b.face(edge[0],edge[j-1],edge[j],null,marble,CARVE)
  }
}

function nichePedestal(b,site){
  if(site>=0)tablet(b,site)
  else b.box(0,42.921,.634,.547,1.137,.558,marble,CARVE)
  slab(b,.617,42.375,42.476,.363,.994,site>=0?weather.bed:trim)
  slab(b,.595,42.49,42.565,.364,.971,site>=0?weather.bed:marble)
  slab(b,.576,43.471,43.55,.447,.961,site>=0?weather.joint:trim)
  if(b.level!==2)return
  for(const s of piers){
    b.pin(s*.237,42.513,.911,.996,.04,.03,marble,5,CARVE)
    b.shaft(s*.084,43.284,.919,[[0,0],[.126,.061],[.198,.071]],5,lintel,0,CARVE)
  }
}

// Sky is visible inside the lateral hoods on Pa8. The innermost
// stone at the base projects in front of the slit. It cannot be identified
// as a figure. Keep an unobstructed path behind it in all three levels.
const sideAxis=.852
function sideLight(b,sign){
  const r=.158,lo=43.611,head=45.138,top=45.344
  const f=.447,k=-.157
  slab(b,.477,lo-.104,lo,-.252,.478,trim)
  if(!b.level){
    for(const s of piers)b.box(s*.184,44.409,.137,.062,1.657,.591)
    slab(b,.455,45.098,45.487,k,f)
    b.shaft(0,0,0,[[45.436,.26,marble,.35,0,.123],[46.626,.134,marble,.119,-sign*.115,.148],
      [46.914,0,marble,0,-sign*.132,.151]],5)
    return
  }
  const edge=arch(0,head-.174,r*2,.174,b.level===2?5:3)
  slab(b,.423,42.428,lo,-.201,.388)
  for(const s of piers){
    b.box(s*.185,(top+lo)/2,(f+k)/2,.054,top-lo,f-k,marble,CARVE)
    for(const d of [f,k])b.pin(s*.184,lo,d,1.526,.034,.032,trim,5,CARVE)
  }
  b.polygon([...edge,[r,top],[-r,top]],(f+k)/2,f-k,marble,CARVE)
  // The exposed caps are inset relative to the slits, a shift visible on
  // both sides and clearest in the two near-frontal Pa8 outlines.
  b.shaft(0,0,0,[[45.247,0],[45.278,.263,marble,.363,0,.103],
    [45.432,.264,marble,.364,0,.102],[45.701,.227,lintel,.287,-sign*.048,.128],
    [46.474,.152,marble,.154,-sign*.109,.151],[46.567,.118,trim,.114,-sign*.121,.151],
    [46.639,.158,marble,.154,-sign*.127,.151],[46.758,.141,marble,.14,-sign*.13,.151],
    [46.866,.075,marble,.074,-sign*.132,.151],[46.914,0,marble,0,-sign*.132,.151]],
    8,marble,step/2,CARVE)
  b.polygon([[-.202,45.16],[.202,45.16],[0,45.77]],.36,.112,lintel,CARVE)
  b.band(edge,f,.015,.051,trim,CARVE)
  b.band([[-.199,45.139],[0,45.79],[.199,45.139]],f-.01,.032,.096,marble,CARVE)
  if(b.level===2){
    b.band(edge,k,.015,.051,trim,CARVE)
    for(const s of piers){
      b.shaft(s*.184,45.007,.44,[[0,.032],[.074,.055],[.099,.072],[.154,.068],
        [.235,.077],[.376,.044],[.413,0]],5,marble,0,CARVE)
      b.rod([s*.192,45.356,.427],[-sign*.11+s*.085,46.557,.25],.038,trim,5,.028,CARVE)
    }
  }
}

function returnPier(b,front){
  const stone=front?weather.post:marble,band=front?weather.frame:trim,base=front?weather.cheek:lintel
  // Arris turned towards the diagonal. The front corners overlap the
  // lower part of each side light in the two oblique directions.
  b.shaft(0,0,0,[[43.433,0,base,0,0,.785],[43.437,.222,base,.272,0,.785],
    [43.574,.232,stone,.277,0,.785],[43.709,.205,base,.253,0,.80],
    [44.17,.208,stone,.262,0,.813],[44.25,.221,band,.279,0,.809],
    [44.336,.202,stone,.249,0,.814],[44.656,.197,base,.244,0,.819],
    [44.767,.213,band,.246,0,.809],[44.874,.17,stone,.204,0,.785],
    [45.064,.093,marble,.104,0,.66],[45.285,.107,marble,.125,0,.643],
    [45.591,.137,marble,.188,0,.678],
    [45.703,.093,marble,.123,0,.663],[45.832,0,marble,0,0,.647]],
    6,marble,0,CARVE)
  if(b.level===2){
    b.rod([0,43.483,1.022],[0,44.246,1.066],.045,trim,5,.04,CARVE)
    for(const s of piers)b.rod([s*.116,43.528,.969],[s*.107,44.314,1.006],.045,marble,5,.031,CARVE)
  }
}

// At the third course the front figures are only 3-5 pixels across.
// The illuminated silhouette is distinct from the tall dark aperture.
// There is no corresponding evidence for figures in the side slots.
function highImage(b,index){
  const profile=index===0?
    [[0,.078],[.119,.09],[.287,.075],[.428,.096],[.693,.098],[.752,.084],[.789,.046],[.871,.061],[.926,0]]:
    [[0,.088],[.163,.089],[.352,.106],[.558,.084],[.612,.088],[.663,.044],[.718,.056],[.799,0]]
  b.shaft(0,43.616,.752,profile,b.level?7:5,marble,0,CARVE)
}

// Read the change of section on the same face as the lower sculpture.
// The upper shaft steps in twice. The high recess is only a narrow slit.
// Far silhouette. Leave the through slots open. Do not repeat the
// detailed eight-facet mouldings or occupied side returns at this scale.
function outline(b){
  ring(b,[[37.27,1.09],[40.318,1.079],[42.464,1.087],[43.544,1.014],
    [43.59,.678],[45.38,.654],[45.43,.875],[46.385,.58],[48.902,.411]])
  for(const s of piers){
    b.at(s*sideAxis,0,0,0,v=>sideLight(v,s))
    for(const face of piers)b.box(s*.614,44.132,face*.563,.382,1.309,.346,lintel,CARVE)
  }
}

function drums(b,index){
  if(!b.level)return outline(b)
  ring(b,[[37.211,1.128],[37.372,1.106],[40.104,1.067],[40.193,1.146],
    [40.243,1.146],[40.273,1.047],[40.318,1.057],[40.37,.542],[42.375,.53],
    [42.402,.64],[42.464,.687],[43.544,.675],[43.576,.614],[45.355,.607],[45.42,.669],
    [45.489,.767],[45.559,.883],[45.727,.756],[46.241,.542],[46.33,.608],
    [46.385,.595],[46.421,.523],[47.642,.505],[47.704,.536],[47.795,.536],
    [47.83,.232],[48.827,.207],[48.869,.413],[48.949,.407]],lintel)
  for(let j=0;j<8;j++)b.at(0,0,0,step*j,v=>{
    if(j%2===0){
      if(j===0||j===4)for(const s of piers)foldedStone(v,s,j===0)
      nichePedestal(v,j===0?index/2:-1)
      opening(v,.989,.326,40.318,42.173,42.437,.554,.292,j===0)
      slab(v,.573,40.318,40.711,.331,.966)
      slab(v,.536,40.687,40.847,.439,.991,chalk)
      if(j===0){
        slab(v,.396,40.821,42.34,.471,.542,0x958678)
        towerImage(v,index+1)
      }
    }
    if(j===0||j===4){
      opening(v,.916,.317,43.531,45.069,45.463,.417,.253)
      slab(v,.511,43.521,43.616,.471,.956,j===0?weather.head:trim)
      if(!j)highImage(v,index)
    }else if(j%2)returnPier(v,j===1||j===7)
    if(!j)for(const s of piers)v.at(s*sideAxis,0,0,0,w=>sideLight(w,s))
    if(j%2===0)opening(v,.464,.19,47.761,48.721,48.91,.288)
    else slab(v,.37,47.78,48.881,.171,.451)
    // Projecting piers separate the four main recesses from the shallower
    // diagonal ones. A single cone leaves a very different lower skyline.
    v.pin(.383,37.268,.95,3.035,.084,.074,marble,5,CARVE)
    if(j===0||j===4){
      for(const s of piers)v.pin(s*.249,43.525,.834,1.939,.073,.062,trim,5,CARVE)
      v.band([[-.281,44.918],[0,45.674],[.281,44.918]],.935,.037,.097,marble,CARVE)
      v.pin(0,45.502,.934,.449,.072,.032,trim,5,CARVE)
      v.shaft(0,45.309,.901,[[0,.159],[.156,.183],[.239,.158],[.771,.114],[.908,.157],
        [1.031,.161],[1.187,0]],6,marble,0,CARVE)
    }
    if(b.level===2){
      v.band([[-.179,47.112],[0,47.446],[.179,47.112]],.487,.018,.07,marble,CARVE)
      v.pin(.187,46.385,.461,2.371,.047,.031,trim,6,CARVE)
    }
  })
}

function finial(b,foot){
  if(!b.level)return ring(b,[[48.902,.411],[50.306,.154],[foot,.319],[foot,0]])
  ring(b,[[48.949,.407],[49.073,.334],[50.274,.147],[50.321,.195],
    [50.394,.211],[50.431,.188],[50.468,.222],[50.669,.258],[50.72,.294],
    [foot-.077,.321],[foot,.314],[foot,0]],marble)
  for(let j=0;j<8;j++)b.at(0,0,0,step*j,v=>{
    v.rod([0,48.944,.364],[0,50.366,.134],.045,trim,5,.027,CARVE)
    if(j%2===1)return
    for(let i=0;i<5;i++){
      const y=49.078+i*.251,r=.308-.037*i
      v.sweep([[0,y,r-.035],[0,y+.053,r+.013],[0,y+.093,r+.073],[0,y+.141,r+.061]],
        [.028,.046,.033,.009],marble,CARVE,5,b.level)
    }
  })
}

import {wingScale,wingY} from './west-wings.js'

export function aisleTower(b,{id,x,z,a}){
  const i=id===12?0:2
  b.repeat('西面侧塔 '+id,x,wingY(0),z,a,v=>{
    statueBay(v,i)
    drums(v,i)
    finial(v,50.95)
  },1,wingScale)
}
