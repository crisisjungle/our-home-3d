// The portrait on the Tycho Brahe slab follows the historical illustration.
// The inscription above it and the separate dark grave cover are photographed.
// Do not transfer the greyscale illustration to the floor.
import { PI,tex,frame } from '../domes/stonework.js'
import { mix,signs,iron,stone } from './masonry.js'
import { traced,bronze,gold } from './carving.js'
import { axes } from './plan.js'

const red=0x833f2e,black=0x39231e,rock=0x734331
function slab(b){
  const image=tex('memorial',0xcd9277,null,.943)
  const s=.002572
  const body=traced(b,image,492,887,0,.054,0,s,rock)
  b.box(.065,1.177,0,.286,2.345,1.289,rock)
  b.wall(-.086,.054,0,492*s,887*s,image,.756)
  body.statue([[59,213,261],[71,199,268],[86,193,274],[107,189,276],[122,194,276],
    [148,187,278],[164,169,293],[179,141,323],[192,128,346],[219,120,353],
    [258,143,317],[323,152,308],[364,154,317],[397,151,323],[431,138,321],[493,148,327],[561,154,323]],
  .092,.094,red,1.43)
  body.statue([[184,135,178],[205,122,171],[248,110,171],[282,101,152],
    [326,94,146],[353,89,163],[389,91,149],[416,85,134],[438,77,124],[475,81,112]],.089,.112,rock,1.27)
  body.statue([[184,293,343],[206,314,360],[241,308,372],[288,312,361],
    [338,320,371],[378,338,386],[442,357,409],[465,334,375],[494,324,348]],.091,.106,rock,1.27)
  body.statue([[433,102,139],[458,92,153],[482,86,161],[517,94,161],[538,111,136]],.077,.109,rock)
  for(const [l,r,base]of [[168,222,181],[242,319,273]]){
    body.statue([[522,l,r],[581,l+1,r+9],[614,l+13,r+10],[687,l+15,r+11],
      [752,l+29,r+2],[775,l+21,r+16],[815,base+10,r+4]],.049,.096,rock)
  }
  for(const s of signs)b.box(.048,1.158,s*.665,.312,2.297,.083,black)
  b.box(.04,2.396,0,.341,.14,1.442,black)
  b.box(.014,.092,0,.473,.12,1.543,rock)
  b.wall(-.156,2.407,0,1.053,.225,'tychoPlinth')
  b.box(.01,3.474,0,.281,1.559,1.533,black)
  b.wall(-.146,2.717,0,1.182,1.514,'tychoTop')
  frame(b,-.179,2.683,0,1.331,1.618,.092,.096,rock)
  for(const s of signs){
    b.cylinder(-.198,s*.717,2.728,4.215,.076,black,8)
    for(const h of [2.819,4.161])b.cylinder(-.19,s*.716,h,h+.049,.108,rock,8)
  }
  for(const [h,w,d]of [[2.6,1.601,.525],[2.716,1.808,.442],[4.263,1.592,.357],[4.357,1.843,.592]]){
    b.box(-.019,h,0,d,.087,w,black)
  }
}

function flag(b){
  // The Dannebrog and its folded white cross are visible at 05:13 in ČT.
  b.cylinder(-.104,-.963,.02,3.614,.024,0x735334,8)
  b.bead(-.104,3.65,-.963,.055,gold,8,.092)
  const at=(u,v)=>[-.122-u*(.273+.087*Math.sin(v*PI))+.051*Math.sin(14*u+v),
    3.463-1.917*v-.224*u,-.967-u*.441+.063*Math.cos(15*u+2*v)]
  for(const [u0,u1]of [[0,.396],[.396,.588],[.588,1]]){
    for(const [v0,v1]of [[0,.263],[.263,.388],[.388,1]]){
      b.grid(6,4,(u,v)=>at(mix(u0,u1,u),mix(v0,v1,v)),
        u0===.396||v0===.263?0xf9eee6:0xbe202d)
    }
  }
}

export function memorial(b){
  b.frame(axes[4],4.569,PI/2,()=>{
    slab(b)
    flag(b)
  })
  const x=37.236,z=2.827
  const tile=[[x-1.023,.009,z-.531],[x-1.023,.009,z+.531],
    [x+1.023,.009,z+.531],[x+1.023,.009,z-.531]]
  b.surface(tile,0x484444)
  b.surface(tile.map(([u,y,v])=>[u,y+.007,v]),'tycho')
}

export function stations(b){
  // The small instrument under the south window, behind the pulpit.
  b.frame(26.325,12.726,PI/2,()=>{
    b.box(.012,.739,0,.694,1.468,2.189,black)
    b.box(.014,1.73,0,.596,1.177,1.947,black)
    const casework=traced(b,'smallOrgan',105,114,-.362,.978,0,.0213,rock)
    casework.section([[41,44,60],[53,36,70],[61,21,89],[82,3,100],[105,8,99],[113,10,94]],.396)
    for(const t of signs){
      casework.statue([[45,t<0?17:84,t<0?24:91],[57,t<0?9:73,t<0?26:98],
        [73,t<0?1:78,t<0?25:103]],.108,.03,bronze)
    }
    for(const i of [-1,0,1])for(let k=-3;k<=3;k++){
      const x=-.417,z=i*.571+k*.041,h=2.13+.311*(1-Math.abs(i))-.121*Math.abs(k)
      b.cylinder(x,z,1.431,h,.019,0xa79a7d,6)
    }
    for(const s of signs)b.box(-.343,1.64,s*.851,.128,1.401,.106,rock)
    for(const h of [.931,.985,1.346])b.box(-.064,h,0,.746,.047,2.176,bronze)
  })
  // Pairs separated by one of the fluted sandstone vault responds.
  for(const [s,k,ids]of [[-1,3,['stationIII','stationII']],[1,2,['stationXII','stationXI']],[1,3,['stationXIV','stationXIII']]]){
    b.frame(axes[k],s*13.162,s*PI/2,()=>{
      for(let i=0;i<2;i++){
        const u=(2*i-1)*1.121
        b.box(.012,3.264,u,.104,1.877,1.296,0x6e5441)
        b.wall(-.059,2.359,u,1.233,1.8,ids[i])
        frame(b,-.051,2.336,u,1.297,1.852,.043,.044,gold)
        b.disc(-.086,4.19,u,.221,.174,0x64241f,14,0,PI)
        b.ring(-.104,4.19,u,.238,.192,.029,.022,bronze,14,0,PI)
        b.box(-.075,4.507,u,.041,.309,.043,gold)
        b.box(-.075,4.537,u,.041,.037,.184,gold)
      }
    })
  }
}
