// 77513 and 77698, consecutive gable roofs at the west side of the
// bridge-tower cameras. The two IPR buildings keep independent owners.
import {frame,masonry,mix,unit,cross} from '../vitus/mesh.js'
import {roof47,backPitches} from './roof47.js'
import {strip47} from './house16.js'
import {shade} from './slopes.js'
import {courseEnd,roof48,augustUV,height48,rake} from './moss.js'
import {loftWindow,loftMap} from './loft.js'
import {hearthMap,april,chimneys} from './smoke.js'
import survey from './hearth.json' with {type:'json'}
export {hearthMap,loftMap}

const zinc=shade(0x73716b),bark=shade(0x302021),iron=shade(0x494644)
const red=shade(0x732433),wood=shade(0x4b3030)
const fired=shade(0xaa5c43),brown=shade(0x733a31),joint=shade(0xd2b399)
const hood=(s,t)=>{const [x,y]=april(s,t);return [x,2+y]}
const subtract=(a,b)=>a.map((p,i)=>p-b[i])
const points=(m,i)=>[0,1,2].map(k=>{
  const j=3*m.indices[3*i+k]
  return [m.position[j],m.position[j+1],m.position[j+2]]
})

function removeBoxes(meshes,owner,id){
  // Replace four rectangular proxies and the three solid dormers.
  // All eight corners of every proxy stay in their own calibrated range.
  const m=meshes.surveyRelief
  if(!m)return 0
  const blocks=id===77513?
    [[-393.41,-113.17,.37,1.235],[-386.8,-109.89,.867,1.772],
     [-391.6,-100.96,.71,.39],[-389.92,-100.49,.87,.47],[-393.34,-102.43,.76,1.16]]:
    [[-385.34,-112.28,.458,.637],[-383.23,-107.7,.592,.741],
     [-382.67,-105.24,1.151,1.619],[-385.24,-101.84,.968,.889],[-381.44,-100.76,.884,.894]]
  const nx=blocks.map(()=>0)
  for(let i=0;i<m.owners.length;i++){
    if(m.owners[i]!==owner)continue
    const p=points(m,i)
    const key=blocks.findIndex(([a,c,w,d])=>p.every(([x,,z])=>Math.abs(x-a)<w&&Math.abs(z-c)<d))
    if(key<0)continue
    m.superseded??=new Uint8Array(m.owners.length)
    m.retired??=new Uint8Array(m.owners.length)
    m.superseded[i]=1
    m.retired[i]=1
    nx[key]++
  }
  if(nx.join()!==(id===77513?'10,10,10,10,14':'10,10,14,10,10'))throw Error('Recheck roof of '+id+' '+nx)
  return nx.reduce((a,n)=>a+n,0)
}
// A separate 27.51 m chimney also occurs in the 2009 building itself.
// Its flat lid and the wall7 returns come off together. The two original
// slopes underneath are continuous. No other tops share this elevation.
function removeLid(meshes,owner){
  const removed={}
  for(const key of ['roofs','wall7']){
    const m=meshes[key]
    let n=0
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==owner)continue
      const p=points(m,i)
      if(!p.some(([,h])=>Math.abs(h-27.51)<.003))continue
      if(p.some(([x,h,z])=>h<26.49||x< -380.76||x> -379.53||z< -109.01||z> -106.24))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.retired??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      m.retired[i]=1
      n++
    }
    removed[key]=n
  }
  if(removed.roofs!==19||removed.wall7!==18)throw Error('IPR chimney changed '+JSON.stringify(removed))
  return removed
}
// Replace just the six 2009 triangles that fall toward the street.
// The seam changes at the corner of the loft. Neither its party wall
// nor the window in wall5 is part of the slope.
function retire48(meshes,owner){
  const count={}
  for(const key of ['roofs','wall3']){
    const m=meshes[key]
    let nFaces=0
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==owner||m.retired?.[i])continue
      const p=points(m,i)
      if(key==='roofs'){
        const n=unit(cross(subtract(p[1],p[0]),subtract(p[2],p[0])))
        if(n[2]*Math.sign(n[1])<.427||Math.abs(n[1])<.856||Math.abs(n[1])>.91||
            p.some(([x,,z])=>x<-394.158||x> -379.281||z< -111||z> -97.29))continue
        m.retired??=new Uint8Array(m.owners.length)
        m.retired[i]=1
      }else if(p.some(([x,,z])=>Math.abs(z+99.3-(x+387.4)*1.95/6.65)>.002))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      nFaces++
    }
    count[key]=nFaces
  }
  if(count.roofs!==6||count.wall3!==2)throw Error('Review the slope of 48/14 '+JSON.stringify(count))
  return count.roofs
}

