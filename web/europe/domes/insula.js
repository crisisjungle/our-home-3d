import { forumHouse } from './forum-house.js'
import { fornariFace } from './fornari.js'
import { hip as roof, romanTiles } from './rome-roofs.js'
// Behind the churches. Polygons in metres, rotated with Santa Maria di
// Loreto. OSM relations and the source photographs are listed in CREDITS.
// Eaves and ridge heights are photo estimates, not a cadastral elevation set.
import * as THREE from 'three'
import { PI, tex, cream, ivory, ash, coal } from './stonework.js'

const grey=0xa39c91,white=0xe7dfcf,yellow=0xe6c385,rose=0xdca684
const pale=0xf3e8d4,pietra=0xbeb09a,iron=0x473f36
const floor=tex('terraCotta',0xf5e0bd,([x,,z])=>[x*.45,z*1.03])
const tile=romanTiles(1,0,.292)
const eave=0x654e41

function face(b,a,c,draw){
  const [x,z]=a,dx=c[0]-x,dz=c[1]-z
  b.frame(x+dx/2,z+dz/2,Math.atan2(-dx,dz),()=>draw(Math.hypot(dx,dz)))
}
function circuit(b,points,draw){
  for(let i=0;i<points.length;i++)face(b,points[i],points[(i+1)%points.length],w=>draw(w,i))
}
function belt(b,w,y,d,m=pietra,h=.155){
  b.box(-.47*d,y,0,d,h,w+d,m)
}
function row(w,n,fn,g=.07){
  const step=(w-2*g)/n
  for(let i=0;i<n;i++)fn((i+.5-n/2)*step,step,i)
}
function top(b,points,y,m,voids=[]){
  const v=p=>p.map(([x,z])=>new THREE.Vector2(x,z))
  const f=THREE.ShapeUtils.triangulateShape(v(points),voids.map(v))
  const p=points.concat(...voids)
  for(const q of f)b.surface(q.map(i=>[p[i][0],y,p[i][1]]),m)
}
// A solid plate, with an open courtyard where the survey gives an inner ring.
function plate(b,outer,h,m,surface,inner,base=-.27){
  top(b,outer,h,surface,inner?[inner]:[])
  for(const ring of inner?[outer,inner]:[outer]){
    circuit(b,ring,w=>b.wall(.003,base,0,w+.027,h-base+.01,m))
  }
  if(inner)top(b,inner,.092,grey)
}

function bakers(b,far){
  // Confraternita dei Fornari. The chancel is already modelled with Loreto.
  const p=[[20.65,-10.7],[19.66,9.16],[29.93,7.43],[42.22,7.28],[42.97,1.22]]
  plate(b,p,12.33,0xc39571,floor)
  circuit(b,p,(w,i)=>{
    if(i===0)return
    fornariFace(b,w,i,far)
    if(far)return
    const span=i===4?w-3.398:w
    b.frame(0,(span-w)*.5,0,()=>{
      for(const y of [11.691,11.92,12.229,12.322])belt(b,span,y,y>12?.49:.289,ivory,y>12?.116:.173)
      if(i===3)return
      for(const y of [.18,1.02,5.339,6.077])belt(b,span,y,.146,ivory,y<5?.131:.197)
    })
  })
  // Low parapet around the flat deck shared with the apse of Loreto.
  circuit(b,p,(w,i)=>{
    if(!i)return
    b.box(.064,12.547,0,.292,.443,w,ivory)
    b.box(.06,12.81,0,.354,.081,w+.056,pale)
  })
}

