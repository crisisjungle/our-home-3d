// The protective cover between the former deanery and St Vitus, id 71185.
// The east end of the long side turns back towards the tower. Both end
// points are from the municipal 200908 horizontal section. Q52 controls
// the bay count, Y9 the grille, crest and five studs per bay.
import {frame,mix} from './mesh.js'
const long=frame([12.6209,41.5191],[32.0139,37.5471])
const turn=frame([32.0139,37.5471],[31.5427,35.393])
const link=frame([31.5427,35.393],[32.1025,32.3448])
const skin='coveredGrille'
function panel(b,f,l,r){
  const H=[72.373,72.851,72.914,73.129,74.297,74.577,74.612,74.769,74.807,75.145,75.187]
  const Z=[.059,.059,.086,.041,.041,.049,.132,.132,.172,.089,.089]
  const V=[239,200,193,164,79,55,54,39,35,4,2]
  const U=[1,50,56,78,356,381]
  const station=i=>mix(l,r,U[i]/382)
  for(let i=1;i<U.length;i++){
    const inner=i>=3&&i<=4
    b.grid(skin,1,H.length-1,(u,v,idx,j)=>{
      const x=i-1+idx
      const reveal=(x===3||x===4)&&j>=3&&j<=4
      return f(station(x),H[j],reveal?.034:Z[j]+(inner?0:.082))
    },(u,v,idxp,idx,j)=>[U[i-1+idx]/384,V[j]/242])
  }
  // The recessed opening has 16 vertical cells and five horizontal ones.
  // Its photograph remains behind the bars so the small emblem survives.
  for(let i=1;i<16;i++){
    const x=mix(station(3),station(4),i/16)
    b.prism('oxide',f,x-.012,x+.012,73.118,74.32,.034,.081,.72)
  }
  for(let j=0;j<=5;j++){
    const y=mix(73.123,74.29,j/5)
    b.prism('oxide',f,station(3),station(4),y-.012,y+.012,.038,.084,.72)
  }
  b.prism('copper',f,l-.016,r+.016,74.811,74.869,.069,.251,.64)
  b.prism('copper',f,l-.016,r+.016,75.144,75.189,-.55,.134,.82)
  for(let i=0;i<5;i++)b.ring('copper',f,mix(l,r,(i+.35)/5),74.928,.196,.037,.014,7,.97)
}
export function excavation(b){
  const pitch=long.w/5.137
  for(let i=0;i<5;i++)panel(b,long,pitch*i,pitch*(i+1))
  b.prism('southTrim',long,5*pitch-.036,long.w+.127,72.4,75.187,-.135,.113,1.08)
  b.grid(skin,1,3,(u,v)=>long(mix(5*pitch-.046,long.w+.133,u),mix(72.402,75.16,v),.168),
    (u,v)=>[.005+.133*u,.974-.95*v])
  for(const f of [turn,link]){
    b.grid(skin,2,4,(u,v)=>f(u*f.w,mix(72.39,75.156,v),.147),
      (u,v)=>[.02+u*.102,.97-v*.918],.91)
    b.prism('copper',f,-.055,f.w+.055,74.759,74.91,-.081,.216,.55)
    b.prism('copper',f,-.081,f.w+.081,75.133,75.19,-.67,.218,.82)
  }
}
