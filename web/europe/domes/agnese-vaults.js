// Sant'Agnese in Agone. De Rossi (1684), plan and section, and the three
// floor photographs listed in agnese_vaults.py. Local +X runs into an arm.
// Each quadrant of the drum is carried by the adjacent pair of archivolts.
// All three patches share their boundary vertices, including the impost.
import { PI, tex, lit } from './stonework.js'
import { regions } from './photos.js'
import angles from '../../../scripts/europe/domes/agnese_lights.json'
import registered from '../../../scripts/europe/domes/agnese_stations.json'

const spring=14.4, rise=4.51, radius=4.305, face=9.43, half=5.38
const impost=13.76, rim=20.396, seat=9.435
const mix=(a,b,t)=>a+(b-a)*t
const blend=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t))
const n=24
const inset=1.242
const [{camera:cam,size:[width,height]}]=registered
const f=height/(2*Math.tan(cam[6]*PI/360))
const forward=cam.slice(3,6).map((p,k)=>(p-cam[k])/40),up=cam.slice(8)
const right=forward.map((_,j)=>forward[(j+1)%3]*up[(j+2)%3]-up[(j+1)%3]*forward[(j+2)%3])
const viewPixel=(i,[x,y,z])=>{
  const s=Math.sin(i*PI/4),c=Math.cos(i*PI/4)
  const p=[16.02+x*c-z*s-cam[0],y-cam[1],x*s+z*c-cam[2]]
  const dot=v=>p[0]*v[0]+p[1]*v[1]+p[2]*v[2]
  const k=f/dot(forward)
  return [width/2+k*dot(right),height/2-k*dot(up)]
}
const clamp=t=>Math.min(1,Math.max(0,t))
const strip=(b,lo,hi,m)=>{
  for(let j=1;j<lo.length;j++){
    const q=[lo[j-1],lo[j],hi[j],hi[j-1]]
    b.surface(q.map(s=>s[0]),m,q.map(s=>s[1]))
  }
}
const edge=t=>{
  const h=Math.sin(t*PI/2)
  return [mix(face,seat,h*h),mix(impost,rim,h),half*Math.cos(t*PI/2)]
}

// Photo coordinates in the camera-facing frame. The two side arms are
// opposite quarter-turns of LivioAndronico's wide view. They have different
// subjects in the white and gilt panels. The entrance and sanctuary are
// two more exposures, with the photographer facing in opposite directions.
const widths={
  gaSanctuary:[0,0,912,460],
  gaOrgan:[556,328,1426,734],
  gaSAgnes:[478,6,926,596],
  gaSebastian:[34,6,482,596],
}
const uv=(key,p)=>{
  let [x,y]=p
  if(key==='gaSAgnes')[x,y]=[y,602-x]
  if(key==='gaSebastian')[x,y]=[960-y,x]
  const [l,t,r,b]=widths[key]
  return [(x-l)/(r-l),(b-y)/(b-t)]
}

// Each row specifies two springing corners, crown and foreshortening of a
// transverse course. Depth changes only at an observed change of ornament.
// Rows 0 and 1 bound the archivolt. Subsequent rows lie on the barrel.
const arms={
  0:['gaSanctuary',1.16,[
    [205,369,698,344,452,113,.025],
    [280,316,620,294,453,149,.004],
    [289,351,613,331,455,185,.01],
    [300,389,606,367,460,237,.032],
    [321,420,599,400,466,266,.031],
    [337,436,594,422,473,307,.023],
  ]],
  2:['gaSAgnes',1.81,[
    [108,758,490,758,296,673,.205],
    [175,737,411,737,296,682,.121],
    [177,758,411,758,296,699,.119],
    [177,779,411,779,296,723,.116],
    [177,819,411,819,296,762,.095],
    [177,843,411,843,296,786,.091],
    [172,872,414,872,296,810,.088],
  ]],
  4:['gaOrgan',1.45,[
    [776,666,1194,666,985,489,.067],
    [840,626,1122,624,984,513,.023],
    [846,642,1119,642,983,529,.025],
    [848,656,1116,656,983,544,.015],
    [850,671,1114,670,982,581,.036],
    [853,685,1112,684,982,593,.04],
  ]],
  6:['gaSebastian',1.42,[
    [112,758,492,758,306,673,.205],
    [192,737,424,737,306,682,.121],
    [192,758,424,758,306,699,.119],
    [192,779,424,779,306,723,.116],
    [192,819,424,819,306,762,.095],
    [192,843,424,843,306,786,.091],
    [188,872,429,872,306,810,.088],
  ]],
}
const arc=([l,u,r,v,x,y,k],a)=>{
  const s=Math.sin(a),t=.5-.5*Math.cos(a)*(1-s*k)
  return [mix(l,r,t)+(x-(l+r)/2)*s,mix(u,v,t)+(y-(u+v)/2)*s]
}

