import {MathUtils} from 'three'
import walks from './walks.json'
import platform from './overlook.json'

// The mapped way links the two approaches. It extends beyond the concrete
// abutments, which are visible in the August 2021 orthomosaic (walks.json).
const [[a,b],[c,d],width]=walks.bridge
const span=Math.hypot(c-a,d-b)
const east=(a+c)*.5,north=(b+d)*.5
const co=(d-b)/span,si=(a-c)/span
const {deck,rail,beam}=walks.bridgeSection
// The path approaches obliquely. Its terminal section must be the
// bridge section itself, not a cut perpendicular to the last path chord.
const halfRoad=width*.5-.11
export const northCut=[-co*halfRoad,-si*halfRoad]
// The western end of the path from the lower falls meets the concrete
// at an angle. Tuck the northern shoulder 4 cm under that edge, without
// moving the station used by the map, walking directions or wire fence.
export function apronShoulder(n){
  const [e0,n0]=platform.lower_concrete[0],[e1,n1]=platform.lower_concrete.at(-1)
  return e0+(e1-e0)*(n-n0)/(n1-n0)-.04
}
export function bridgeLip(e,n){
  if(Math.abs(e-c)>3||Math.abs(n-d)>3)return 0
  const x=(e-c)*co+(n-d)*si,z=(n-d)*co-(e-c)*si
  return (1-MathUtils.smoothstep(Math.abs(z),.04,.63))*(1-MathUtils.smoothstep(Math.abs(x),halfRoad,halfRoad+.16))
}
export function footpath(id,original,width){
  const line=walks.splices[id]
  if(!line)return {coords:original,width,localPath:false}
  const [first,remove,w,points]=line,coords=original.slice()
  coords.splice(first,remove,...points)
  // The old footway is now carried by the three decks. Rejoin its
  // surveyed trace east of them without changing the exported OSM way.
  if(id===496973188){
    const exit=platform.exit.map(([e,n])=>[e,n])
    const end=coords.findIndex(([e])=>e>=exit.at(-1)[0])
    coords.splice(0,end+1,...exit)
  }
  return {width:w,coords,localPath:true}
}

// Leave entrances open on all three sides. Otherwise guide ropes strung
// between the nearest poles can pass through the adjoining path.
const openings=[[-14.8,9.7,3.4],[.19,-27.5,3.4],[39.5,31.75,2.2],
  [57.5,38.15,2.2],[94.2,64.5,2.8],[45.87,12.83,1.6],[-26.54,50.8,4.4]]
export function crossing(x,z){
  return openings.some(([e,n,r])=>(x-e)**2+(z-n)**2<r*r)
}
export function walkHeight(ground,e,n){
  if(e< -18||e> -3||n< -11||n>8)return ground.elevation(e,n)
  const x=(e-east)*co+(n-north)*si
  const z=(n-north)*co-(e-east)*si
  const weight=MathUtils.smoothstep(Math.max(Math.abs(x)-1.8,Math.abs(z)-span*.5),.28,1.54)
  return MathUtils.lerp(deck-.04-.002*bridgeLip(e,n),ground.elevation(e,n),weight)
}

