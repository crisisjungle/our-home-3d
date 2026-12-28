// Western portal of the former Benedictine convent adjoining St George.
// At the edge of the 69398/70151 survey parcels the older mesh contains
// a flat patch instead of the pitched roof visible in W3 and W35.
import {terraceGable} from './basilica_court.js'
import {Group} from 'three'
import {frame,masonry,mix} from './mesh.js'

const front=frame([-668.30,-535.15],[-663.90,-525])
export const conventOwner=header=>header.features.findIndex(f=>f[0]==='69398')
export function maskConvent(meshes,header){
  const owner=conventOwner(header)
  const church=header.features.findIndex(f=>f[0]==='70151')
  if(owner<0||church<0)return
  const local=(x,z)=>[(x+668.3)*front.dx+(z+535.15)*front.dz,(z+535.15)*front.dx-(x+668.3)*front.dz]
  for(const [key,mesh]of Object.entries(meshes)){
    if(!(key==='roofs'||/^wall\d+$/.test(key)))continue
    const {indices,owners,position:p}=mesh
    if(!owners?.includes(owner)&&!owners?.includes(church))continue
    const mask=mesh.superseded??=new Uint8Array(owners.length)
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner&&owners[i]!==church)continue
      const t=[0,1,2].map(j=>{
        const k=3*indices[3*i+j]
        return [...local(p[k],p[k+2]),p[k+1]]
      })
      const atCorner=t.some(([u,d,y])=>Math.abs(u-front.w)<.05&&Math.abs(d)<.05&&(key!=='roofs'||Math.abs(y-84.28)<.02))
      if(!atCorner)continue
      if(key==='roofs'){
        if(t.every(([u,d,y])=>Math.abs(y-84.28)<.02))mask[i]=1
      }else if(t.every(([u,d])=>Math.abs(d)<.14)||t.every(([u])=>Math.abs(u-front.w)<.502)||
        t.every(([u])=>u>=front.w-.088&&u<=front.w+2.66))mask[i]=1
    }
  }
}

const photo=(x,y)=>[(x-143)/518,(y-650)/560]
const wall=(x,y,d=0)=>front((x-152)*.02337,80.414-(y-814)*.02344,d)
function panel(b,l,y,r,h,d=0,shade=1) {
  b.grid('convent',1,1,(u,v)=>wall(mix(l,r,u),mix(y,h,v),d),
    (u,v)=>photo(mix(l,r,u),mix(y,Math.min(1208,h),v)),shade)
}
function ornament(b,l,y,r,h,d,shade=1) {
  panel(b,l,y,r,h,d,shade)
  const a=[[l,y],[r,y],[r,h],[l,h]]
  for(let i=0;i<4;i++){
    const p=a[i],q=a[(i+1)%4]
    b.face('cream',wall(...p,d),wall(...q,d),wall(...q,-.051),wall(...p,-.051),i===2?.64:.84)
  }
}
function entrance(b) {
  panel(b,145,811,660,1051)
  panel(b,145,1051,459,1225)
  panel(b,533,1051,660,1225)
  ornament(b,459,1051,533,1223,-.139,.79)
  for(const x of [450,533])ornament(b,x,1048,x+9,1215,.049)
  ornament(b,449,1047,543,1054,.067,1.12)
  for(const y of [1094,1110,1164,1170])b.line('metal',wall(487,y,-.11),wall(500,y,-.11),.017,6)
  for(const x of [492,498])b.line('metal',wall(x,1105,-.076),wall(x,1166,-.076),.015,6)
  ornament(b,453,984,520,1004,.163)
  for(const x of [455,506])ornament(b,x,901,x+12,987,.102)
  ornament(b,453,895,521,906,.167)
  // Relief inside the niche, bounded by the photographed robe and base.
  const rows=[[911,485,491],[916,478,494],[923,476,495],[931,475,499],
    [941,479,497],[966,477,498],[972,475,499],[979,474,500]]
  b.grid('convent',8,rows.length-1,(u,v,i,j)=>{
    const [y,l,r]=rows[j]
    return wall(mix(l,r,u),y,.046+.159*Math.sin(Math.PI*u))
  },(u,v,p,i,j)=>photo(mix(rows[j][1],rows[j][2],u),rows[j][0]))
  const tri=[[451,882],[489,864],[524,881]]
  b.face('convent',...tri.map(p=>wall(...p,.17)),null,1,tri.map(p=>photo(...p)))
  b.rail('cream',tri.map(p=>wall(...p,.196)),.049,7,.83)
  ornament(b,451,882,524,890,.191)
  for(const [y,h,d]of [[813,822,.239],[822,829,.19],[829,838,.118],[838,844,.085]])ornament(b,145,y,660,h,d)
  for(const x of [145,660]){
    b.face('cream',wall(x,814),wall(x,1228),wall(x,1228,-1.43),wall(x,814,-1.43),.89)
  }
  b.line('metal',wall(656,810,.197),wall(656,1217,.197),.065,9,.74)
}

