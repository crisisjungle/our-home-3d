import { PI, TAU, Carving, assemble, tex, arch, column, cross, frame, ivory, cream, ash, coal } from './stonework.js'
import { giottoCentre, cathedralBase, towerBase, fenced, radialOffset } from './basamenti.js'
import { sideElevation, clerestory, tribunePanel } from './flanks.js'
import { drumEye, frieze, ballatoio } from './tamburo.js'
import { pilasters, southwest, tamburoF } from './fiore-tamburo.js'
import { coveringVele } from './vele.js'
import { shellPhotos } from './fiore-costole.js'
import { naveRoof, chapelRoof } from './cupole.js'
import { terraceVisitors } from './lanterna-visitors.js'
import { lanterna } from './lanterna.js'
import { calotta } from './calotte.js'
import { lowerRoof } from './terrace.js'
import { blindTribunes } from './tribune-morte.js'

const green=0x3e514a,pink=0xbf9483,white=0xece6d8,lintel=0x877968
const eighth=PI/8,C=Math.cos(eighth),S=Math.sin(eighth),cupola=108
const roof=tex('navetile'),inlay=tex('marquetry')
const sides=[-1,1]

// Survey marks on the 500x653 west elevation. Split the projection at the
// jambs so the three recessed portals retain their own centres and widths.
const facadeMarks=[[5,-20.5],[20,-18.86],[72,-13.06],[108,-8.35],[183,0],[253,8.35],[296,13.06],[343,18.86],[352,20.5]]
function project(n,from,to){
  let i=1
  while(i<facadeMarks.length-1&&n>facadeMarks[i][from])i++
  const a=facadeMarks[i-1],b=facadeMarks[i]
  return a[to]+(b[to]-a[to])*(n-a[from])/(b[from]-a[from])
}
const frontStone=tex('west',0xffffff,([,y,z])=>[(project(z,1,0)-2)/355,(y-.48)/49.95])
const fy=v=>.48+(648-v)*49.95/430,fz=u=>project(u,0,1)
const roofline=[[5,382],[33,382],[40,391],[91,389],[92,381],[99,381],[101,293],[102,274],[95,237],[121,237],[126,248],[186,220],[238,247],[241,236],[268,236],[272,291],[272,387],[324,386],[327,378],[352,378]]
function florentineFront(b,far=false){
  const m=frontStone,base=.48,shelf=fy(463),back=1.38
  const face=(x,u0,u1,v0,v1,y0=base,y1=base)=>{
    b.surface([[x,y0,fz(u0)],[x,y1,fz(u1)],[x,fy(v1),fz(u1)],[x,fy(v0),fz(u0)]],m)
  }
  // The upper side cornices project beyond the blocks below them.
  for(let i=1;i<roofline.length;i++){
    const [u,v]=roofline[i-1],[r,t]=roofline[i]
    if(u<r){
      const left=i===7?95:u,right=i===14?272:r
      face(0,left,right,v,t,shelf,shelf)
      b.surface([[back,base,fz(left)],[back,base,fz(right)],[back,fy(t),fz(right)],[back,fy(v),fz(left)]],cream)
    }
    b.surface([[0,fy(v),fz(u)],[0,fy(t),fz(r)],[back,fy(t),fz(r)],[back,fy(v),fz(u)]],white)
  }
  // Slender triangular slivers of marble between the cornices and shafts.
  for(const x of [0,back]){
    for(const tri of [[[99,381],[95,293],[101,293]],[[95,237],[95,293],[102,274]],[[95,293],[101,293],[102,274]]]){
      b.surface(tri.map(([u,v])=>[x,fy(v),fz(u)]),x===0?m:white)
    }
  }
  for(const u of [5,352]){
    b.surface([[0,base,fz(u)],[back,base,fz(u)],[back,fy(382),fz(u)],[0,fy(382),fz(u)]],inlay)
  }
  if(far){face(0,5,352,463,463);return}
  let last=5
  // Width/height of the sloping reveal are sampled at each moulding. Both
  // the voussoirs and jambs project from the same source as the recess.
  for(const [u,half,spring,rise,depth] of [[68,22,591,36,.81],[185,35,570,56,1.14],[296,22,591,36,.81]]){
    face(0,last,u-half,463,463)
    last=u+half
    const point=(t,a)=>{
      const dx=half*(1-.54*t)*Math.sin(a)
      const dy=rise*(1-.59*t)*Math.cos(a)*(1-.064*Math.abs(Math.sin(2*a)))
      return [depth*t,fy(spring-dy),fz(u+dx)]
    }
    const levels=[0,.09,.20,.27,.54,.64,.72,.93,1]
    const offsets=[0,-.09,-.16,-.02,-.06,-.14,-.02,-.03,0]
    for(let j=0;j<levels.length;j++){
      const t=levels[j],pt=a=>{
        const p=point(t,a)
        p[0]+=offsets[j]
        return p
      }
      const side=(x,s)=>[x[0],s,x[2]]
      for(let i=0;i<24;i++){
        const a=PI*(i/24-.5),c=a+PI/24,p=pt(a),q=pt(c)
        if(!j)b.surface([p,q,side(q,shelf),side(p,shelf)],m)
        else{
          const prev=a=>{const p=point(levels[j-1],a);p[0]+=offsets[j-1];return p}
          b.surface([prev(a),prev(c),q,p],m,null,j%3===1?.84:1)
          if(i===0||i===23){
            const edge=i?q:p,outer=prev(i?c:a)
            b.surface([side(outer,base),side(edge,base),edge,outer],m)
          }
        }
        if(t===1)b.surface([side(p,base),side(q,base),q,p],m)
      }
    }
    const w=fz(last)-fz(u-half)
    b.box(depth/2,.461,fz(u),depth+.04,.066,w+.32,ivory)
  }
  face(0,last,352,463,463)
  const block=(x,u,v,u2,v2,d)=>{
    const l=fz(u),r=fz(u2)
    b.box(x-d/2,(fy(v)+fy(v2))/2,(l+r)/2,d,fy(v)-fy(v2),r-l,m)
  }
  for(const [u,r,v,d]of [[7,39,381,.52],[94,122,380,.65],[240,267,380,.65],[330,351,379,.52]]){
    block(.012,u,648,r,v,d)
    for(const y of [641,599,589,540,493,461,454,413,404,388])block(-d+.025,u-1.8,y,r+1.8,y-3.1,.165)
  }
  for(const [u,r]of [[101,123],[243,266]]){
    block(.012,u,389,r,263,.41)
    block(-.38,u-3,302,r+2,295,.23)
    block(-.37,u-5,267,r+3,244,.24)
  }
  for(const [u,v,r] of [[72,495,21],[190,365,38.4],[297,495,21]]){
    const y=fy(v),z=fz(u),rx=(fz(u+r)-fz(u-r))/2,ry=fy(v-r)-y
    for(const [scale,t,d] of [[1,.115,.16],[.93,.16,.25],[.86,.088,.32]]){
      b.ring(-.03,y,z,rx*scale,ry*scale,t,d,m,40)
    }
    b.close(()=>{
      const count=r>30?24:16
      for(let j=0;j<count;j++){
        const p=j*TAU/count,q=f=>[-.081,y+ry*Math.sin(p)*f,z+rx*Math.cos(p)*f]
        b.beam(q(.22),q(.669),.077,m,.119,[1,0,0])
      }
    })
  }
  for(const [u,v,span,sideY]of [[68,516,23.7,557],[182,460,32,518],[296,516,23.7,557]]){
    const top=fy(v),mid=fz(u),low=fy(sideY)
    for(const sign of sides){
      const at=fz(u+sign*span)
      b.beam([-.13,low,at],[-.13,top,mid],.38,m,.42,[1,0,0])
      b.box(-.16,(low+base)/2,at,.34,low-base,.41,m)
      b.box(-.27,fy(sideY+2),at,.29,.35,.53,m)
      b.close(()=>{
        for(let j=1;j<12;j++){
          const y=top-(top-low)*j/12,z=mid+(at-mid)*j/12
          b.bead(-.32,y,z,.123,m,5,.207)
        }
      })
    }
  }
  for(const [u,u2,v]of [[40,92,458],[126,239,462],[268,329,457],[121,240,307],[121,240,280],[39,94,408],[269,326,406]]){
    block(.01,u,v,u2,v-3,.36)
  }
  b.close(()=>{
    for(const u of [42,57,74,90,126,141,156,172,193,209,224,238,270,287,304,322]){
      const z=fz(u),y=fy(451)
      b.cylinder(-.21,z,y,fy(419),.115,m,8)
      b.box(-.16,fy(450),z,.32,.2,.45,m)
      b.box(-.16,fy(420),z,.42,.24,.45,m)
      for(const sign of sides)b.beam([-.19,fy(418),z],[-.19,fy(409),z+.79*sign],.134,m,.25,[1,0,0])
    }
    for(const sign of sides)for(let i=0;i<18;i++){
      const u=186+sign*(i+.5)*2.93
      block(-.026,u-.69,232+Math.abs(186-u)*.437,u+.69,224+Math.abs(186-u)*.437,.32)
    }
  })
  b.box(.78,.15,0,2,.43,41,ash)
  cross(b,.5,0,52.95,2.72,0x75624b)
}

