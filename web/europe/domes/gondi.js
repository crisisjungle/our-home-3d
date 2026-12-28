// Palazzo Ranieri Gondi, Piazza del Duomo 1. The city inventory gives seven
// axes and four levels along the square. The arched stonework and the
// adjacent tabernacle are registered to Sailko's street view (2006).
import { PI, tex, lit, frame } from './stonework.js'
import { cornice, run, project } from './urban.js'

const metal=0x443d36, oak=0x654434, ash=0x9f9585, edge=0x5c4d3d
const stone=tex('shopRock',0xf8eee0,null,1.48)
const pair=[-1,1]

function lantern(b,z){
  b.box(-.207,2.705,z,.368,.065,.071,metal)
  b.beam([-.221,2.699,z],[-.562,2.961,z],.039,metal)
  b.beam([-.152,3.192,z],[-.582,3.048,z],.036,metal)
  b.lathe(-.573,z,[[2.437,.017],[2.559,.069],[2.622,.126],[2.994,.205,lit(0xefdaa7)],
    [3.019,.232],[3.137,.102],[3.194,.039],[3.241,.061],[3.283,.03]],metal,6)
  for(let k=0;k<6;k++){
    const a=(k+.5)*PI/3,s=Math.sin(a),c=Math.cos(a)
    b.beam([-.573+.121*c,2.57,z+.121*s],[-.573+.215*c,3.016,z+.215*s],.017,metal)
  }
}

function shrine(b,z){
  // Small marble Annunciation immediately above the first shared pier.
  const key=tex('annuncia')
  b.wall(-.091,4.187,z,.808,1.186,key,1.148)
  b.box(-.143,4.179,z,.318,.082,.885,ash)
  b.ring(-.131,4.886,z,.417,.474,.067,.091,ash,15,0,PI)
  for(const s of pair)b.box(-.137,4.547,z+s*.391,.157,.676,.07,ash)
}

function facade(b,w,far){
  const y=2.217,top=6.612,span=w/7
  const band=project('shopBand',w,y,top-y,0xf4e5cb)
  b.wall(-.082,y,0,w,4.697-y,band,1.046)
  // The photographer cropped the upper-left corner. The two opening bays
  // share their original window type. The remaining five stay together.
  for(const i of [-3,-2])b.wall(-.082,4.697,i*span,span,3.608,tex('gondiInlay',0xf4e5cb))
  b.wall(-.082,4.697,span,5*span,3.608,tex('gondiShutters',0xffecd2))
  b.wall(-.037,-.078,0,w,y+.082,0x5e5040)
  if(far)return
  for(let i=0;i<7;i++){
    const z=(i-3)*span,width=i===4?2.253:2.617
    const shop=i<4, image=['showcaseL','showcaseM','showcaseR','showcaseL',null,'showcaseFx','rollDown'][i]
    const mat=image?tex(image,0xffffff,null,shop?.93:.87):0x241c18
    b.wall(-.083,.067,z,width,y-.066,mat)
    b.box(-.14,.094,z,.522,.157,width+.138,ash)
    if(i!==6){
      frame(b,-.089,.084,z,width+.127,2.161,.099,.117,shop?oak:edge)
      if(shop||i===5){
        b.box(-.139,.423,z,.136,.091,width,oak)
        b.box(-.15,2.019,z,.156,.116,width,oak)
        b.box(-.122,1.133,z-.229,.066,1.387,.031,metal)
        b.box(-.151,1.988,z,.087,.031,width*.816,lit(0xffdead))
      }
    }
    if(i===4){
      b.box(-.183,1.197,z,.177,2.148,.077,metal)
      for(const s of pair)for(let j=0;j<7;j++)b.box(-.137,1.181,z+s*(.109+j*.14),.048,2.126,.032,metal)
    }
    if(i===6)continue
    // Keep one continuous photographic projection across the projecting
    // blocks. The changing depth allows each stone to catch the light.
    b.ring(-.089,2.806,z,1.892,1.848,.478,.15,band,17,0,PI)
    b.close(()=>{
      for(let k=0;k<17;k++){
        const a=k*PI/17+.002,t=(k+1)*PI/17-.002
        const x=-.242-.024*(k%4===2?1:0)
        const p=(a,r)=>[x,2.806+(r-.049)*Math.sin(a),z+r*Math.cos(a)]
        b.surface([p(a,1.89),p(t,1.89),p(t,1.412),p(a,1.412)],band,null,k%2?.96:1.053)
      }
      if(shop){
        b.box(-.138,2.501,z,.092,.351,width+.042,band)
        b.box(-.129,2.258,z,.247,.081,width+.136,metal)
      }
    },2)
  }
  for(let k=1;k<7;k++){
    const z=(k-3.5)*span
    for(let j=0;j<5;j++)b.box(-.107,.241+j*.437,z,.357,.426,1.024,stone)
    b.box(-.134,2.464,z,.287,.563,.981,band)
    if(k<4)b.close(()=>lantern(b,z),2)
    if(k===1)shrine(b,z)
    if(k===5)b.wall(-.293,1.202,z,.562,.743,0xd5cbb4)
  }
  b.wall(-.1,3.827,-w/2+.428,.652,.448,tex('streetPlaque'))
}

