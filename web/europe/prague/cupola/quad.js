// Former Jesuit house, immediately north of sv. Mikuláš.
// IPR 75652 keeps its original plan and ownership. The 2023 survey
// corrects just the levels. Do not replace the glass courtyard roof.
import * as T from 'three'
import {masonry,frame,mix,lerp,dist} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import {attachment} from '../roofline/index.js'
import red from './quad.webp'
import {levels,stacks,spacing,dormers} from './quad.json'

const ID='75652'
const {hypot,abs,min,max,ceil,cos,sin,PI}=Math
const zinc=shade(0x686862),lead=shade(0x484643),ridge=shade(0xae5035)
const chalk=shade(0xf1dfca),soot=shade(0x211715),iron=shade(0x493b37)
const tint=(c,s)=>c.map(a=>a*s)
const period=[spacing[0]*32,spacing[1]*10]
const eaveKey=(x,z)=>Math.round(x*100)*100000+Math.round(z*100)
function surveyPlanes(meshes,who){
  const heights=new Map(levels.map(p=>[eaveKey(p[0],p[2]),p]))
  const retired={},sheet=[]
  let joins=0
  for(const key of ['roofs','wall0','wall1','wall4','wall6','wall7','clayRidge','surveyRelief']){
    const mesh=meshes[key]
    if(!mesh)continue
    const {position:p,indices,owners}=mesh
    retired[key]=0
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==who)continue
      const v=[0,1,2].map(j=>3*indices[3*i+j])
      const top=max(...v.map(j=>p[j+1]))
      const stack=top>46.5
      if(key==='roofs'&&!stack){
        if(top<39.7)continue
        sheet.push(v.map(j=>{
          const mark=heights.get(eaveKey(p[j],p[j+2]))
          if(!mark||abs(mark[1]-p[j+1])>.002)throw Error('Unexpected 75652 roof level')
          return [p[j],mark[3],p[j+2]]
        }))
      }else if(key.startsWith('wall')&&!stack){
        // The wall and the slope share the same eaves. Preserve their
        // registered UVs. All these vertices are private to this parcel.
        for(const j of v){
          const mark=heights.get(eaveKey(p[j],p[j+2]))
          if(mark&&abs(mark[1]-p[j+1])<.002){
            p[j+1]=mark[3]
            joins++
          }
        }
        continue
      }
      mesh.superseded??=new Uint8Array(owners.length)
      mesh.retired??=new Uint8Array(owners.length)
      mesh.superseded[i]=mesh.retired[i]=1
      retired[key]++
    }
  }
  if(sheet.length!==42||retired.roofs!==70||retired.wall7!==75||retired.wall6!==6)
    throw Error('Check IPR 75652 triangles')
  return {sheet,retired,joins}
}

// Share tile phase across the triangles of each roof face. V38 includes
// 32 complete widths and 10 courses, measured after correcting the pitch.
const slopes={
  W:[-.99990,-.0134,.683], E:[.99986,.0167,.701],
  N:[.0116,-.99993,.636], n:[-.0158,.99987,.671],
  e:[.99987,.0161,.65], w:[-.99978,-.021,.637],step:[.999,-.043,.548]
}
function side(j){
  if(j<=1)return 'E'
  if(j<=11||j===40)return 'n'
  if(j<=19||j===41)return 'w'
  if(j<=22)return 'e'
  if(j===30||j===31)return 'step'
  return j<=37?'N':'W'
}
function tex(code,p){
  const [a,b,h]=slopes[code]
  const x=p[0]+600,y=p[1]-46,z=p[2]+200
  return [(-x*b+z*a)/period[0],((x*a+z*b)-h*y)/hypot(1,h)/period[1]]
}
function tiles(B,faces){
  const sheets=[]
  for(const [j,tri] of faces.entries()){
    const code=side(j)
    const [p,q,r]=tri
    B.face('tile',p,q,r,null,code==='N'&&j<36?.96:1,tri.map(v=>tex(code,v)))
    const a=q[0]-p[0],b=q[2]-p[2],c=r[0]-p[0],d=r[2]-p[2],det=a*d-b*c
    if(abs(det)<.00001)continue
    sheets.push((x,z)=>{
      const dx=x-p[0],dz=z-p[2]
      const u=(dx*d-dz*c)/det,v=(dz*a-dx*b)/det
      return [min(u,v,1-u-v),p[1]+u*(q[1]-p[1])+v*(r[1]-p[1])]
    })
  }
  return function at(x,z){
    let y,score=-Infinity
    for(const f of sheets){
      const [w,h]=f(x,z)
      if(w>score){score=w;y=h}
      if(w>=-1e-6)break
    }
    return y
  }
}

