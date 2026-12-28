// Knops and return leaves above the lower tracery. The near and far rows
// are distinct on Zairon's Strebewek 10 (south), e.g. the stacked collared
// drum in front of a round bud on the right. Read from the outer spire
// towards the nave. A dot retains the nearest legible profile on that rail.
// R: front-facing rosette, P: palm, C: rolled collar, B: textured bud,
// O: oval boss. The other bays use the visible stretch of Strebewek 04.
import {TAU,curve,marble,trim,lintel,CARVE} from './stone.js'

const forms={
  // Moser c, two sides of the north seventh bay. Only the first
  // heads can be read. Reuse a neighbouring profile where obscured.
  north59:'PBPRO R..................',
  north69:'PBROB BPRPO..............',
  near30:'.CPOP CPOBO BOCOR CPORO PCRBC .',
  near40:'.BOOP OORBP OCOOP BOBOP BROBB B',
  far30:'.CCPR PCOOO RCOOP BOBRO O.... .',
  far40:'BOOBO BBOOP POROP OOPBO R.... .',
  common:'POCBO RPBRO RPBRO RPBRB RBOOP P'
}
const sides=[-1,1]
const ring=(n,fn)=>Array.from({length:n},(_,i)=>fn(TAU*i/n,i))

// The carved face stands in a vertical plane. Both sides run into the
// projecting rim so the petals also read in silhouette over the walkway.
function rosette(b,x,y,n){
  const rows=[]
  for(const s of sides){
    const cheek=[[.011,.087,0],[.028,.082,0],[.036,.053,.003],[.065,.09,.014],[.093,.043,.022]]
    if(s>0)cheek.reverse()
    for(const [r,z,lobe] of cheek){
      rows.push(ring(2*n,(a,k)=>{
        const f=k%2?-1:1,q=r+f*lobe
        return [x+Math.cos(a)*q,y-Math.sin(a)*q,s*(z+f*lobe)]
      }))
    }
  }
  b.skin(rows,marble,CARVE)
  for(const s of sides)b.rod([x,y,.07*s],[x,y,.094*s],.022,trim,6,0,CARVE)
}

// Three overlapping blades. Their side tips fold back from a central
// spine instead of terminating in a single conical cap.
function palm(b,x,y){
  for(const s of [-1,0,1]){
    const path=s?
      [[-.103,.033,0,.034],[-.049,.029,.023,.054],[.012,.037,.059,.062],
       [.044,.031,.077,.047],[.059,.02,.089,.028],[.038,.004,.11,.007]]:
      [[-.098,.039,0,.036],[-.043,.048,0,.065],[.04,.057,0,.079],
       [.069,.049,0,.063],[.094,.031,0,.047],[.126,.003,0,.004]]
    b.skin(path.map(([u,w,d,z])=>ring(8,(a,k)=>[
      x+d*s+w*Math.cos(a),y+u,z*Math.sin(a)*(k%2?.71:1)
    ])),s?marble:trim,CARVE)
  }
}

function bud(b,x,y,seed){
  // Alternate the scale tips around the boss. Keep the smoother ovals
  // distinct from the deeply cut pine-cone pattern nearest the gallery.
  const profile=seed?
    [[-.108,.037,0],[-.073,.066,0],[-.061,.074,.013],[-.048,.079,0],
     [-.025,.087,.019],[-.01,.083,0],[.009,.09,.021],[.024,.085,0],
     [.042,.084,.018],[.058,.068,0],[.073,.064,.014],[.085,.041,0],[.097,.008,0]]:
    [[-.108,.043,0],[-.083,.061,.003],[-.033,.083,.008],[.028,.091,.011],
     [.06,.081,.01],[.092,.043,.004],[.107,.007,0]]
  b.skin(profile.map(([h,r,d],j)=>ring(seed?16:12,(a,k)=>{
    const f=(k%2?-1:1)*(seed&&j%4===2?-1:1),q=r+f*d
    return [x+q*Math.cos(a),y+h-.37*f*d,q*Math.sin(a)]
  })),marble,CARVE)
  const top=seed?.095:.105
  b.shaft(x,y+top,0,[[0,.015],[.01,0]],6,trim,0,CARVE)
}

