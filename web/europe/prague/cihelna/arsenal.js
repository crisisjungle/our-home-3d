import {frame,lerp,mix} from '../vitus/mesh.js'
import {axes,tiles,local,lead,iron,clay,glass,shadow,oak,caps,gutter} from './skin.js'
import {net,stack} from './eastRoof.js'
import levels from './arsenal.json'

const front={
  A1:frame([-82.8,-272.6],[-49,-289.45]),
  A2:frame([-94.9,-294.6],[-82.8,-272.6]),
  A3:frame([-101.75,-317.3],[-94.9,-294.6]),
  A4:frame([-49,-289.45],[-45.95,-322.4]),
  A5:frame([-45.95,-322.4],[-81.3,-326.45]),
  A6:frame([-103.05,-327.95],[-101.75,-317.3]),
  Y2:frame([-102.6,-256.1],[-103.65,-269.1]),
  Y3:frame([-103.65,-269.1],[-112.1,-272.75])
}
const sheets={'75176':['A1','A2','A3','A4'],'76126':['Y2','Y3']}
const corner=(p,k)=>{
  const q=p.map(x=>Math.round(x*100)).join(',')
  const y=levels[k].corners[q]
  return y?[p[0],y*.001,p[2]]:p
}
const match=(row,f)=>row.every(p=>{
  const [u,d]=local(f,p)
  return u>=-.01&&u<f.w+.01&&Math.abs(d)<.01
})
// The internal ring around the Arsenal courtyard has its own IPR imagery.
// Change only the eave heights there. The lower annex at no. 76126 stays.
export function arsenal(meshes,header){
  const list=Object.keys(sheets).map(id=>({id,owner:header.features.findIndex(t=>t[0]===id),
    faces:[],slopes:[],wing:[],attic:0,eaves:[],ridge:0}))
  const lookup=Object.fromEntries(list.map(s=>[s.owner,s]))
  for(const [k,m] of Object.entries(meshes)){
    if(!m.owners||!(/^(roofs|wall\d|clayRidge|surveyRelief)$/.test(k)))continue
    const {owners,indices,position}=m,joins=new Map()
    for(let i=0;i<owners.length;i++){
      const s=lookup[owners[i]]
      if(!s||m.superseded?.[i])continue
      const idx=[0,1,2].map(j=>3*indices[3*i+j])
      const points=idx.map(l=>Array.from(position.subarray(l,l+3)))
      const main=s.id==='75176'
      if(k==='roofs'){
        if(!points.every(p=>p[1]>(main?9:7.5))||!main&&points.every(p=>p[0]<=-113))continue
        s.slopes.push(points.map(p=>corner(p,s.id)))
      }else if(k.startsWith('wall')){
        const key=sheets[s.id].find(name=>match(points,front[name]))
        if(key)s.eaves.push(key)
        else{
          for(const [j,p] of points.entries()){
            const q=corner(p,s.id)
            if(p!==q)joins.set(idx[j],q)
          }
          continue
        }
      }else{
        if(!main&&points.every(p=>p[0]<=-112))continue
        if(k==='clayRidge')s.ridge++
        else s.attic++
      }
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.superseded[i]=m.retired[i]=1
    }
    for(const [i,p]of joins)position.set(p,i)
    if(joins.size)m.geometry.attributes.position.needsUpdate=true
  }
  for(const r of list){
    if(r.slopes.length!==levels[r.id].offsets.length||sheets[r.id].some(k=>r.eaves.filter(s=>s===k).length!==2))
      throw Error('Arsenal survey triangles '+[r.id,r.slopes.length,r.eaves])
  }
  return list
}

