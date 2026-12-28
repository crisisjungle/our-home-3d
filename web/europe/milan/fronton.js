// Height and width of the pediment: a projective section from the frontal
// image constrained by the two low-angle Dall'Orto views and telephoto
// Zairon plate. The wings and cap mouldings have different radial profiles.
import {CAND,PORTICO,DECOR,marble,lintel,shade,trim} from './stone.js'
import depth from './creation.json' with {type:'json'}
import repair from './pediment.json' with {type:'json'}
import atlas from './west-carvings.json' with {type:'json'}
const samples=Uint8Array.from(atob(depth.grid),s=>s.charCodeAt(0))
// Preserve the original three-view survey. The new displacements only
// replace isolated mismatches in the relief, in the same 2.5 mm units.
for(const [offset,bytes] of repair.runs)
  samples.set(Uint8Array.from(atob(bytes),s=>s.charCodeAt(0)),offset)
const span=3550/1183
const center=590.75
const cam=[.05708,1.51499,24.76952]
function locate(u,v,z){
  const t=(cam[2]-z)/6789.544
  const x=cam[0]+(u*span-1789.26)*t
  const y=cam[1]+(4457.447-v*span)*t
  // The voussoir meets the back of the feathers at the crown of the
  // recess. The original continuous course intersected the short return.
  if(v>=300||Math.abs(x+.029)>=.553)return [x,y,z]
  const ease=a=>a<0?0:a>1?1:a*a*(3-2*a)
  const opening=ease((.553-Math.abs(x+.029))/.169)*ease((300-v)/23)
    *ease((y-13.49)/.191)*ease((14.26-y)/.232)
  return [x,y,z-opening*Math.max(0,z-1.462)]
}
function coord(u,v){
  const [x,y,w,h]=atlas.portal
  return [(u*span/7.1-x)/(w-x),1-(v*span*782/5550-y)/(h-y)]
}
function tile(key,x,y){
  const [u,v,w,h]=atlas.tiles[key].rect
  return [(u+w*x)/atlas.size[0],1-(v+h*y)/atlas.size[1]]
}
function rect(b,n,m,fn,surface=PORTICO,tint=0xffffff){
  const start=b.uv.length,rows=[],uv=[]
  for(let i=0;i<=m;i++){
    const row=[]
    for(let j=0;j<=n;j++){
      const [point,pair]=fn(j/n,i/m,j,i)
      row.push(point)
      uv.push(...pair,surface)
    }
    rows.push(row)
  }
  b.skin(rows,tint,surface,false)
  for(let i=0;i<uv.length;i++)b.uv[start+i]=uv[i]
  return rows
}
function surround(b,rows,back=1.302,inner=false){
  for(let i=0;i<rows.length;i++){
    const a=rows[i],f=i>0?rows[i-1]:null
    if(f)for(const j of [0,a.length-1]){
      const p=a[j],q=f[j],r=[p[0],p[1],back],t=[q[0],q[1],back]
      b.face(...(j?[p,q,t,r]:[q,p,r,t]),marble,CAND)
    }
    if(i===0||i===rows.length-1)for(let j=1;j<a.length;j++){
      const p=a[j-1],q=a[j]
      const band=[p,q,[q[0],q[1],back],[p[0],p[1],back]]
      b.face(...(i?band:band.reverse()),inner?0x5c493f:i?shade:trim,CAND)
    }
  }
}
function measured(x,y){
  const {cols,rows,step}=depth
  const i=Math.max(0,Math.min(cols-1,(x*span-depth.x)/step))
  const j=Math.max(0,Math.min(rows-1,(y*span-depth.y)/step))
  const a=Math.min(cols-2,Math.floor(i)),c=Math.min(rows-2,Math.floor(j))
  const at=c*cols+a
  const blend=t=>samples[t]+(i-a)*(samples[t+1]-samples[t])
  return depth.z+depth.quantum*(blend(at)*(1-j+c)+blend(at+cols)*(j-c))
}
function creation(b){
  // The principal silhouette follows the curved arch, not the rectangle
  // bounding the photograph. Vertices lie on the fitted optical rays.
  const n=[24,83,295][b.level],m=[10,49,159][b.level]
  const rows=rect(b,n,m,(s,t)=>{
    const u=395.28+s*391.42,top=268.46+.000904*(u-center)**2
    const v=top+(479.74-top)*t
    // Close the silhouette softly into the moulding. At these margins
    // matches can land on the nearer rails, especially by the front mesh.
    const k=Math.min(1,t*9,(1-t)*9,s*20,(1-s)*20)
    const edge=1.721+.113*t
    const z=edge+k*(measured(u,v)-edge)
    return [locate(u,v,z),coord(u,v)]
  })
  surround(b,rows,1.275,true)
  // Make the edge of the background stone follow the lip even in the
  // low oblique view. The net casts a shadow in the reference.
  for(let j=0;j<n;j++){
    const a=rows[0][j],d=rows[0][j+1]
    const u=395.28+391.42*j/n,v=395.28+391.42*(j+1)/n
    const upper=x=>243.46+.000865*(x-center)**2
    b.face(a,d,locate(v,upper(v),1.826),locate(u,upper(u),1.826),0x83766d,PORTICO,
      [coord(u,upper(u)+19),coord(v,upper(v)+19),coord(v,upper(v)),coord(u,upper(u))])
  }
  // The lower ledge continues around the two mitred ends.
  for(const s of [-1,1])b.box(s*2.71,12.532,1.167,.639,2.672,.631,marble,CAND)
  b.face([-2.4,11.046,1.691],[2.4,11.046,1.691],[2.4,11.803,1.691],[-2.4,11.803,1.691],lintel,CAND)
  // Decorative frame recedes at the edge of the scene. A continuous
  // marble return closes the recess between the frame and the figures.
  const rim=[[0,1.789],[3,1.847],[5.3,1.86],[8.2,1.833],[12.8,1.922],[23.84,1.925],
    [25.21,1.956],[27.6,1.976],[28.95,1.962],[31.26,1.914],[34.91,1.925],[42.2,1.972]]
  const levels=b.level?rim:[rim[0],rim[6],rim.at(-1)]
  const strip=(s,off)=>{
    const a=395.65-off,u=a+(786.32+off-a)*s
    return [u,273.8-off+.000894*(u-center)**2]
  }
  function face(points,zs){
    b.face(...points.map(([u,v],j)=>locate(u,v,zs[j])),0xffffff,PORTICO,
      points.map(([u,v])=>coord(u,v)))
  }
  let before
  for(const [off,z] of levels){
    const a=strip(0,off),d=strip(1,off)
    const x=475.82+off*.666
    const line=[[a[0],x]]
    const k=b.level?64:16
    for(let j=0;j<=k;j++)line.push(strip(j/k,off))
    line.push([d[0],x])
    if(before){
      const [low,h]=before
      for(let j=1;j<line.length;j++)
        face([low[j-1],low[j],line[j],line[j-1]],[h,h,z,z])
      face([line[0],line.at(-1),low.at(-1),low[0]],[z,z,h,h])
    }else{
      for(let j=1;j<line.length;j++){
        const p=locate(...line[j-1],z),q=locate(...line[j],z)
        b.face(p,q,[q[0],q[1],1.296],[p[0],p[1],1.296],lintel,CAND)
      }
    }
    before=[line,z]
  }
}
function arch(b){
  const steps=b.level?98:26
  const layers=[
    // reference ordinate, projection, visible horizontal radius
    [58.53,2.982,489],[63.5,3.057,491],[66.39,3.068,491],
    [69.67,3.02,490.55],[81.4,3.027,486.9],[90.6,3.043,483.45],
    [94.6,2.98,481],[98.12,2.991,480],[103.1,2.961,477.65],
    [120.6,2.96,469.34],[123.94,2.923,463],
    [137.1,2.561,435.6],[158.8,2.519,419],[164.11,2.427,416],
    [173.9,2.274,409.17],[192.56,2.283,392],[207.26,2.067,367],
    [223.62,2.017,347],[238.08,1.937,320],[254.2,1.862,286],[270.93,1.813,233]
  ]
  const edge=(r,apex)=>{
    const coefficient=.000719+.000000466*(apex-59)
    return apex+coefficient*r*r+.00000000042*r**4
  }
  let previous
  for(const [v,z,radius] of layers){
    const layer=[]
    for(let j=0;j<=steps;j++){
      const x=radius*(2*j/steps-1),u=center+x,y=edge(x,v)
      const point=locate(u,y,z)
      layer.push([point,coord(u,y)])
    }
    if(previous){
      for(let i=0;i<steps;i++){
        const corners=[layer[i],layer[i+1],previous[i+1],previous[i]]
        b.face(...corners.map(p=>p[0]),0xffffff,PORTICO,corners.map(q=>q[1]))
      }
      for(const k of [0,steps]){
        const p=previous[k][0],q=layer[k][0]
        b.face(p,q,[q[0],q[1],.294],[p[0],p[1],.294],lintel,CAND)
      }
    }else for(let j=0;j<steps;j++){
      const a=layer[j][0],d=layer[j+1][0]
      b.face(a,d,[d[0],d[1]+.036,.28],[a[0],a[1]+.036,.28],marble,CAND)
    }
    previous=layer
  }
  // The wall beneath the arch stops behind the panel, preserving the
  // recesses and the shadow of the cut stone on the soffit.
  for(let j=0;j<steps;j++){
    const x=a=>center+(a/steps-.5)*896
    const outline=[x(j),x(j+1)].map(u=>[u,edge(u-center,67)])
    const points=[[outline[0][0],506],[outline[1][0],506],outline[1],outline[0]]
    const geo=points.map(([u,v],i)=>{
      const p=locate(u,v,i<2?1.25:2.998)
      p[2]=1.25
      return p
    })
    b.face(...geo,0xffffff,PORTICO,points.map(([u,v])=>coord(u,v)))
  }
}