// The four doorways are distinct. South portals are documented with open
// doors and visitors on the threshold. Their lower fields use a separate
// dark timber inset, keeping photographic visitors out of the moving crowd.
function flankPortal(b,z,sign,east){
  const key=sign>0?(east?'canonPort':'campPort'):(east?'mandorlaPort':'ballaPort')
  const [w,h,sill,peak]={
    campPort:[5.71,19.65,2.54,.53],canonPort:[5.65,14.08,2.15,.67],
    mandorlaPort:[5.81,16.69,.52,.69],ballaPort:[5.29,17.72,.53,.59]
  }[key]
  const m=tex(key,0xffffff,([,y,u])=>[.5+(u-z)/w,(y-sill)/h])
  const top=sill+h
  b.wall(-.61,sill,z,w,h,m)
  if(sign>0){
    b.wall(-.607,.53,z,w,sill-.53,0x211a14)
    b.box(-.614,(sill+.53)/2,z,.043,sill-.53,.081,0x4b2f1d)
    for(let k=-2;k<=2;k++)b.box(-.62,(sill+.53)/2,z+k*.482,.03,sill-.53,.047,0x39251b)
    for(const s of sides){
      const jamb=tex(east?'canonJamb':'campJamb',0xffffff,([,y,u])=>[1.98-s*(u-z)/(w*.25),.174+.64*(y-.53)/(sill-.53)])
      b.box(-.568,(sill+.53)/2,z+s*w*.375,.367,sill-.53,w*.249,jamb)
      b.box(-.679,(sill+.53)/2,z+s*w*.283,.276,sill-.53,.09,jamb)
      b.box(-.731,.868,z+s*w*.375,.451,.073,w*.248,cream)
      b.box(-.751,.661,z+s*w*.375,.51,.232,w*.259,white)
    }
  }
  for(const s of sides){
    for(const [d,wid,u]of [[.62,.21,.48],[.79,.16,.397],[.71,.16,.307]]){
      b.box(-d*.5-.051,sill+h*peak*.5,z+s*w*u,d,h*peak,wid,m)
    }
    b.beam([-.68,sill+h*peak,z+s*w*.446],[-.68,top-.55,z],.2,m,.36,[1,0,0])
    b.surface([[0,top,z+s*w*.5],[-.61,top,z+s*w*.5],[-.61,sill,z+s*w*.5],[0,sill,z+s*w*.5]],cream)
  }
  b.box(-.31,top,z,.62,.036,w,white)
  b.box(-.45,.482,z,.98,.17,w+.42,cream)
  const y=sill+h*({campPort:.26,canonPort:.34,mandorlaPort:.43,ballaPort:.40})[key]
  b.box(-.52,y,z,.81,.25,w*.94,m)
}

