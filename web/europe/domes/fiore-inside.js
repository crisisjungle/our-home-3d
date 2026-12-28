import { PI, TAU, Carving, tex, lit, frame, coal } from './stonework.js'
import { pair, view, slab, annulus, ceilingView, hall, door, candle, pews, organ } from './sanctuary.js'
import { judgement } from './fiore-judgement.js'
import { plinth, apron, northBay, northReturn, shortRail, choirBarriers } from './fiore-north.js'
import { choir } from './fiore-choir.js'
import { sideDoors } from './basamenti.js'
import { naveFloor, crossingFloor, tribuneFloor } from './pavimento.js'
import { westDoorLights } from './fiore-intarsia.js'
import seamSource from './fiore/seams.webp'
import { marbleLevel, polishNave } from './fiore-polish.js'
import { westTombs, clipeus, biondoPanel } from './fiore-sculpture.js'
import aisleViews from '../../../scripts/europe/domes/quarto.json'
import floorViews from '../../../scripts/europe/domes/intarsia.json'

// From the crossing, starting at liturgical east and proceeding south.
// The Annunciation on the west side was destroyed in 1828.
const drumWindows=['coronation','ascension','garden','presentation',null,'nativity','deposition','resurrection']
const c8=Math.cos(PI/8), s8=Math.sin(PI/8)
const cx=108,r=22.75, apothem=r*c8, seg=r*s8
const start=1.83,bay=19.846,zPier=9.94,zWall=18.96,end=start+4*bay
const pietra=0x726455, dark=0x443c35, sandstone=0x948270, light=0xb9a997
const plaster=0xd6cdbb,pale=0xe5dccb, bronze=0x765438, wood=0x473128,marble=0xe4d7c7
// The pier photograph is from the unlit side of the nave. Correct the
// exposure in linear light before relighting the clustered shafts.
const dressed=tex('shaftF',0xa6cbff,null,3.79)
const acanthus=tex('capitalF',0xfbfaff,null,5.2)