// Register the silhouette in the lower Dall'Orto photograph. Its rays
// pass beneath the forehead and both wings, where the overhead view has
// no information. The depths between anchors are shaped estimates.
function wingedHead(b){
  const {grid,depth}=atlas.tiles.cherub
  const camera=(u,v,z)=>{
    const x=u*2048/2650-961.53,y=637.946-v*2048/2650,f=4684.556
    const dx=.99915*x-.030779*y+.027435*f
    const dy=.004736*x+.74666*y+.665189*f
    const dz=.040959*x+.664493*y-.746171*f
    const t=(z-14.097888)/dz
    return [-.5236754+dx*t,2.068224+dy*t,z]
  }
  // Dall’Orto 4512, 2650-wide registration. The small rolled ends are
  // not a solid bar: leave the notch open to the course behind them.
  function strip(steps,n,m,profile,back){
    const rows=rect(b,b.level?n:12,b.level?m:9,(s,t)=>{
      const v=steps[0][0]+t*(steps.at(-1)[0]-steps[0][0])
      let i=1
      while(i<steps.length-1&&steps[i][0]<v)i++
      const a=steps[i-1],d=steps[i],h=(v-a[0])/(d[0]-a[0])
      const mix=k=>a[k]*(1-h)+d[k]*h
      const u=mix(1)*(1-s)+mix(2)*s
      const x=(u-1032)/490,y=(v-201)/473
      const j=Math.round(grid[1]*y)*(grid[0]+1)+Math.round(x*grid[0])
      const hint=parseInt(depth[j],16)/15
      const bell=(p,q,r,w)=>Math.exp(-(((u-p)/r)**2+((v-q)/w)**2))
      const z=mix(3)+profile(u,v,s,hint,bell)
      return [camera(u,v,z),tile('cherub',x,y)]
    },DECOR,0xfff8f1)
    // The return slopes upward into the voussoir. Extruding the entire
    // outline horizontally would mask the lip of each curled end.
    for(let i=0;i<rows.length;i++){
      const ring=rows[i],last=rows[i-1]
      const inward=p=>[p[0],p[1]+back,p[2]-.122]
      const side=(p,q)=>b.face(p,q,inward(q),inward(p),marble,CAND)
      if(i){
        side(last[0],ring[0])
        side(ring.at(-1),last.at(-1))
      }
      if(!i||i===rows.length-1)for(let j=1;j<ring.length;j++)side(ring[j-1],ring[j])
    }
  }
  for(const side of [-1,1]){
    const profile=side<0?[
      [205,1130,1155,2.749],[217,1121,1230,2.733],
      [236,1111,1249,2.685],[251,1107,1255,2.638],
      [269,1126,1260,2.612],[289,1151,1252,2.586],
      [310,1152,1241,2.571],[333,1156,1233,2.528]
    ]:[
      [210,1425,1440,2.741],[219,1324,1446,2.727],
      [237,1313,1454,2.682],[252,1308,1451,2.664],
      [268,1308,1445,2.615],[287,1317,1421,2.587],
      [308,1321,1408,2.561],[333,1331,1409,2.529]
    ]
    strip(profile,20,26,(u,v,s,h,bell)=>{
      const w=side<0?s:1-s
      return .012*Math.sin(w*Math.PI)-.013*Math.exp(-((w-.225)**2)/.014)+.021*(h-.5)
    },.062)
  }
  strip([[263,1260,1293,2.483],[268,1256,1303,2.489],
    [285,1253,1309,2.528],[311,1253,1310,2.575]],16,9,
    (u,v,s)=>.064*Math.sin(Math.PI*s),.058)
  // Profile from homologous points in the low, frontal and long views.
  // At the lower feathers the surface folds back under the chin.
  const steps=[
    [293,1048,1491,2.527],[304,1047,1508,2.523],
    [325,1048,1510,2.498],[349,1044,1508,2.441],
    [386,1044,1502,2.331],[440,1046,1494,2.178],
    [485,1050,1490,2.039],[515,1054,1488,2.004],
    [543,1074,1479,1.914],[562,1104,1445,1.894],
    [568,1133,1402,1.876],[582,1145,1409,1.848],
    [611,1158,1382,1.786],[638,1160,1371,1.705],
    [659,1177,1353,1.644],[670,1195,1348,1.607]
  ]
  strip(steps,60,72,(u,v,s,hint,bell)=>{
    const curls=.056*bell(1279,301,69,45)+.144*bell(1274,412,104,86)
    const cheek=.149*bell(1274,474,85,54)
    const nose=.064*bell(1274,515,16,24)
    const turns=.058*(bell(1134,467,75,105)+bell(1416,472,75,112))
    const edge=.015*(Math.abs(s-.5)*2)**7
    return curls+cheek+nose+turns+.034*(hint-.49)-edge
  },.053)
}
function sideCap(b){
  for(const s of [-1,1]){
    const levels=[
      [281.52,3.053,265.38,467.15],[286,3.082,265.82,467.85],
      [294,3.049,266.6,466.97],[297.6,3.037,266.64,467.1],
      [301.53,3.043,267.1,467],[315.1,3.049,267.1,467.2],
      [325.46,2.907,274,462.26],[330.5,2.816,275,454.6],
      [344,2.777,279,450.4],[351,2.688,285,442],
      [355,2.665,295,427],[369,2.587,298,425],
      [378,2.436,307,418],[389,2.367,321,403],[394,2.315,323.55,400.4],
      [420.8,2.292,323.6,400.5]
    ]
    let last
    for(const [v,z,l,r] of levels){
      const u=center+(s>0?l:-r),a=center+(s>0?r:-l)
      const p=locate(u,v,z),q=locate(a,v,z)
      const row=[p,q,coord(u,v),coord(a,v)]
      if(last){
        const [c,d,e,f]=last
        b.face(p,q,d,c,0xffffff,PORTICO,[row[2],row[3],f,e])
        for(const [i,j] of [[p,c],[d,q]]){
          b.face(i,j,[j[0],j[1],1.251],[i[0],i[1],1.251],marble,CAND)
        }
      }
      last=row
    }
  }
}
function carving(b,name,box,amp,tint=0xffffff){
  const [x,y,w,h,z]=box
  const {grid,depth}=atlas.tiles[name]
  const [n,m]=grid
  const count=s=>[4,Math.max(6,Math.round(s*.46)),s][b.level]
  const rows=rect(b,count(n),count(m),(u,v)=>{
    const ix=Math.round(m*v)*(n+1)+Math.round(n*u)
    const a=u*2-1,c=v*2-1
    const hint=parseInt(depth[ix],16)/15
    const d=amp(a,c,hint)
    return [[x+w*(u-.5),y+h*(.5-v),z+d],tile(name,u,v)]
  },DECOR,tint)
  surround(b,rows,z-.029)
}
function balcony(b){
  // The moulded shelf resting on four projecting lion heads, over
  // the segmental pediment. Each head has its own original image.
  b.box(0,16.742,.108,8.28,1.731,.712,marble,CAND)
  b.box(0,17.758,.854,8.421,.375,2.01,marble,CAND)
  for(const [y,w,d,h,c] of [[15.943,4.52,.636,.088,lintel],[16.046,4.58,.667,.069,trim],
    [17.444,8.275,1.543,.068,marble],[17.544,8.344,1.646,.092,trim],
    [17.652,8.46,1.996,.123,lintel],[17.899,8.613,2.141,.071,trim]]){
    b.box(0,y,d*.5,w,h,d,c,CAND)
  }
  carving(b,'echo',[0,16.683,2.986,1.112,.478],()=>0)
  carving(b,'roses',[0,17.496,2.577,.494,1.795],(a,c,h)=>.021*h)
  carving(b,'teeth',[0,17.329,3.119,.254,1.31],(a,c,h)=>.028*h)
  carving(b,'coping',[0,17.817,8.546,.39,2.114],(a,c,h)=>.043*h)
  for(const [i,x] of [-3.332,-1.935,1.931,3.332].entries()){
    b.box(x,16.957,.959,.826,.907,1.896,marble,CAND)
    b.box(x,17.439,1.101,.912,.073,1.793,trim,CAND)
    b.box(x,17.507,1.069,.986,.072,1.948,marble,CAND)
    // Seven dentils continue beneath each console.
    for(let j=-3;j<=3;j++)b.box(x+j*.118,16.451,1.151,.107,.106,1.521,lintel,CAND)
    carving(b,'lion'+i,[x,16.956,.816,.858,1.913],(a,c,h)=>{
      const main=Math.max(0,1-a*a-c*c)**.85
      const crest=Math.exp(-7*a*a-18*(c-.327)**2)
      return Math.max(0,.095*main+.135*crest+.064*(h-.28)*Math.sqrt(main))
    })
  }
}
export function pediment(b){
  arch(b)
  sideCap(b)
  creation(b)
  wingedHead(b)
  balcony(b)
}
