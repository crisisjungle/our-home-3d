import {raised} from './relief.js'
import * as T from 'three'
import {axes,local,slate,mortar,dye,texture} from './frame.js'
import {cross,unit,frame,dist,lerp} from '../vitus/mesh.js'

const iron=[.019,.017,.016],glass=[.042,.058,.073]
const zinc=[.288,.287,.261],chimney=[.534,.462,.381],patina=[.118,.138,.125]
const imageCoord=([x,,z])=>[(x-701)/85,(z+86)/44]
function course(q){
  // Also works when createPrague has no global prepareSlopes callback.
  const sub=(a,b)=>a.map((t,k)=>t-b[k])
  let n=unit(cross(sub(q[1],q[0]),sub(q[2],q[0])))
  if(n[1]<0)n=n.map(t=>-t)
  const incline=Math.hypot(n[0],n[2])
  const dx=n[0]/(incline||1),dz=n[2]/(incline||1)
  return q.map(([x,y,z])=>[(x*dz-z*dx)/(18*.201),
    ((x*dx+z*dz)*n[1]-y*incline)/(6*.314),Math.min(1,(incline-.236)*12,(n[1]-.171)*7.5)])
}
export function pattern(m,tiles){
  const before=m.onBeforeCompile
  m.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer)
    shader.uniforms.clayCourse={value:tiles}
    shader.vertexShader='attribute vec3 pitchUV; varying vec3 vRoll; varying vec3 vRow;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoll=pitchUV;vRow=position;')
    shader.fragmentShader='uniform sampler2D clayCourse; varying vec3 vRoll; varying vec3 vRow;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',[
        '#include <color_fragment>',
        'vec3 c=diffuseColor.rgb;',
        'float tile=smoothstep(.104,.323,(c.r-c.g)/max(.061,c.r))*smoothstep(.748,1.154,(c.g+.012)/(c.b+.012));',
        'float closeup=1.-smoothstep(77.,155.,distance(cameraPosition,vRow));',
        'float roll=texture2D(clayCourse,vRoll.xy).r;',
        'float fitted=1.-step(.25,abs(vRoll.z-2.));',
        'vec3 gain=mix(vec3(.772,.509,.573),vec3(.647,.271,.297),fitted);',
        // Only the V90-facing planes in 550 and the red hip of 553.
        // The latter is the brighter, re-roofed summer 2026 survey.
        'if(abs(vRoll.z-3.)<.25)gain=vec3(.271,.121,.122);',
        'if(abs(vRoll.z-4.)<.25)gain=vec3(.375,.218,.222);',
        'float sky=smoothstep(.062,.368,c.r);',
        'diffuseColor.rgb*=mix(vec3(.896),gain,tile*sky);',
        // Contact shadows in the V90 relief. The distance is from
        // the actual flashing and eaves, evaluated in local metres.
        'if(fitted>.5){',
        '  vec2 uv=mat2(-.96765396,.25228121,.25228121,.96765396)*(vRow.xz-vec2(749.8,-78.2));',
        '  uv.x+=.1619*uv.y;',
        '  vec2 d1=abs(uv-vec2(9.597,5.298))-vec2(.505,.757);',
        '  vec2 d2=abs(uv-vec2(9.618,12.598))-vec2(.468,.719);',
        '  vec2 d3=abs(uv-vec2(8.527,10.878))-vec2(.516,.307);',
        '  float d=min(max(d1.x,d1.y),min(max(d2.x,d2.y),max(d3.x,d3.y)));',
        '  diffuseColor.rgb*=mix(.271,1.,smoothstep(-.025,.168,d));',
        '}',
        'diffuseColor.rgb*=mix(1.,clamp(1.+(roll-.502)*4.15,.043,1.99),clamp(tile*min(vRoll.z,1.)*closeup,0.,1.));'
      ].join('\n'))
  }
}