function nave(b){
  // Four large bays per aisle. The central roof's second slope and the
  // narrower terracotta lean-to roofs are visible from the lantern.
  b.box(42,15,0,81.4,30,40.04,cream)
  b.box(42,35.8,0,81.4,12.6,20.57,white)
  for(const side of sides){
    sideElevation(b,side,flankPortal)
    clerestory(b,side)
    lowerRoof(b,side)
    naveRoof(b,side)
  }
  florentineFront(b)
}

function tower(b){
  b.frame(...giottoCentre,0,()=>{
    const sill=.46,w=14.05,top=84.7
    towerBase(b)
    b.box(0,41.58,0,13.85,82.48,13.85,cream)
    b.around(0,0,w/2,4,i=>{
      const marble=tex(i===0?'giottoEast':i===2?'westTower':'giotto',i%2?0xb9d7f7:0xffffff,([,y,z])=>[Math.min(.993,Math.max(.007,.5+z/14.58)),(y-sill)/(top-sill)])
      b.wall(0,sill,0,w,top-sill,marble)
      // The tower is not a plain square prism: the four corner shafts
      // rise through all five divisions, to the overhanging battlement.
      for(const s of sides){
        b.box(-.135,40.29,s*6.36,.66,79.63,1.68,marble)
      }
      for(const [h,t,d] of [[13.06,.35,.31],[19.94,.42,.34],[26.32,.51,.43],[28.32,.55,.66],[41.95,.43,.51],[43.07,.42,.56],[56.46,.42,.55],[58.13,.35,.63],[78.13,.48,.59],[82.12,.5,1.08],[84.42,.46,1.13]]){
        b.box(-d*.5,h,0,d,t,w+1.06,marble)
      }
      for(const [y,z,width,h,count] of [[29.86,1.83,2.71,9.92,2],[44.01,1.83,2.71,10.1,2],[60.18,0,5.48,13.7,3]]){
        for(const mid of z?[-z,z]:[0]){
          for(let j=0;j<count;j++){
            const zz=mid-width/2+width*(j+.5)/count
            const opening=width/count-.17
            arch(b,-.058,y,zz,opening,h-.54,.092,ivory,0x17181a,.74)
          }
          for(let j=0;j<=count;j++){
            const zz=mid-width/2+width*j/count
            b.box(-.201,y+h*.448,zz,.364,h*.898,.18,white)
          }
          b.box(-.205,y-.09,mid,.42,.19,width+.28,cream)
        }
      }
      b.close(()=>{
        b.wall(-.507,78.486,0,14.19,2.81,0x352e2b)
        for(let j=0;j<=16;j++){
          const z=(j-8)*.887
          b.box(-.758,79.95,z,.547,2.353,.244,white)
          b.box(-.751,80.481,z,.578,.213,.314,ash)
          if(j===16)continue
          for(const side of sides){
            const z0=z+.443
            b.beam([-.92,80.489,z0+side*.341],[-.92,81.084,z0],.186,white,.245,[1,0,0])
          }
        }
        for(const side of sides)b.box(-.774,79.821,7.353*side,.654,2.748,.647,white)
      })
      b.box(-.619,81.557,0,1.031,1.214,16.155,cream)
      b.box(-.42,83.26,0,1.31,1.88,15.5,white)
      b.box(-.729,82.631,0,.788,1.472,16.036,white)
      b.wall(-1.147,81.93,0,16.145,1.249,tex('circlesG'))
      b.wall(-1.168,83.201,0,16.145,1.359,tex('parapetG'))
      b.box(-.752,84.56,0,.772,.28,15.81,white)
      // Giotto's four slopes stand inside a narrow public gallery. A
      // photograph taken from the dome resolves the roof hatch, ridges,
      // curved safety frames on the parapet and lightning conductor.
      const extent=5.746
      const eave=[w/2-extent,84.841,-extent],peak=[w/2,87.737,0]
      b.surface([eave,[eave[0],eave[1],extent],peak],
        tex(i===0?'roofGiottoE':'roofGiotto',0xf5dccd),i===0?[[0,0],[1,0],[.635,1]]:[[0,0],[7,0],[3.5,1]])
      b.box(eave[0]+.16,84.047,0,.318,1.606,extent*2,0xb7a091)
      b.beam(eave,peak,.116,0xc78b65)
      b.close(()=>{
        b.beam([w/2,90.74,0],[eave[0]+.28,84.968,0],.021,0x534b46)
        for(let j=-6;j<7;j++){
          const z=j*1.112
          let last
          for(let k=0;k<=6;k++){
            const a=k*PI/6,p=[.309-1.111*Math.cos(a),84.691+1.14*Math.sin(a),z]
            if(last)b.beam(last,p,.046,0x736861)
            last=p
          }
        }
        for(const d of [-1,1])b.box(.312+d*.499,85.709,0,.048,.048,13.39,0x726860)
        if(i===0)b.box(2.68,85.543,0,.09,.108,1.47,ash)
      },2)
    })
    b.box(0,83.282,0,14.726,.191,14.726,ash)
    b.box(0,87.791,0,.84,.622,.84,lintel)
    b.close(()=>b.cylinder(0,0,87.881,91.79,.072,0x46423c,8),2)
  })
}