// Three hoods photographed independently from the east. A zinc upstand
// clips each of the two small courses against the weathered host pitch.
function hood48(i,u,v){
  const [x,y,span,depth,fall,lean]=[
    [1821.7,2332.5,180,50,-1,9],
    [1477.3,2493.7,211,51,-2,5],
    [1497.5,2590.7,230,57,-4,6]
  ][i]
  // The high window continues beyond the right edge of V1. Its
  // inner end uses the clear tile row to the left at the same height.
  let a=x+u*lean+(span-74*u)*v
  if(a>1913)a-=78
  return augustUV(a,y+u*depth+v*fall,8)
}

// Use each IPR apex and the photographed red return independently.
// Find the actual intersection with the TIN for both edges of the valley.
function redDormer(b,c,ground,index){
  const [x,z,y,r,h,angle]=c
  const f=frame([x,z],[x+Math.cos(angle),z+Math.sin(angle)])
  const level=(u,d)=>ground(...f.plan(u,-d))
  const [rise]=rake[index]
  const pitch=(u,d=0)=>y-h*Math.abs(u)/r+d*rise
  function run(u,lift=0){
    let lo=0,hi=3.4
    for(let i=0;i<18;i++){
      const t=mix(lo,hi,.5)
      if(level(u,t)<pitch(u,t)+lift)lo=t
      else hi=t
    }
    return mix(lo,hi,.5)
  }
  const cap=run(0)
  for(const s of [-1,1]){
    const edge=s*r,w=edge-s*.082,S=run(edge)
    const apex=f(0,y),eave=f(edge,y-h)
    const p=(u,t)=>{
      const d=run(edge*u)*t
      return f(edge*u,pitch(edge*u,d),-d)
    }
    // Two small courses and a heavy ridge. Each face has a real
    // valley termination at the original membrane, including flashing.
    if(s>0){
      const image=(a,t)=>hood48(index,a,t)
      const exposure=[[.976,1.055,1.117],[.91,1.024,1.047],[.864,.975,.935]][index]
      b.grid('hearth',9,12,p,image,exposure)
      for(const [a,d,j] of [[.407,.532,3],[.846,.985,0]]){
        const reach=run(edge*d)
        const n=Math.round(reach/.185)
        // Hold position along the eave as the rounded lip projects
        // beyond the valley. Carry only its last sliver into the zinc.
        const edgeAt=(u,v)=>p(u,v*reach/run(edge*u))
        const sample=(u,v)=>image((a<.5?a+.48*(u-a):a+.69*(u-a)),v*reach/run(edge*u))
        courseEnd(b,edgeAt,sample,a,d,n,j,.047,exposure)
      }
    }
    else b.grid('hearth',8,8,p,(u,v)=>hood(2896+(232-70*u)*v,3096+68*u-3*v),[1.596,1.495,1.512])
    b.face('trim',apex,eave,f(edge,y-h-.069),f(0,y-.069),brown)
    b.face('trim',eave,p(1,1),f(edge,pitch(edge,S)-.065,-S),f(edge,y-h-.065),bark)
    b.face('trim',f(0,y-.075),f(edge,y-h-.066),f(edge,pitch(edge,S)-.066,-S),f(0,pitch(0,cap)-.075,-cap),wood)
    b.line('trim',apex,eave,.025,7,zinc)
    const back=run(w,-.042)
    const front=f(w,level(w,.111)-.016,-.111)
    const sideEnd=f(w,pitch(w,back)-.041,-back)
    const shoulder=f(w,pitch(w,.111)-.041,-.111)
    const [X,Y,span,drop]=[[1841,2394,65,39],[1493,2556,72,19],[1513,2664,103,57]][index]
    b.face('hearth',shoulder,sideEnd,front,null,[1.441,1.731,1.531],
      [augustUV(X,Y,10),augustUV(X+span,Y-1,10),augustUV(X,Y+drop,10)])
    b.line('trim',front,shoulder,.029,6,red)
    b.line('trim',front,sideEnd,.029,6,zinc)
    b.line('trim',eave,p(1,1),.014,6,iron)
    // Pressed metal along the diagonal join.
    const valley=Array.from({length:9},(_,i)=>p(i/8,1))
    b.rail('trim',valley,.031,6,zinc)
    b.grid('trim',8,1,(u,t)=>{
      const a=edge*u,d=run(a)+.12*t
      return f(a,level(a,d)+.016,-d)
    },null,iron)
    // IPR 2023 shows an uninterrupted shadow below the nose on all
    // three dormers. Sample each one on its own elevation. The scan
    // cannot resolve muntins. There is no artificial centre divider.
    const H=y-h-.087,base=u=>level(u,.111)-.022
    const parts=(u,v)=>f(u,mix(base(u),pitch(u)-.05,v),-.108)
    b.grid('hearth',4,6,(t,v)=>parts(w*t,v),(t,v,p)=>{
      const x=16+208*index+96+79.95*w*t
      return [2+x/1536,(838+(y+.316-p[1])*79.81)/1024]
    },1.115)
    b.line('trim',f(w,base(w),-.087),f(w,H,-.087),.021,5,bark)
    b.face('trim',f(0,base(0)+.021,-.126),f(w,base(w)+.021,-.126),
      f(w,base(w)+.011,.021),f(0,base(0)+.011,.021),zinc)
    b.line('trim',f(0,base(0)+.018,.023),f(w,base(w)+.018,.023),.014,5,iron)
    b.line('trim',f(0,y-.043,-.096),f(w,H,-.096),.024,6,bark)
  }
  const n=Math.max(3,Math.round(cap/.325))
  for(let j=0;j<n;j++){
    const start=cap*j/n,end=cap*(j+1)/n
    b.line('trim',f(0,pitch(0,start)+.012,-start),f(0,pitch(0,end)+.012,-end),.057,9,fired)
    b.line('trim',f(0,pitch(0,start)+.014,-start),f(0,pitch(0,start+.026)+.014,-start-.026),.063,9,j?joint:brown)
  }
  return Math.round(cap*1e4)/1e4
}