// Local u increases along the facade. t increases into the building.
// Intersect the export's real triangles, including the small changes
// in pitch beside a hip. Interpolating between two eaves would clip
// the back of the roof windows or leave their front edges in mid-air.
function slopeAt(tris,u,t){
  let best=null
  for(const [a,c,d] of tris){
    const x=c[0]-a[0],z=c[2]-a[2],y=c[1]-a[1]
    const h=d[1]-a[1],v=d[0]-a[0],w=d[2]-a[2]
    const det=x*w-z*v
    if(Math.abs(det)<.000001)continue
    const dx=u-a[0],dz=t-a[2]
    const j=(dx*w-dz*v)/det,k=(x*dz-z*dx)/det
    if(j<-.0003||k<-.0003||j+k>1.0003)continue
    const height=a[1]+j*y+k*h
    if(!best||height>best.height)best={height,gu:(y*w-z*h)/det,gt:(x*h-v*y)/det}
  }
  return best
}
function station(patches,i,u,t,angle){
  const slope=slopeAt(patches[i],u,t)
  if(!slope)throw Error('Missing municipal slope '+[i,u,t])
  const {height,gu,gt}=slope
  // Positive local depth looks downhill. The horizontal case is used
  // for survey chimneys aligned with the wall, independent of slope.
  const a=angle===undefined?Math.atan2(-gu,gt):angle*Math.PI/180
  const dx=Math.cos(a),dz=Math.sin(a)
  const at=(x,d)=>axes[i].plan(u+x*dx+d*dz,-t-x*dz+d*dx)
  const f=frame(at(0,0),at(1,0))
  const base=(x,d)=>height+gu*(dx*x+dz*d)+gt*(dz*x-dx*d)
  return Object.assign(f,{height,base})
}