function pointed(unit) {
  const u=.31+.69*Math.min(1,Math.abs(unit))
  return Math.sqrt(Math.max(0,(1-u*u)/(1-.31**2)))
}
// Masonry courses around an extruded pointed arch. The intrados is open,
// so a visitor under a pier can see the corner of the adjoining vault.
function arcade(b,x,width,spring,rise,t,depth,m,ceilingY,fill=plaster,glazing=null,low=0,lap=0) {
  const n=24
  for(const side of pair){
    const x0=x-depth/2,x1=x+depth/2
    const p=(i,u,at)=>{
      const r=(width*.5+u),s=Math.cos(i*PI/(2*n))
      return [at,spring+pointed(s)*(rise+u),side*s*r]
    }
    for(let j=0;j<n;j++){
      for(const at of [x0,x1]){
        b.surface([p(j,0,at),p(j+1,0,at),p(j+1,t,at),p(j,t,at)],m,null,.94+.048*(j%3))
      }
      b.surface([p(j,0,x0),p(j,0,x1),p(j+1,0,x1),p(j+1,0,x0)],m,null,.7)
      b.surface([p(j,t,x0),p(j+1,t,x0),p(j+1,t,x1),p(j,t,x1)],m)
      if(ceilingY){
        const a=p(j,t,x),c=p(j+1,t,x)
        // Mortar at a T-joint lies inside the voussoir. The chapel backing
        // otherwise ends exactly on an unsplit edge of the extrados.
        a[1]-=lap;c[1]-=lap
        b.surface([a,c,[x,ceilingY,c[2]],[x,ceilingY,a[2]]],fill)
      }
      if(glazing){
        const a=p(j,0,x),c=p(j+1,0,x)
        b.surface([a,c,[x,spring,c[2]],[x,spring,a[2]]],glazing)
      }
    }
    if(glazing){
      b.box(x,(low+spring)/2,side*(width+t)/2,depth,spring-low,t,m)
    }
  }
  if(glazing){
    b.wall(x,low,0,width,spring-low,glazing)
    b.box(x-.065,low-.105,0,depth+.149,.221,width+t*2+.14,m)
  }
}
function lancet(b,x,y,w,h,image){
  const rise=Math.min(w*.76,h*.271)
  const pane=tex(image,0xffffff,([,v,z])=>[.5+z/w,(v-y)/h],2.56)
  arcade(b,x,w,y+h-rise,rise,.184,.37,pietra,null,null,pane,y)
  b.box(x-.177,y+h*.448,0,.097,h*.904,.049,0x544539)
}
// Yair Haklai's photograph resolves three registers, a steep lower
// splay and a single upright between the paired rows of saints.
function northLancet(b){
  const low=10.42,x=-.092
  lancet(b,x,low,2.5,10.46,'saints3')
  for(const s of pair){
    b.surface([[x,low,s*1.25],[-.581,9.42,s*1.726],
      [-.581,19.014,s*1.726],[x,19.014,s*1.25]],0x74685b)
    b.box(-.579,14.173,s*1.73,.149,9.623,.081,pietra)
  }
  b.surface([[x,low,-1.25],[x,low,1.25],[-.58,9.42,1.726],[-.58,9.42,-1.726]],0x988979)
  b.box(-.336,9.352,0,.669,.141,3.527,pietra)
  arcade(b,-.314,3.243,19.009,2.24,.154,.531,pietra)
  for(const f of [.186,.35,.513,.695,.853])b.box(x-.121,low+10.46*f,0,.067,.031,2.497,0x483d38)
}
function circularWindow(b,x,y,radius,photo,casing=.34,depth=0){
  const R=radius+casing
  for(const [d,t,l,m] of [[.03,.092,.18,pietra],[.1,.064,.26,light],[.145,.071,.44,sandstone]]){
    const s=R-d
    b.ring(x-.04,y,0,s,s,t,l,m,36)
  }
  b.ring(x-.036,y,0,R-.20,R-.20,casing-.2,.38,pietra,40)
  b.disc(x+depth-.052,y,0,radius+.04,radius+.04,photo?tex(photo,0xffffff,null,1.27):lit(0x9badb8),40)
  if(!photo){
    for(let i=-3;i<=3;i++){
      const v=radius*i*.25,h=Math.sqrt(radius*radius-v*v)
      b.box(x+depth-.105,y+v,0,.057,.043,2*h,0x786c5a)
      b.box(x+depth-.104,y,v,.058,2*h,.043,0x74665b)
    }
  }
}
// A view from directly under the eye sees only a crescent of the glass.
// Cut the full circular opening through each panel and set the glass back.
function drumPanel(b,w,photo){
  const h=46.47,lo=40.51,top=54.91,r=3.42,depth=1.628
  const shade=0x958877
  for(const s of pair){
    b.wall(0,lo,s*(w/2+r)/2,w/2-r+.01,top-lo,shade)
    for(let i=0;i<24;i++){
      const arc=j=>[0,h+s*r*Math.sin(j*PI/24),r*Math.cos(j*PI/24)]
      const p=arc(i),q=arc(i+1),v=s<0?lo:top
      b.surface([p,q,[0,v,q[2]],[0,v,p[2]]],shade)
    }
  }
  // Corazzi gives a clear diameter of about 4.65 m, with two splays.
  // The broad ring apparent from the floor is the mouth of the reveal.
  // The two camera angles resolve a dark fillet just before the glazing.
  const profile=[[.016,4.001],[-.044,3.997,0x5e514a],[-.087,3.941,0x7a6a58],
    [-.091,3.864,0x483d35],[-.133,3.799,0x67594f],[-.202,3.726,0x82756c],
    [-.21,3.683,0x463837],[-.222,3.582,0x95877f],[-.176,3.526,0x63544d],
    [-.177,3.45,0xb3aaa3],[-.208,r,0xcfcac8],[-.205,r-.064,0x5c4b40],
    [-.088,r-.075,0x443e39],[.071,r-.133,0x77777c],
    [1.278,2.55,0xa9b0c1],[1.394,2.483,0x838793],
    [1.452,2.432,0x564941],[1.492,2.342,0x302827],[depth+.004,2.325,0x564a4b]]
  const pt=([x,d],j)=>[x,h+Math.sin(j*PI/24)*d,Math.cos(j*PI/24)*d]
  for(let i=0;i<48;i++){
    for(let k=1;k<profile.length;k++){
      const p=profile[k-1],q=profile[k]
      b.surface([pt(p,i),pt(p,i+1),pt(q,i+1),pt(q,i)],q[2],null,.98-.048*(i%3===0))
    }
  }
  b.disc(depth,h,0,2.336,2.336,photo?tex(photo,0xffffff,null,3.26):lit(0xa8baca),48)
  if(!photo)for(let i=-3;i<=3;i++){
    const v=2.325*i*.25,l=2*Math.sqrt(2.325**2-v**2)
    b.box(depth-.056,h+v,0,.057,.043,l,0x786c5a)
    b.box(depth-.055,h,v,.058,l,.043,0x74665b)
  }
}
// Balusters visible against the lower fresco in Livioandronico2013.
// The 1291 px strip reads about 65 intervals. Use the same spacing for
// the lower walk. The rail returns on a mitre at the eight corners.
function drumGallery(b,y,w,upper,side){
  const shade=0x4d433a,cap=0x372e27
  const length=d=>w-2*d*Math.tan(PI/8)
  const rows=[[0,.02],[.078,.288],[.169,.309],[.268,.451],[.877,.47],
    [.994,.626],[1.058,.682],[1.101,.699],[1.173,.793],[1.226,.837],
    [1.321,.861],[1.369,.911],[1.473,.927],[1.51,.825],[1.51,0]]
  for(let i=1;i<rows.length;i++){
    const line=([h,d],s)=>[-d,y+h,s*length(d)/2]
    const a=rows[i-1],c=rows[i]
    b.surface([line(a,-1),line(a,1),line(c,1),line(c,-1)],
      i===3||i===8||i===11?light:i%2?shade:pietra)
  }
  const ledge=length(.727)
  for(let i=0;i<32;i++){
    const z=((i+.5)/32-.5)*ledge
    b.box(-.552,y+.668,z,.246,.449,.279,shade)
    b.box(-.633,y+.946,z,.354,.146,.33,sandstone)
    b.box(-.559,y+.432,z,.269,.137,.233,pietra)
  }
  const run=length(.765)
  b.box(-.765,y+1.541,0,.267,.081,run,shade)
  b.box(-.765,y+2.269,0,.248,.111,run,cap)
  b.box(-.765,y+2.328,0,.317,.061,run,pietra)
  const rail=[[1.571,.121],[1.63,.119],[1.708,.081],[2.01,.114],[2.148,.074],[2.225,.115]]
  const profile=rail.map(([h,r])=>[y+h,r])
  for(let j=0;j<65;j++)b.lathe(-.765,run*(j/65-.5),profile,light,4,PI/4,false)
  if(upper){
    // Haklai's photograph resolves two spots to the right of the
    // Coronation, a small one on the left, and two above Resurrection.
    const lamps=side===0?[-.368,.079,.193]:side===7?[.208,.325]:[-.28,-.394,.28,.394]
    for(const j of lamps){
      const z=run*j
      b.box(-.909,y+2.357,z,.167,.118,.253,0x463e36)
      b.disc(-.994,y+2.36,z,.101,.064,lit(0xfff6df),10)
      b.box(-.948,y+2.299,z,.093,.035,.167,lit(0xfff6df))
    }
  }
}
function galleryBand(b,x,y,w) {
  const h=1.32
  b.box(x-.167,y+h*.5,0,.52,h,w,pietra)
  b.box(x-.311,y+.117,0,.74,.239,w,dark)
  b.box(x-.36,y+.253,0,.91,.111,w,sandstone)
  b.box(x-.449,y+h-.267,0,1.17,.217,w,sandstone)
  b.box(x-.441,y+h-.07,0,1.26,.144,w,pietra)
  const n=Math.round(w/1.14)
  for(let j=0;j<n;j++){
    const z=w*((j+.5)/n-.5)
    b.box(x-.547,y+.64,z,.64,.76,.24,0x5e5247)
    b.box(x-.686,y+.886,z,.57,.283,.316,sandstone)
    b.box(x-.71,y+.54,z,.32,.197,.219,light)
  }
  // From the north aisle the far cornice is about 100 m away.
  // Carry the facing on the masonry nose, not 4 mm above the same plane.
  b.box(x-1.055,y+h+.187,0,.182,.694,w,pietra)
  b.wall(x-1.187,y+h-.16,0,w,.694,tex('gallery',0xefe9d8,([,,z],i)=>[(.5+z/w)*2,i>1?1:0]))
}
function clusterPier(b,x,z,wall=false){
  // Four major piers and four half shafts meet in an octagonal capital.
  const h=15.15,profile=[
    [-.091,1.677],[.222,1.677],[.26,1.653,light],[.295,1.631],[.328,1.674],
    [.363,1.708,sandstone],[.441,1.706],[.468,1.645],[.503,1.643,light],
    [.534,1.601],[.57,1.54],[1.49,1.54,plinth],[1.534,1.609],[1.59,1.628],
    [1.621,1.683,sandstone],[1.693,1.686],[1.72,1.65],[1.777,1.627,light],
    [1.814,1.59],[1.88,1.22],[13.08,1.22,dressed],
    [13.16,1.4,sandstone],[13.23,1.45],[13.29,1.41,dark],[14.58,1.73,acanthus],
    [14.67,1.76,dark],[14.77,1.62],[14.99,1.86],[h,1.86,sandstone],
  ]
  b.lathe(x,z,profile,pietra,8)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    b.frame(x+1.043*Math.cos(a),z+1.043*Math.sin(a),a,()=>{
      b.lathe(0,0,[[1.87,.48],[2.03,.51,sandstone],[2.16,.426],[13.08,.426,dressed],
        [13.15,.47],[13.22,.514,sandstone],[13.27,.461],[14.61,.732,acanthus],[14.79,.75,dark]],pietra,8)
      for(const s of pair){
        b.box(.401,7.575,s*.211,.072,10.99,.084,0x827972)
      }
    })
  }
  const sign=Math.sign(z), nudged=wall?z-sign*.16:z-sign*.56
  b.lathe(x,nudged,[[h,1.21],[16.73,1.21],[16.82,1.34],[17.02,1.37,light]],pietra,8)
  if(!wall){
    b.box(x,22.23,z-sign*.59,1.42,14.59,1.37,dressed)
    for(const s of pair)b.box(x+s*.61,22.15,z-sign*1.28,.128,14.42,.184,light)
    b.lathe(x,z-sign*.62,[[26.16,.83],[26.51,1.32],[26.75,1.33,light],[27.56,1.19],[28.18,1.45,acanthus],[28.34,1.55]],pietra,8)
  }
}

