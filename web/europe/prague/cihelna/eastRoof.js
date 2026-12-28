import {axes,local,tiles,lead,clay,iron,sill,timber,shadow,caps,gutter} from './skin.js'
import {topAt} from '../hill/mask.js'
import heights from './east.json'

const sides={'77079':['W2','W3','W4','W6','W7','W8'],'77694':['W1','W5','W9','W10']}
const key=p=>p.map(n=>Math.round(n*100)).join(',')
const matches=(pts,f)=>pts.every(p=>{
  const [u,v]=local(f,p)
  return Math.abs(v)<(f===axes.W8?.046:.014)&&u>=-.012&&u<=f.w+.012
})
export const corner=(p,owner)=>{
  const k=key(p),h=heights[owner],y=h.corners[k]
  const [dx,dz]=h.plan[k]||[0,0]
  return [p[0]+dx*.001,y==null?p[1]:y*.001,p[2]+dz*.001]
}

// The tall party wall remains with 76402. Adjust only the lower roof on
// this side. The yellow house shares two ridge vertices with its rear
// slopes. Those elevations are fixed in court_heights.py.
export function easternCourt(meshes,header){
  const list=Object.keys(sides).map(id=>({id,owner:header.features.findIndex(t=>t[0]===id),
    faces:[],slopes:[],wing:[],attic:0,eaves:[],ridge:0}))
  const lookup=Object.fromEntries(list.map(q=>[q.owner,q]))
  for(const [k,m]of Object.entries(meshes)){
    if(!m.owners||!(/^(roofs|wall\d|clayRidge|surveyRelief)$/.test(k)))continue
    const {owners,indices,position}=m,joins=new Map()
    for(let i=0;i<owners.length;i++){
      const s=lookup[owners[i]]
      if(!s||m.superseded?.[i])continue
      const idx=[0,1,2].map(j=>indices[i*3+j]*3)
      const points=idx.map(l=>Array.from(position.subarray(l,l+3)))
      const all=s.id==='77079'
      if(k==='roofs'){
        if(points.some(p=>p[1]<=9)||!all&&points.every(p=>p[0]<=-105))continue
        s.slopes.push(points.map(p=>corner(p,s.id)))
      }else if(k.startsWith('wall')){
        for(const [j,p]of points.entries()){
          const revised=corner(p,s.id)
          if(revised.some((v,c)=>Math.abs(v-p[c])>.0002))joins.set(idx[j],revised)
        }
        const name=sides[s.id].find(k=>matches(points,axes[k]))
        if(name){
          if(!s.eaves.includes(name))s.eaves.push(name)
        }else if(all&&(points.every(p=>p[0]<=-106.19&&p[2]<=-179.54&&p[2]>=-183.101)
                        ||points.every(p=>p[2]<=-207.74))){
          // Short party walls west of the portal and against Hergetův dům.
          // Use the same roof joints as the new stucco, down to the plinth.
          s.faces.push(points.map(p=>corner(p,s.id)))
        }else continue
      }else if(k==='surveyRelief'){
        if(!all&&!points.every(p=>p[0]>-110))continue
        s.attic++
      }else{
        if(!all)continue
        s.ridge++
      }
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.superseded[i]=m.retired[i]=1
    }
    for(const [j,p]of joins)position.set(p,j)
    if(joins.size)m.geometry.attributes.position.needsUpdate=true
  }
  for(const s of list)if(s.slopes.length!==heights[s.id].offsets.length||sides[s.id].some(k=>!s.eaves.includes(k)))
    throw Error('Cihelná courtyard does not match the municipal roof order '+s.id)
  return list
}
export function net([a,c,d],values,n){
  const out=[]
  let k=0
  for(let i=0;i<=n;i++){
    const row=[]
    for(let j=0;j<=n-i;j++){
      const p=a.map((v,r)=>((n-i-j)*v+c[r]*i+d[r]*j)/n)
      p[1]+=values[k++]*.001
      row.push(p)
    }
    out.push(row)
  }
  return out
}