// Flashing extends onto the actual plane below the shaft. Where the
// reference resolves flues, retain the number, spacing and dark crown.
function stack(b,f,w,d,cap,flues=0,tube=0){
  const l=-w*.5,r=w*.5,v=-d*.5,z=d*.5
  const lip=flues>0?.064:flues<0?.018:.042
  const sleeve=(x,s,h)=>f(x,f.base(x,s)+h,s)
  b.face('work',sleeve(l-.17,v-.16,.067),sleeve(r+.15,v-.16,.067),
    sleeve(r+.15,z+.177,.067),sleeve(l-.17,z+.177,.067),patina)
  for(const [x,p,y,q,gain] of [[l,v,r,v,.77],[r,v,r,z,.868],[r,z,l,z,1.],[l,z,l,v,.896]]){
    const toe=(a,c)=>Math.min(f.base(a,c),cap-.28)
    const first=toe(x,p)-.323,last=toe(y,q)-.323
    const kind=flues>0?'top':'lime'
    const uv=(u,h)=>texture(kind,u,Math.max(.04,1.-(cap-h)/3.43))
    if(flues===-1)b.face('work',f(x,first,p),f(y,last,q),f(y,cap,q),f(x,cap,p),dye(chimney,gain*1.359))
    else b.face('front',f(x,first,p),f(y,last,q),f(y,cap,q),f(x,cap,p),gain*.945,
      [uv(0,first),uv(1,last),uv(1,cap),uv(0,cap)])
    b.face('work',sleeve(x*1.026,p*1.021,.02),sleeve(y*1.026,q*1.021,.02),
      sleeve(y*1.026,q*1.021,.274),sleeve(x*1.026,p*1.021,.274),patina)
  }
  b.prism('work',f,l-lip,r+lip,cap-(flues<0?.069:.167),cap-(flues<0?.04:.109),v-lip,z+lip,dye(slate,.348))
  b.prism('work',f,l-lip,r+lip,cap-(flues<0?.041:.109),cap,v-lip,z+lip,flues?zinc:dye(zinc,.729))
  for(let j=0;j<flues;j++){
    const u=l+(j+.5)*w/flues
    const w0=Math.min(.34*w/flues,d*.338),d0=d*.299
    b.prism('work',f,u-w0-.031,u+w0+.031,cap,cap+.033,-d0-.029,d0+.026,slate)
    b.face('work',f(u-w0,cap+.035,-d0),f(u+w0,cap+.035,-d0),f(u+w0,cap+.035,d0),f(u-w0,cap+.035,d0),iron)
  }
  if(tube>0){
    const [x,z]=f.plan(0,0)
    b.post('work',x,z,.067,cap,cap+tube,11,zinc)
    for(const y of [.069,tube-.093])b.post('work',x,z,.092,cap+y,cap+y+.039,12,dye(zinc,.625))
    b.post('work',x,z,.077,cap+tube,cap+tube+.021,11,iron)
    if(tube<1.62)b.post('work',x,z,.124,cap+tube+.038,cap+tube+.058,11,zinc)
  }
}
function skylight(b,f,w,d){
  const point=(x,y,z)=>f(x,f.base(x,z)+y,z)
  const sheet=(a,c,l,r,y,tint)=>{
    b.face('work',point(a,y,l),point(c,y,l),point(c,y,r),point(a,y,r),tint)
  }
  const a=-w/2,c=w/2,l=-d/2,r=d/2
  sheet(a-.024,c+.024,l-.037,r+.037,.058,patina)
  sheet(a,c,l,r,.083,zinc)
  sheet(a+.064,c-.064,l+.069,r-.069,.098,glass)
  sheet(a+.071,c-.071,l+.083,r-.128,.113,dye(glass,1.446))
  for(const x of [a,c])b.line('work',point(x,.091,l),point(x,.091,r),.028,5,zinc)
  for(const z of [l,r]){
    b.face('work',point(a,.098,z),point(c,.098,z),point(c,-.038,z),point(a,-.038,z),zinc)
  }
}
function hood(b,f,w,d,cap,glassHeight=.412){
  const a=-w/2,c=w/2,l=-d/2,r=d/2
  const lean=Math.min(.388,Math.max(.23,(cap-f.base(0,r))*.275))
  const top=z=>cap-(z-l)*lean
  const low=Math.min(top(r)-.22,f.base(0,r)-.068)
  // The photograph shows a low, almost black opening under a short,
  // single-pitch tiled hood. Use the V90 patch at the normal tile pitch.
  for(const x of [a,c]){
    b.face('work',f(x,f.base(x,l)-.395,l),f(x,low,r),
      f(x,top(r),r),f(x,cap,l),dye(iron,.896))
  }
  b.face('work',f(a,low,r),f(c,low,r),f(c,top(r),r),f(a,top(r),r),iron)
  const facing=top(r)-.085
  const inset=Math.max(.081,Math.min(glassHeight,facing-low-.076))
  if(w<1.6&&d<1.2){
    // V90. The dark opening and flashing continue below the eaves.
    for(const u of [a,c])b.line('work',f(u,low,r),f(u,top(r),r),.028,6,patina)
    const panel=(x,z)=>f(x,f.base(x,z)+.038,z)
    b.face('work',panel(a-.1,r+.346),panel(c+.1,r+.346),panel(c+.1,l-.077),panel(a-.1,l-.077),iron)
  }
  b.prism('work',f,a+.072,c-.072,facing-inset,facing,r,r+.03,dye(glass,.275))
  for(const x of [a+.068,c-.068])b.prism('work',f,x-.044,x+.044,low,top(r),r,r+.048,dye(slate,.626))
  for(const y of [facing-inset,facing])b.prism('work',f,a,c,y-.026,y+.016,r,r+.066,dye(slate,.536))
  const e=l-.12,g=r+.106,t=a-.066,h=c+.066
  const across=(h-t)/(18*.201),down=(g-e)*Math.hypot(1,lean)/(6*.314)
  b.face('clay',f(t,top(e),e),f(h,top(e),e),f(h,top(g),g),f(t,top(g),g),
    [.927,.193,.126],[[0,0],[across,0],[across,down],[0,down]])
  for(let j=0,n=Math.round((h-t)/.201);j<=n;j++){
    const x=t+(h-t)*j/n
    b.line('work',f(x,top(g)-.024,g),f(x,top(g)-.016,g+.072),.049,6,[.446,.115,.057])
  }
}