// A deep egg-and-dart surround, a blue strip and two gilded mouldings.
// A single surface carries the carvings and the colour of the same stone.
const mouldings=[
  [0,0],[.047,.024],[.092,.091],[.143,.137],[.197,.163],[.235,.081],
  [.337,.062],[.396,.114],[.47,.114],[.544,.083],[.746,.078],[.828,.155],
  [.891,.18],[.959,.111],[1,0],
]
const barrel=[
  [0,0],[.028,.04],[.045,.063],[.127,.072],[.162,.038],[.18,0],
  [.224,.054],[.28,.103],[.332,.052],[.376,.02],[.387,.082],
  [.532,.126],[.655,.07],[.686,0],[.715,.052],[.767,.085],[.847,.057],
  [.867,.023],[.882,.123],[.952,.115],[.984,.048],[1,0],
]
export function armVault(b,i,length){
  const [key,gain,rows]=arms[i]
  const mat=tex(key,0xffffff,null,gain)
  const stations=rows.length===7?[0,.18,.376,.686,.867,1]:[0,.221,.545,.73,1]
  const across=Array.from({length:2*n+1},(_,j)=>{
    const a=PI*j/(2*n),s=Math.sin(a),c=-Math.cos(a)
    const [x,h,z]=edge(Math.min(j,2*n-j)/n)
    const inner=[0,spring+rise*s,radius*c]
    return {s,c,inner,outer:[x-face,h,j<n?-z:z],pixels:rows.map(row=>arc(row,a))}
  })
  let previous
  for(const [v,depth]of mouldings){
    const row=across.map(({inner,outer,pixels})=>{
      const p=blend(inner,outer,v)
      p[0]-=depth
      return [p,uv(key,blend(pixels[1],pixels[0],v))]
    })
    if(previous)strip(b,previous,row,mat)
    previous=row
  }
  previous=null
  for(const [v,depth]of barrel){
    const j=stations.findIndex((t,k)=>k&&t>=v)
    const f=(v-stations[j-1])/(stations[j]-stations[j-1])
    const side=i===2||i===6
    const run=side?mix([0,.55,1.6,3.349,4.468,length-inset][j-1],
      [0,.55,1.6,3.349,4.468,length-inset][j],f):v*length
    const row=across.map(({s,c,pixels})=>{
      const p=[run,spring+(rise-depth)*s,(radius-depth)*c]
      let coords=uv(key,blend(pixels[j],pixels[j+1],f))
      if(side){
        const pixel=viewPixel(i,[face+p[0],spring+rise*s,radius*c])
        coords=blend(coords,restrict(key,pixel),s*clamp(5*s)*clamp(6*v)*clamp(4*(1-v)))
      }
      return [p,coords]
    })
    if(previous){
      strip(b,previous,row,mat)
      // The transverse ribs step inward from both springing lines. Return
      // their underside to the straight arm wall at the same depth marks.
      for(const k of [0,2*n]){
        const p=previous[k][0],q=row[k][0],z=(k?1:-1)*(radius+.025)
        b.surface([p,q,[q[0],spring-.031,z],[p[0],spring-.031,z]],0xb19877)
      }
    }
    previous=row
  }
}

