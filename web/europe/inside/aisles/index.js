// Dedicated glass batch. The same atlas is read in reverse on the outside.
// All positions are in the shell's local coordinates, west threshold at y=0.
import aisle from './windows.webp'
import aisleAltars from './altars.webp'
import agataCase from '../pavement/case.webp'
import {altars} from './altars.js'
import naveNorth from './north.webp'
import tavolette from '../meridian/tavolette.webp'
import naveWest from './west.webp'
import visconti from './visconti.webp'
import lowGlass2 from './lowGlass2.webp'
import {baptistery} from './baptistery.js'
import {monuments} from './monuments.js'
import {southMonuments} from './south.js'
import {viscontiLip,viscontiReveal,viscontiLight} from './visconti.js'
import {brassLine} from './meridian.js'
import {paneFraction} from './north-lights.js'
import {naveLight,windows,sites,peak,arch,loop,tracery} from './register.js'
import {tecla,teclaOil,teclaGlass,teclaBlocks,teclaWindow} from '../tecla/index.js'
import {agnese,agneseOil,agneseBlocks,agneseGlass,agneseWindow} from '../agnese/index.js'
import {aisleBlocks as sideBlock} from './access.js'
import {archinto,apostles,nordBlocks,nordGlass,nordOil} from '../nord/index.js'
import {southDoor,doorOil,doorGlass,doorBlocks} from '../southdoor/index.js'
import {medici,mediciGlass,mediciOil,mediciBlocks} from '../medici/index.js'
import {borromeo,borromeoGlass,borromeoBlocks} from '../borromeo/index.js'
import {fonteOil,lowerMoulding} from '../fonte/index.js'
import {fonteGlass,observedOpening,fonteWindow} from '../fonte/vetrate.js'
export const aisleBlocks=(x,z)=>sideBlock(x,z)||teclaBlocks(x,z)||agneseBlocks(x,z)||doorBlocks(x,z)||nordBlocks(x,z)||mediciBlocks(x,z)||borromeoBlocks(x,z)
export {installMeridian} from './meridian.js'

export const aisleGlass={aisle,lowGlass2,...teclaGlass,...agneseGlass,...doorGlass,...nordGlass,...mediciGlass,...borromeoGlass,...fonteGlass}
export const aisleOil={aisleAltars,agataCase,naveNorth,tavolette,naveWest,visconti,...teclaOil,...agneseOil,...doorOil,...nordOil,...mediciOil,...fonteOil}

