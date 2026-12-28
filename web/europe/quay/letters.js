import fit from '../../../scripts/europe/prague/museum.json'
import * as T from 'three'
import {faces,workshopAt} from './form.js'

// Silhouettes traced from the rectified inscription in ŠJů, ks45L.
// The upper row is the sequence on the gate, with a single central 9.
// The cuts between letters and between serifs are open to the light.
const M=[[0,0],[55,0],[89,101],[133,0],[190,0],[190,4],[170,4,170,17],[170,135],[170,148,186,148],[186,152],[142,152],[142,148],[161,148,161,135],[161,33],[102,154],[51,18],[51,134],[51,148,66,148],[66,152],[0,152],[0,148],[16,148,16,135],[16,17],[16,4,0,4]]
const U=[[0,0],[73,0],[73,4],[51,4,51,16],[51,114],[51,147,79,147],[118,147,118,107],[118,17],[118,4,98,4],[98,0],[150,0],[150,4],[127,4,127,17],[127,104],[127,156,70,156],[17,156,17,110],[17,17],[17,4,0,4]]
const Z=[[16,0],[132,0],[44,144],[86,144],[125,144,134,94],[139,94],[134,152],[0,152],[89,8],[59,8],[27,8,18,44],[13,44]]
const E=[[0,0],[124,0],[124,44],[120,44],[113,8,76,8],[56,8],[56,70],[64,70],[86,70,89,34],[93,34],[93,115],[89,115],[85,78,66,78],[56,78],[56,134],[56,144,70,144],[82,144],[120,144,130,104],[134,104],[127,152],[0,152],[0,148],[20,148,20,135],[20,17],[20,4,0,4]]
const figures={
  1:[[2,8],[20,0],[18,40],[18,44,23,44],[23,46],[0,46],[0,44],[7,44,7,40],[10,10],[9,7,2,10]],
  3:[[6,10],[10,-1,19,0],[30,0,30,10],[30,16,23,19],[32,22,29,32],[25,47,10,46],[0,46,-1,41],[2,36,9,41],[19,50,22,35],[23,24,10,22],[22,20,21,12],[20,3,6,10]],
  5:[[9,1],[26,1],[23,9],[10,9],[7,15],[27,15,27,28],[27,46,9,46],[-1,46,0,41],[2,37,9,41],[17,48,21,36],[24,23,0,23]],
  7:[[3,1],[27,1],[11,46],[8,46],[19,10],[5,10],[0,16],[-1,16]],
  9:[[0,45],[16,40,20,28],[2,34,2,16],[2,0,16,0],[30,0,30,17],[30,42,0,46]]
}
const counter=[[17,1],[10,1,11,16],[11,29,18,27],[22,25,21,15],[21,1,17,1]]
const metal=0x413f49
function loop(outline){
  const s=new T.Shape()
  for(const [i,pt] of outline.entries()){
    if(!i)s.moveTo(...pt)
    else if(pt.length===2)s.lineTo(...pt)
    else s.quadraticCurveTo(...pt)
  }
  return s.getPoints(9)
}
export function cutMetal(k,points,hole,at,color=metal,depth=.014){
  const outer=loop(points),inner=hole?[loop(hole)]:[]
  const faces=T.ShapeUtils.triangulateShape(outer,inner)
  const list=outer.concat(...inner)
  for(const contour of [outer,...inner]){
    contour.forEach((p,i)=>{
      const q=contour[(i+1)%contour.length]
      k.quad('iron',at(p,0),at(q,0),at(q,depth),at(p,depth),color)
    })
  }
  for(const tri of faces)for(const t of [0,depth]){
    const [a,b,c]=tri.map(i=>at(list[i],t))
    k.quad('iron',a,b,c,c,color)
  }
}
export function sign(k){
  const {at}=faces[2],{rod}=workshopAt(k,at)
  const [,,,,a,b,y,s,v]=fit.params
  const gate=(x,y,h)=>at(a+x*(b-a)/960,10.814-(y-91)*.003076,v+h)
  for(const u of [a-.024,b+.024]){
    rod([[u,7.768,v],[u,10.845,v]],.035,metal)
    rod([[u,7.743,v],[u,8.091,v]],.063,metal)
  }
  for(const h of [y,y+.036,y+s-.033,y+s])rod([[a-.024,h,v],[b+.024,h,v]],.015,metal)
  for(const [x,s]of [[0,M],[194,U],[328,Z],[468,E],[602,U],[762,M]])
    cutMetal(k,s,null,(p,h)=>gate(x+p.x,109+p.y,h))
  const word='135797531'
  for(let i=0;i<word.length;i++){
    const n=word[i],x=[289,326,369,413,454,501,541,582,624][i]
    cutMetal(k,figures[n],n==='9'?counter:null,(p,h)=>gate(x+p.x,32+p.y,h))
    const m=x+14
    k.rib('iron',[gate(m,73,0),gate(m,91,0)],.003,metal,4)
  }
}