function westPitch(b) {
  const end=14.65
  const roof=(u,v,h=0)=>front(u,mix(84.28,80.457,v)+h,mix(-3.413,.219,v))
  const uv=(u,v)=>photo(u<10.911?152+u*42.51:616-(u-10.911)*42.51,673+v*139)
  b.grid('convent',18,6,(u,v)=>roof(mix(-.19,end,u),v),(u,v)=>uv(mix(-.19,end,u),v),(u)=>u<.743?.963:.477)
  b.face('cream',front(11.02,80.447),front(14.72,80.447),
    front(14.72,78.66),front(11.02,78.66),.87)
  b.line('brick',roof(-.19,0),roof(end,0),.08,8)
  b.line('metal',roof(-.19,1),roof(end,1),.057,8,.84)
  for(const u of [-.19,end]){
    b.face('cream',roof(u,0),roof(u,1),front(u,80.26,-3.41),null,.94)
  }
  // Return the ridge over the little diagonal cut at the adjacent wing.
  b.face('convent',front(-3.08,84.28,-3.46),front(.05,84.28,-.36),roof(-.19,0),null,.75,
    [photo(200,671),photo(302,811),photo(304,670)])
  const l=5.059,r=6.32
  const top=(u,v)=>roof(mix(l,r,u),mix(.317,.529,v),.272)
  b.grid('convent',1,1,top,(u,v)=>photo(mix(370,424,u),mix(715,743,v)),.88)
  for(const u of [0,1]){
    b.face('metal',top(u,0),top(u,1),roof(mix(l,r,u),.529),roof(mix(l,r,u),.317),.78)
  }
  b.face('metal',top(0,1),top(1,1),roof(r,.529),roof(l,.529),.64)
  b.prism('cream',front,9.95,10.424,83.31,84.654,-4.185,-3.76,.84)
  b.prism('cream',front,9.882,10.515,84.654,84.747,-4.254,-3.695,.9)
  b.prism('metal',front,9.871,10.524,84.743,84.787,-4.262,-3.684,.85)
}

export function convent(parent,maps,make) {
  const group=new Group()
  group.name='Praha · svatojiřský klášter · 69398'
  const b=masonry(group,{
    apseCourt:make('ConventGable',maps.apseCourt,0xffffff,true),
    convent:make('Convent',maps.convent,0xffffff,true),
    cream:make('ConventStone',null,0xb7a98f,true),
    metal:make('ConventFlashings',null,0x505352,true),
    brick:make('ConventRidge',null,0x98534b,true),
  })
  entrance(b)
  westPitch(b)
  terraceGable(b)
  b.finish()
  for(const mesh of group.children){
    mesh.castShadow=mesh.receiveShadow=true
    mesh.userData.municipalId='69398'
  }
  parent.add(group)
  return group
}