function modified(i,point){
  // Storch 2023 transect and corrected end of the old short return.
  const [x,y,z]=point
  if(i===0&&Math.abs(x-763.25)<.01&&Math.abs(y-34.57)<.01&&Math.abs(z+69.2)<.01){
    return axes[0](-.32,30.285,-12.03)
  }
  if(i===1){
    const [u,d]=local(axes[i],x,z)
    const amount=y>35?.078:Math.abs(y-30.36)<.025&&u-.1619*d>9.8?.399:0
    if(amount)return [x,y+amount,z]
  }
  return point
}
function ridge(b,i,v,w){
  const p=axes[i](v[0],v[1],-v[2]),q=axes[i](w[0],w[1],-w[2])
  const n=Math.round(dist(p,q)/.344)
  const clay=i===2?[.163,.041,.023]:[.318,.059,.043]
  b.line('work',p,q,.108,8,clay)
  // Only two ridges are seen this close in V90. At other ridges
  // the continuous cap and the survey texture are used instead.
  if(i===1||i===2)for(let j=0;j<n;j++){
    b.line('work',lerp(p,q,(j+.451)/n),lerp(p,q,(j+.611)/n),.124,7,dye(clay,1.166))
    if(i===2&&j%3===0){
      // Pale retaining hooks and the metal line above the north slope.
      const [x,y,z]=lerp(p,q,(j+.533)/n)
      b.rail('work',[[x-.118,y+.003,z+.077],[x-.031,y+.151,z+.021],
        [x+.092,y+.114,z-.071],[x+.117,y-.004,z-.094]],.013,5,zinc)
    }
  }
}
function crest(b){
  const f=axes[1]
  // The standing seams on the green metal footing, behind the peak.
  const surface=(x,z)=>f(x,36.911-(x-7.496)*.4397,-z)
  b.face('work',surface(7.884,-.291),surface(11.197,-.291),surface(11.197,.823),surface(7.884,.823),[.175,.269,.242])
  for(const z of [-.286,.811])b.line('work',surface(7.884,z),surface(11.197,z),.049,6,patina)
  for(let j=0;j<8;j++){
    const u=8.061+j*.401
    b.line('work',surface(u,-.168),surface(u,.697),.018,5,patina)
  }
}
export function roofs(b,deck){
  const patches=axes.map(()=>[]),roll=[]
  const edges=new Map()
  for(const {i,q:source,coords}of deck.roof){
    const q=source.map(p=>modified(i,p))
    const changed=q.some((p,j)=>source[j]!==p)
    if(i===1){
      for(let j=0;j<3;j++){
        const k=(j+1)%3
        const key=[source[j].join(','),source[k].join(',')].sort().join(';')
        if(edges.has(key))edges.delete(key)
        else edges.set(key,[source[j],source[k],q[k],q[j]])
      }
    }
    b.face('pitch',...q,null,1,q.map(imageCoord))
    const yz=q.map(([x,,z])=>local(axes[i],x,z))
    const west=i===1&&yz.reduce((total,[u,d])=>total+u-.1619*d,0)>21.073
    const lower=i===2&&yz.reduce((total,[u,d])=>total+u-.229*d,0)>20.73
    const hip=i===5&&yz.every(([u,d])=>u>6.11&&d< -2.964)&&q.some(([,y])=>y>35.5)
    const projected=changed?course(q):coords||course(q)
    for(const [u,v,s] of projected){
      // V90 autocorrelation is slightly coarser here (18.7 px by
      // 28.1 px per tile). Preserve the registered direction.
      if(west)roll.push(u*.916,v*.908,s>.768?2:s)
      else if(lower)roll.push(u,v,s>.768?3:s)
      else if(hip)roll.push(u,v,s>.768?4:s)
      else roll.push(u,v,s)
    }
    patches[i].push(q.map(([x,y,z])=>{
      const [u,d]=local(axes[i],x,z)
      return [u,y,-d]
    }))
  }
  // Georeferenced area with a positive measured height above the
  // 550 slope. Continue the summer colour at the same map coordinates.
  for(const [i,u0,t0,step,H]of raised){
    const n=H.length-1,m=H[0].length-1
    b.grid('pitch',m,n,(_u,_v,k,j)=>axes[i](u0+k*step,H[j][k]*.001,-t0-j*step),
      (_u,_v,q)=>imageCoord(q),.88)
    for(let j=0;j<=n;j++)for(let k=0;k<=m;k++)roll.push(0,0,0)
  }
  for(const [a,c,d,e] of edges.values()){
    if(a!==e||c!==d)b.face('work',a,c,d,e,patina)
  }
  for(const panel of deck.returns)b.face('work',...panel.map(q=>modified(0,q)),null,dye(mortar,.751))
  for(const [i,a,c]of [
    [0,[-.289,34.57,4.35],[9.767,34.57,4.33]],
    [1,[7.02,35.201,.849],[4.25,35.161,17.086]],
    [2,[6.85,33.217,.437],[2.13,33.106,20.484]],
    [3,[6.19,30.642,.371],[4.66,30.39,17.232]],
    [4,[5.93,31.823,5.581],[6.17,31.31,9.008]],
    [5,[10.615,35.922,9.608],[9.599,35.711,14.91]],
    [5,[10.614,35.913,9.61],[18.158,29.18,3.14]],
    [5,[10.614,35.913,9.61],[4.356,29.13,3.185]]
  ])ridge(b,i,a,c)
  crest(b)
  flues550(b,deck.flues)
  const at=(...args)=>station(patches,...args)
  // x/t centres, rotation of the long edge from the street axis,
  // width, depth, top elevation, open mouths and metal riser height.
  for(const [i,u,t,degrees,...measurements]of [
    [0,.486,5.932,95,2.181,.694,35.421,4],
    [0,8.383,7.014,5,1.794,.627,35.399,3,.399],
    [0,3.147,12.536,9,.922,.978,33.634,-1,1.339],
    [1,6.868,11.063,99,.457,.568,34.091,-1,1.689],
    [2,9.194,11.146,13,.79,.745,33.027,1],
    [3,1.985,8.439,5,1.935,.927,32.188,3],
    [3,8.397,9.294,5,.849,.697,30.986,0,.442],
    [3,3.753,13.362,5,1.437,.738,31.366,2],
    [3,2.943,16.411,8,1.817,.823,31.348,3],
    [4,6.971,9.119,2,1.822,.634,32.554,2],
    [5,6.997,13.548,9,1.612,1.593,35.503],
    [5,11.627,13.228,9,1.754,1.637,36.06]
  ])stack(b,at(i,u,t,degrees),...measurements)
  // A steel aerial and narrow risers became a single opaque block
  // in the municipal photogrammetry. The abutting V90 pixels show
  // open air between horizontal elements and round shafts.
  const mast=at(1,4.426,11.432,99)
  for(const x of [-.173,.101]){
    b.line('work',mast(x,mast.height-.438),mast(x,36.659,.039),.024,7,iron)
  }
  for(const [y,w] of [[35.394,.893],[35.726,.979],[36.177,.811],[36.494,.741]]){
    b.line('work',mast(-w,y),mast(w,y),.016,6,patina)
  }
  const riser=at(1,4.564,13.255,99)
  b.line('work',riser(0,riser.height-.195),riser(0,35.916),.029,7,iron)
  b.line('work',riser(0,35.297),riser(.108,35.463,.331),.018,6,zinc)
  const vent=at(1,7.217,9.062)
  const [x,z]=vent.plan(0,0)
  b.post('work',x,z,.059,vent.height-.146,vent.height+.772,9,iron)
  const base=(x,d)=>vent(x,vent.base(x,d)+.031,d)
  b.face('work',base(-.161,-.215),base(.161,-.215),base(.161,.414),base(-.161,.414),iron)
  const casing=at(1,6.816,10.941)
  const Q=(u,d)=>casing(u,casing.base(u,d)+.045,d)
  b.face('work',Q(-.502,-.657),Q(.506,-.657),Q(.506,.691),Q(-.502,.691),iron)
  for(const [i,u,t,w,d] of [
    [1,6.021,10.891,1.102,.538],
    [0,1.643,5.178,.523,.786],[0,7.893,5.172,.528,.779],
    [2,7.734,3.076,.653,.586],[2,9.306,7.216,.751,.671],
    [3,5.816,2.948,.484,.598],[3,5.914,13.661,.782,.713],
    [4,2.188,5.38,.789,.628],[4,9.612,5.42,.805,.638],
    [5,5.456,9.491,1.017,.811],[5,7.986,9.582,1.006,.83],
    [5,5.177,11.37,1.051,.859],[5,7.607,11.774,1.021,.805],
    [5,5.146,13.532,.932,.795],[5,12.396,10.344,.993,.844],
    [5,11.877,15.323,.979,.736],[5,14.125,14.591,.991,.786],
    [5,8.817,16.531,.897,.681],[5,10.239,16.871,.892,.691],
    [5,7.796,19.479,.862,.721],[5,11.359,20.032,.928,.702]
  ])skylight(b,at(i,u,t),w,d)
  for(const [i,u,t,w,d,cap,h]of [
    [1,8.626,5.389,1.184,.912,32.402,.489],
    [1,7.408,12.886,1.237,.926,32.539,.475],
    [1,1.677,14.964,2.182,1.698,32.946,.638],
    [3,1.937,10.241,1.221,1.426,27.754,.546],
    [5,8.515,1.837,2.364,2.124,28.665,.859],
    [5,13.641,1.804,2.346,2.135,28.646,.858],
    [5,1.865,6.515,2.18,2.75,29.091,.849],
    [5,1.326,11.721,1.231,1.77,28.732,.711],
    [5,1.031,14.984,1.294,2.015,28.716,.707],
    [5,18.586,8.427,2.947,2.822,28.835,.922],
    [5,17.839,14.592,2.747,2.694,28.779,.877],
    [5,5.092,21.013,1.397,1.772,28.576,.688],
    [5,9.101,22.025,1.416,1.792,28.474,.681]
  ])hood(b,at(i,u,t),w,d,cap,h)
  return new T.Float32BufferAttribute(roll,3)
}