function forecourt(source,far){
  // 1892873, 1892878. The first seven bays and the small ochre pediment
  // appear between the two churches in the Piazza Foro Traiano panorama.
  const b=source.elevation([[0,0],[12.37,10.297],[14.16,12.282]])
  const small=[[-2.2,14.4],[-2.4,39.9],[9.3,41.1],[10.5,13.2]]
  const side=[[-2.4,39.9],[-2.8,50.7],[4.1,58.4],[9.7,58.3],[9.2,42.8],[9.3,41.1]]
  plate(b,small,12.37,white,floor)
  plate(b,side,12.35,yellow,floor)
  const bay=(w,i)=>{
    if(i===0){
      b.wall(-.018,3.959,0,w,8.19,tex('frontUpper'),1.12)
      row(w,7,(z,step,j)=>{
        if(j===0||j===3||j===6)b.wall(-.022,.025,z,step,3.91,tex(j===6?'backDoor':'archedDoor'),1.22)
        else b.wall(-.039,.46,z,1.75,2.63,coal)
        if(far)return
        b.close(()=>{
          for(const h of [4.71,8.86]){
            b.box(-.12,h,z,.246,.13,1.543,pale)
            b.box(-.13,h+2.669,z,.29,.199,1.668,pale)
          }
          if(j===0||j===3||j===6)b.ring(-.047,2.343,z,1.029,1.02,.12,.102,pale,12,0,PI)
          else for(let j=0;j<6;j++)b.box(-.095,1.78,z-.73+j*.288,.044,2.71,.031,iron)
        })
      },.266)
    }else if(i===3){
      row(w,3,(z,s,j)=>b.wall(-.022,4.141,z,1.95,7.58,tex(j===0?'cornerBay':j===2?'frontShutters':'smallWindow'),1.18))
      b.wall(-.032,.26,0,w,3.41,tex('backDoor'))
    }
    if(far)return
    for(const h of [.267,3.86,4.072,8.309,11.94,12.19,12.324])belt(b,w,h,h>11?.286:.147,h>12.3?eave:ivory)
    if(i===0||i===3)b.close(()=>{
      row(w,2,z=>b.box(-.11,8,z*1.66,.14,8.13,.075,iron))
      for(let j=0;j<11;j++)b.box(-.025,.36+j*.332,0,.051,.018,w,0xb6ad9b)
    })
  }
  circuit(b,small,bay)
  roof(b,small,12.389,[4.35,14.16,18.91],[4.03,14.16,35.43],far)
  if(!far)for(const z of [19.863,27.326,35.329]){
    b.box(3.293,14.37,z,1.123,1.497,.958,0x96705a)
    b.box(3.247,15.403,z,.924,.876,.589,grey)
    b.box(3.247,15.879,z,1.057,.091,.711,pale)
    b.box(3.197,15.035,z,1.353,.152,1.174,0x937458)
    b.wall(2.714,13.843,z,.789,1.103,valMap('valDormer'))
  }
  face(b,side[0],side[1],w=>{
    b.wall(-.022,.031,0,w,12.21,tex('orangeFront'),1.17)
    b.surface([[0,12.36,-w/2],[0,12.36,w/2],[0,14.33,0]],0xdec6a2)
    for(const s of [-1,1]){
      b.beam([-.13,12.43,s*w/2],[-.13,14.35,0],.36,cream,.237)
      b.beam([-.136,12.47,s*(w/2-.627)],[-.136,14.062,0],.144,0xa79682,.114)
    }
    if(far)return
    for(const h of [.11,5.81,12.17,12.36])belt(b,w,h,.245,ivory)
    for(const s of [-1,1])b.box(-.124,6.226,s*4.846,.256,11.94,.499,white)
    b.ring(-.063,3.71,0,1.29,1.25,.172,.14,cream,12,0,PI)
  })
  for(const s of [-1,1])b.surface([[-2.6,14.33,45.23],[-2.6,12.37,45.23+s*5.35],[9.4,12.37,45.23+s*5.24],[9.4,14.33,45.23]],tile)
  const rear=[[10.5,13.2],[10.5,28.6],[9.3,41.1],[9.2,42.8],[9.7,54.2],[17.1,54.1],[17,42.6],[16.8,28.4],[15.9,13.7]]
  // Relations 1892872, 1892877 and 1892875 step down in front of the
  // terrace. Its top and bottom are visible beneath the four upper bays.
  plate(source,rear,12.943,0xcfab89,floor)
  for(const i of [0,1,2,3])face(source,rear[i],rear[i+1],w=>{
    row(w,Math.max(1,Math.round(w/4.24)),(z,s,j)=>{
      source.wall(-.055,10.327,z,s,2.681,tex(j%2?'frontShutters':'smallWindow'),.944)
      source.wall(-.081,12.884,z,s,1.069,valMap('valParapet',1.367))
      if(!far)source.wall(-.091,11.977,z,s,.917,valMap('valShutter',1.178))
    },0)
    source.box(.098,13.391,0,.347,1.079,w,stoneEdge)
    belt(source,w,13.945,.157,iron,.078)
  })
}

