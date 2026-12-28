import {stops} from './stops.js'
import {masonry,mix} from '../vitus/mesh.js'

// UVs run clockwise, starting at upper left. Keep the oblique edges of
// these little plates out of the shops. The words on the nearby signs
// are the closest legible samples of the same kind of sign in the street,
// not readings of the individual restrictions in the overview.
const black=[.036,.04,.049],grey=[.187,.19,.198],metal=[.325,.334,.348]
const white=[.773,.797,.868],blue=[.019,.061,.235]
const p22=[[232.4,846],[269,840.8],[265.7,899.3],[228.4,902.1]]
const lower22=[[229.7,905.5],[264.1,904],[261.4,942.2],[226.7,942.6]]
const p18=[[425.3,719.1],[473.1,715.2],[472.2,757.8],[425.2,759.2]]
const lower18=[[425.1,761.9],[470,760.6],[470.1,789.3],[425.1,790.6]]
export function boards(group,mats){
  const start=group.children.length,b=masonry(group,mats)
  for(const [i,[x,z,h,y,arrow]] of stops.entries()){
    const p=(u,v,d=0)=>[x+.291*u+.957*d,h+y+v,z-.957*u+.291*d]
    const steel=(l,r,a,c,f,g,value)=>b.prism('joinery',p,l,r,a,c,f,g,value)
    const photo=(a,c,uv,from22=true)=>{
      const [w,t,key]=from22?[644,1092,'house22']:[693,926,'house18']
      const s=.246
      steel(-.253,.253,a-.005,c+.004,.053,.083,metal)
      b.grid(key,5,5,(u,v)=>p(mix(-s,s,u),mix(a,c,v),.085),(u,v)=>
        uv[0].map((_,k)=>{
          const q=mix(mix(uv[3][k],uv[2][k],u),mix(uv[0][k],uv[1][k],u),v)
          return k?1-q/t:q/w
        }),[1.23,0,.58])
      for(const v of [c-.089,a+.07])steel(-.173,.173,v-.017,v+.017,.025,.055,grey)
    }
    b.line('joinery',p(0,-y-.044),p(0,arrow-.045),.032,10,grey)
    b.line('joinery',p(0,-y-.025),p(0,.097-y),.047,12,black)
    for(const a of [-1.226,-.206])b.line('joinery',p(0,a),p(0,a+.029),.039,12,metal)
    photo(-.685,0,i===1?p18:p22,i!==1)
    if(i===0||i===1){
      photo(-1.161,-.712,lower18,false)
      if(i===0)photo(-1.387,-1.186,[[229,933.4],[261.3,933.1],[261.2,942.3],[228,942.3]])
      else{
        steel(-.249,.249,-1.531,-1.188,.052,.082,metal)
        steel(-.238,.238,-1.518,-1.2,.082,.084,white)
        steel(-.16,.16,-1.373,-1.331,.084,.09,black)
        for(const a of [-1,1])b.face('joinery',p(.211*a,-1.352,.092),
          p(.11*a,-1.282,.092),p(.11*a,-1.422,.092),null,black)
      }
    }else photo(-1.395,-.716,lower22)
    if(!arrow)continue
    steel(-.26,.26,.331,.851,.052,.08,metal)
    steel(-.251,.251,.34,.842,.079,.082,blue)
    steel(-.053,.053,.382,.662,.082,.085,white)
    b.face('joinery',p(-.157,.646,.087),p(.157,.646,.087),p(0,.802,.087),null,white)
    steel(-.261,.261,.038,.302,.046,.087,metal)
    steel(-.251,.251,.047,.293,.087,.09,white)
    steel(.071,.096,.094,.239,.091,.094,black)
    b.face('joinery',p(.027,.208,.095),p(.143,.208,.095),p(.084,.261,.095),null,black)
  }
  b.finish()
  const signs=group.children.slice(start)
  for(const mesh of signs){
    mesh.name='Praha · Mostecká · 2019 · '+mesh.name.slice(8)
    mesh.castShadow=mesh.receiveShadow=true
  }
  return signs
}