function tribunes(b){
  // Three radial apses, each with five perimeter chapels. The eight-sided
  // upper covers have separate measured profiles.
  for(const angle of [0,PI/2,-PI/2]){
    b.frame(cupola+radialOffset(angle)*Math.cos(angle),radialOffset(angle)*Math.sin(angle),angle,()=>{
      chapelRoof(b)
      const screen=b.elevation([[.67,.67],[22.32,19.846]])
      screen.around(0,0,17.25,8,(i)=>{
        if(i>2&&i<6)return
        const w=2*17.25*Math.tan(eighth)
        tribunePanel(screen,w)
      })
      b.around(0,0,10.46,8,(i)=>{
        if(i>2&&i<6)return
        const w=8.68
        b.wall(-.067,19.03,0,w,11.846,tex('upperA'))
        const pane=tex('upperA',0xffffff,([,y,z])=>[.5+z/w,(y-19.03)/11.846])
        arch(b,-.15,19.06,0,2.84,10.821,.18,pane,pane,.51)
        b.ring(-.13,26.08,0,3.89,3.455,.26,.21,pane,18,0,PI)
        b.box(-.46,23.059,0,.33,7.572,.18,cream)
      })
      calotta(b,angle)
    })
  }
  blindTribunes(b,cupola)
}