const dormerWidth=[2.89,2.8,2.83,2.92]
function eyelid(B,at,[code,x,z,rise],j){
  const [a,b]=slopes[code]
  const width=dormerWidth[j]??2.86
  const reach=3.1
  function base(u,d=0,h=0){
    const X=x-u*b-d*a,Z=z+u*a-d*b
    return [X,at(X,Z)+h,Z]
  }
  const n=28
  function crown(v,t){
    const w=cos(v*PI/2)**2
    const edge=.019*cos(v*PI*width/spacing[0])*(1-t)**4*w
    return max(.006,(rise*w+edge)*(1-t)**1.67)
  }
  function skin(u,v){
    const s=2*u-1
    const q=base(s*width*.5,v*reach,crown(s,v))
    return q
  }
  B.grid('tile',n,8,skin,(u,v,p)=>tex(code,p),
    (u,v)=>.98-.097*(1-v)*abs(2*u-1))
  // Exposed red noses, folded sheet metal sill and dark recessed vent
  // photographed on the four western eyebrow openings.
  const lip=(u,t)=>base((u-.5)*width,.012*t,crown(2*u-1,0)-.059*t)
  B.grid('trim',n,1,lip,null,tint(ridge,.81))
  B.grid('trim',n,2,(u,t)=>base((u-.5)*width,mix(.019,.127,t),
    max(.001,(crown(2*u-1,0)-.041)*(1-t)+.009*t)),null,
    (u,t)=>tint(soot,.77+.94*abs(2*u-1)+.69*t))
  B.grid('trim',16,1,(u,v)=>{
    const theta=PI*u
    return base(.324*cos(theta),.033,.095+v*(.012+.239*sin(theta)))
  },null,shade(0x090605))
  B.grid('trim',n,1,(u,v)=>base((u-.5)*width,mix(-.2,.086,v),
    .046+.033*(1-v)+.052*(1-abs(u*2-1))),null,tint(zinc,.9))
  B.line('trim',base(-width*.506,-.194,.073),base(width*.506,-.194,.073),.025,6,zinc)
}