// OSM 1892857, split around its actual open court. The further windows
// appear through a gap over the shallow front terrace. On a single high
// slab neither the inner façade nor the strips of roof can be seen.
const ochre=0xcda17d,rust=0x8a634d,stoneEdge=0xb5a28c
const valMap=(key,gain=1.18)=>tex(key,0xfff6ed,null,gain)
const wallCornice=(b,w,h,far)=>{
  belt(b,w,h-.141,.461,stoneEdge,.244)
  if(!far){
    belt(b,w,h-.437,.347,pale,.139)
    belt(b,w,h-.265,.389,ivory,.091)
  }
}
function courtyardRoof(b,far){
  // In py_18 the brow runs over the rear five apertures. The roof drains
  // towards that court. Keep the pale seams and staggered clay tiles from
  // d2_3 over the observed pitch, stretching only the obscured extremities.
  const a=[64.55,19.877,27.161],d=[65.32,19.877,46.832]
  const c=[78.048,23.141,28.381],e=[78.662,23.136,46.24]
  const slope=valMap('valSlope',1.317)
  const strip=(s,t,u,v)=>{
    const point=(p,q,h)=>p.map((x,i)=>x+(q[i]-x)*h)
    b.surface([point(a,d,s),point(a,d,t),point(c,e,t),point(c,e,s)],slope,
      [[u,0],[v,0],[v,1],[u,1]])
  }
  strip(0,.183,.291,.006)
  strip(.183,.792,.006,.995)
  strip(.792,1,.995,.667)
  for(const [x,z]of [[a,c],[d,e]]){
    b.surface([x,z,[z[0],x[1],z[2]]],ochre)
    b.beam(x,z,.139,rust,.151)
  }
  b.surface([c,e,[86.844,19.897,46.217],[85.114,19.872,25.224]],romanTiles(0,1,.414))
  b.beam(c,e,.182,rust,.268)
  // A grey return and the small doorway are visible immediately to the
  // left of this rake in d2_3. Their depth behind the roof is approximate.
  const u=[66.29,20.925,24.865],v=[66.29,22.16,29.377]
  const U=[77.984,21.877,23.486],V=[78.048,23.141,28.381]
  const pane=(p,h)=>[p[0],h,p[2]]
  b.surface([pane(u,19.76),pane(v,19.76),v,u],valMap('valTower',1.23))
  b.surface([pane(u,19.76),pane(U,19.76),U,u],stoneEdge)
  b.surface([pane(v,19.76),pane(V,19.76),V,v],stoneEdge)
  b.surface([pane(U,19.76),pane(V,19.76),V,U],stoneEdge)
  b.surface([u,v,V,U],romanTiles(1,0,.277))
  b.beam(u,v,.089,rust)
  if(far)return
  b.cylinder(66.194,26.423,20.113,23.542,.017,iron,5)
  for(const y of [22.769,23.234,23.328,23.449])b.box(66.194,y,26.423,.018,.026,y<23?.579:.241,iron)
  b.cylinder(66.16,27.772,19.87,22.471,.024,iron,5)
  for(const [x,z,y,w]of [[65.48,41.877,20.119,.552],[67.46,28.29,20.51,.519]]){
    b.box(x,y+.342,z,w,1.848,w,ochre)
    b.wall(x-w*.507,y-.309,z,w,1.554,valMap('valStack',1.622))
    b.box(x,y+1.35,z,w+.074,.152,w+.086,iron)
    b.box(x,y+1.49,z,w+.129,.121,w+.196,rust)
  }
  for(const [x,z] of [[65.12,29.424],[65.23,32.427]]){
    b.box(x,19.969,z,.52,.491,.688,0xc8c0b6)
    b.box(x,20.248,z,.601,.088,.778,pale)
    b.wall(x-.271,19.767,z,.347,.376,grey)
  }
}
function courtBack(b,a,c,far){
  face(b,a,c,w=>{
    const step=w/5
    row(w,5,(z,d)=>{
      b.wall(-.02,12.989,z,d+.001,.224,pietra)
      b.wall(-.058,13.153,z,d+.003,4.533,valMap('valBay',1.267))
      b.wall(-.058,17.658,z,d+.003,2.059,valMap('valSill',1.24))
      if(far)return
      b.box(-.068,15.45,z-d*.5,.131,4.54,.302,0xdfc7aa)
      b.box(-.165,14.214,z,.21,.104,d*.451,ivory)
      b.box(-.14,16.26,z,.227,.081,d*.302,stoneEdge)
      for(let k=-2;k<=2;k++)b.box(-.234,18.302,z+step*.199*k,.204,.212,.193,ivory)
    },0)
    belt(b,w,18.546,.368,ivory,.142)
    belt(b,w,18.76,.361,stoneEdge,.133)
    belt(b,w,19.716,.193,stoneEdge,.071)
    row(w,4,(z,d)=>b.wall(-.172,18.815,z,d+.004,.229,valMap('valTiles',1.262)),0)
  })
}
function courtGable(b,upper,far){
  // The top of the return slopes down to the five-bay wall. The two
  // exposures see the same shutter and drainpipe on this west gable.
  plate(b,upper,18.798,ochre,floor,null,12.974)
  const [a,c,d,e]=upper
  const A=[a[0],20.251,a[1]],C=[c[0],20.148,c[1]]
  const D=[d[0],18.912,d[1]],E=[e[0],19.831,e[1]]
  const peak=[53.018,22.968,20.659],back=[64.447,22.651,21.03]
  b.surface([A,peak,back,E],romanTiles(1,0,.342))
  b.surface([C,peak,back,D],romanTiles(1,0,.406))
  b.beam(peak,back,.127,rust)
  b.beam(A,peak,.133,rust)
  b.beam(C,peak,.133,rust)
  b.surface([[A[0],18.785,A[2]],A,peak,C,[C[0],18.785,C[2]]],ochre)
  b.surface([[D[0],18.785,D[2]],D,back,E,[E[0],18.785,E[2]]],ochre)
  b.surface([[A[0],18.78,A[2]],[E[0],18.78,E[2]],E,A],ochre)
  face(b,a,c,w=>{
    const strip=(y,h,lo,hi)=>{
      b.surface([[-.035,y,-w/2],[-.035,y,w/2],[-.035,h,w/2],[-.035,h,-w/2]],
        valMap('valFront',.817),[[0,lo],[1,lo],[1,hi],[0,hi]])
    }
    strip(13.742,15.866,.202,.284)
    strip(15.866,20.146,.205,.996)
    const left=w*.262,right=w*.395
    b.surface([[-.063,18.072,left],[-.063,18.072,right],[-.063,19.811,right],[-.063,19.811,left]],
      valMap('valGable',1.226),[[0,.513],[.668,.513],[.668,.917],[0,.917]])
    if(!far)b.cylinder(-.127,w*.421,13.74,20.141,.054,stoneEdge,7)
  })
  face(b,c,d,w=>{
    const l=-w/2,r=w/2
    b.surface([[-.032,12.998,l],[-.032,12.998,r],[-.032,D[1],r],[-.032,C[1],l]],valMap('valReturn',1.397))
    b.beam([-.068,C[1],l],[-.068,D[1],r],.201,rust)
    if(far)return
    b.cylinder(-.098,l+.117,13,20.129,.072,iron,7)
    b.cylinder(-.106,r-.143,13,18.887,.086,iron,7)
    b.beam([-.088,C[1]-.613,l],[-.088,D[1]-.613,r],.127,stoneEdge)
  })
}
function gardenWing(b,far){
  // Eleven bays including the shaded end. The potted plants continue
  // beyond the three-window stairhead, as recorded in px_2.
  const a=[60.958,46.948],c=[17.071,49.474],h=20.295
  face(b,a,c,w=>{
    b.wall(-.073,12.984,0,w,h-12.984,valMap('valTen',.949))
    b.wall(-.047,20.507,w*.122,w*.756,1.282,valMap('valGardens'))
    wallCornice(b,w,h+.248,far)
    if(far)return
    row(w,11,(z,d,j)=>{
      if(j>0)b.box(-.051,16.642,z-d/2,.115,7.011,.264,0xf5ead7)
      b.box(-.082,13.351,z,.174,.117,1.911,ivory)
      b.box(-.083,18.444,z,.213,.081,1.375,pale)
      b.box(-.087,17.911,z+d*.496,.214,.091,.382,pale)
    },.127)
    b.box(.114,20.975,w*.122,.223,1.112,w*.756,pale)
    b.box(.053,21.502,w*.122,.312,.117,w*.756+.02,white)
    for(let i=0;i<6;i++){
      const z=w*(.123+.738*(i/5-.5))
      b.cylinder(.157,z,21.493,22.396,.027,iron,5)
    }
    b.box(.157,22.378,w*.123,.042,.043,w*.744,iron)
  })
  face(b,c,[17.12,54.08],w=>{
    b.wall(-.074,13.191,0,w,7.154,valMap('valPale',1.378))
    wallCornice(b,w,h+.248,far)
    b.box(.114,20.975,0,.229,1.132,w,ochre)
    b.box(.062,21.537,0,.429,.107,w+.161,stoneEdge)
  })
  // The rear block, rolled shade and small penthouse are approximate
  // beyond the visible upper lights. Nothing spans the open court.
  const loft=[[51.445,47.633],[50.863,53.49],[60.637,52.111],[60.235,47.008]]
  plate(b,loft,24.482,ochre,floor,null,h-.02)
  face(b,loft[3],loft[0],w=>{
    b.wall(-.019,20.302,0,w,4.163,valMap('valLoft'))
    belt(b,w,24.492,.301,ivory,.127)
  })
  const raised=[[23.47,51.056],[23.447,54.38],[35.25,54.027],[35.064,50.693]]
  plate(b,raised,23.601,ochre,floor,null,h-.019)
  face(b,raised[3],raised[0],w=>{
    const shade=tex('valShade',0xfffefe,([,y,z])=>[.055+.587*(.5+z/w),.476*(y-20.312)/3.27])
    b.wall(-.033,20.312,0,w,3.277,shade)
  })
  if(far)return
  b.frame(45.778,49.874,Math.PI/2,()=>{
    b.surface([[0,23.428,-4.372],[0,23.428,4.372],[-2.68,22.662,4.372],[-2.68,22.662,-4.372]],
      valMap('valAwning'),[[.023,.864],[.946,.895],[.94,.317],[.022,.301]])
    for(const s of [-4.37,0,4.37])b.beam([-2.679,20.332,s],[-2.679,22.662,s],.041,iron)
  })
}
function valentini(b,far){
  const p=[[15.93,13.67],[16.77,28.43],[17.12,54.08],[39.35,53.36],[39.71,56.92],[9.67,58.33],
    [4.08,58.43],[4.85,68.1],[1.45,76.69],[3.09,77.44],[31.43,74.93],[42.99,71.3],[87.06,50.03],[84.37,16.66],[39.36,10.44]]
  const court=[[28.74,28.26],[60.8,26.41],[61.59,44.57],[28.96,46.71]]
  const low=12.989,pitch=19.778,garden=20.295
  plate(b,p,low,0xd5b293,floor,court)
  // Divide the visible elevations at the courtyard returns. The wall
  // under the roof terraces is lower than the adjacent five-bay wall.
  const g=[53.018,12.331],j=[53.018,27.737]
  const side=[p[0],p[1],court[0],j,g,p[14]]
  // The bearing wall below the terrace is on the OSM inner ring.
  // Intersecting the two oblique views puts the shuttered attic further
  // back. The front of the pitched roof lies just above this upper wall.
  const upperBay=[65.343,47.444],rearStart=[64.613,28.819]
  const rearEnd=[64.216,13.883]
  const inside=[rearStart,upperBay,[86.561,46.167],p[13],rearEnd]
  const gardenPlan=[[17.071,49.474],p[2],p[3],p[4],p[5],p[6],p[7],p[8],p[9],p[10],p[11],p[12],
    [86.561,46.167],upperBay,[60.958,46.948]]
  plate(b,inside,pitch,ochre,floor,null,low-.023)
  plate(b,gardenPlan,garden,ochre,floor,null,low-.022)
  plate(b,side,13.742,ochre,floor,null,low-.02)
  const wing=(w,i,inner=false)=>{
    if(w<2.8)return
    const main=i===12&&!inner
    const h=inner?low:i<2?low:i===12||i===13?pitch:i===14?13.742:garden
    const base=inner?.101:.33
    const n=Math.max(2,Math.round(w/(inner?4.43:4.66)))
    if(main)b.wall(-.014,base,0,w,h-base-.093,tex('prefettura'),1.19)
    else row(w,n,(z,s,j)=>{
      b.wall(-.019,base,z,s+.004,h-base-.119,tex(j%2?'finestraA':'finestraB'),inner?.842:1.129)
    })
    if(far)return
    for(const [y,d]of [[.34,.24],[8.91,.171],[9.15,.191],[15.63,.16],[h-.49,.441],[h-.041,.299]]){
      if(y<h)belt(b,w,y,d,ivory,y>h-1?.207:.138)
    }
    if(!main)return
    for(const s of [-1,1])b.wall(-.142,.451,s*(w/2-.418),.805,h-.872,tex('quoins'),1.18)
    b.close(()=>{
      row(w,7,(z,s,j)=>{
        if(j===3){
          b.box(-.642,7.244,z,1.29,.379,6.318,ivory)
          b.box(-1.208,8.153,z,.186,.168,6.141,white)
          row(6.07,19,q=>b.box(-1.212,7.846,z+q,.139,.731,.141,ivory))
        }
      },1.21)
      row(w,n*4,z=>b.box(-.109,h-.786,z,.249,.477,.217,cream))
    },2)
  }
  circuit(b,p,(w,i)=>{if(i!==13)wing(w,i)})
  face(b,p[13],g,w=>wing(w,13))
  face(b,g,p[14],w=>wing(w,14))
  circuit(b,court,(w,i)=>wing(w,i,true))
  courtBack(b,rearStart,upperBay,far)
  face(b,upperBay,[60.958,46.948],w=>b.wall(-.033,13.052,0,w,6.92,tex('valTop',0xf7e9d4)))
  courtyardRoof(b,far)
  gardenWing(b,far)
  courtGable(b,[g,j,rearStart,rearEnd],far)
  // Additional tiled slopes away from the courtyard and an occluded
  // service terrace between the church and the eastern street.
  const back=[[42.99,71.3],[87.06,50.03],[86.561,46.167],upperBay]
  roof(b,back,garden+.052,[47.193,21.659,64.78],[80.086,21.659,48.86],far)
  const frontRoof=[[39.71,56.92],[4.08,58.43],[3.09,77.44],[31.43,74.93]]
  roof(b,frontRoof,garden+.047,[28.425,21.72,65.489],[11.273,21.981,66.236],far)
  plate(b,[[27.4,53.7],[27.6,57.5],[39.7,56.9],[39.3,53.4]],19.89,0xc2926c,floor,null,low-.017)
}