function mainDome(b){
  b.frame(cupola,0,0,()=>{
    b.lathe(0,0,[[.48,27.02],[39.72,27.02],[40.63,27.51,green],[40.98,27.66,white]],cream,8)
    b.lathe(0,0,[[50.52,27.66],[54.38,27.38,0xad9067],[55.15,27.4,white]],cream,8)
    b.around(0,0,27.66*C,8,(i)=>{
      const w=27.66*S*2
      // Lower register: paired marble panels and the patterned band
      // above them, immediately visible behind the blind tribunes.
      const field=w*.971/12
      for(let j=0;j<12;j++)b.wall(.563,31.726,field*(j-5.5),field+.007,7.173,tex('baseDrumF'))
      for(let j=0;j<7;j++)b.wall(-.019,38.895,w*(j-3)/7,w/7+.005,2.106,tex('corniceDrumF'))
      b.box(.282,39.927,0,.578,2.13,w-.036,cream)
      for(const y of [39.31,40.773,40.892])b.box(-.021,y,0,.157,.078,w+.023,ivory)
      // On the SW face the photograph stops at the two projecting
      // pilasters. Keep the actual oculus round while narrowing its field.
      drumEye(b,i,i===3?w-2.428:w)
      if(i===1)ballatoio(b,w)
      else if(i===3){
        pilasters(b,w)
        southwest(b,w)
      }
      else frieze(b,i,w)
    })
    b.around(0,0,27.023,8,()=>{
      b.box(-.079,35.324,0,.416,7.213,1.724,ivory)
      b.wall(-.297,31.725,0,1.69,7.185,tex('pierDrumF'))
      for(const h of [32.11,35.339,38.71])b.box(-.119,h,0,.607,.109,1.812,ivory)
      b.box(-.289,39.935,0,1.011,2.13,2.492,cream)
      b.wall(-.802,38.872,0,2.48,2.119,tex('corniceDrumF'))
    },eighth)
    coveringVele(b)
    lanterna(b)
  })
}
// Beyond the near skyline retain the projected façade, eight sails, three
// tribunes and the campanile. Small arch extrusions disappear first.
function fioreSkyline(b){
  florentineFront(b,true)
  b.box(42,15,0,81.3,30,40,cream)
  b.box(42,35.8,0,81.2,12.5,20.55,white)
  for(const side of sides){
    b.surface([[1.27,30,side*20],[84,30,side*20],[84,32.75,side*10.28],[1.27,32.75,side*10.28]],roof,[[0,0],[0,3.4],[1.3,3.4],[1.3,0]])
    naveRoof(b,side,true)
    b.frame(41.31,side*20.06,-side*PI/2,()=>{
      for(let i=0;i<4;i++){
        b.wall(0,.47,(i-1.5)*20,20.02,30,tex('bay'))
        b.disc(9.6,36.22,(i-1.5)*20,2.1,2.1,coal,10)
      }
    })
  }
  b.around(...giottoCentre,7.39,4,i=>{
    b.wall(0,.35,0,14.79,84.14,tex(i===2?'westTower':i===0?'giottoEast':'giotto',i%2?0xb9d7f7:0xffffff))
    b.box(0,83.89,0,1.1,1.61,15.74,ivory)
  })
  b.box(giottoCentre[0],83.67,giottoCentre[1],14.94,1.53,14.94,roof)
  b.lathe(...giottoCentre,[[84.84,8.12],[87.74,.27]],roof,4,PI/4)
  for(const a of [0,PI/2,-PI/2]){
    b.frame(cupola+radialOffset(a)*Math.cos(a),radialOffset(a)*Math.sin(a),a,()=>{
      b.lathe(0,0,[[.26,18.69],[19.846,18.69,tex('marquetry')],[19.031,11.27,roof],[31.58,11.77,tex('upperA')]],white,8)
      calotta(b,a,true)
      b.around(0,0,17.35,8,()=>{
        b.wall(0,5,0,2.76,10,coal)
        b.wall(0,14.37,0,14.19,5.29,tex('arcadeA'))
        b.box(-.18,17.67,7.11,.57,4.79,.59,white)
      })
    })
  }
  blindTribunes(b,cupola,true)
  b.frame(cupola,0,0,()=>{
    b.lathe(0,0,[[.29,27.08],[40.85,27.6],[49.92,27.65,tex('drum')],[55.15,27.4,0xaf936e]],cream,8)
    b.around(0,0,0,8,()=>b.disc(25.68,45.75,0,3.6,3.6,0x333536,12))
    coveringVele(b,true)
    b.lathe(0,0,[[90.69,6.38],[91.51,6.38],[92.42,4.42],[103.37,4.13],[111.54,.69],[112.71,1.23,0xe4b149],[113.98,.5,0xe4b149]],white,8)
    b.around(0,0,4.07,8,()=>b.wall(-.05,92.47,0,1.57,8.861,coal))
    b.box(0,114.76,0,.22,2.47,.22,0x755432)
    b.box(0,115.35,0,.22,.21,1.53,0x755432)
  })
}

export async function createFiore(bounds){
  const b=new Carving()
  cathedralBase(b)
  nave(b);tribunes(b);mainDome(b);tower(b)
  b.distant(()=>fioreSkyline(b))
  return {...fenced(await assemble(b,{...shellPhotos,tamburoF},'佛罗伦萨 · 圣母百花大教堂',bounds),b),terraceVisitors}
}
