import {frame,mix,lerp} from '../vitus/mesh.js'
import {axes,local,tiles,caps,gutter,pipe,iron,lead,timber,ash,shadow,sill} from './skin.js'
import {net,stack} from './eastRoof.js'
import fit from './corner.json'

const {point,eave,drop}=fit
const at=i=>point[i]
const xz=i=>[at(i)[0],at(i)[2]]
const changed=p=>point[fit.corners[p.map(v=>Math.round(v*100)).join(',')]]
export const faces=[frame(xz(eave[0]),xz(eave[1])),frame(xz(eave[1]),xz(eave[2])),
  frame(xz(5),xz(4)),frame([-115.6,-224.5],[-115.6,-219.5])]
export function inn(meshes,header){
  const id='76699',owner=header.features.findIndex(r=>r[0]===id)
  const item={id,owner,faces:[],wing:[],slopes:fit.faces.map(p=>p.map(at)),eaves:[],attic:0,ridge:0,old:0}
  let iRoof=0
  for(const [k,m]of Object.entries(meshes)){
    if(!m.owners||!(/^(roofs|wall\d|clayRidge|surveyRelief)$/.test(k)))continue
    const {owners,indices,position}=m
    const joins=new Map()
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const offsets=[0,1,2].map(j=>3*indices[3*i+j])
      const pts=offsets.map(v=>Array.from(position.subarray(v,v+3)))
      const upper=pts.every(p=>p[1]>9)
      if(k==='roofs'){
        if(!upper||!drop.includes(iRoof++))continue
        item.old++
      }else if(k.startsWith('wall')){
        const key=['X1','X2'].find(q=>pts.every(p=>Math.abs(local(axes[q],p)[1])<.011))
        const returnWall=k==='wall6'&&upper&&pts.every(p=>
          Math.min(Math.hypot(p[0]+115.5,p[2]+219.55),Math.hypot(p[0]+114.9,p[2]+224.2))<.015)
        if(key){
          if(!item.eaves.includes(key))item.eaves.push(key)
        }else if(!returnWall&&(!upper||!pts.every(p=>p[0]<-120.69&&p[2]>-210.01))){
          for(const [i,p]of pts.entries()){
            const v=changed(p)
            if(v)joins.set(offsets[i],v)
          }
          continue
        }
      }else{
        if(!pts.every(p=>p[2]> -219.85||p[0]> -110.22))continue
        if(k==='surveyRelief')item.attic++
        else item.ridge++
      }
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.retired[i]=m.superseded[i]=1
    }
    for(const [i,p]of joins)position.set(p,i)
    if(joins.size)m.geometry.attributes.position.needsUpdate=true
  }
  if(iRoof!==70||item.old!==drop.length||item.eaves.length!==2)throw Error('Cihelná 103/3 perimeter '+[iRoof,item.old,...item.eaves])
  return [item]
}
export function innRoof(b,owner){
  for(const [i,tri] of owner.slopes.entries()){
    const n=fit.n,rows=net(tri,fit.offsets[i],n)
    for(let j=0;j<n;j++)for(let k=0;k<n-j;k++){
      const p=rows[j],q=rows[j+1]
      tiles(b,'corner',[p[k],q[k],p[k+1]])
      if(j+k+1<n)tiles(b,'corner',[q[k],q[k+1],p[k+1]])
    }
  }
  const [start,a,c,d,end]=fit.upstand.map(at)
  const base=([x,,z])=>[x,11.207,z]
  b.face('render',a,c,d,null,cream)
  for(const [p,q]of [[start,a],[d,end]])b.face('render',p,q,base(q),base(p),cream)
  for(const row of fit.hips)dormer(b,row)
  chimneys(b)
  for(const [a,c]of fit.ridge)caps(b,point[a],point[c],.083)
}