export function stove(group,meshes,header,materials){
  const stats={triangles:0,retired:0,caps:0,panels:[],runs:[]}
  for(const id of [77513,77698]){
    const owner=header.features.findIndex(f=>+f[0]===id)
    const b=masonry(group,materials),before=group.children.length
    if(owner<0)throw Error('Missing Mostecká roof '+id)
    stats.retired+=removeBoxes(meshes,owner,id)
    if(id===77513){
      stats.cut=strip47(meshes,owner,points)
      roof47(b)
    }
    if(id===77698)stats.lid=removeLid(meshes,owner)
    stats.caps+=chimneys(b,id)
    stats.panels.push(id===77698?retire48(meshes,owner):0)
    stats.back??=[]
    stats.back.push(backPitches(b,meshes,owner,id,points))
    if(id===77698){
      stats.guards=roof48(b)
      stats.window=loftWindow(b)
      for(const [i,c] of survey.dormers.entries())stats.runs.push(redDormer(b,c,height48,i))
    }
    b.finish()
    for(const part of group.children.slice(before)){
      part.castShadow=part.receiveShadow=true
      part.name=part.name.replace('Vitus · ','Mostecká '+id+' · ')
      part.userData.municipalId=String(id)
      stats.triangles+=part.geometry.index.count/3
    }
  }
  return stats
}