// The wide shot places the high altar at the bottom of the frame. The two
// forecourt lamps and the two by the organ obscure different parts in each
// reference. Use the corresponding patches of Chabe01 or NateBergin where
// the lamp falls on the figure. Source homographies use full-width 960 or
// 1920 pixel coordinates after EXIF rotation (see agnese_vaults.py).
const tints={
  7:[.869,1.018,1.056],1:[.683,.638,.583],5:[1.39,1.127,.655],3:[1.479,1.288,.702],
}
const outline=[[280,181],[255,168],[234,153],[219,136],[207,115],[199,89],[196,59],[195,29],[194,0]]
const curve=(t)=>{
  const h=t*(outline.length-1),i=Math.min(outline.length-2,Math.floor(h))
  return blend(outline[i],outline[i+1],h-i)
}
// The illuminated brackets moved against the paintings between exposures.
// Register adjacent photos on the same atlas and use the unobstructed area
// around each light. A gradual transition across the plaster preserves the
// discontinuities of the painted border. All coordinates follow the surface.
function reveal(material){
  const vec=arr=>'vec'+arr.length+'('+arr.map(q=>q.toFixed(9)).join(',')+')'
  const patches=Object.entries(angles).map(([i,[x,y,alt,h]])=>{
    const main=x>480?'gaSAgnes':'gaSebastian'
    const [,sx,sy,sw,sh]=regions[main],[,ax,ay,aw,ah]=regions[alt]
    const [l,t,r,b]=widths[main],[u,v,w,z]=widths[alt]
    const fade=alt==='gaOrgan'?[13.7,24.8]:[18.4,34.1]
    const cover=[sx+sw*(x-l)/(r-l),sy+sh*(b-y)/(b-t)]
    const gain=tints[i].map(q=>q/1.412)
    return `{
      vec2 d=(vMapUv-${vec(cover)})*${vec([(r-l)/sw,-(b-t)/sh])};
      float dist=length(d);
      if(dist<${fade[1]}){
        vec3 q=vec3(d,1.);
        vec2 p=vec2(dot(q,${vec(h.slice(0,3))}),dot(q,${vec(h.slice(3,6))}))
                   /(1.+dot(d,${vec(h.slice(6))}));
        vec2 uv2=${vec([ax,ay+ah])}+(p-${vec([u,v])})*${vec([aw/(w-u),-ah/(z-v)])};
        vec3 litStone=texture2D(map,uv2).rgb*${vec(gain)};
        diffuseColor.rgb=mix(litStone,diffuseColor.rgb,smoothstep(${fade.join(',')},dist));
      }
    }`
  })
  material.customProgramCacheKey=()=>'agnese.pendentives'
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n'+patches.join('\n'))
  }
}
const restrict=(key,[x,y])=>{
  const [l,t,r,b]=widths[key]
  return [(x-l)/(r-l),(b-y)/(b-t)]
}

// Gaulli's four paintings are continuous with the adjoining arch. On the
// impost the radial sag produces a straight soffit. It contracts to zero at
// the circle. The 24 segments of the top edge meet the drum's 96 sides.
export function pendentive(b,i){
  b.muralDetails={atlasNavonaVaults:{map:'atlasNavonaVaults',attach:reveal}}
  const wide=i===1||i===3?'gaSAgnes':'gaSebastian'
  const mat=tex(wide,0xffffff,null,1.412)
  const d=(face+half)/Math.SQRT2
  const location=(t,a)=>{
    const [x,y,z]=edge(t),theta=PI/4-Math.atan2(z,x)
    const end=Math.hypot(x,z),delta=theta*a
    const sag=(1-a*a)*(end-(x+z)/Math.SQRT2)*(1-t)**3
    const p=[(end-sag)*Math.cos(delta)-d,y,(end-sag)*Math.sin(delta)]
    const [u,v]=curve(t)
    const w=Math.hypot(u,v)-(1-a*a)*(Math.hypot(u,v)-(u+v)/Math.SQRT2)*(1-t)**3
    const beta=i*PI/4+(PI/4-Math.atan2(v,u))*a
    const src=[479.8+w*Math.sin(beta),301.6+w*Math.cos(beta)]
    const projected=viewPixel(i,[p[0]+d,y,p[2]])
    const weight=clamp(3.8*t)
    return [p,restrict(wide,blend(src,projected,weight))]
  }
  let prev
  for(let j=0;j<=n;j++){
    const t=j/n,ring=Array.from({length:2*n+1},(_,k)=>location(t,k/n-1))
    if(prev)strip(b,prev,ring,mat)
    prev=ring
  }
}