// The top sections in a photogrammetric mesh include part of the
// taper. Widths of the plastered cheeks on the two long runs are read
// from the oblique plate. Aerial views show four separate flues at #4.
function chimney(B,at,[x,z,top,wx,wz],number){
  const western=[9,12,14,16,18,22].includes(number)
  const eastern=[10,13,15,17,19,20,21].includes(number)
  const alongX=wx>wz
  const vx=alongX?.99993:-.0159,vz=alongX?.01183:.99987
  const run=western||eastern
  const L=run?max(wx,wz):max(wx,wz)-.09
  const D=min(wx,wz)-.056
  const f=frame([x-L*.5*vx,z-L*.5*vz],[x+L*.5*vx,z+L*.5*vz])
  function bed(u,d){
    const [px,pz]=f.plan(u,d)
    return number===21&&pz> -181.5?44.72+.7*(px+571.3):at(px,pz)
  }
  const body=top-(run?.613:.119)
  const color=tint(chalk,number===8||number===6?.96:1.)
  const base=[[-.005,-D/2],[L+.005,-D/2],[L+.005,D/2],[-.005,D/2]]
  const roof=[[-.155,-D/2-.152],[L+.155,-D/2-.152],[L+.155,D/2+.152],[-.155,D/2+.152]]
  const taper=run?.115:.012
  for(let k=0;k<4;k++){
    const a=base[k],b=base[(k+1)%4],c=roof[k],d=roof[(k+1)%4]
    const cuts=ceil(hypot(b[0]-a[0],b[1]-a[1])*3)
    B.grid('trim',cuts,3,(u,v,i,r)=>{
      const [s,t]=lerp(a,b,u)
      const foot=bed(s,t)
      return f(s,[foot-.19,foot+.126,foot+.43,body][r],t)
    },null,(u,v,p,i,r)=>tint(color,[.43,.56,.87,1][r]))
    B.grid('trim',cuts,2,(u,v)=>{
      const [s,t]=lerp(lerp(a,c,v+.012),lerp(b,d,v+.012),u)
      return f(s,bed(s,t)+.029+.138*max(0,1-2*v),t)
    },null,(u,v)=>tint(lead,.61+v*.39))
    B.grid('trim',1,1,(u,v)=>{
      const [s,t]=lerp(a,b,u)
      return f(mix(s,L/2,2*v*taper/L),mix(body,top-.035,v),mix(t,0,v*(run?.073:.021)))
    },null,tint(color,1.025))
  }
  B.prism('trim',f,taper-.035,L-taper+.035,top-.046,top,-D/2-.014,D/2+.014,zinc)
  if(number===4){
    const start=L*.18
    for(let n=0;n<4;n++){
      const u=start+(L-2*start)*n/3
      const [x,z]=f.plan(u,.076)
      const rim=(k,r,h)=>[x+cos(k*PI/5)*r,top+h,z+sin(k*PI/5)*r]
      for(let j=0;j<10;j++){
        const a=rim(j,.163,.016),b=rim(j+1,.163,.016)
        const c=rim(j,.129,.016),d=rim(j+1,.129,.016)
        B.face('trim',a,b,rim(j+1,.163,-.013),rim(j,.163,-.013),iron)
        B.face('trim',a,c,d,b,iron)
        B.face('trim',c,d,[x,top+.01,z],null,soot)
      }
    }
  }
  if(western){
    const t=D/2+.012,u=L*.52
    B.rail('trim',[f(u,top+.015,t),f(u-.039,body,t),f(u-.124,body-.516,t+.012),
      f(u-.033,bed(u,t)+.11,t+.017)],.0092,5,shade(0xa38a70))
    B.prism('trim',f,u-.031,u+.031,body-.185,body-.116,t-.04,t+.017,iron)
  }
  // Two small black vents visible near the foot of the short western
  // chimney at the NE return (plate 156).
  if(number===6){
    for(const u of [.32,.68]){
      const a=u*L
      B.panel('trim',f,a-.107,a+.107,45.71,45.99,-D*.5-.012,soot)
    }
  }
}
// Roof lights visible as square metal-and-glass insets on the municipal
// orthoprojection. Locations are 14 px/m. The third row follows the
// pitched east wall. No incidental dark spots have been filled in.
const panes={
  N:[[126,52],[512,90],[909,94]],
  n:[[724,234]],
  w:[[841,267],[841,333],[841,401],[840,468],[838,536],[837,603]],
  e:[[872,268]]
}
function hatch(B,at,code,u,v){
  const [a,b,h]=slopes[code]
  const cx=-630+(u+.5)/14,cz=-230+(v+.5)/14
  const s=.464
  function corner(u,v,y){
    const x=cx-u*b+v*a,z=cz+u*a+v*b
    return [x,at(x,z)+y,z]
  }
  const corners=([x,z],k=0)=>corner(x,z,k)
  const outline=(s,k)=>[[-s,-s*.89],[s,-s*.89],[s,s*.89],[-s,s*.89]].map(p=>corners(p,k))
  const q=outline(s,.053),r=outline(s*.782,.094)
  for(let j=0;j<4;j++){
    const i=(j+1)%4
    B.face('trim',q[j],q[i],r[i],r[j],lead)
    B.line('trim',r[j],r[i],.023,5,zinc)
  }
  B.face('trim',...r,shade(0x61717b))
  B.line('trim',corner(0,-s*.72,.111),corner(0,s*.72,.111),.013,4,lead)
}

