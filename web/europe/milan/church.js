import {base as northBase,deckZ,scale as reduction,sill as northSill} from './north-frame.js'
import {atticBase,atticDrop,walkLevel} from './attic-frame.js'
import {northPier,northReturn} from './north-facade.js'
import {apseCrest} from './apse.js'
import {apsePiers} from './apsePiers.js'
import {inclinedWindow} from './inclined.js'
import {inclined} from '../inside/ambulatory/facets.js'
import opening from '../inside/ambulatory/opening.json' with {type:'json'}
import {visconti} from './visconti.js'
import {Stone,HALF,TAU,arch,marble,trim,lintel,shade,ROOF} from './stone.js'
import {eaves,windowBay,crest,pier,aedicule,sideWindow} from './carving.js'
import {figure} from './statues.js'
import {flyer,attendants,balustrade,pitch,ridge,galleryFigures,upperGallery} from './terraces.js'
import {locations,spires,mainSpire,crossing} from './spires.js'
import {westFront} from './west.js'
import {steps} from './apron.js'
import {returnStairs,stair} from './scala.js'
import {clerestory} from './roofline.js'
import {falconatura,naveScreen} from './falconatura.js'
import {eaveHeight} from './nave-frame.js'
import {ridgeEnd} from './ridge-end.js'
import {naveWalk,roofPlane} from './nave-roof.js'
import {chapel} from './transept.js'
import {lateral} from './lateral.js'