const cream=[.746,.678,.523],oxide=[.386,.133,.052]
const wood=[.184,.066,.036],framing=[.681,.589,.456]
function dormer(b,[face,u,d,w,h,fall,run,angle,delta]){
  const p=faces[face],v=Math.sin(angle),c=Math.cos(angle)
  const f=frame(p.plan(u,-d),p.plan(u+c,-d-v))
  const edge=h-fall,foot=edge-1.482
  const peak=f(delta,h,-run),back=f(delta,h,-3.789)
  const a=f(-w,edge),q=f(w,edge)
  // The three hips run into the main roof. Close the sides below the
  // tile plane, allowing the cheeks to follow the actual varying pitch.
  tiles(b,'corner',[a,q,peak])
  for(const s of [-1,1]){
    const tip=s<0?a:q
    const e=f(s*w,edge,-3.789)
    tiles(b,'corner',[tip,peak,back,e])
    b.face('solid',tip,e,f(s*w,edge-.067,-3.789),f(s*w,edge-.067),wood)
    b.face('solid',f(s*w*.857,edge-.052,-.116),f(s*w*.857,edge,-3.65),
      f(s*w*.857,foot-.196,-3.65),f(s*w*.857,foot-.196,-.116),wood)
    b.line('solid',tip,e,.033,5,lead)
    caps(b,tip,peak,.052,oxide)
  }
  caps(b,peak,back,.048,oxide)
  b.prism('joinery',f,-w,w,edge-.101,edge,-.16,-.002,wood)
  b.prism('joinery',f,-w*.916,w*.916,foot-.113,edge-.072,-.223,-.11,wood)
  b.prism('solid',f,-w*.837,w*.837,foot-.032,edge-.164,-.109,-.077,shadow)
  for(const x of [-.352,.352]){
    const q=x*w,r=.304*w
    b.panel('solid',f,q-r,q+r,foot+.063,edge-.21,-.069,[.062,.084,.104])
    for(const a of [q-r,q+r])b.prism('solid',f,a-.024,a+.025,foot+.032,edge-.187,-.077,-.037,framing)
    for(const y of [foot+.041,edge-.221])b.prism('solid',f,q-r-.028,q+r+.026,y-.026,y+.026,-.079,-.036,framing)
  }
  b.prism('solid',f,-w*.943,w*.943,foot-.045,foot+.013,-.211,.062,lead)
  for(let i=0;i<7;i++)b.prism('solid',f,-w*.88+i*w*.282,-w*.853+i*w*.282,edge-.172,edge-.092,-.118,-.053,timber)
  gutter(b,f,-w-.02,w+.02,edge-.078,.006,.047)
}
// Extents of flues on the 2023 surface, checked on the leaf-off image.
function chimneys(b){
  for(const [x,z,w,d,h,y,t,slots]of [
    [-120.714,-212.468,1.397,.825,21.096,19.023,-.047,3],
    [-111.136,-213.002,1.582,1.057,21.318,19.028,-.072,3],
    [-108.247,-214.901,1.583,.889,21.042,17.541,.054,3],
    [-108.873,-218.449,1.134,1.263,21.207,18.411,.034,2],
    [-110.523,-221.695,1.038,2.274,20.912,17.736,.047,4],
    [-116.582,-216.139,.765,.623,18.846,16.429,.195,1],
    [-106.828,-230.265,.453,.833,19.09,17.43,.065,1],
    [-125.067,-208.328,.557,1.537,18.359,15.549,.231,2]
  ]){
    const orient=w>d
    const a=t+Math.PI*.5*(orient?1:0)
    const f=frame([x,z],[x+Math.cos(a),z+Math.sin(a)])
    stack(b,f,0,0,Math.min(w,d),Math.max(w,d),h,y,slots)
  }
  const mast=[-111.304,-213.427]
  b.post('solid',...mast,.026,21.289,22.272,7,iron)
  for(const t of [21.919,22.162]){
    b.line('solid',[mast[0]-.372,t,mast[1]],[mast[0]+.354,t,mast[1]],.014,5,lead)
  }
}