// Keep the four regions of the V1 atlas in the same material as the
// measured shadowed windows and L29. Every UV remains fixed to one face.
export const courses=`
    if(vMapUv.x > 3.5){
      diffuseColor*=texture2D(moss,vec2(fract(vMapUv.x),vMapUv.y));
    }else if(vMapUv.x > 1.5){
      diffuseColor*=texture2D(roofSurvey,vMapUv-vec2(2.,0.));
    }else if(vMapUv.x < -68.){
      vec2 uv=vec2(-80.-vMapUv.x,vMapUv.y);
      vec2 sz=vec2(1776.,896.);
      vec2 src=vec2(2452.+fract(uv.x)*171.2-1.12*uv.y,3082.6+uv.y*187.35);
      mat2 scale=mat2(vec2(171.2,0.)/sz,vec2(-1.12,187.35)/sz);
      diffuseColor.rgb*=textureGrad(map,(src-vec2(2288.,2384.))/sz,scale*dFdx(uv),scale*dFdy(uv)).rgb;
    }else{
      diffuseColor*=texture2D(map,vec2(vMapUv.x,fract(vMapUv.y)));
    }
`

// Local reflected light at the three fixed panoramas. The separate
// samples are repair mortar, shutter-side lime, weathered double laps and
// the brighter open field of tiles. The daylight weight fades in air.js.
export function summerLight(key){
  if(key!=='loft'&&key!=='hearth')return ''
  const wall=`
    vec3 boost=mix(vec3(1.49,1.62,1.7),vec3(1.283,1.401,1.543),smoothstep(.12,.346,diffuseColor.g));
    if(diffuseColor.r>diffuseColor.g*4.5 && diffuseColor.g<.044){
      boost=vec3(.765,1.46,1.175);
    }
    if(courtPlate.x==8.)boost=mix(vec3(1.39,1.57,1.92),vec3(.105),float(vMapUv.y<.46));
    if(courtPlate.x==10.)boost=vec3(1.09,1.071,1.055);
    outgoingLight*=mix(vec3(1.),boost,courtPlate.y);
  `
  const clay=`
    vec3 gain=vec3(1.);
    vec3 fill=vec3(0.);
    bool spring=courtPlate.x==8.;
    bool july=courtPlate.x==10.;
    if(vMapUv.x > 11.5){
      gain=spring?vec3(.82,.74,.9):july?vec3(.87):vec3(1.142,1.48,1.81);
    }else if(vMapUv.x > 9.5){
      gain=spring?vec3(.26):july?vec3(1.29):vec3(1.319,1.772,1.785);
    }else if(vMapUv.x > 7.5){
      gain=spring?vec3(.545,.68,.838):july?vec3(1.42):vec3(1.322,1.488,1.776);
    }else if(vMapUv.x > 5.5){
      gain=spring?vec3(.639,.805,.893):july?vec3(1.28):vec3(1.055,1.445,1.683);
    }else if(vMapUv.x > 3.5){
      gain=spring?vec3(.72,1.12,1.48):july?vec3(.855):vec3(.907,1.118,1.254);
      fill=spring?vec3(.005,.012,.021):vec3(.009,.014,.023);
    }else if(vMapUv.x < -68.){
      gain=spring?vec3(2.67,2.64,2.34):july?vec3(1.61):vec3(2.595,2.576,2.529);
    }else if(vMapUv.x<1.1){
      if(vMapUv.y>1.5){
        gain=spring?vec3(1.77,1.973,2.014):july?vec3(2.24,2.08,1.89):vec3(3.382,3.335,3.471);
      }else{
        gain=spring?vec3(2.369,2.487,2.51):july?vec3(1.953,1.634,1.354):vec3(2.641,2.861,2.663);
        fill=spring?vec3(.007,.007,.012):july?vec3(.134,.106,.083):vec3(.162,.127,.105);
      }
    }
    outgoingLight=mix(outgoingLight,outgoingLight*gain+fill,courtPlate.y);
  `
  return 'if(courtPlate.x>=8.&&courtPlate.x<=10.){'+(key==='loft'?wall:clay)+'}'
}