export const sites=locations()
const aisle=9.6, lower=25.36, middle=32.78, upper=45.98
function ledge(b,w,y,z=0){
  b.box(0,y-.34,z+.04,w,.68,.32,lintel)
  b.box(0,y-.526,z+.03,w,.14,.59,trim)
  if(b.level)b.box(0,y+.021,z+.039,w,.102,.487,trim)
}
function strip(b,x1,z1,x2,z2,bottom,top){
  const w=Math.hypot(x2-x1,z2-z1)
  const a=Math.atan2(z1-z2,x2-x1)
  b.at((x1+x2)/2,0,(z1+z2)/2,a,v=>{
    v.box(0,(bottom+top)*.5,-.369,w+.033,top-bottom,.738,marble)
    ledge(v,w,top)
  })
}
function outside(b,north=false){
  ledge(b,aisle,4.011)
  ledge(b,aisle,1.269)
  eaves(b,0,north?northSill:lower,0,aisle,8)
  if(b.level){
    b.box(0,4.559,.138,6.386,.237,.463,trim)
    for(const sign of [-1,1]){
      const u=sign*3.398
      b.box(u,north?13.821:14.066,.032,.429,north?19.962:20.452,.435,marble)
      b.pin(u,4.353,.251,north?19.459:20.015,.128,.107,trim,6)
      for(const y of [7.07,14.14,21.24])aedicule(b,u,y,.316,1.273)
    }
    for(let j=-3;j<=3;j++){
      const x=j*1.115
      b.band(arch(x,23.468,1.116,.766,3),.073,.106,.168,marble)
      if(b.level===2)b.pin(x+.561,22.868,.104,1.426,.11,.103,lintel,5)
    }
  }
}
function middleClerestory(b,north=false){
  windowBay(b,0,27.62,0,2.413,3.803,2)
  ledge(b,aisle,31.95)
  if(b.level){
    b.box(0,middle+.181,.005,aisle,.623,.344,lintel)
    if(north){
      b.box(0,middle+.302,.303,aisle,.481,.721,lintel)
      balustrade(b,0,middle+.535,.625,aisle,true)
    }else balustrade(b,0,middle+.471,.025,aisle)
  }
}
function flank(b,x,z,a,w,y,ground=0,c=marble){
  b.at(x,0,z,a,v=>{
    v.box(0,(y+ground)*.5,-1,w,y-ground,2,c)
    if(ground<=0){ledge(v,w,1.293);ledge(v,w,4.019)}
  })
}
function buttress(b,x,z,a,w=2.087,h=lower){
  b.repeat('扶壁 '+w+'×'+h,x,0,z,a,v=>pier(v,0,0,0,w,h,3.273))
  if(!b.level)return
  for(const y of [7.3,16.7,25.6]){
    if(y+4>h)continue
    figure(b,x+Math.sin(a)*2.084,y,z+Math.cos(a)*2.084,2.048,a,'robe',y<10?'hand':'folded')
  }
}
function pair(b,x,z,a,tier=false,length=9.6,bay=0){
  const rise=tier?6.423:7.793
  const north=!tier&&z<0
  const aScale=north?reduction:1
  const start=tier?middle:north?northBase:lower
  if(north)z=deckZ(z)
  const face=!tier&&z<0?(bay===5?-1:bay===6?1:0):0
  const near=north&&bay===4
  const key=(tier?'上层飞扶壁 ':'下层飞扶壁 ')+length+(face?' 北'+bay:near?' 北五内':north?' 北坡':'')
  b.repeat(key,x,start,z,a,v=>flyer(v,length,rise,tier,face,north,near),aScale,aScale,aScale)
  b.at(x,start,z,a,v=>attendants(v,length,rise,tier,bay,z<0),aScale,aScale,aScale)
}
function clerestoryBay(b,x,z,a,stair=0,nave=false){
  if(nave){
    // The stair and lower sill share the datum of the middle gallery.
    // The fascia above the long lights meets the measured nave eave.
    const sill=35.27,k=(eaveHeight-sill+atticDrop)/(upper-sill)
    b.repeat(stair?'西端阁窗 '+stair:'中殿高窗',x,sill*(1-k)-atticDrop,z,a,v=>clerestory(v,stair),1,k,1)
    b.at(x,0,z,a,naveScreen)
    return
  }
  b.repeat(stair?'西端阁窗 '+stair:'中殿高窗',x,0,z,a,v=>clerestory(v,stair))
  b.at(x,0,z,a,v=>falconatura(v,upper,.014))
}
function naves(b){
  // Start the solid core behind the two open side entries. The central
  // and outer bronze doors remain closed in the measured daylight view.
  // Stop behind the glass. lateral() supplies both perforated faces.
  for(const s of [-1,1]){
    const cap=s<0?northBase:lower
    b.box(40.05,(cap-1.39)*.5,s*14.615,76.7,cap+1.15,29.23)
  }
  b.box(1.61,4.815,0,.18,12.17,58.46)
  // West glass is at x=.636, 1.011 or 1.667. Retain the door backs
  // and the walls under the cornice, offset only the solid above them.
  b.box(.76,4.815,0,1.52,12.17,23.69)
  b.box(.76,8.907,0,1.52,3.986,59.52)
  b.box(2.125,18.0615,0,.85,14.323,59.52)
  for(const s of [-1,1]){
    b.box(.76,4.815,s*22.68,1.52,12.17,14.16)
    b.box(.85,18.0615,s*28.68,1.7,14.323,2.16)
  }
  b.box(40.05,28.049-atticDrop*.5,0,76.7,9.258-atticDrop,38.628)
  // Twin stair portals at the western extremity of the two attic walls.
  // Leave a real return behind each lintel instead of covering a box.
  const ceiling=eaveHeight-.115
  b.box(45.296,(25.495+ceiling)*.5,0,85.392,ceiling-25.495,19.237)
  b.box(111.315,35.68,0,46.65,20.37,19.237)
  for(const [lo,hi,depth] of [[25.495,stair.upper,19.237],[stair.upper,stair.lintel,16.691],[stair.lintel,ceiling,19.237]])
    for(const sign of [-1,1]){
      const half=(depth/2-4.33)/2
      b.box(1.3,(lo+hi)*.5,sign*(4.33+half),2.6,hi-lo,2*half)
    }
  b.box(2.15,35.68,0,.9,20.37,8.66)
  // Central nave, stepped side aisles and the choir. The crossing is
  // interrupted by an octagonal lantern and the two transept roofs.
  for(const s of [1,-1]){
    const side=s===1?0:Math.PI
    if(s<0){
      // Keep the grade measured on the two rows, continuing it to
      // the inner wall. Only the length above the last row is inferred.
      const run=(-19.229-deckZ(-29.78))/reduction
      b.at(0,northBase-lower*reduction,deckZ(0),0,
        t=>pitch(t,.73,78.43,lower,lower+run*1.959/10.551,-29.78,-29.78+run),1,reduction,reduction)
    }else pitch(b,.73,78.43,lower,27.319,29.78,19.229)
    pitch(b,.73,78.439,atticBase,34.912-atticDrop,s*19.325,s*9.56)
    roofPlane(b,s)
    pitch(b,107.236,134.64,upper,48.2,s*9.64,s*.917)
    for(let j=0;j<8;j++){
      const x=11.2+9.6*j
      if(s>0||j===7)b.repeat(s<0?'侧廊大窗 北八':'侧廊大窗',x-4.8,0,s*29.76,side,v=>outside(v,s<0))
      const northRail=s<0&&j<6
      b.repeat(northRail?'北廊上窗与石栏':'侧廊上窗 · 西臂',x-4.8,-atticDrop,s*19.314,side,v=>middleClerestory(v,northRail))
      if(s<0)b.at(x-4.8,northSill,deckZ(-29.791),side,v=>falconatura(v,-.1,0,true,j===6),
        reduction,reduction,reduction)
      else b.at(x-4.8,0,29.76,side,v=>falconatura(v,lower+.375,.031,true))
      clerestoryBay(b,x-4.8,s*9.62,side,j?0:s,true)
      if(j<7){
        if(s<0)b.repeat('北侧廊扶壁 '+j,x,0,-29.76,side,t=>northPier(t,j))
        else buttress(b,x,s*31.126,side)
        pair(b,x,s*31.18,s*HALF,false,11.95,j)
      }
      b.repeat('上层飞扶壁与穿廊',x,atticBase,s*19.24,s*HALF,upperGallery)
      b.at(x,atticBase,s*19.24,s*HALF,v=>galleryFigures(v,s))
    }
    b.repeat('西端登顶梯 '+s,0,0,0,0,v=>returnStairs(v,s))
    if(s<0)b.repeat('西北双垛',-.07,0,-32.962,side,northReturn)
    else b.repeat('正门转角',-.07,0,s*32.962,side,t=>{
      for(const k of [-1,1]){
        const x=k*1.354
        t.box(x,11.926,.031,2.75,25.407,.237,marble)
        pier(t,x,0,.104,2.719,24.753,.482)
        if(t.level){
          for(const y of [7.37,16.713])aedicule(t,x,y,.886,1.536)
          t.band(arch(x,23.137,2.786,1.58,4),.43,.109,.252,trim)
        }
      }
    })
    clerestoryBay(b,121.6,s*9.62,side)
    clerestoryBay(b,131.2,s*9.62,side)
    if(b.level){
      if(s<0){
        const y=walkLevel
        // Widen the slab only within each projecting stone return.
        // The main passage and both openings beside the shaft stay clear.
        for(let j=0;j<5;j++){
          const x=11.2+j*9.6
          b.box(x,y-.213,-20.139,2.067,.424,.679,lintel)
          b.face([x-1.033,y,-20.478],[x-1.033,y,-19.811],[x+1.033,y,-19.811],[x+1.033,y,-20.478],
            trim,ROOF,[[0,0],[0,.678],[1.7,.678],[1.7,0]])
        }
        b.box(30.515,y-.212,-19.341,57.172,.418,.941,lintel)
        b.face([1.929,y,-19.811],[1.929,y,-18.871],[59.101,y,-18.871],[59.101,y,-19.811],
          trim,ROOF,[[0,0],[0,1],[47.13,1],[47.13,0]])
      }
      // The strips along the first aisle are level where the roof walk
      // passes through the cusps. The unbroken rail is a metre higher.
      // Level tread spans two long slabs. A jog recessed beside a pinnacle
      // lets the path clear its projecting base.
      const outer=s<0?[-deckZ(-28.687),northSill,2.14*reduction]:[28.687,lower+.475,2.14]
      for(const [z,y,w] of [outer,[17.886,walkLevel,1.97]]){
        const xn=z>20?77.12:76.877
        const l=1.929
        b.box((l+xn)*.5,y-.237,s*z,xn-l,.469,w,lintel)
        const a=s*z-w*.5,k=s*z+w*.5
        b.face([l,y,a],[l,y,k],[xn,y,k],[xn,y,a],trim,ROOF,[[0,0],[0,2],[(xn-l)/1.213,2],[(xn-l)/1.213,0]])
      }

    }
  }
  naveWalk(b)
  ridgeEnd(b)
  ridge(b,107.289,134.64)
  lateral(b,true)
  for(const s of [-1,1])b.box(1.364,2.17,s*30.914,2.721,5.317,2.602,marble)
}
function cap(b,x,z,w,h){
  // Octagonal lanterns above the two sacristies.
  b.shaft(x,h,z,[[0,w],[1.04,w],[1.18,w*1.036],[1.391,w],[2.27,w*.328],[2.723,0]],8,shade,Math.PI/8)
  if(b.level)for(let i=0;i<8;i++){
    const a=TAU*(i+.5)/8
    b.rod([x+w*Math.cos(a),h+1.329,z+w*Math.sin(a)],[x,h+2.721,z],.076,marble,4)
  }
}
function transepts(b){
  lateral(b,false)
  b.box(crossing,(middle-1.284)/2,0,38.414,middle+1.024,79.914)
  b.box(crossing,38.301,0,19.246,15.17,79.903)
  for(const s of [1,-1]){
    const face=s>0?0:Math.PI
    // North and south arms have three naves, not the five of the west arm.
    b.at(crossing,0,0,-s*HALF,v=>{
      for(const side of [-1,1]){
        const a=side===1?0:Math.PI
        pitch(v,9.62,40.03,upper,48.2,9.653*side,.92*side)
        pitch(v,19.223,40.03,middle,34.928,19.265*side,9.585*side)
        for(const j of [0,1]){
          clerestoryBay(v,24+j*9.6,side*9.63,a)
          pair(v,19.2+j*9.6,side*19.24,side*HALF,true)
        }
        v.repeat('十字翼西与东侧',34.303,0,19.209*side,a,q=>{
          ledge(q,10.981,4.011);ledge(q,10.981,1.27)
          eaves(q,0,middle,0,10.981,9)
          crest(q,0,middle,0,10.981,3.34,9)
        })
        buttress(v,29.32,side*20.585,a,2.079,middle)
      }
      ridge(v,9.6,39.72)
    })
    b.at(crossing,0,s*39.958,face,v=>{
      for(const k of [-1,1]){
        eaves(v,k*14.4,middle,0,9.6,8)
        crest(v,k*14.4,middle,.028,9.44,3.19,8)
        v.box(k*8.83,21.831,.311,3.875,43.867,1.435,marble)
        buttress(v,k*9.6,1.135,0,2.26,upper)
        buttress(v,k*20.443,.188,0,2.85,middle)
        v.box(k*19.229,16.01,-1.426,2.172,33.197,4.31,marble)
        v.box(k*14.48,.954,.489,9.837,4.117,1.99,lintel)
      }
      chapel(v,s)
      eaves(v,0,upper,.036,17.42,14)
      crest(v,0,upper,.083,17.42,3.84,13,2.309)
    })
  }
}
function sacristies(b){
  for(let s of [-1,1]){
    const a=s===1?0:Math.PI
    b.box(127.122,11.785,s*23.57,20.64,25.565,12.49,marble)
    b.box(126.518,15.81,s*9.574,19.44,33.344,19.471,marble)
    pitch(b,116.82,137.44,lower,lower+.1,s*29.892,s*18.486)
    pitch(b,116.8,136.34,middle,34.85,s*19.38,s*9.609)
    for(const x of [121.62,131.69]){
      b.at(x,0,s*29.841,a,v=>{
        ledge(v,10.39,4.015)
        ledge(v,10.39,1.266)
        windowBay(v,0,5.238,0,4.916,8.649,4)
        windowBay(v,0,15.451,0,4.683,6.991,4)
        eaves(v,0,lower,.021,10.382,8)
        crest(v,0,lower,0,10.38,3.16,8)
      })
      cap(b,x,s*24.595,3.971,lower)
      b.repeat('侧廊上窗',x,0,s*19.337,a,middleClerestory)
    }
    buttress(b,126.4,s*31.129,a)
    buttress(b,137.698,s*30.678,a,2.43)
    b.at(137.45,0,s*24.54,HALF,v=>{
      sideWindow(v,0,5.651,.043,3.653,15.214)
      ledge(v,10.219,4.016)
      eaves(v,0,lower,.03,10.219,8)
      crest(v,0,lower,.031,10.221,3.19,8)
    })
    pair(b,116.8,s*19.24,s*HALF,true)
    pair(b,126.4,s*19.24,s*HALF,true)
  }
}
function apse(b){
  const high=[[134.64,9.615],[140.42,4.17],[140.42,-4.17],[134.64,-9.615]]
  const low=[[138.484,19.379],[150.964,7.986],[150.964,-7.986],[138.484,-19.379]]
  for(const sign of [-1,1]){
    b.box(136.812,15.783,sign*8.879,3.425,33.316,20.894,marble)
    b.box(135.76,36.143,sign*4.02,2.467,19.455,8.073,marble)
    b.face([135.13,middle,19.4*sign],[138.62,middle,19.4*sign],[134.46,34.912,9.45*sign],[134.107,34.912,9.45*sign],lintel,ROOF)
  }
  for(let j=0;j<3;j++){
    const [x,z]=low[j],[u,v]=low[j+1],w=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x)
    const inclinedSign=1-j
    const angle=j===1?a:j===0?inclined.angle:Math.PI-inclined.angle
    const X=j===1?150.964:inclined.x+opening.z*Math.sin(angle)
    const Z=j===1?0:inclinedSign*inclined.z+opening.z*Math.cos(angle)
    const top=30.51,step=j===1?1.365:1.368,depth=(j===1?1.45:1.18)-opening.z
    b.at(X,0,Z,angle,q=>{
      q.repeat('后殿巨窗 '+j,0,0,0,0,t=>j===1?visconti(t,13.28,top):inclinedWindow(t,j,top))
      ledge(q,13.317,top,.133)
      // Cap the transition from the hood moulds to the outer rail.
      q.box(0,top-.068,depth*.5,13.62,.139,depth+.381,trim)
      q.at(0,0,depth-.098,0,r=>apseCrest(r,top,step*10+2.144,j))
      ledge(q,13.3,1.18)
      ledge(q,13.3,4.1)
    })
    const [l,m]=high[j],[r,n]=high[j+1],hLen=Math.hypot(r-l,n-m),bA=Math.atan2(m-n,r-l)
    strip(b,l,m,r,n,33.273,upper)
    b.at((l+r)/2,0,(m+n)/2,bA,t=>{
      windowBay(t,0,36.073,.03,2.851,4.954,2)
      ledge(t,hLen,35.11)
      eaves(t,0,upper,.037,hLen,7)
      crest(t,0,upper,.047,hLen,3.35,7)
    })
    b.face([x,top,z],[u,top,v],[r,34.88,n],[l,34.88,m],marble,ROOF,
      [[-w/3,0],[w/3,0],[hLen/3,10],[-hLen/3,10]])
    b.face([l,upper,m],[r,upper,n],[133.221,48.165,0],null,marble,ROOF,
      [[-hLen*.34,0],[hLen*.34,0],[0,9]])
    b.rod([l,upper,m],[133.221,48.173,0],.173,trim)
  }
  for(let i=0;i<4;i++){
    const [x,z]=low[i],[u,v]=high[i],a=Math.atan2(z-v,u-x)
    const nx=x-u,nz=z-v,len=Math.hypot(nx,nz)
    pair(b,x,z,a,true,Math.round(len*100)/100)
  }
  apsePiers(b)
}
export function elements(level){
  const templates=new Map(),chunks=new Map()
  for(const [key,build] of [
    ['长堂',naves],['横翼',transepts],['祭衣室',sacristies],['东后殿',apse],
    ['交叉塔',b=>{mainSpire(b);spires(b,sites)}],
    ['西立面',b=>{westFront(b);b.repeat('教堂前庭与五级台阶',0,0,0,0,steps)}]
  ]){
    const b=new Stone(level,templates)
    build(b)
    const geometry=b.geometry()
    geometry.computeBoundingBox()
    chunks.set(key,geometry)
  }
  return {templates,chunks}
}