// Roof of 550. V90 shows an L with three openings on the return. The
// summer orthoimage resolves the six mouths of the longer arm. Reuse
// the IPR boundary on both slopes, including the original step in it.
function flues550(b,triangles){
  const f=axes[2]
  for(const tri of triangles){
    if(tri.every(([,y])=>y>33.871)){
      b.face('work',...tri,null,dye(slate,.502))
      continue
    }
    const q=tri.map(([x,,z])=>local(f,x,z))
    const along=q[0].map((_,i)=>Math.max(...q.map(p=>p[i]))-Math.min(...q.map(p=>p[i])))
    const k=along[0]>along[1]?0:1
    const a=Math.min(...q.map(v=>v[k]))
    b.face('front',...tri,null,.828,q.map((v,j)=>texture('top',(v[k]-a)/Math.max(.01,along[k]),(tri[j][1]-30.53)/3.35)))
  }
  const rim=(u,t,D,dx,dt)=>{
    const a=D*Math.PI/180
    const at=(l,d,y)=>f(u+l*Math.cos(a)-d*Math.sin(a),33.88+y,-t-l*Math.sin(a)-d*Math.cos(a))
    const corners=[[-dx,-dt],[dx,-dt],[dx,dt],[-dx,dt]]
    b.face('work',...corners.map(([l,d])=>at(l,d,.006)),[.009,.01,.009])
    for(let j=0;j<4;j++){
      const [l,d]=corners[j],[p,t]=corners[(j+1)%4]
      b.face('work',at(l,d,.006),at(p,t,.006),at(p,t,.037),at(l,d,.037),iron)
      b.face('work',at(l,d,.037),at(p,t,.037),at(p*1.176,t*1.176,.037),at(l*1.176,d*1.176,.037),dye(zinc,.743))
    }
  }
  for(let n=0;n<6;n++)rim(3.624-.081*n,10.526+.623*n,98,.214,.239)
  for(let n=0;n<3;n++)rim(4.637+.702*n,10.224+.117*n,10,.245,.237)
}