function shed(b,f,u,w,d1,d2,y,h,low){
  const paint=f===axes.W2?timber:[.266,.193,.129]
  const a=f(u-w,y,d1),c=f(u+w,y,d1),p=f(u-w*.99,h,d2),q=f(u+w*.99,h,d2)
  tiles(b,'court',[a,c,q,p])
  const s=Math.sign(d1-d2),d=d1-s*.116
  b.line('solid',a,c,.027,7,lead)
  for(const side of [-1,1]){
    const x=u+side*w
    b.face('solid',side<0?p:q,side<0?a:c,f(x,low-.27,d),f(x,low-.27,d2),paint)
    b.line('solid',f(x,y,d1),f(u+side*w*.99,h,d2),.019,6,lead)
  }
  b.panel('solid',f,u-w,u+w,low-.21,y-.016,d,paint)
  for(const dx of [-1,1]){
    const a=u+dx*w*.396
    b.panel('solid',f,a-w*.321,a+w*.321,low+.053,y-.152,d+s*.016,shadow)
    b.panel('courtPane',f,a-w*.303,a+w*.303,low+.071,y-.169,d+s*.024,[.014,.021,.03])
  }
  for(const dx of [-.731,0,.731]){
    const a=u+dx*w
    b.prism('solid',f,a-.017,a+.017,low+.049,y-.129,d-.029,d+.029,paint)
  }
  b.line('solid',f(u-w,low,d+s*.048),f(u+w,low,d+s*.048),.05,6,lead)
}
export function stack(b,f,u,d,w,z,h,bottom,slots=1,metal=false){
  const box=(dx,dz,a,c,color)=>b.prism('solid',f,u-dx,u+dx,a,c,d-dz,d+dz,color)
  const stone=[.665,.652,.589]
  box(w*.5,z*.5,bottom,h-.089,metal?lead:stone)
  box(w*.5+.031,z*.5+.031,h-.122,h-.078,iron)
  box(w*.5+.055,z*.5+.057,h-.074,h,sill)
  for(let i=0;i<slots;i++){
    const v=d+z*((i+.5)/slots-.5)
    b.prism('solid',f,u-w*.249,u+w*.249,h,h+.006,v-.21*z/slots,v+.21*z/slots,shadow)
  }
}
export function eastRoof(b,s){
  const {n,offsets}=heights[s.id],lattice=[]
  const patch=tri=>{
    if(s.id==='77694')lattice.push({tri})
    tiles(b,'court',tri)
  }
  for(const [k,tri]of s.slopes.entries()){
    const rows=net(tri,offsets[k],n)
    for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
      const a=rows[i],c=rows[i+1]
      patch([a[j],c[j],a[j+1]])
      if(i+j+1<n)patch([c[j],c[j+1],a[j+1]])
    }
  }
  const {W1,W2,W3,W4}=axes
  function cap(a,c){
    caps(b,corner(a,s.id),corner(c,s.id),.079)
  }
  if(s.id==='77694'){
    const left=[-106.8,25.58,-161.25],right=[-107.7,25.59,-164.9]
    cap(left,W1(0,19.2));cap(right,W1(W1.w,19.2));cap(left,right)
    for(const u of [5.984,10.507])shed(b,W1,u,.723,-1.367,-3.906,21.883,23.27,20.86)
    stack(b,W1,8.91,-6.137,.917,2.066,27.038,23.661,2)
    stack(b,W1,8.921,-8.264,.831,1.941,26.943,23.271,2)
    stack(b,W1,15.964,-5.32,1.057,.914,24.263,19.89)
    for(const [x,v]of [[2.219,-5.779],[2.36,-8.13],[14.139,-5.338]]){
      const pane=(ds,dt,y)=>{
        const [px,pz]=W1.plan(x+ds,v+dt)
        const h=topAt(lattice,px,pz)
        if(!Number.isFinite(h))throw Error('Cihelná rooflight outside 77694')
        return [px,h+y,pz]
      }
      for(const [w,z,y,col]of [[.289,.32,.049,iron],[.206,.253,.074,sill],[.138,.206,.087,lead]])
        b.grid('solid',4,4,(u,v)=>pane((u*2-1)*w,(v*2-1)*z,y),null,col)
      for(let i=0;i<4;i++){
        const strip=(j,h)=>pane([-.289,.289,.289,-.289][j%4],[-.32,-.32,.32,.32][j%4],h)
        b.face('solid',strip(i,-.061),strip(i+1,-.061),strip(i+1,.049),strip(i,.049),lead)
      }
    }
    gutter(b,W1,0,W1.w,19.337,.073)
  }else{
    const peak=[-100.55,17.41,-185.45]
    cap(peak,W2(0,14.12));cap(peak,W3(0,14.12));cap(peak,[-90.3,22.01,-210.35])
    shed(b,W2,4.898,.46,-1.059,-2.419,16.204,16.758,15.412)
    stack(b,W2,4.879,-3.311,.633,.777,18.671,16.073)
    for(const u of [2.615,10.274,18.343])shed(b,W3,u,.746,-2.129,-4.372,15.984,17.019,15.375)
    for(const u of [2.765,9.607,18.31])shed(b,W3,u,.764,-8.52,-6.37,15.928,16.98,15.21)
    stack(b,W3,6.16,-7.049,1.391,1.785,18.301,15.291,0,true)
    stack(b,W3,5.932,-4.573,1.382,1.712,18.283,15.291,0,true)
    stack(b,W3,8.196,-2.878,1.185,.597,18.264,15.21)
    stack(b,W3,2.513,-5.723,1.445,.592,18.702,16.498,1,true)
    for(const u of [13.653,16.014])stack(b,W3,u,-5.071,.63,.622,18.181,16.559)
  }
}