export function ranieriGondi(b,w,h,far,side){
  const y=side?8.32:8.237
  const image=side?tex('gondiSide',0xffdbba,null,2.15):
    tex('gondi',0xffeedc,(_,i)=>[i===1||i===2?.996:.006,i>1?.997:.373],2.367)
  if(side){
    run(w,6,(z,s)=>b.wall(-.041,y,z,s,h-y,image),0)
    run(w,6,(z,s)=>b.wall(-.038,4.577,z,s,3.741,tex('gondiSide',0xf0ccb2,(_,i)=>[i===1||i===2?.763:.068,i>1?.83:.484],2.41)),0)
    b.wall(-.032,-.047,0,w,4.721,0x746251)
  }else{
    b.wall(-.047,y,0,w,h-y,image)
    facade(b,w,far)
  }
  if(far)return
  cornice(b,w,8.295,.322,.189,ash)
  cornice(b,w,h-.141,.589,.173,edge)
  cornice(b,w,h-.601,.348,.258,0x6d5849)
  if(side)run(w,6,(z,s)=>{
    const a=.418*s
    b.wall(-.065,.152,z,1.93*a,3.913,tex('gondiGate',0xf9e6cd,null,1.538))
    b.ring(-.119,2.794,z,a+.215,1.863,.338,.163,0x776654,21,0,PI)
    for(const k of pair)b.box(-.129,1.467,z+k*a,.255,2.74,.328,0x7a6654)
    b.box(-.154,.079,z,.434,.153,a*2,ash)
  })
}

// Accessories and the recessed top storey visible in Sailko’s view from
// the north terrace. The roof surfaces themselves come from the city DSM.
function aerials(b,roofAt){
  for(const [x,z,r] of [[18.631,-46.85,.47],[19.467,-46.899,.56],[20.49,-46.979,.396],
    [41.439,-51.749,.492],[43.367,-53.807,.414]]){
    const y=roofAt(x,z)
    if(y===null)continue
    b.cylinder(x,z,y-.33,y+1.453,.046,metal,6)
    b.frame(x,z,2.15,()=>b.disc(.068,y+1.187,0,r,r,r>.551?0xababa9:0x994d31,14))
  }
}
function roofsWest(b,roofAt){
  const y=roofAt(17.418,-43.923)
  if(y!==null){
    b.box(17.418,y+1.049,-43.923,.631,2.627,.654,0xa8623f)
    b.box(17.411,y+2.297,-43.923,.774,.186,.718,ash)
    for(const x of [17.251,17.581])b.cylinder(x,-43.923,y+2.39,y+2.768,.12,0x97624c,8)
  }
  for(const [x,z] of [[22.592,-46.92],[28.593,-48.097]]){
    const base=roofAt(x,z)
    if(base===null)continue
    b.cylinder(x,z,base-.163,base+1.561,.074,ash,7)
    b.cylinder(x,z,base+1.516,base+1.699,.133,edge,7)
  }
}
function hotelRoof(b,roofAt){
  const lower=18.359,x0=36.073,x1=59.884,z=-43.573,y=20.664
  b.box((x0+x1)/2,lower+.041,z+.43,x1-x0+.18,.109,.886,0x85786c)
  b.frame((x0+x1)/2,z,-PI/2,()=>{
    run(x1-x0,5,(u,s)=>{
      b.wall(-.031,lower+.063,u,s,y-lower-.115,tex('gondiRoof',0xddddd9))
      b.box(-.349,lower+.201,u,.43,.316,s-.058,0x675042)
      b.wall(-.572,lower+.069,u,s,.438,tex('gondiRow',0xdad6c6))
      b.box(-.102,y-.039,u,.292,.092,s+.02,edge)
    },0)
  })
  // The service grille and the roof light sit on opposite slopes. Their
  // positions within those planes are estimated from the photographs.
  const roofLight=(r,offset,material)=>{
    const point=(i,j)=>{
      const x=40.927+i*r,z=-46.512+j*r
      return [x,roofAt(x,z)+offset,z]
    }
    b.surface([point(-1,-1),point(1,-1),point(1,1),point(-1,1)],material)
  }
  roofLight(.757,.068,0x8c7266)
  roofLight(.648,.119,0x5d6d76)
  const x=43.994,t=-50.572,h=roofAt(x,t)
  if(h===null)return
  b.box(x,h+.615,t,3.572,2.744,1.842,0xaaa9a2)
  b.wall(x-1.826,h+.334,t,1.691,1.464,0x525b5c)
  for(let i=0;i<16;i++)b.box(x-1.871,h+1.083,t-.752+i*.101,.052,1.467,.025,0x9b9c95)
  for(const l of [x+.283,x+1.416])b.cylinder(l,t+1.678,h-.336,h+3.407,.028,metal,6)
}

export function viaRicasoli(b,far,roofAt){
  if(far)return
  roofsWest(b,roofAt)
  hotelRoof(b,roofAt)
  b.close(()=>aerials(b,roofAt),2)
}