function generali(b,far){
  // The approved plan is reproduced on p.20 of the Italian State Archive
  // catalogue. The present south and west fronts count 9 and 13 arches.
  const p=[[50.1,-51.2],[43.1,-4.4],[65.8,9.7],[101,15.6],[118.6,-40.4]]
  const court=[[67.9,-25],[90.3,-21.2],[87.9,-3.2],[64.9,-6.7]]
  const h=25.63,base=0xc2a681
  plate(b,p,h,base,floor,court)
  const street=(w,i,inside=false)=>{
    const n=inside?4:[9,5,7,11,13][i]
    const front=!inside&&i===4,south=!inside&&i===0
    if(south)b.wall(-.021,1.791,0,w,20.189,tex('generaliSouth'),1.06)
    else{
      row(w,n,(z,s)=>{
        const mat=tex('loggia',0xfff7ed,([,y,d])=>[(d-z)/s+.5,(y-1.182)/20.782])
        b.wall(-.015,1.182,z,s+.002,front?6.614:20.782,mat,inside?.854:1.08)
      },.09)
      if(front)b.wall(-.019,7.79,0,w,14.21,tex('generalissima',0xe5fbff),1.31)
    }
    if(far)return
    row(w,n,(z,s)=>{
      b.wall(-.028,.087,z,s*.575,south?1.823:1.137,coal)
      b.close(()=>{
        b.ring(-.095,4.291,z,1.882,1.93,.165,.214,white,12,0,PI)
        for(const sign of [-1,1]){
          b.box(-.102,2.167,z+1.805*sign,.23,4.268,.175,white)
          b.box(-.17,4.216,z+1.856*sign,.321,.204,.321,ivory)
        }
        if(!front||Math.abs(z)>1)b.box(-.186,12.652,z,.38,.215,3.187,pale)
        b.box(-.149,20.89,z,.309,.167,2.49,pale)
      })
    },1.461)
    for(const [y,d,m,sz]of [[.288,.19,grey,.49],[7.599,.31,ash,.179],[7.921,.225,pietra,.281],
      [17.943,.297,ivory,.208],[22.061,.258,cream,.353],[24.553,.844,pale,.337],[25.73,.929,pietra,.178]]){
      belt(b,w,y,d,m,sz)
    }
    row(w,n,(z,s)=>b.wall(-.217,22.211,z,s,2.567,tex('corbelG'),1.26))
    b.close(()=>{
      row(w,n*3,(z,s)=>{
        const d=s*.298
        b.box(-.349,26.08,z,.41,.847,2*d,base)
        for(const k of [-1,1])b.surface([[-.557,26.477,z],[-.557,26.476,z+d*k],[-.557,26.939,z+d*k]],ivory)
      })
    })
    if(!front)return
    b.wall(-.115,13.689,0,4.032,3.924,tex('leoneSanMarco'))
    b.wall(-.11,6.039,20.989,20.117,1.411,tex('assicurazioni'))
    for(const s of [-7.808,-2.604,2.604,7.808]){
      b.cylinder(-.893,s,.19,6.903,.339,ivory,9)
      b.cylinder(-.893,s,6.714,7.374,.476,pale,9)
    }
    b.box(-.868,7.45,0,1.821,.529,17.739,ivory)
    b.box(-1.691,8.582,0,.23,.199,17.688,ivory)
    b.close(()=>row(17.39,41,z=>b.box(-1.675,8.116,z,.182,.883,.17,cream)))
  }
  circuit(b,p,street)
  circuit(b,court,(w,i)=>street(w,i,true))
  const tower=[[50.13,-51.18],[47.46,-33.37],[63.66,-30.91],[66.43,-48.59]]
  plate(b,tower,41.82,0xb59772,tile)
  circuit(b,tower,w=>{
    b.wall(-.021,26.16,0,w,14.691,tex('altana'),1.21)
    if(far)return
    for(const y of [30.797,35.194,40.923,41.391])belt(b,w,y,.181,y>40?eave:cream)
    belt(b,w,41.216,1.016,0x4a3d33,.316)
    row(w,3,(z,s)=>b.ring(-.072,38.536,z,1.557,1.401,.13,.189,ash,10,0,PI),1.17)
    row(w,16,z=>b.box(-.449,40.867,z,.895,.28,.216,eave))
    b.wall(-.063,41.514,0,w,.333,tex('genStone'))
  })
  roof(b,tower,41.848,[57.35,43.41,-42.08],[56.86,43.41,-38.44],far)
  const pent=[[52.1,-43.85],[50.92,-36.69],[60.22,-35.09],[61.32,-42.31]]
  plate(b,pent,43.691,cream,tile)
  const tier=[[69.31,-39.39],[68.08,-27.32],[101.1,-21.211],[105.69,-33.1]]
  plate(b,tier,28.827,base,floor)
  circuit(b,tier,w=>{
    row(w,Math.max(2,Math.round(w/3.81)),z=>b.wall(-.035,26.33,z,1.16,1.85,coal))
    if(!far)belt(b,w,28.604,.291,cream)
  })
  roof(b,[tier[1],tier[2],tier[3],tier[0]],28.829,[74.379,30.131,-32.948],[98.71,30.131,-28.316],far)
}