// Each bay is split into four web surfaces. The same curved diagonal defines
// the ribs in relief and the vault itself, preserving their common springing.
function vault(b,x,z,sx,sz,spring,edgeRise,apex,stone){
  const nx=16,ny=8
  const point=(u,v)=>{
    const a=Math.min(Math.abs(u),Math.abs(v)),c=Math.max(Math.abs(u),Math.abs(v))
    const y=spring+edgeRise*pointed(a)+(apex-spring-edgeRise)*Math.sqrt(Math.max(0,1-c*c))
    return [x+u*sx/2,y,z+v*sz/2]
  }
  for(let k=0;k<4;k++){
    const p=(i,j)=>{
      const t=j/ny,m=Math.sin(t*PI*.5),u=2*i/nx-1
      const a=m,b=u*m
      return k===0?point(a,b):k===1?point(-a,b):k===2?point(b,a):point(b,-a)
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      b.surface([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],stone,null,.97-.12*(j/ny)**3)
    }
  }
  for(const a of pair)for(const c of pair){
    let prev
    for(let i=0;i<=14;i++){
      const m=Math.sin(i*PI/28),p=point(a*m,c*m)
      p[1]-=.126
      if(prev)b.beam(prev,p,.34,pietra,.31)
      prev=p
    }
  }
  b.cylinder(x,z,apex-.39,apex+.08,.367,sandstone,12)
  b.cylinder(x,z,apex-.44,apex-.36,.232,light,12)
}
function westEnd(b) {
  b.frame(start,0,PI,()=>{
    // Intarsia sits over a recessed bedding course 23 mm below datum.
    // Let the wall run down through this, including the tips of the aisles.
    b.wall(0,-.044,0,38.11,41.964,plaster)
    const blocks=tex('westStone',0x988a80,([,y,z])=>[z/4.82,y/5.25],1.47)
    b.wall(-.027,0,0,19.78,11.78,blocks)
    b.box(-.256,4.74,0,.49,9.5,6.8,blocks)
    door(b,-.52,0,0,4.55,7.49,dark)
    // Keep the projection continuous over the archivolts, recesses and
    // consoles of the counterfaçade. Clock face area c.45 m² (Opera 9065).
    const mosaic=tex('westIn',0xfffefd,([,y,z])=>[.5+z/17.44,(y-9.03)/5.44])
    b.wall(-.111,9.03,0,17.44,5.44,mosaic)
    b.box(-.401,11.75,0,.755,5.439,7.12,mosaic)
    arcade(b,-.852,4.94,9.483,3.218,.219,.172,mosaic)
    arcade(b,-.81,5.54,9.464,3.55,.185,.151,mosaic)
    b.box(-.54,9.059,0,.95,.188,7.54,sandstone)
    b.box(-.475,8.872,0,.92,.191,7.36,pietra)
    b.box(-.15,14.447,0,.372,.093,19.92,sandstone)
    b.box(-.121,19.96,0,.16,.1,19.92,pietra)
    for(const s of pair){
      door(b,-.11,0,14.263*s,3.06,5.21,sandstone)
      b.frame(0,s*14.23,0,()=>circularWindow(b,-.115,19.08,1.923,s===-1?'roseL':'roseR',.27))
      for(const z of [5.629,7.585]){
        b.box(-.236,10.379,z*s,.246,1.71,.145,mosaic)
        b.box(-.169,9.463,z*s,.266,.705,.224,pietra)
      }
      b.box(-.247,9.859,s*6.191,.37,.159,5.12,pietra)
      b.box(-.431,8.109,s*2.976,.753,.806,.83,blocks)
    }
    b.close(()=>westDoorLights(b),marbleLevel)
    westTombs(b)
    b.box(-.303,18.509,0,.751,6.78,6.77,pietra)
    b.wall(-.697,15.141,0,6.707,6.707,tex('clock'))
    b.box(-.44,15.071,0,.99,.173,7.54,sandstone)
    b.box(-.417,14.434,0,.988,.187,7.19,pietra)
    for(let i=-3;i<=3;i++)b.box(-.734,14.75,i*1.002,.361,.529,.247,pietra)
    galleryBand(b,0,26.42,zPier*2)
    circularWindow(b,-.11,32.91,3.08,'rose',.51)
  })
}
function painting(b,key,left,width,height,base){
  b.box(-.08,base+height/2,left,.194,height+.14,width+.14,sandstone)
  b.wall(-.182,base,left,width,height,tex(key))
  frame(b,-.206,base-.081,left,width+.162,height+.162,.087,.061,pietra)
}
function nave(b,stalls){
  b.close(()=>naveFloor(b,start,bay),marbleLevel)
  westEnd(b)
  for(let i=0;i<4;i++){
    const x=start+(i+.5)*bay
    vault(b,x,0,bay,zPier*2,29.18,10.47,41.49,pale)
    for(const s of pair){
      // Side aisle and wall arcade. A dark red door interrupts each pair of
      // north/south bays, as in the existing structure.
      const mid=(zWall+zPier)*.5
      vault(b,x,mid*s,bay,zWall-zPier,15.21,10.73,27.75,0xb3a088)
      b.frame(x,s*zWall,s*PI/2,()=>{
        const north=i===3&&s<0
        b.wall(0,-.044,0,bay,28.564,north?0xc6bdad:plaster)
        if(i>=2)apron(north?b.elevation([[0,0],[2.56,3.181]]):b,bay)
        else b.wall(-.03,0,0,bay,2.49,0x877c6c)
        b.box(-.113,north?3.181:2.56,0,.217,.19,bay,pietra)
        // No bar crosses the fourth-bay glazing. The tie spans the
        // springings of the nearer arcade, in front of the window.
        if(!north)b.box(-.081,17.11,0,.158,.089,bay,0x97836d)
        // The early blind openings do not pierce the first two bays.
        // OPA 9146, 9156, 9154 and 9155 respectively, north then south.
        if(north)northLancet(b)
        else if(i>=2)lancet(b,-.071,9.36,2.5,10,'saints'+((i-2)*2+(s<0?1:2)))
        if(i===1||i===3&&s>0){
          const center=(x-sideDoors(s)[i===1?0:1])*s
          door(b,-.073,.01,center,3.31,5.87,pietra)
          b.box(-.38,3.04,center,.76,6.03,3.62,0x5d3428)
          for(const k of pair)frame(b,-.787,.41,center+k*.84,1.52,5.21,.097,.031,0x80513b)
        }
        if(s<0){
          // Opera di Santa Maria del Fiore catalogue 9137, 9125 and 9143.
          if(i===0){
            clipeus(b,-4.63,'emilio')
            clipeus(b,4.72,'arnolfo')
          }
          if(i===1)clipeus(b,-.512,'antonio',2.42)
          if(i===1)painting(b,'tolentino',5.21,5.22,8.33,2.72)
          if(i===2)painting(b,'hawkwood',-5.24,5.27,8.55,2.72)
          if(i===3)northBay(b,x,sideDoors(s)[1],stalls)
        }else{
          if(i===0){
            clipeus(b,4.71,'giotto')
            clipeus(b,-4.87,'filippo',2.64,2.49)
          }
          // Third bay of the south aisle: Opera 9147 and 9145.
          if(i===2){
            painting(b,'corsini',-4.641,3.37,4.06,2.72)
            painting(b,'marsili',4.561,2.98,3.87,2.72)
          }
        }
      })
      b.frame(x,s*zPier,s*PI/2,()=>{
        arcade(b,0,bay-2.13,15.14,10.57,1.08,1.83,pietra,27.98,plaster)
        b.wall(.02,27.89,0,bay,14.1,plaster)
        galleryBand(b,0,26.48,bay)
        circularWindow(b,-.019,33.61,1.83,null,.42)
      })
      // The 2010 floor views and the 2023 close-ups show the open nave
      // around the collection vessel. Keep seating at the liturgical end.
      if(i===3&&s<0)b.box(x,18.517,s*zPier,bay,.058,.058,dark)
      if(i===3)stalls.push(pews(b,x-bay*.39,s*4.76,5.45,10,1.31,'fiPew'))
      b.frame(start+bay*i,s*mid,0,()=>{
        arcade(b,0,zWall-zPier-.64,15.17,10.55,.42,.53,pietra)
      })
    }
  }
  for(let i=0;i<=4;i++){
    const x=start+bay*i
    for(const s of pair){
      clusterPier(b,x,zPier*s)
      clusterPier(b,x,(zWall+.617)*s,true)
    }
    arcade(b,x,zPier*2-.49,29.03,10.68,.43,.68,pietra,i===4?41.4:null,pale)
    // The slender transverse iron ties are prominent against the plaster vaults.
    b.box(x,24.3,0,.069,.064,2*zPier,dark)
    b.box(x,28.74,0,.058,.055,2*zPier,dark)
  }
  choirBarriers(b,stalls)
  shortRail(b)
  stalls.push((x,z)=>Math.abs(x-58.812)<.282&&z< -16.324&&z> -18.4)
  biondoPanel(b,start+bay-1.433,-zPier)
  for(const s of pair){
    b.frame((end+cx-apothem)*.5,zPier*s,PI/2*s,()=>{
      b.wall(0,15.18,-s*.78,cx-apothem-end+1.67,27.38,pale)
      b.box(.09,7.66,0,1.72,15.54,cx-apothem-end+.48,pietra)
      b.box(.61,22.62,-s*.39,.39,16.43,8.87,plaster)
    })
    // The side-aisle return continues to the diagonal, beyond the
    // western face of the octagon. The threshold engraving, Joanbanjo
    // and fipair9 each show the passage reaching above the organ loft.
    const diagonal=cx-apothem*Math.SQRT2+zWall
    const length=diagonal-end
    b.frame((diagonal+end)/2,s*zWall,PI/2*s,()=>{
      b.wall(0,-.044,0,length+.17,28.814,plaster)
      b.wall(-.044,-.044,0,length+.17,2.603,0x887f71)
      b.box(-.105,2.564,0,.218,.176,length,pietra)
      b.box(-.049,15.11,0,.112,.152,length,0x968575)
      if(s<0)northReturn(b,-.612)
    })
    slab(b,(end+diagonal)/2,s*14.41,-.018,length+.06,9.62,marble)
    b.box(cx-apothem-.96,8.04,s*8.87,3.19,16.28,2.28,pietra)
    b.box(diagonal-.204,12.02,s*(zWall-.141),.621,24.16,.437,pietra)
  }
  slab(b,cx-apothem-2.29,0,40.67,7.74,zPier*2,pale)
}

