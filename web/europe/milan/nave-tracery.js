// Six openings between the high pinnacles of the west arm. Dimensions
// here are metres before the instance scales of the other balustrades.
// Zairon, Nordseite 1 and 2. See scripts/europe/milan/flank/ridge.py.
// The silhouette is measured. Axial depth and sheltered faces are estimates.
import {curve,marble,trim,lintel,CARVE} from './stone.js'
import {naveRail,eaveHeight} from './nave-frame.js'
import {relief} from './finials.js'

const sides=[-1,1], grey=0xbdb5af, soft=0xd0c7bf
const head=naveRail.palm-eaveHeight
const peak=naveRail.post-eaveHeight-.041
const top=naveRail.aperture-eaveHeight
const rail=naveRail.rail-eaveHeight-.182
const spring=head-3.103
const oct=Math.PI/8
const step=naveRail.pitch/2
const lip=step-.386

// Three consecutive profiles on Dach Falconatura 5. Their sequence and
// their widths on this run are estimates. Keep the photographed surface
// separate from the plinth so the whole opening can still be instanced.
export function naveFlower(b,j,pine){
  relief(b,(pine?'cone':'plume')+j,0,pine?peak+.041:head,0,
    pine?[.421,.441,.452][j]:[.418,.478,.51][j],pine?1.422:.744,pine?.176:.14)
}

function crest(b){
  b.shaft(0,head-.955,0,[[0,.115],[.062,.122],[.084,.185],[.162,.208],
    [.194,.216],[.219,.219],[.225,0]],4,lintel,Math.PI/4,CARVE)
}

export function highPost(b){
  const r=lip/Math.cos(oct), base=rail-.039
  // The carved hood below each cone returns over the top of the post.
  const h=peak-base
  b.shaft(0,base,0,[[0,r],[spring-base,r],[spring-base+.117,.157],
    [h-1.371,.148],[h-1.343,.155],[h-1.339,0]],8,marble,oct,CARVE)
}

// Projected from the square, the small inside ribbon turns twice over
// almost a metre. It is separated from the voussoirs by two open eyes.
function ribbon(b,s){
  const n=b.level===2?5:2
  const p=(x,y)=>[x*s,head-y]
  const arc=[p(.398,3.124)]
  const bend=(a,c,e)=>arc.push(...curve(arc.at(-1),p(...a),p(...c),p(...e),n).slice(1))
  bend([.27,2.994],[.13,3.023],[.134,2.941])
  bend([.129,2.895],[.191,2.856],[.184,2.805])
  bend([.175,2.709],[.122,2.681],[.077,2.649])
  arc.push(p(.076,2.587))
  bend([.139,2.554],[.137,2.498],[.094,2.432])
  arc.push([0,top-.054])
  b.band(arc,0,.009,.028,soft,CARVE)
  if(b.level===2)for(const d of sides)b.band(arc,d*.014,.005,.006,trim,CARVE,false)
}

export function highOpening(b){
  for(const s of sides){
    // Cross sections of the sloped moulding. Fold both faces around the
    // ridge so that they catch direct light at different times of day.
    let last
    for(const [y,inner,seam,outer] of [[spring,.386,.48,step],
      [spring+.11,.349,.45,.565],[top-.061,0,.147,.319],[head-1.297,0,.049,.136],
      [head-.799,0,.031,.072]]){
      const half=d=>[[inner,.059],[seam-.025,.128],[seam,.162],[outer-.022,.122],[outer,.089]]
        .map(([x,z])=>[s*x,y,z*d])
      const ring=half(1).concat(half(-1).reverse())
      if(last)for(let i=0;i<10;i++){
        if(i===9&&!last[0][0]&&!inner)continue
        const j=(i+1)%10
        const col=i===9||i===4?grey:i===1||i===7?trim:i===3||i===5?soft:marble
        b.face(...(s<0?[last[j],last[i],ring[i],ring[j]]:[last[i],last[j],ring[j],ring[i]]),col,CARVE)
      }
      if(!last||y>head-.8)for(let j=0;j<4;j++)b.face(ring[j],ring[j+1],ring[8-j],ring[9-j],lintel,CARVE)
      last=ring
    }
    ribbon(b,s)
    for(const [j,h] of [2.563,2.252,1.966,1.684,1.369,1.096].entries()){
      const r=[.874,.893,.841,.773,.683,.612][j]
      const a=.047+(h-.799)*.26-(j===5?.028:j===4?.015:0)
      const v=(x,y,z)=>[s*(a+x*r),head-h+y*r,z]
      b.sweep([v(-.052,-.078,0),v(.008,-.037,0),v(.069,.026,0),v(.042,.058,0),v(.006,.018,0)],
        [.014,.042,.048,.036,.011],lintel,CARVE,5)
      if(b.level!==2)continue
      for(const d of sides){
        b.sweep([v(-.069,-.162,d*.113),v(-.027,-.081,d*.133),v(.021,-.018,d*.117),
          v(.056,.031,d*.079),v(.032,.056,d*.044),v(.011,.024,d*.041)],
          [.006,.021,.029,.032,.024,.005],trim,CARVE,5)
      }
    }
  }
  crest(b)
}
