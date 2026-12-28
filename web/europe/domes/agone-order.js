// Six round shafts on the entrance and the turns, eight flat pilasters
// beneath the two belfries. The corner order is visible on both De Rossi's
// ground plan and the Grandmont view taken from the Four Rivers fountain.
import { PI, tex } from './stonework.js'

const sides=[-1,1],masonry=0xd4cec2
const stone=tex('agStone',0xfffefb,null,1.599)
const square=tex('agGiant',0xfffef9,null,1.482)

function corinthian(b,rectangular){
  const slot=(u,v)=>[.5+u/1.676,(v-14.803)/1.558]
  const leaf=tex(rectangular?'agGiantLeaf':'agAcanthus',0xfffefb,
    ([,y,z])=>slot(z,y),1.884)
  if(rectangular){
    b.box(.158,15.61,0,.685,1.52,1.123,leaf)
    b.box(.096,15.818,0,.9,1.078,1.45,leaf)
    b.box(-.035,16.249,0,.806,.226,1.526,leaf)
  }else{
    b.lathe(0,0,[[14.812,.451],[14.972,.485],[15.107,.503],
      [15.353,.491],[15.735,.612],[16.009,.656],[16.235,.725]],leaf,16)
    b.box(0,16.248,0,1.468,.209,1.484,leaf)
  }
  // Spiral returns of the two volutes, under the abacus.
  const x=rectangular?-.421:-.493
  b.close(()=>{
    for(const s of sides){
      b.ring(x,15.948,s*.503,.178,.218,.038,.148,leaf,12)
      b.disc(x-.077,15.948,s*.503,.151,.181,leaf,12)
      b.disc(x-.158,15.936,s*.511,.056,.062,leaf,7)
      for(const z of [.158,.38]){
        b.lathe(x+.049,s*z,[[15.253,.054],[15.425,.158],[15.604,.128],[15.744,.049]],leaf,7)
      }
    }
  },2)
}
function roundShaft(b){
  const sample=tex('agLean',0xfffefb,([,y,z])=>[.5+z*.886,(y-3.55)/11.337],1.499)
  b.lathe(0,0,[[2.849,.701],[2.993,.708],[3.044,.695],[3.108,.63],[3.138,.581],
    [3.24,.639],[3.32,.61],[3.368,.582],[3.431,.548],[3.488,.58],[3.551,.534]],
    stone,16)
  b.lathe(0,0,[[3.548,.518],[6.673,.523],[10.496,.493],[14.837,.445]],sample,20)
  corinthian(b,false)
}
function pilaster(b){
  const foot=tex('agGiantFoot',0xfffdf9,([,y,z])=>[.5+z/1.543,(y-2.869)/1.116],1.541)
  b.box(.21,9.337,0,.583,11.062,.993,square)
  const profile=[[2.815,1.366,.353],[3.045,1.36,.341],[3.134,1.218,.233],[3.344,1.351,.334],
    [3.442,1.349,.311],[3.592,1.27,.245],[3.663,1.111,.193],[3.772,1.186,.224],
    [3.815,1.048,.169],[3.892,.99,.077]]
  let prev
  for(const [y,w,d] of profile){
    const row=[[.467,y,-w/2],[-d,y,-w/2],[-d,y,w/2],[.467,y,w/2]]
    if(prev)for(let i=0;i<3;i++)b.surface([prev[i],prev[i+1],row[i+1],row[i]],foot)
    prev=row
  }
  corinthian(b,true)
}
function towerLight(b,s){
  const h=12.649,w=3.909
  const m=tex(s>0?'agWindow':'agWindowL',0xfffdf9,
    ([,y,z])=>[.5+z/w,(y-2.927)/h],1.817)
  b.wall(-.039,2.927,0,w,h,m)
  // Tall rectangular sash above a separate pointed grille. Four open
  // balusters either side of the broad centre post on the balcony.
  for(const sign of sides){
    b.box(-.113,6.144,1.048*sign,.321,6.451,.331,m)
    b.box(-.119,11.493,1.026*sign,.351,3.921,.298,m)
    b.box(-.176,13.013,1.044*sign,.455,.568,.463,m)
    b.beam([-.261,14.054,sign*1.537],[-.261,15.298,0],.158,m,.406,[1,0,0])
    b.beam([-.203,13.951,sign*1.391],[-.203,15.054,0],.073,m,.283,[1,0,0])
  }
  b.box(-.174,14.031,0,.372,.14,3.246,m)
  b.box(-.096,13.098,0,.239,.174,2.513,m)
  b.box(-.104,11.139,0,.158,.119,1.564,m)
  b.box(-.074,11.304,0,.087,3.109,.082,m)
  b.ring(-.135,6.61,0,.859,.993,.131,.287,m,16,0,PI)
  for(const l of [7.881,8.291,9.161]){
    const d=l<8?.627:.683
    b.box(-d/2,l,0,d,l===8.291?.319:.139,3.161,m)
  }
  for(const z of [-1.248,0,1.248])b.box(-.391,8.683,z,.533,.959,.226,m)
  b.close(()=>{
    for(const a of sides)for(let i=0;i<4;i++){
      // Depth casts a real shadow in the reveal. No repetition of the
      // adjacent window on the curved tower side.
      const z=(.253+.247*i)*a
      b.lathe(-.522,z,[[8.396,.084],[8.619,.077],[8.704,.051],
        [8.834,.093],[9.091,.064]],stone,7,0,false)
    }
  },2)
}
export function lowerOrder(b,curve){
  for(const s of sides){
    for(const z of [3.147,5.292,11.058]){
      const turn=z>10,x=turn?curve(z)-.164:-.221
      b.frame(x,s*z,turn?s*.501:0,()=>{
        if(turn){
          b.box(.117,2.121,0,1.812,1.511,1.571,stone)
          b.box(.115,2.756,0,1.887,.165,1.736,stone)
        }
        roundShaft(b)
      })
    }
    for(const at of [12.932,15.037,20.009,22.149]){
      b.frame(-3.088,s*at,0,()=>pilaster(b))
    }
    // The dressed lower course turns behind the railing. Mask the
    // lowest strip of the overview where the crowd hid the masonry.
    const turn=tex('agBase',0xfdfbf7,null,1.591)
    for(const [y,h,w,d]of [[1.277,2.648,9.704,.51],[2.639,.148,9.917,.616],[2.781,.179,10.029,.715]]){
      b.box(-2.719,y,s*17.602,d,h,w,y>2.7?masonry:turn)
    }
    for(let j=0;j<4;j++){
      const m=tex(j<2?'agBlock':'agBase',0xfffffa,null,j===1?1.664:1.528)
      const z=s*(12.75+2.426*(j+.5)),p=j%2
      b.surface([[-2.981,-.018,z-1.214],[-2.981,-.018,z+1.214],
        [-2.981,2.58,z+1.214],[-2.981,2.58,z-1.214]],m,
        [[p,0],[1-p,0],[1-p,1],[p,1]])
    }
    b.frame(-2.719,s*17.46,0,()=>towerLight(b,s))
    for(const z of [12.938,15.043,20.018,22.117])b.box(-2.897,16.42,z*s,.808,.217,1.632,stone)
  }
}