export function impostBand(b,x,z,length){
  const m=tex('gaCornice',0xffffff,null,2.812)
  const count=Math.max(1,Math.round(length/1.864))
  for(let k=0;k<count;k++){
    const w=length/count
    b.wall(x-.262,12.994,z+w*(k+.5-count/2),w,.755,m)
  }
  for(const [h,t,d,c]of [[12.95,.102,.265,0x8d8072],[13.021,.052,.303,0x978b73],
    [13.606,.047,.319,0xb19f87],[13.692,.112,.341,0xbdb7ab],[13.778,.052,.365,0x786d5c]]){
    b.box(x-d*.5,h,z,d,t,length,c)
  }
}

// c4_3 has four heavy verticals, finer glazing bars and a single transom.
// Slice each sector of the glass on the registered divisions of that photo
// (960 by 602). Relieve the joinery in the same UV surface so there can be
// no secondary dark line floating in front of an already visible mullion.
function glazing(b,map,lip,pc,cx,ey){
  const vertical=[-47,-15.7,15.7,47].map(u=>cx+u)
  const horizontal=ey-14.55
  const rails=[[1,horizontal],...vertical.map(u=>[0,u])]
  const surface=tex(map),centre=uv(map,[cx,ey])
  const [l,t,r,bottom]=widths[map]
  const point=([p,q])=>{
    const u=q[0]*(r-l)+l,v=bottom-q[1]*(bottom-t)
    return [p,q,...(map==='gaSebastian'?[v,960-u]:[602-v,u])]
  }
  function partition(vertices,j){
    if(j===rails.length*3){
      const positions=vertices.map(([p,q,u,v])=>{
        const d=Math.min(Math.abs(v-horizontal),...vertical.map(a=>Math.abs(u-a)))
        return [p[0]-.022*clamp(1-d/1.05),p[1],p[2]]
      })
      b.surface(positions,surface,vertices.map(a=>a[1]))
      return
    }
    const [axis,v]=rails[Math.floor(j/3)]
    const k=axis+2,a=v+1.05*(j%3-1)
    const low=[],high=[]
    for(let i=0;i<vertices.length;i++){
      const p=vertices[i],q=vertices[(i+1)%vertices.length]
      if(p[k]<=a)low.push(p)
      if(p[k]>=a)high.push(p)
      if((q[k]-a)*(p[k]-a)<0){
        const t=(a-p[k])/(q[k]-p[k])
        const cut=point([blend(p[0],q[0],t),blend(p[1],q[1],t)])
        low.push(cut);high.push(cut)
      }
    }
    if(low.length>=3)partition(low,j+1)
    if(high.length>=3)partition(high,j+1)
  }
  const c=point([pc,centre])
  for(let j=1;j<lip.length;j++)partition([c,point(lip[j-1]),point(lip[j])],0)
}