function opening(k,site){
  if(site.n===10)return medici(k)
  if(site.n===14)return southDoor(k)
  if(site.n===26)return borromeo(k)
  if(site.n===30)return archinto(k)
  const {x,z,dx,dz,ox,oz}=site
  const original=windows[site.n],side=site.n<=8||site.n>=32
  const measured=observedOpening(original)
  const b=measured??(side?naveLight(site.n):original)
  const back=side?.552:0
  const {width:w,bottom:y0,apex:y1,rise}=b
  const {plate,material='aisle'}=teclaWindow(site.n)??agneseWindow(site.n)??b
  const r=.5*w,top=y1-rise
  // Preserve the outer arris where the original survey resolves the
  // actual width of the three lights within the same masonry opening.
  const mouth=measured||b.north||site.n===2?1.085:r
  const p=(u,y,d)=>[x+dx*u+ox*d,y,z+dz*u+oz*d]
  const path=(mat,points,d,rad,c,n=7)=>k.rib(mat,points.map(([u,y])=>p(u,y,d)),rad,c,n)
  const edge=(pts,d,rad,shade)=>{
    if(site.n===2){
      // Run the two rolls to their actual intersections with the stone
      // slope. The inner bead ends lower on the same shoulder.
      const stem=pts.length===2&&Math.abs(pts[0][0])<.61
      const profile=d+.062-back
      if(!stem&&pts.length>12&&Math.abs(pts[0][0])>1.319){
        // One engaged roll masks the outside edges of the end lights.
        // The larger annular profiles are in viscontiReveal.
        if(shade!==0)return
        pts=pts.map(([u,y])=>[u*.9515,y])
        rad=.103
      }
      if(stem)rad=shade===1?.103:.045
      const start=5.905-1.07*(profile+.511)-rad*2.33
      pts=pts.map(([u,y])=>[u,Math.max(y,start)])
      return path('stone',pts,profile,rad,[0x564f43,0x6d685b,0x9a9385][shade],rad<.05?8:12)
    }
    path('stone',pts,d+.062-back,rad,[0x655549,0xa29281,0xcab8a5][shade],rad<.036?5:7)
  }
  const iron=(pts,d,rad)=>path('iron',pts,d+.045-back,rad,0x2f2a25,5)
  const strip=(mat,y,d,wide,tall,t)=>k.box(mat,x+ox*d,y,z+oz*d,
    dx?wide:tall,tall,dx?tall:wide,t)
  // The return has its own surface. Darken the inner edge nearest the
  // transmitted light, which is set back from both mouldings.
  const sill=site.n===2?viscontiLip:y0-.16
  if(side){
    // Remove masonry inside the opening. Splayed jambs connect the
    // narrow glazing plane to the 2.80 m inner arris of the wall.
    const half=site.n===2?1.65:mouth+.334,base=y0-.771
    const masonry=site.n<=5?'lowerWall':'ashlar'
    for(const q of [-1,1])
      k.box(masonry,x+q*(4.8+half)*.5,0,z-.32*oz,4.8-half,24,.64)
    k.box(masonry,x,0,z-.32*oz,half*2,base,.64)
    k.grid('ashlar',36,1,(u,v)=>{
      const y=top+peak(2*u-1,2*half,rise+.321)
      return p((u-.5)*2*half,y+(24-y)*v,0)
    })
    if(site.n===2)viscontiReveal(k,p,top,rise)
    else k.grid('ashlar',3,1,(u,v)=>p((2*u-1)*(r+(.341+mouth-r)*v),y0-.775*v,.035-back+.661*v),0xafa99a)
    if(site.n!==2)for(const q of [-1,1])k.quad('ashlar',p(q*r,y0,.035-back),p(q*half,base,.141),
      p(q*half,top,.141),p(q*r,top,.035-back),0xd6c9b6)
    if(site.n===38)lowerMoulding(k)
    else if(site.n!==2){
      strip('stone',y0-.84,.082,5.617,.135,0xd1c5b3)
      strip('stone',y0-.972,.064,5.619,.133,0xa7957b)
    }
  }
  const outline=(a,h)=>[[-a,sill],...arch(0,top,a*2,h,18),[a,sill]]
  if(!side)for(const q of [-1,1])k.quad('stone',
    p(q*r,sill,.035),p(q*(r+.354),sill,.359),
    p(q*(r+.354),top,.359),p(q*r,top,.035),0x79675b,.195,(top-sill)/3.4)
  if(site.n!==2)k.grid('stone',40,3,(u,v)=>{
    const a=r+(.354+mouth-r)*v
    return [...p((2*u-1)*a,top+peak(2*u-1,2*a,rise+.32*v),.035+.324*v-back*(1-v)),
      u*w*.82,v*.163,.45+.51*v]
  },0xb19b87)
  if(site.n!==2){
    path('stone',outline(mouth+.289,rise+.272),.306,.109,0xbaab9c,8)
    path('stone',outline(mouth+.457,rise+.427),.238,.147,0xac9988,9)
    path('stone',outline(mouth+.593,rise+.555),.132,.056,0xe3dace)
  }
  if(measured)return fonteWindow(k,b,p,iron)
  if(!side){
    strip('stone',y0-.242,.161,w+1.197,.222,0x9e8a77)
    strip('stone',y0-.124,.291,w+1.283,.139,0xd0bca7)
    strip('stone',y0-.403,.139,w+1.093,.183,0x837368)
  }

  if(site.n===2)viscontiLight(k,b,p)
  else k.grid(plate?material:'iron',42,b.alignment?52:4,(u,v)=>{
    const h=(top+peak(2*u-1,w,rise)-y0)*v
    const xyz=p((u-.5)*w,y0+h,.041-back)
    const gain=site.n===35?.081+.65*Math.min(1,Math.max(0,(h-1.35)/4.1)):1
    return plate?[...xyz,plate[0]+u*plate[2],plate[1]+paneFraction(b,y0+h)*plate[3],gain]:
      [...xyz,u,v]
  },plate?0xffffff:0x484345)
  if(site.n===31)return apostles(k,b,p,edge,iron)
  tracery(b,edge,iron)
  if(b.sacristy){
    // Chabe01, view 14. Three perforated roundels below the clear
    // diamond glazing and a dark intermediate floor inside the sacristy.
    const a=w/3
    for(let j=-1;j<2;j++){
      const c=j*a
      edge(loop(c,y0+.491,a*.432,26),.246,.058,1)
      edge(loop(c,y0+.491,.096,15),.242,.043,2)
      for(let i=0;i<8;i++){
        const t=i*Math.PI/4
        edge(loop(c+Math.cos(t)*a*.267,y0+.491+Math.sin(t)*a*.267,a*.112,12),
          .26,.034,1)
      }
    }
    strip('stone',y0+.977,.296,w+.236,.113,0xb9aa93)
  }
}
export function aisleWindows(k){
  for(const site of sites)opening(k,site)
  altars(k)
  baptistery(k)
  monuments(k)
  southMonuments(k)
  brassLine(k)
  tecla(k)
  agnese(k)
}