function knop(b,x,y,kind,i){
  if(kind==='R')rosette(b,x,y,i%3?6:8)
  else if(kind==='P')palm(b,x,y)
  else if(kind==='C'){
    const rolls=[[-.113,.051],[-.079,.073]]
    for(const h of [-.059,-.003,.053]){
      rolls.push([h,.091],[h+.021,.09],[h+.029,.067,lintel])
    }
    b.shaft(x,y,0,[...rolls,[.096,.043],[.096,0]],8,marble,TAU/16,CARVE)
  }else bud(b,x,y,kind==='B')
}

// The outer sweep joins its neighbour at the bottom of the U. Each
// inner lip curls back upwards and ends in a little leaf, not a ball.
function hollow(b,i,point,at){
  const valley=point(.5,.039)
  for(const s of sides){
    const root=at(i+(s>0?1:0))
    const r=(t,h)=>[root[0]-s*t,root[1]+h]
    const path=curve(r(.029,.325),r(.031,.147),point(.5+s*.212,.042),valley,6)
    // Chamfer the two lips independently to retain the lit arris
    // against the shadow of the inner return in an oblique view.
    b.skin(path.map(([x,y],k)=>{
      const p=path[Math.max(0,k-1)],q=path[Math.min(path.length-1,k+1)]
      const dx=q[0]-p[0],dy=q[1]-p[1],n=s/Math.hypot(dx,dy)
      return [[-.033,-.034],[-.016,-.055],[.023,-.05],
        [.029,.03],[.015,.055],[-.024,.05]]
        .map(([r,z])=>[x+r*dy*n,y-r*dx*n,z*s])
    }),marble,CARVE)
    const tip=point(.5+s*.14,.16)
    b.band(curve(valley,point(.5+s*.135,.049),point(.5+s*.193,.122),tip,5),
      0,.017,.076,lintel,CARVE)
    const [x,y]=tip
    b.shaft(x,y,0,[[-.025,.019,lintel,.036],[.004,.033,marble,.055],
      [.029,.023,trim,.04,-s*.018],[.038,0,trim,0,-s*.052]],6,marble,0,CARVE)
  }
}

export function rakingCrown(b,row,at,point,extra=0,start=-4){
  const sequence=forms[row].replaceAll(' ','')
  const north=row.startsWith('north')
  const end=(north?19:21)+extra
  const height=north?.992:row==='common'?.605:.685
  let kind=sequence[0]==='.'?sequence[1]:sequence[0]
  for(let i=start;i<=end;i++){
    const [x,y]=at(i)
    if(sequence[i+4]&&sequence[i+4]!=='.')kind=sequence[i+4]
    if(north&&i>(row==='north59'?1:5))kind=forms.common.replaceAll(' ','')[i+4]
    if(b.level===1){
      b.pin(x,y-.036,0,height,.049,.04,marble,4,CARVE)
      const profile=kind==='C'?[[-.095,.056],[-.056,.089],[.069,.089],[.091,0]]:
        kind==='P'?[[-.091,.033],[.026,.109],[.088,.051],[.126,0]]:
        [[-.091,.038],[.011,.103],[.08,.064],[.105,0]]
      b.shaft(x,y+height,0,profile,6,lintel,0,CARVE)
      if(i<end)b.band([[x,y+.235],point(i+.16,.092),point(i+.5,.043),
        point(i+.84,.092),[at(i+1)[0],at(i+1)[1]+.235]],0,.034,0,marble,CARVE)
      continue
    }
    b.shaft(x,y,0,[[-.046,.058],[.019,.065],[.067,.052],[height-.109,.046],
      [height-.091,.054],[height-.064,.052],[height-.037,.04]],8,marble,TAU/16,CARVE)
    knop(b,x,y+height,kind,i)
    if(i<end)hollow(b,i,(u,h)=>point(i+u,h),at)
  }
}