// Pink palazzo across the forum. The photographic strips distinguish the
// two shutter patterns at street level, the stone portal, the four paired
// windows and the three-bay balcony. Keep the corner window on the splay.
function south(b,far){
  // Via di S. Eufemia and the corners along the market side. Preserve the
  // open interior yard of relation 2054952 and the street between blocks.
  const paleFront=[[-29,91],[-33.2,109.6],[-21.6,111.9],[-18.1,112.7],[-12,114.1],[2.3,116.5],
    [11.3,103.6],[20.9,88.2],[19.1,86.4],[.5,88.3],[-17.9,90.1]]
  const court=[[-3.6,92.1],[3.6,93.8],[2.7,97.8],[-4.5,96.1]]
  plate(b,paleFront,20.806,0xe1d9ce,floor,court)
  forumHouse(b,far,plate,floor)
  function elevation(w){
    const top=20.661,count=Math.max(1,Math.round(w/3.483))
    row(w,count,(z,d)=>b.wall(-.016,.04,z,d,top-.04,tex('whiteBay'),1.08),0)
    if(far)return
    for(const y of [.38,4.78,11.47,17.31,20.46])belt(b,w,y,.234,white,y>20?.382:.149)
    b.close(()=>{
      row(w,count,(z,d,j)=>{
        b.box(-.156,9.986,z,.324,.156,d*.569,ivory)
        if((j===0||j===count-1)&&w>7)b.box(-.116,top/2,(w/2-.223)*(j?1:-1),.228,top,.445,pale)
      })
    })
  }
  circuit(b,paleFront,elevation)
  circuit(b,court,elevation)
  const whiteTop=[[-27.817,92.08],[-30.62,108.1],[-20.93,110.301],[-18.33,91.865]]
  plate(b,whiteTop,22.83,white,tile)
  for(const [ring,y,h]of [[whiteTop,20.99,22.79]])circuit(b,ring,w=>{
    row(w,Math.max(1,Math.round(w/4.369)),z=>b.wall(-.027,y,z,.693,h-y-.127,coal))
    if(!far)belt(b,w,h,.309,ash)
  })
  const across=[[23.7,100.8],[28.8,108.2],[31.7,110.5],[40.7,114.9],[47.4,115.8],[51.4,116.5],
    [51.9,114],[56.8,114.2],[55.7,97.1],[53.6,91.6],[52,89.2],[50,90.3],[44.5,81.7],[31.4,87.9]]
  const yard=[[36.7,102.8],[54,97.3],[55.1,106],[40.3,110.7]]
  plate(b,across,20.827,white,tile,yard)
  circuit(b,across,elevation)
  circuit(b,yard,elevation)
}

export function palazzi(b,far){
  bakers(b,far)
  forecourt(b,far)
  valentini(b,far)
  generali(b,far)
  south(b,far)
}