function tribuneChapel(b,index,which,w){
  const spring=7.12, width=4.41, depth=6.46
  arcade(b,-.21,width,spring,3.13,.47,.82,pietra,11.61,0x736251,null,0,.018)
  for(const s of pair){
    b.box(-.092,spring/2,s*(w+width)/4,.72,spring,(w-width)/2,pietra)
    b.box(-.09,(11.64+spring)/2,s*(w+width+.86)/4,.63,11.64-spring,(w-width-.87)/2,pietra)
    // The masonry pier spans X=-.452 to +.268. The inner lining only
    // starts at its rear edge. Coplanar faces here flickered in the view
    // from the north aisle, 100 m from this first row of chapels.
    const back=.268
    b.frame((depth+back)/2,s*width/2,s*PI/2,()=>b.wall(0,0,0,depth-back,11.08,0xcabdaa))
    b.frame(back/2,s*width/2,s*PI/2,()=>b.wall(0,spring,0,back,11.08-spring,0xcabdaa))
    // A continuous backing behind the two stone courses closes their
    // T-join against the intrados, including its oblique silhouettes.
    b.frame(depth/2,s*(width/2+.086),s*PI/2,()=>b.wall(0,-.09,0,depth+.159,11.48,0xcabdaa))
    b.cylinder(-.47,s*(width/2+.1),.31,7.04,.269,sandstone,8)
    b.cylinder(-.47,s*(width/2+.1),6.23,6.78,.345,pietra,8)
    b.cylinder(-.47,s*(width/2+.1),6.81,7.08,.419,sandstone,8)
  }
  b.wall(depth,0,0,width+.06,11.23,0xe2ccb1)
  // The true lancets are not all alike. Three documented windows supply the
  // remaining glazing until frontal images of all fifteen bays are available.
  const j=((index+which)%3+3)%3
  const east=which===0&&index===0
  if(east){
    lancet(b,depth-.093,4.29,1.521,5.74,'zenobiusGlass')
    b.wall(depth-.044,2.667,0,3.883,1.31,tex('zenobiusReredos'))
    frame(b,depth-.053,2.633,0,3.971,1.374,.057,.048,bronze)
  }else lancet(b,depth-.093,2.04,1.54,5.96,'lancet'+(j+1))
  vault(b,depth/2,0,depth,width,spring,3.38,10.89,0xc3ae8b)
  b.box(4.72,.13,0,3.66,.29,width,light)
  if(east){
    for(let k=0;k<2;k++)b.box(5.33,.314+k*.137,0,2.211-k*.36,.137,3.4-k*.27,light)
    b.box(5.721,1.031,0,1.168,.898,2.77,0x826844)
    b.wall(5.116,.546,0,1.678,.791,tex('zenobiusChest'))
    b.box(5.53,1.552,0,1.503,.151,3.08,marble)
    b.wall(4.767,1.308,0,3.119,.329,tex('zenobiusLace'))
    b.box(5.986,2.042,0,.631,.833,3.397,sandstone)
    b.wall(5.647,1.639,0,3.427,.833,tex('zenobiusTable'))
    for(const s of pair)for(const k of [.39,.81,1.277])candle(b,5.489,1.63,s*k,.985)
  }else{
    b.box(5.51,.89,0,1.02,1.26,2.21,pietra)
    b.box(5.52,1.52,0,1.17,.136,2.44,marble)
    frame(b,4.984,.43,0,1.92,.913,.118,.09,light)
    for(const s of pair)candle(b,5.36,1.59,s*.804,.663)
  }
  b.box(-.23,11.48,0,.56,.204,w,sandstone)
  // The conch springs at 25.80 m, just above the stone cornice.
  b.wall(0,11.56,0,w+.024,14.286,0xcebfa8)
  b.box(-.046,16.1,0,.12,.08,w,sandstone)
  lancet(b,-.088,14.53,1.94,7.77,'lancet'+((j+1)%3+1))
  galleryBand(b,0,24.39,w)
}

