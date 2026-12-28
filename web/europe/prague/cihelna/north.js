import {frame} from '../vitus/mesh.js'
import {axes,local,tiles,caps,lead,iron,clay,sill} from './skin.js'
import {net,stack} from './eastRoof.js'
import levels from './north.json'

const ids=['77227','77454']
const fronts=['N1','N2','N3','N4','N5','N6','N7']
const main=levels['77227']
const nearSheet=(f,row)=>row.every(p=>{
  const [a,d]=local(f,p)
  return a>-.011&&a<f.w+.011&&Math.abs(d)<.012
})
function fix(p,house){
  const [x,h,z]=p.map(t=>Math.round(t*100))
  if(!house){
    const top=levels['77454'].corners[[x,h,z].join(',')]
    return top?[p[0],top*.001,p[2]]:p
  }
  const i=main.junctions[[x,z].join(',')]
  return i!=null&&h>1200?main.point[i]:p
}
// Retain the original IDs and the rear elevations. The low tiled roof
// and the garden wall are distinct features, separated by a passage.
export function opposite(meshes,header){
  const list=ids.map(id=>({id,owner:header.features.findIndex(t=>t[0]===id),
      faces:[],slopes:[],wing:[],attic:0,eaves:[],ridge:0,old:0}))
  const lookup=Object.fromEntries(list.map(s=>[s.owner,s]))
  for(const [k,m] of Object.entries(meshes)){
    if(!m.owners||!(/^(roofs|wall\d|clayRidge|surveyRelief)$/.test(k)))continue
    const {indices,position,owners}=m
    const joins=new Map()
    for(let i=0;i<owners.length;i++){
      const s=lookup[owners[i]]
      if(!s||m.superseded?.[i])continue
      const house=s===list[0],idx=[0,1,2].map(j=>indices[i*3+j]*3)
      const row=idx.map(v=>Array.from(position.subarray(v,v+3)))
      const low=Math.min(...row.map(p=>p[1]))
      if(k==='roofs'){
        if(low<9)continue
        if(house)s.old++
        else s.slopes.push(row.map(p=>fix(p,false)))
      }else if(k.startsWith('wall')){
        const key=house&&fronts.find(q=>nearSheet(axes[q],row))
        if(!house)s.faces.push(row.map(p=>fix(p,false)))
        else if(key){
          if(!s.eaves.includes(key))s.eaves.push(key)
        }else if(low>12){
          if(k==='wall5'||k==='wall6')s.old++
        }else{
          for(const [j,p]of row.entries()){
            const top=fix(p,true)
            if(top!==p)joins.set(idx[j]+1,top[1])
          }
          continue
        }
      }else if(k==='surveyRelief')s.attic++
      else s.ridge++
      m.superseded??=new Uint8Array(owners.length)
      m.retired??=new Uint8Array(owners.length)
      m.superseded[i]=m.retired[i]=1
    }
    for(const [i,y] of joins)position[i]=y
    if(joins.size)m.geometry.attributes.position.needsUpdate=true
  }
  list[0].slopes=main.faces.map(row=>row.map(i=>main.point[i]))
  if(list[1].slopes.length!==4||fronts.some(k=>!list[0].eaves.includes(k)))
    throw Error("Cihelná · check garden and boundary topology "+list[0].eaves.join(','))
  return list
}

const tileFrame=axes.W7
const raster=(u,v)=>tileFrame.plan(23+.034*u,13+.034*v)
// Service equipment and flues occupy the returns with the largest
// remaining height differences. Flue openings are counts in the April
// photograph. Hardware below the cap is only approximate.
function fittings(b){
  for(const [u,v,w,d,h,foot,holes,angle]of [
    [304,337,16,47,23.699,21.778,4,1.578],
    [578,367,16,44,23.644,20.99,4,.043],
    [591,235,16,32,22.344,19.912,3,1.607],
    [61,377,26,32,22.112,17.468,1,.008]]){
    const f=frame(raster(u,v),raster(u+Math.cos(angle)*100,v+Math.sin(angle)*100))
    stack(b,f,0,0,.034*w,.034*d,h,foot,holes)
  }
  // The recessed strip on the rear roof is dark sheet metal, not clay.
  const f=tileFrame
  for(const [u,v,w,d,y,low] of [
    [174,438,31,49,19.105,17.583],
    [149,423,17,21,19.231,17.791],
    [274,450,14,24,19.173,17.694],
    [74,359,17,29,20.811,18.099]
  ]){
    const x=23+u*.034,z=13+v*.034,t=w*.017,r=d*.017
    b.prism('steel',f,x-t,x+t,low,y,z-r,z+r,lead)
    b.prism('steel',f,x-t-.029,x+t+.029,y-.066,y+.012,z-r-.032,z+r+.032,sill)
  }
  for(const [x,z,h]of [[376,244,22.029],[490,241,22.06]]){
    const [a,d]=raster(x,z)
    b.lathe('steel',a,20.262,d,[[0,.277],[h-20.262,.282],[h-20.239,.341],[h-20.173,.34],[h-20.162,.039]],10,lead)
  }
}
export function oppositeRoof(b,s){
  const large=s.id==='77227'
  const {n,offsets}=levels[s.id]
  const dye=large?[.676,.571,.384]:[.371,.208,.112]
  for(const face of s.faces)b.face('render',...face,null,dye)
  for(const [i,tri] of s.slopes.entries()){
    const rows=net(tri,offsets[i],n)
    for(let j=0;j<n;j++)for(let k=0;k<n-j;k++){
      const p=rows[j],q=rows[j+1]
      tiles(b,'garden',[p[k],q[k],p[k+1]])
      if(j+k+1<n)tiles(b,'garden',[q[k],q[k+1],p[k+1]])
    }
  }
  if(!large){
    const ends=s.slopes.flat().filter(p=>p[1]>10.5)
    const q=ends.find(p=>p[2]!==ends[0][2])
    if(!q)throw Error('Missing gable 77454')
    b.line('solid',ends[0],q,.053,6,[.175,.084,.041])
    return
  }
  const {ends,point,ridge}=main
  for(const [a,c,d,e]of ends){
    b.face('render',point[a],point[c],point[d],point[e],dye)
    const low=p=>[p[0],p[1]-.083,p[2]]
    b.face('solid',point[a],point[c],low(point[c]),low(point[a]),iron)
    b.line('solid',point[a],point[c],.044,7,lead)
  }
  for(const [a,c]of ridge)caps(b,point[a],point[c],.079,clay)
  fittings(b)
}