// The eaves project into the lane by more than half a metre. Span each
// gap to the actual wall plane, including the sloping joint at the hip.
export const heads={
  A1:[10.354,9.751,.01,-.006], A4:[9.751,10.076,-.006,.077],
  A2:[10.79,10.354,.56,.33], A3:[10.319,10.79,.27,.51],
  Y2:[6.98,6.983,-.042,.219], Y3:[6.983,7.848,.229,.35]
}
function edge(b,k,id){
  const f=front[k],w=axes[k],[a,c,h,d]=heads[k]
  const ends=[f(0,a),f(f.w,c)],outer=[f(0,a,h),f(f.w,c,d)]
  const inner=[w(0,a-.15),w(w.w,c-.15)]
  if(Math.abs(h)+Math.abs(d)>.001)tiles(b,id,[...ends,outer[1],outer[0]])
  b.face('solid',...outer,inner[1],inner[0],id==='75176'?[.369,.197,.132]:[.394,.282,.208])
  for(let i=0;i<2;i++){
    const p=inner[i],q=outer[i],r=ends[i]
    b.face('solid',p,q,r,null,oak)
    b.face('solid',p,r,[r[0],Math.min(p[1],r[1])-.112,r[2]],null,oak)
  }
  const along=(x,y,z)=>f(x,mix(a,c,x/f.w)+y,z+mix(h,d,x/f.w))
  gutter(b,along,0,f.w,-.063,.047,.076)
  b.line('solid',outer[0],outer[1],.038,6,iron)
}
function gable(b,k,x,d,w,h,delta,back=false){
  const s=back?-1:1,f=front[k],r=w*.5,over=r+.092
  const at=(u,y,v)=>f(x+s*u,y,d+s*v)
  const low=h-delta
  const eave=h-Math.min(.738,w*.343)
  const top=at(0,h,.136)
  for(const sign of [-1,1]){
    const end=at(sign*over,eave,.136)
    const inner=at(sign*over,eave+.032,-1.711)
    tiles(b,'75176',[end,inner,at(0,h+.018,-2.045),top])
    b.line('solid',end,top,.041,7,iron)
    b.line('solid',end,inner,.036,6,lead)
    b.face('solid',at(sign*r,eave+.025,0),at(sign*r,eave+.022,-1.67),
      at(sign*r,low-.39,-1.67),at(sign*r,low-.39,0),[.332,.197,.146])
  }
  b.face('solid',at(-r,eave+.018,0),at(r,eave+.018,0),at(0,h-.012,0),null,[.141,.067,.04])
  b.panel('solid',at,-r,r,low-.332,eave+.028,0,shadow)
  b.line('solid',top,at(0,h+.018,-2.045),.053,6,clay)
  b.panel('courtPane',at,-r+.074,r-.074,low,eave-.052,.012,glass)
  for(const z of [-r+.036,0,r-.036])b.prism('solid',at,z-.032,z+.032,low-.064,eave+.031,.019,.067,iron)
  for(const y of [low-.019,eave-.047])b.prism('solid',at,-r,r,y-.03,y+.03,.02,.094,iron)
  b.line('solid',at(-r,low-.069,.123),at(r,low-.069,.123),.035,6,lead)
}
function fall(b,k,x,d,w,h,back){
  const f=front[k],s=back?-1:1,r=w*.5
  const at=(u,y,v)=>f(x+s*u,h+y,d+s*v)
  const p=at(-r,0,.148),q=at(r,0,.148)
  tiles(b,'75176',[p,q,at(r,.681,-1.459),at(-r,.681,-1.459)])
  b.line('solid',p,q,.033,6,lead)
  for(const u of [-r,r])b.face('solid',at(u,0,0),at(u,.662,-1.422),at(u,-1.266,-1.422),at(u,-1.266,0),oak)
  b.panel('solid',at,-r,r,-1.27,0,0,shadow)
  for(const t of [-1,1])b.panel('courtPane',at,t*r*.48-r*.405,t*r*.48+r*.405,-.879,-.085,.029,glass)
  for(const u of [-r+.036,0,r-.036])b.prism('solid',at,u-.037,u+.037,-.938,0,.033,.074,lead)
}
// Measurements use the 2009 edge, not the offset plaster plane. Three
// obscured roof windows on A4 come from April orthophoto and DSC 5755.
function accessories(b){
  for(const [k,g]of Object.entries({
    A1:[[5.27,-1.62,1.71,13.32],[12.54,-1.571,1.544,13.174],[18.21,-1.562,1.514,13.047],
        [25.25,-1.589,1.579,13.085],[30.14,-1.604,1.461,13.035]],
    A2:[[7.07,-1.14,1.946,13.35],[11.29,-1.164,1.849,13.297],[18.74,-1.117,1.892,13.078]],
    A3:[[.2,-1.425,1.856,13.44],[7.56,-1.205,1.959,13.438],
        [16.02,-1.018,1.958,13.402],[23.61,-1.404,1.845,13.43]],
    A4:[[4.967,-1.706,1.633,12.947],[10.766,-1.712,1.666,12.96],
        [16.417,-1.674,1.702,12.934],[24.44,-1.68,1.702,12.916]]
  }))for(const row of g)gable(b,k,...row,k==='A3'||k==='A2'?1.887:1.765)
  for(const [k,x,d,w,h]of [['A2',13.8,-9.214,2.321,13.494],['A3',6.38,-8.68,2.761,13.561],
    ['A3',20.92,-9.696,2.28,13.594]])gable(b,k,x,d,w,h,2.37,true)
  for(const [k,g]of Object.entries({
    A1:[[13.64,-7.857,1.613,12.388],[17.93,-7.941,1.59,12.347],[22.64,-7.821,1.48,12.238],[30.1,-7.87,1.55,12.16]],
    A4:[[21.94,-8.427,1.324,12.166],[12.86,-8.416,1.277,12.124],[7.07,-8.304,1.21,12.189]],
    A5:[[5.28,-1.383,1.326,12.19],[13.34,-1.456,1.281,12.178],[21.51,-1.519,1.28,12.167],
      [29.05,-1.77,1.279,12.163],[34.97,-8.141,1.297,12.23],[28.15,-8.083,1.3,12.228],
      [21.4,-8.12,1.312,12.23],[13.61,-8.141,1.27,12.16]]
  }))for(const row of g)fall(b,k,...row,row[1]<-5)
  for(const [k,g]of Object.entries({
    A1:[[27.11,-6.09,.968,1.084,15.601],[20.28,-1.02,.616,.652,12.43],[6.27,-4.37,1.068,.949,15.76],[33.04,-2.49,.683,.772,13.78]],
    A2:[[5.37,-6.7,1.109,1.81,15.66,2],[9.96,-7.25,1.27,.988,15.75],[16.74,-5.99,.912,1.038,15.63]],
    A3:[[3.9,-4.99,.956,.812,15.4],[10.08,-6.38,1.217,1.675,15.52,2],[19.71,-5.96,.81,.827,15.57]],
    A4:[[25.38,-6.25,1.144,1.921,15.53,2],[15.42,-6.17,1.248,.964,15.57],[9.43,-5.8,1.281,1.519,15.4]],
    A5:[[38.24,-3.34,.986,1.117,15.58],[30.45,-3.38,1.163,.967,15.58],[19.3,-3.07,1.033,.912,15.56],[11.16,-5.63,.955,.9,15.36]],
    A6:[[7.6,-8.71,.981,.91,17.28],[9.26,-7.33,1.073,2.021,17.22,2]]
  }))for(const [x,d,w,z,h,n]of g)stack(b,front[k],x,d,w,z,h,h-4.239,n)
}

export function arsenalRoof(b,s){
  const data=levels[s.id],{offsets,n}=data
  const nodes=Object.entries(data.corners).map(([k,y])=>{
    const [x,,z]=k.split(',').map(Number)
    return [x*.01,y*.001,z*.01]
  })
  for(const [k,tri]of s.slopes.entries()){
    const rows=net(tri,offsets[k],n)
    for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
      const a=rows[i],c=rows[i+1]
      tiles(b,s.id,[a[j],c[j],a[j+1]])
      if(i+j+1<n)tiles(b,s.id,[c[j],c[j+1],a[j+1]])
    }
  }
  const large=s.id==='75176'
  const ridges=large?[[0,2],[2,4],[4,6],[6,3],[3,1],[3,9],[9,16],[16,14],[16,20],[20,21],[21,24],[24,25],
    [25,18],[18,8],[8,6],[6,7],[24,26],[25,27]]:[[13,11],[11,10],[10,9],[10,12],[9,1],[2,1]]
  for(const [i,j]of ridges)caps(b,nodes[i],nodes[j],large?.077:.064)
  for(const k of sheets[s.id])edge(b,k,s.id)
  if(large)accessories(b)
}