// One five-chapel tribune at the end of each transept and one facing east.
function tribune(b,which){
  const a=which*PI/4, center=27.75, d=9.3, half=d*Math.tan(PI/8),rear=apothem-center
  b.frame(cx+center*Math.cos(a),center*Math.sin(a),a,()=>{
    tribuneFloor(b)
    for(let k=-2;k<=2;k++){
      const angle=k*PI/4
      b.frame(d*Math.cos(angle),d*Math.sin(angle),angle,()=>tribuneChapel(b,k,which,2*half))
    }
    // Short oblique masonry joints at the two western springings.
    for(const s of pair){
      const p=[-half,s*d],q=[rear,s*seg],v=Math.atan2(q[1]-p[1],q[0]-p[0])-PI/2
      b.frame((p[0]+q[0])/2,(p[1]+q[1])/2,v,()=>{
        const w=Math.hypot(q[0]-p[0],q[1]-p[1])+.075
        b.wall(0,0,0,w,26.43,pietra)
      })
      slab(b,(rear-half)/2,s*(d+seg)/2,.004,Math.abs(rear+half),.87,light)
    }
    const pts=[[rear,seg]]
    for(let k=0;k<=5;k++) {
      const angle=PI*5/8-k*PI/4
      pts.push([d*Math.cos(angle)/c8,d*Math.sin(angle)/c8])
    }
    pts.push([rear,-seg])
    // The two springings on the open side rise in the plane of the arch.
    // The remaining five run inwards to the crown of the conch.
    for(let j=0;j<pts.length-1;j++){
      const p=pts[j],q=pts[(j+1)%pts.length]
      const at=([x,z],k)=>{
        const t=k*PI/24
        return [x===rear?rear:x*Math.cos(t),25.8+9.41*Math.sin(t),z*Math.cos(t)]
      }
      for(let i=0;i<12;i++){
        b.surface([at(p,i),at(q,i),at(q,i+1),at(p,i+1)],0xe3c59c,null,.91+.04*(j%3))
      }
    }
  })
}