export function lowBridge(batch,shades,obstacle){
  const half=span*.5
  batch.frame([-east,north],co,-si,()=>{
    // Fine gravel on the coping. Use a continuous beam below the shorter
    // deck and leave the channel open between its flared stone abutments.
    const soffit=deck-.861*beam
    batch.slab(0,soffit,0,width-.34,deck-soffit-.024,span+.18,0x797570)
    batch.slab(0,soffit-.041,0,width-.53,.107,span+.21,0x574e43)
    // The pipe is just below the lower edge of the beam. The darker
    // coupling and its narrow collars are visible from downstream.
    function pipe(a,b,r,c){
      const q=(i,z)=>[-.64+r*Math.cos(Math.PI*i/10),soffit-.213+r*Math.sin(Math.PI*i/10),z]
      for(let i=0;i<20;i++)batch.quad(q(i,a),q(i+1,a),q(i+1,b),q(i,b),c)
    }
    pipe(-half,half,.147,0x352b27)
    for(const z of [-half+.91,.92,half-.51]){
      pipe(z-.089,z+.089,.163,0x604533)
      for(const sign of [-1,1])pipe(z+.064*sign-.011,z+.064*sign+.011,.17,0x4d3c34)
    }
    const road=halfRoad
    batch.quad([-road,deck,-half],[road,deck,-half],[road,deck,half],[-road,deck,half],0xb3a48a,1,1,1,1.13)
    for(const s of [-1,1]){
      // Closed, battered abutment and four asymmetric wing walls.
      // The east pair are constrained by the stereo corners. The west
      // returns follow the visible coping in the 2021 orthophoto.
      const back=s<0?1.47:1.65
      const start=half-.238
      batch.slab(0,17.26,s*(start+back*.5),width+.09,deck-17.47,back,0x908b82)
      batch.slab(0,soffit-.18,s*(start+.326),width+.14,.224,.69,0x928b80)
      batch.slab(0,soffit+.039,s*(start+.344),width+.13,.582,.692,0x978f87)
      for(const side of [-1,1]){
        const [widthOut,length,drop]=side<0?
          (s<0?[2.08,1.75,2.59]:[1.83,1.09,2.34]):
          (s<0?[2.81,2.39,2.47]:[1.49,1.54,2.41])
        const at=(u,inside,top)=>[
          side*(width*.5-.03+u*widthOut-inside*.164),
          top,
          s*(start+.028+u*length+inside*.227)
        ]
        // The northern wall carries a horizontal change of pour.
        const ring=(u,y,t)=>[at(u,0,y),at(u,1,y),at(u,1,t),at(u,0,t)]
        function course(a,b,c,cap){
          for(let i=0;i<4;i++){
            const j=(i+1)%4
            batch.quad(a[i],a[j],b[j],b[i],i===2?cap:c)
          }
          batch.quad(...a,c)
          batch.quad(...b,c)
        }
        const high=deck+.19
        const face=u=>high-drop*u
        const lower=17.09
        const section=(u,end)=>ring(u,lower,end)
        course(section(0,face(0)),section(1,face(1)),0x9d948b,0xb0aba3)
        if(s>0&&side<0){
          const lip=deck-.742
          const ledge=(u,y)=>[at(u,-.293,lower),at(u,.03,lower),at(u,.03,y),at(u,-.293,y)]
          course(ledge(0,lip),ledge(.552,lip),0xa1998e,0xccc6b6)
          course(ledge(.552,lip),ledge(.874,face(.874)-.024),0x969082,0xbcb6a7)
        }
      }
      const x=s*(width*.5-.128)
      batch.slab(x,soffit+.002,0,.212,.081,span+.07,0x69655e)
      batch.slab(x,deck-.132,0,.285,.139,span+.09,0x87857b)
      batch.slab(x,deck-.152,0,.245,.302,span+.07,0xada89e)
      batch.slab(x,deck+.13,0,.225,.052,span+.07,0xb0a388)
      // Five gaps, the second rusted rail and the broad concrete end
      // posts can also be seen in the two waterfall views by Joe deSousa.
      for(let i=0;i<=5;i++){
        const z=(-.5+i/5)*(span-.25)
        if(i===0||i===5){
          batch.slab(x,deck+.14,z,.24,rail-.135,.219,0x817666)
          batch.slab(x,deck+rail-.024,z,.254,.093,.234,0xb5a992)
        }else{
          // Two of the railing uprights lean towards the north.
          const lean=s<0?[0,.018,.21,.149,-.039,0][i]:.012
          const post=(j,t)=>[x+.03*Math.cos(j*Math.PI/4),deck+.118+t*(rail-.11),
            z+.03*Math.sin(j*Math.PI/4)+lean*t]
          for(let j=0;j<8;j++){
            batch.quad(post(j,0),post(j+1,0),post(j+1,1),post(j,1),0x6c4835)
            batch.tri([x,deck+rail+.008,z+lean],post(j+1,1),post(j,1),0x735545)
          }
          batch.slab(x,deck+.18,z,.144,.043,.161,0x493225)
          for(const dx of [-.05,.05])for(const dz of [-.057,.057]){
            batch.tube(x+dx,deck+.221,z+dz,.011,.011,.013,0x99836b,6)
          }
        }
      }
      for(const h of [.54*rail,rail-.045])batch.slab(x,deck+h,0,.048,.045,span-.22,0x684733)
    }
  })
  shades.ambient(east,north,width+.11,span+.74,Math.atan2(si,co),.72,1.33)
  obstacle(east,north,width+.18,span+.58,deck+rail+.091,co,si)
}