// The clear lunette sits behind a projecting marble sill. Only the upper
// portions are visible from the centre of the church. The photographs of
// the two end windows show the differences in their light and joinery.
export function lateralWindow(b,back,i){
  const left=i===6,[map,,courses]=arms[i],coffer=courses.at(-1)
  const cx=left?305:295,ey=left?896.5:897.5
  const frame=tex(map,0xffffff,null,1.21)
  const line=[cx-79,ey,cx+79,ey,cx,ey-41,.049]
  const rx=2.962,rh=1.592,base=15.799,x=back-.639
  const lip=[[0,0],[.077,-.111],[.139,-.263],[.195,-.293],[.24,-.241],[.426,-.191],
    [.57,-.135],[.689,-.042],[.814,-.104],[.89,-.089],[.951,-.112],[1,0]]
  let previous
  for(const [u,relief]of lip){
    const row=Array.from({length:2*n+1},(_,j)=>{
      const a=PI*j/(2*n),s=Math.sin(a),c=-Math.cos(a)
      const p=[mix(back+.09-inset,x,u)+relief,mix(spring+rise*s,base+rh*s,u),mix(radius,rx,u)*c]
      return [p,uv(map,blend(arc(coffer,a),arc(line,a),u))]
    })
    if(previous){
      strip(b,previous,row,frame)
      for(const k of [0,2*n]){
        const p=previous[k][0],q=row[k][0]
        b.surface([p,q,[q[0],14.241,q[2]],[p[0],14.241,p[2]]],0x8b806f)
      }
    }
    previous=row
  }
  // Return to the rear wall below the aperture, including the ledge
  // exposed by the projecting end of the barrel.
  b.box(back-.52,14.291,0,1.481,.111,2*radius+.02,0x85786b)
  glazing(b,map,previous,[x,base,0],cx,ey)
  b.box(x-.039,base-.781,0,.106,1.56,rx*2+.082,0x484840)
  b.box(x-.048,base-.056,0,.159,.114,rx*2+.245,0x948875)
  b.box(x-.088,base-.209,0,.16,.082,rx*2+.317,0x727884)
  const sill=[[-1,24],[1,24],[1,5],[-1,5]].map(([q,v])=>uv(map,[cx+q*93,ey+v]))
  b.surface([[-1,-1.53],[1,-1.53],[1,-.25],[-1,-.25]].map(([q,y])=>[x-.105,base+y,3.581*q]),frame,sill)
  impostBand(b,x-.291,0,8.24)
}

// Each inclined stirrup supports a small floodlamp under the painted arch.
// Their relative offsets follow the four lamp centres in c4_3. Heights are
// estimated. The photographed blue and gilt panels are visible in daylight
// on the two sides of the high altar (Chabe01, upper cornice).
export function lampHook(b,i){
  const left=i===3||i===7
  const [x,z]={1:[-1.103,-.138],3:[-1.375,-.173],5:[-1.386,.129],7:[-1.091,.164]}[i]
  const h=13.535,dark=0x3a2c22,gold=0xbd9358
  const key='gaSanctuary'
  const [p,q,r]=left?[[59,322],[144,352],[97,296]]:[[758,294],[841,259],[798,245]]
  const c=blend(p,q,.5),m=tex(key,0xffffff,null,1.11)
  const point=a=>[-.509,13.767+1.028*Math.sin(a),1.109*Math.cos(a)]
  const source=a=>uv(key,blend(p,q,.5+.5*Math.cos(a)).map((v,j)=>v+(r[j]-c[j])*Math.sin(a)))
  for(let k=0;k<24;k++){
    const a=PI*k/24,e=PI*(k+1)/24
    b.surface([[-.509,13.767,0],point(a),point(e)],m,[uv(key,c),source(a),source(e)])
  }
  for(const [d,rx,ry,t,dz,mat]of [[.317,1.497,1.349,.405,.164,0x655140],
    [.495,1.454,1.321,.108,.092,gold],[.536,1.205,1.117,.12,.137,0xbfad86],
    [.593,1.145,1.054,.053,.099,gold]]){
    b.ring(-d,13.767,0,rx,ry,t,dz,mat,24,0,PI)
  }
  for(let j=0;j<29;j++){
    const a=(j+.5)*PI/29
    b.bead(-.563,13.767+1.229*Math.sin(a),1.301*Math.cos(a),.048,0xc5a46e,5,.065)
  }
  // The bent bracket and cable are visible in both the high and low views.
  for(const side of [-1,1]){
    b.beam([-.484,13.728,z+side*.358],[x+.034,h+.031,z+side*.101],.036,dark)
    b.beam([x+.014,h+.051,z+side*.126],[x+.014,h-.079,z+side*.126],.022,dark)
  }
  b.box(x,h,z,.215,.159,.294,0x433c32)
  b.box(x,h-.083,z,.196,.013,.243,lit(0xfff5de))
  b.bead(x,h-.092,z,.076,lit(0xfff8ea),8,.017)
  b.floodlightMounts??=[]
  b.floodlightMounts.push([b.ox+x*b.c-z*b.s,h-.147,b.oz+x*b.s+z*b.c])
  return [x,h,z]
}