function cantoriaBay(b,i,width){
  const sign=i===1?-1:1
  b.wall(0,0,0,width,40.89,plaster)
  b.wall(-.06,0,0,width,2.79,0xb4a792)
  b.box(-.09,2.89,0,.21,.17,width,pietra)
  // The north vestry has Luca della Robbia's Resurrection, the south
  // vestry his Ascension. Carve the archivolts inside the projection.
  const lunette=tex(i===1?'robbiaS':'robbiaN',0xf0ebdf,([,y,z])=>[.5+z/4.931,(y-5.819)/3.02])
  door(b,-.119,0,0,2.71,5.32,pietra)
  b.wall(-.271,5.817,0,4.931,3.026,lunette)
  for(const d of [0,.195,.411])arcade(b,-.376,3.095+d*2,6.04,1.891+d,.174,.253,lunette)
  for(const s of pair){
    b.box(-.24,4.531,s*3.18,.42,9.18,.908,0x776f65)
    b.box(-.307,4.773,s*3.18,.33,7.96,.639,light)
    b.box(-.354,.47,s*3.18,.643,.941,1.062,sandstone)
    for(const j of [1.732,1.967,2.24]){
      b.cylinder(-.318,s*j,.236,5.79,.191,sandstone,8)
      b.cylinder(-.318,s*j,5.58,6.136,.251,acanthus,8,.279)
    }
  }
  b.box(-.93,9.24,0,2.16,.54,7.81,pietra)
  for(let j=-3;j<=3;j++)b.box(-.78,8.73,j*1.044,1.81,.87,.344,sandstone)
  const pipes=tex(i===1?'organS':'organN',0xffffff,([,y,z])=>[.5+z/6.769,(y-10.199)/9.262])
  b.wall(-.084,10.2,0,6.769,4.781,pipes)
  for(let k=0;k<36;k++){
    const left=(k-18)/18,right=(k-17)/18
    b.surface([[-.084,14.98,3.385*left],[-.084,14.98,3.385*right],
      [-.084,14.98+4.381*pointed(right),3.385*right],[-.084,14.98+4.381*pointed(left),3.385*left]],pipes)
  }
  arcade(b,-.253,4.1,14.981,2.71,.491,.418,pipes)
  arcade(b,-.246,5.298,14.981,3.586,.533,.443,pipes)
  for(const s of pair)b.box(-.094,14.931,s*(width+6.76)/4,.216,.184,(width-6.76)/2,sandstone)
  for(let j=-15;j<=15;j++){
    const rj=Math.abs(j)
    if(rj===10)continue
    const z=j*.165,t=rj>10?4.498-(15-rj)*.333:4.873-Math.min(rj,14-rj)*.321
    b.cylinder(-.418,z,10.504,10.505+t,.073,0x898885,7)
    b.box(-.437,10.975,z,.114,.257,.083,dark)
  }
  for(const s of pair)b.cylinder(-.427,1.66*s,10.3,15.18,.107,sandstone,9)
  b.box(-1.841,9.97,0,.314,1.02,7.67,sandstone)
  b.wall(-2.049,9.453,0,7.693,1.052,tex('orgFence'))
  b.box(-1.861,10.56,0,.461,.172,7.87,light)
  b.wall(-.093,3.23,sign*5.89,1.84,1.56,light)
}
function sidePassage(b,i,w) {
  // The oblique passages connect the two lower aisles to the ambulatory.
  const spring=15.17,h=22.51,span=7.72,jamb=.44,outer=span+2*jamb
  arcade(b,.004,span,spring,6.15,jamb,.87,pietra,h,plaster)
  for(const s of pair){
    b.wall(0,0,s*(w+span)/4,(w-span)/2,spring,plaster)
    b.wall(0,spring,s*(w+outer)/4,(w-outer)/2,h-spring,plaster)
    for(const y of [spring,h])b.wall(.019,y-.05,s*(w+outer)/4,(w-outer)/2,.1,plaster)
    b.wall(.055,0,s*(w+span)/4,(w-span)/2,spring,0x85796d)
    b.box(.017,spring*.5,(span+jamb)*s/2,1.03,spring,jamb,pietra)
    b.box(.031,spring-.135,(span+jamb)*s/2,1.214,.27,jamb+.159,light)
  }
  // The short edges above the voussoirs do not line up with the long
  // wall edge. Close the joint on the back face of the spandrel.
  b.wall(.003,h-.214,0,w,.433,plaster)
  b.wall(0,h,0,w,40.7-h,plaster)
}
function crossing(b) {
  crossingFloor(b,cx)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    b.frame(cx+apothem*Math.cos(a),apothem*Math.sin(a),a,()=>{
      const width=seg*2
      if(i%2){
        if(i===1||i===7)cantoriaBay(b,i,width)
        else sidePassage(b,i,width)
        galleryBand(b,-.11,24.43,width)
      }else{
        const fill=i===4?pale:plaster
        arcade(b,-.004,width-1.26,24.79,9.91,1.01,2.12,pietra,40.94,fill)
        for(const s of pair)b.box(-.08,12.44,(seg-.14)*s,2.61,24.94,1.02,pietra)
        b.disc(-1.134,35.25,0,.619,.749,0xe2d3b6,16)
        b.box(-1.162,35.25,0,.048,1.35,.127,0x9c2922)
        b.box(-1.162,35.32,0,.052,.118,1.16,0x9c2922)
      }
      drumPanel(b,width,drumWindows[i])
      for(const s of pair){
        b.box(-.042,43.27,s*(seg-.26),.24,21.48,.54,sandstone)
      }
      // Corazzi's section, facing the drum from inside: a 13 m separation
      // between walks, with the upper pavement 53.85 m above the crossing.
      drumGallery(b,40.85-1.51,width,false)
      drumGallery(b,53.85-1.51,width,true,i)
      b.box(-.032,50.47,0,.083,.061,width,pietra)
    })
  }
  for(const s of pair){
    // Backing masonry for the two passages, inside the first diagonal buttress.
    b.box(88,5.86,20.47*s,13.33,11.94,1.04,pietra)
    // Return behind the outer jamb at x≈95.3, |z|≈17.0. Keep the
    // visible side behind the diagonal wall x-|z|=cx-√2*apothem.
    b.box(94.3,6.03,19.7*s,2.69,12.28,4.21,pietra)
    b.box(83.29,5.92,19.43*s,6.78,12.28,.74,pietra)
    // Terminate the vault return at the oblique spandrel. A rectangular
    // soffit here used to cut through the crossing above both side aisles.
    const cut=cx-Math.SQRT2*apothem+.012
    const soffit=(x,z)=>[x,27.77,s*z]
    b.surface([soffit(end-.06,zPier-.061),soffit(cut+zPier-.061,zPier-.061),
      soffit(cut+zWall,zWall),soffit(end-.06,zWall)],0xad9c85)
    b.frame(end,s*(zWall+zPier)/2,0,()=>arcade(b,0,zWall-zPier-.626,15.17,10.55,.422,.61,pietra,27.89))
  }
  for(const i of [0,2,6])tribune(b,i)
  // Curvature of the pointed fifth through opposing arrises. Use the Opera
  // nominal 45.5 m inner diameter. The intrados starts curving roughly
  // a metre above the last walk and meets the sill under the lantern.
  const R=.8*45.5,eye=3.21,theta=Math.acos((R-r+eye)/R)
  const courses=[]
  for(let i=0;i<=28;i++){
    const t=i*theta/28
    courses.push([54.85+(90-54.85)*Math.sin(t)/Math.sin(theta),r-R+R*Math.cos(t)])
  }
  judgement(b,cx,courses)
}