// Three hipped ends, one change in level by the north slope, and
// flashing on the two party walls. Ridges follow the shared vertices.
function seams(B,faces,at){
  const edges=new Map()
  for(const [k,t] of faces.entries()){
    for(let i=0;i<3;i++){
      const a=t[i],b=t[(i+1)%3]
      const key=[eaveKey(a[0],a[2]),eaveKey(b[0],b[2])].sort().join()
      if(!edges.has(key))edges.set(key,{a,b,panels:[]})
      edges.get(key).panels.push(k)
    }
  }
  const part=(a,b,h)=>a.map((x,i)=>mix(x,b[i],h))
  let ribs=0,eaves=0
  for(const {a,b,panels} of edges.values()){
    const sides=panels.map(side)
    const d=dist(a,b)
    if(sides.length===1){
      if(min(a[2],b[2])> -182.01)continue
      // The visible stone cornice stays on the registered wall.
      const corner=(v,h)=>[v[0],v[1]+h,v[2]]
      B.face('trim',a,b,corner(b,-.127),corner(a,-.127),tint(ridge,.57))
      B.line('trim',corner(a,-.115),corner(b,-.115),.078,7,zinc)
      eaves++
    }else if(sides[0]!==sides[1]){
      if(d<.05)continue
      const hip=sides.includes('step')||(
        sides.includes('w')&&sides.includes('n'))||(
        sides.includes('E')&&sides.includes('n'))
      const p=[a[0],a[1]+.014,a[2]],q=[b[0],b[1]+.014,b[2]]
      if(hip){
        B.line('trim',p,q,.109,7,lead)
      }else{
        const count=ceil(d/.339)
        // A slightly projecting lower edge on each half-round.
        B.rail('trim',Array.from({length:count*2+1},(_,j)=>
          part(p,q,j%2?(j-.084)/(count*2):j/(count*2))),
          v=>Math.round(v*count*2)%2?.092:.109,7,ridge)
        ribs++
      }
    }
  }
  for(const east of [false,true]){
    const start=east?-578.19:-626.744,end=east?-559.506:-609.05
    const cuts=ceil((end-start)*5)
    const top=(x,z)=>[x,at(x,east?-181.605:-181.45),z]
    const lip=x=>east?-181.62+.0132*(x-start):-181.97+.0067*(x-start)
    const join=x=>east?-180.293:-181.222
    const seam=(u,v,height=0)=>{
      const x=mix(start,end,u),z=mix(lip(x),join(x),v)
      const q=top(x,z)
      q[1]+=height
      return q
    }
    if(east){
      B.grid('tile',cuts,1,(u,v)=>seam(u,v,.009),
        (u,v,p)=>tex(p[0]<-569?'w':'e',p))
      B.grid('trim',cuts,1,(u,v)=>seam(u,1,-v*.465),null,zinc)
    }
    B.grid('trim',cuts,4,(u,v,i,j)=>{
      const pt=seam(u,v,[.084,.236,.305,.272,.083][j])
      pt[2]=lip(pt[0])+.0193+[0,.041,.079,.409,.473][j]
      return pt
    },null,(u,v,p,i,j)=>tint(j===1?chalk:zinc,[.91,.88,.96,1.17,.82][j]))
    // Close the edge of the folded metal at the return.
    for(const u of [0,1]){
      const p=seam(u,0),f=frame([p[0]-.023,p[2]+.024],[p[0]+.023,p[2]+.024])
      B.prism('trim',f,0,.046,p[1]-.022,p[1]+.272,.012,.456,zinc)
    }
  }
  // North-south fire wall beside the first flue in the northern row.
  const atWall=(t,h,y)=>{
    const z=mix(-226.75,-210.15,t),x=-587.006-(z+218.5)*.017+h
    return [x,at(x,z)+y,z]
  }
  for(const s of [-1,1]){
    B.grid('trim',40,1,(t,v)=>atWall(t,s*.179,v*.374-.025),null,tint(chalk,.88))
    B.grid('trim',40,1,(t,v)=>atWall(t,s*(.164+.239*v),.098-.072*v),null,lead)
  }
  B.grid('trim',40,1,(t,v)=>atWall(t,(v-.5)*.421,.38),null,zinc)
  return {eaves,ribs}
}