function crucifix(b,x,y) {
  // Surface coordinates on the historic Benedetto da Maiano crucifix.
  // Relief is projected only on the cross and the silhouette of the corpus.
  const width=2.51, scale=width/405
  const project=tex('maiano',0xffffff,([,v,z])=>[(z/scale+252-46)/415,1-(479-(v-y)/scale)/479])
  const p=(u,v,depth=0)=>[x-depth,y+(521-v)*scale,(u-252)*scale]
  for(const [left,right,top,base] of [[234,271,48,513],[52,453,178,212],[224,282,73,96]]){
    b.surface([p(left,base),p(right,base),p(right,top),p(left,top)],project)
  }
  b.box(x+.101,y+1.46,0,.19,2.95,.203,wood)
  b.box(x+.107,y+2.018,0,.191,.205,2.47,wood)
  const contours=[
    [[101,177],[115,176],[159,201],[213,216],[221,235],[177,224],[153,216],[106,204]],
    [[267,217],[357,196],[381,175],[396,177],[393,201],[372,205],[283,224],[272,234]],
    [[206,183],[230,166],[247,174],[266,209],[251,226],[216,212]],
    [[211,217],[274,211],[275,249],[271,275],[277,294],[224,303],[222,273]],
    [[203,293],[276,294],[277,352],[213,367]],
    [[228,349],[249,348],[248,419],[244,473],[239,483],[233,456],[231,411]],
    [[255,349],[275,348],[270,418],[259,482],[244,487],[251,431]],
  ]
  for(const contour of contours){
    const center=contour.reduce(([x,y],[u,v])=>[x+u/contour.length,y+v/contour.length],[0,0])
    for(let j=0;j<contour.length;j++){
      b.surface([p(...center,.119),p(...contour[j],.015),p(...contour[(j+1)%contour.length],.013)],project)
    }
  }
}
function canEnter(cxLocal,zLocal,stalls){
  const u=cxLocal-cx,v=Math.abs(zLocal),d=Math.abs(u)
  if(Math.hypot(cxLocal-(start+bay*1.5),zLocal)<.57)return false
  if(stalls.some(f=>f(cxLocal,zLocal)))return false
  if(cxLocal>start+.92&&cxLocal<end+.09&&v<zWall-.951){
    if(cxLocal<start+1.45&&v<8.3)return false
    const i=Math.round((cxLocal-start)/bay)
    if(Math.abs(cxLocal-(start+i*bay))<2.1&&(Math.abs(v-zPier)<2.14||v>zWall-2.1))return false
    return true
  }
  if(cxLocal>=end-.09&&cxLocal<cx-apothem+.51&&v<7.3)return true
  if(cxLocal>=end-.17&&cxLocal<95.7&&v>12.78&&v<15.74)return true
  const vertex=Math.max(d,v,(d+v)/Math.SQRT2)
  if(vertex<11.96)return false
  if(vertex<apothem-1.58)return true
  return (v<7.13&&u>18&&u<35.22)||(d<7.15&&v>18&&v<35.21)
}
export async function insideFiore(){
  const b=new Carving(),stalls=[]
  nave(b,stalls);crossing(b);choir(b,cx,crucifix)
  const views=[
    view('哥特式中殿',[9.41,1.63,0],[82,14.1,0]),
    {...view('穹顶上的最后审判',[cx,23.8,0],[cx+.19,74,0]),fov:72},
    {...view('基督与圣母',[cx,37.41,0],[cx+13.3,80,0]),fov:26},
    view('大理石镶嵌地坪',[31.54,18.64,.38],[31.65,0,.38]),
    view('乌切洛与卡斯塔尼奥',[41.48,1.63,-12.66],[41.41,6.39,-18.93]),
    view('但丁与佛罗伦萨',[71.291,1.63,-13.51],[71.291,4.94,-18.94]),
    view('祭坛与管风琴',[89.12,1.63,0],[117,11.11,0]),
    view('乔托与布鲁内莱斯基',[11.55,1.63,12.3],[11.55,3.7,18.96]),
    view('安东尼奥主教墓碑',[7.55,1.63,-6.61],[2,3.1,-6.61]),
    view('西墙二十四小时钟',[23.52,1.63,0],[1.83,14.55,0]),
    {...view('多纳泰罗的圣母加冕',[cx+10,46.37,0],[cx+apothem,46.62,0]),fov:42},
    ceilingView('fiore','八瓣穹顶与天窗 · 实拍机位'),
    ...[...floorViews,...aisleViews].map(({camera:c,key})=>({
      name:({c0_2:'红陶瓮与镶嵌星盘',c0_4:'大理石叶纹圆盘',
        ficant_9:'北侧廊与两座管风琴',fiFrame:'镶石花带与但丁像'})[key],
      eye:c.slice(0,3),target:c.slice(3,6),fov:c[6],up:c.slice(8,11)
    })),
  ]
  const model=await hall(b,'圣母百花大教堂',views,(x,z)=>canEnter(x,z,stalls),{hemi:1.52,key:.53,sky:0xfafaff,bounce:0xe5e5f1,sun:0xffeee6,lamps:[
    [12.9,12.5,0,170,29,0xffdbac],[55,23,0,490,48,0xf6f9ff],[100,16,0,386,42,0xffdbac],
    [136,11,0,332,28,0xffc077],[108,27,3,588,58,0xffe0b5],[136,22,0,281,20,0xffca78]
  ]},{fiSeams:seamSource})
  return polishNave(model,{start,bay,zPier,zWall,door:sideDoors(-1)[1]})
}