export function quadRoof(meshes,header){
  const owner=header.features.findIndex(f=>f[0]===ID)
  if(owner<0)throw Error('Missing 75652')
  const {sheet,retired,joins}=surveyPlanes(meshes,owner)
  const group=new T.Group()
  group.name='Malá Strana · bývalý profesní dům · 75652'
  const tile=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const trim=tile.clone()
  const B=masonry(group,{tile,trim})
  const at=tiles(B,sheet)
  const {ribs,eaves}=seams(B,sheet,at)
  stacks.forEach((p,i)=>chimney(B,at,p,i+1))
  dormers.forEach((p,i)=>eyelid(B,at,p,i))
  for(const [code,row] of Object.entries(panes))for(const [u,v] of row)hatch(B,at,code,u,v)
  B.finish()
  for(const m of group.children){
    m.name=m.name.replace('Vitus','Profesní dům · 75652')
    m.userData.municipalId=ID
    m.receiveShadow=m.castShadow=true
  }
  const survey=attachment(group,header)
  survey.cells={x:-631,z:-233,size:1.08,cols:71,rows:56}
  group.userData.quad={id:ID,retired,joins,faces:sheet.length,ribs,eaves,
    stacks:stacks.length,dormers:dormers.length,skylights:Object.values(panes).flat().length,
    vertices:survey.position.length/3,triangles:survey.indices.length/3}
  async function add(parent,state){
    for(const material of [tile,trim]){
      const clay=material===tile
      material.customProgramCacheKey=()=>clay?'75652-tiles':'75652-chimneys'
      material.onBeforeCompile=s=>{
        if(clay)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
          // 32 x 10 measured tile courses. Preserve their troughs on
          // the nearly grazing lower edge of the 7.75 degree view.
          vec3 claySample=texture2D(map,vMapUv,-.46).rgb;
          vec3 meanTile=vec3(.457,.121,.08);
          float glancing=dot(quadLight,vec3(.81,1.76,.72));
          diffuseColor.rgb*=max(vec3(.003),meanTile+(claySample-meanTile)*(1.+glancing));
        `)
        s.uniforms.roofNight=state.night
        s.uniforms.quadLight=state.ridgeLight
        s.fragmentShader='uniform float roofNight; uniform vec3 quadLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 fill=mix(vec3(1.31,1.15,1.035),vec3(.048,.069,.132),roofNight);
          outgoingLight=mix(outgoingLight,diffuseColor.rgb*fill,${clay?'.56':'.32'});
          ${clay?`
            vec3 clayTone=vec3(.926,.976,1.028);
            float direct=length(reflectedLight.directDiffuse)/max(.018,length(diffuseColor.rgb));
            float raking=quadLight.y*.3+quadLight.z*.412;
            outgoingLight*=clayTone*(1.-raking*.52);
            outgoingLight+=reflectedLight.directDiffuse*raking*.13;
            outgoingLight*=vec3(1.)+quadLight.y*vec3(.139,-.193,-.373)+quadLight.z*vec3(-.066,-.248,-.409);
          `:`
            outgoingLight*=vec3(1.-.229*quadLight.y,1.+.067*quadLight.x-.24*quadLight.y-.144*quadLight.z,
                                1.+.148*quadLight.x-.288*quadLight.y-.245*quadLight.z);
          `}
          #include <opaque_fragment>
        `)
      }
    }
    const image=await new T.TextureLoader().loadAsync(red)
    image.colorSpace=T.SRGBColorSpace
    image.wrapS=image.wrapT=T.RepeatWrapping
    image.flipY=false
    image.anisotropy=12
    tile.map=image
    parent.add(group)
  }
  function dispose(){
    survey.geometry.dispose()
    tile.map?.dispose()
  }
  return {survey,group,add,dispose}
}
