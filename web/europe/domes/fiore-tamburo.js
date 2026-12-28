// Southwest face above the Tribuna Morta. Local +X leads into the drum,
// +Z runs left to right from the street. The projecting blocks interrupt
// the central brick panel at both ends, and turn onto the adjacent faces.
import {tex,ivory,cream,ash} from './stonework.js'
import regions from './fiore/tamburo.json'
import tamburoF from './fiore/tamburo.webp'
export {tamburoF}

const sides=[-1,1],iron=0x51453d,lip=0x8a7662
const turn=Math.SQRT1_2,tan=Math.SQRT2-1
function plate(key,gain=1,coords){
  const [x,y,w,h]=regions[key],uv=[[0,0],[1,0],[1,1],[0,1]]
  return tex('tamburoF',0xffffff,(p,i)=>{
    const [u,v]=coords?coords(p,i):uv[i]
    return [(x+.5+(w-1)*u)/1024,1-(y+.5+(h-1)*(1-v))/768]
  },gain)
}

// Two green uprights flank each arris. Their returns lie along the same
// 45-degree change of plane as the masonry of the octagon. The horizontal
// cornice below the eye overlaps the short base of each pilaster.
export function pilasters(b,w){
  const half=w/2
  for(const s of sides){
    function wing(x,y,t,side){
      const r=half+x*tan
      return side?[-x+t*turn,y,s*(r+t*turn)]:[-x,y,s*(r-t)]
    }
    function course(lo,hi,left,right,returning=ivory){
      const [y,x,t]=lo,[v,d,u]=hi
      for(const back of [0,1]){
        const a=wing(x,y,0,back),c=wing(x,y,t,back)
        const e=wing(d,v,0,back),f=wing(d,v,u,back)
        const q=wing(-.06,y,t-(x+.06)*tan,back),r=wing(-.06,v,u-(d+.06)*tan,back)
        b.surface([a,c,f,e],back?right:left)
        b.surface([c,q,r,f],returning,null,.774)
      }
    }
    const corner=plate('cornerBase',1.084),m=s<0?'westPier':'southPier'
    course([40.17,.582,1.645],[40.76,.582,1.645],corner,corner)
    course([40.76,.582,1.645],[40.875,.432,1.518],ash,ash)
    course([40.875,.432,1.518],[41.198,.427,1.492],corner,corner)
    course([41.198,.427,1.492],[41.25,.372,1.404],ivory,ivory)
    course([41.25,.372,1.404],[50.57,.372,1.404],plate(m,1.24),plate('turn',1.036))
    course([50.57,.372,1.404],[50.674,.429,1.448],lip,lip)
    course([50.674,.429,1.448],[50.768,.117,1.081],0x925d44,0x925d44)
    // The pier above is rough stone below the marble collar, not a
    // continuation of the green panels. Retain the collar in meridian().
    const foot=plate('pierFoot',1.038)
    course([50.768,.117,1.081],[56.536,.296,1.19],foot,foot,foot)
  }
  b.close(()=>{
    for(let j=-1;j<=1;j++)b.wall(-.142,39.142,6.638*j,6.64,1.844,plate('mouldings',1.08))
    for(const [y,x,h] of [[40.89,.452,.101],[40.712,.392,.064],[40.45,.28,.041],[39.187,.227,.09]]){
      b.box(-x*.46,y,0,x,h,w-1.811,ivory)
    }
  })
}

// Front edges of the twelve cantilevers in m5_4 and flankF_110. The
// smaller gap between nos. 10 and 11 is below the barred opening.
// Heights and projection are estimates relative to the two courses.
export const seats=[-8.071,-6.596,-5.12,-3.633,-2.136,-.657,.818,2.298,3.775,5.258,6.439,8.099]
const bracket=plate('head',.951)
function cantilever(b,z){
  b.box(-.258,53.562,z,.443,.369,.452,bracket)
  b.box(-.232,53.772,z,.386,.063,.788,0x947c61)
  b.box(-.291,53.845,z,.513,.091,.845,bracket)
  b.close(()=>{
    // The tower view shows a darker, capped upper bed divided into
    // three parts. Its rear edge disappears into the masonry.
    const a=z-.421,c=z+.421,h=53.894
    b.surface([[-.547,h,a],[-.547,h,c],[-.06,h,c],[-.06,h,a]],0x795647)
    for(const s of sides)b.box(-.295,h+.024,z+s*.151,.462,.053,.054,0x664837)
  })
  b.close(()=>{
    b.box(-.268,53.371,z,.41,.046,.428,0x766049)
    // The short iron ties enter the wall below the blocks. They are
    // particularly clear in Rhododendrites' oblique terrace photograph.
    b.beam([-.069,53.382,z-.543],[-.436,53.29,z-.536],.028,iron,.033)
    b.beam([-.436,53.29,z-.536],[-.457,53.178,z-.536],.026,iron,.029)
  },2)
}

// Local, non-directional occlusion at the bearing of the supports. Both
// the side cheeks and their overhang shade the bedding joints. Use the
// same values from the tower and from the street, in daylight and at night.
const columns=seats.flatMap(z=>[z-.568,z-.24,z+.24,z+.568])
const courses=[52.83,53.149,53.488,53.742,53.864,54.194]
function masonry(b,x,m,l,r,base,top){
  const surface={...m,vertex:([,y,z])=>{
    const distance=Math.min(...seats.map(u=>Math.abs(z-u)))
    const side=Math.min(1,Math.max(0,(.563-distance)/.284))
    const depth=Math.max(0,1-Math.abs(53.562-y)/.617)
    const light=m.gain*(1-.72*side*depth)
    return [light,light,light]
  }}
  const ys=[base,...courses.filter(h=>h>base&&h<top),top]
  const zs=[l,...columns.filter(z=>z>l&&z<r),r]
  for(let i=1;i<ys.length;i++)for(let j=1;j<zs.length;j++){
    b.wall(x,ys[i-1],(zs[j-1]+zs[j])*.5,zs[j]-zs[j-1],ys[i]-ys[i-1],surface)
  }
}
function aperture(b,extent,x,base,top,m,z,r,low,high,depth,brick=false){
  const patch=(l,v,a,h)=>brick?masonry(b,x,m,l,v,a,h):b.wall(x,a,(l+v)*.5,v-l,h-a,m)
  patch(-extent,z-r,base,top)
  patch(z+r,extent,base,top)
  patch(z-r,z+r,base,low)
  patch(z-r,z+r,high,top)
  const back=x+depth
  for(const t of sides){
    const side=z+t*r,y=t<0?low:high
    b.surface([[x,low,side],[back,low,side],[back,high,side],[x,high,side]],0x736152)
    b.surface([[x,y,z-r],[back,y,z-r],[back,y,z+r],[x,y,z+r]],t<0?ash:0x594739)
  }
  b.wall(back,low,z,2*r,high-low,0x1a1715)
}

// Small red weathering course over the marble panels. The tower photo
// resolves raised cover tiles on the right and a flat course on the left.
function drip(b){
  const lo=-9.451,hi=9.451,split=1.066
  const tile=plate('cotto',.457)
  const point=(z,v,h=0)=>[-.543+.498*v,50.537+.322*v+h,z]
  b.surface([point(lo,0),point(hi,0),point(hi,1),point(lo,1)],0x754431)
  b.box(-.294,50.497,0,.486,.096,hi-lo,0x714939)
  b.close(()=>{
    for(const [u,v,count,ridge] of [[lo,split,24,false],[split,hi,19,true]]){
      const pitch=(v-u)/count
      for(let j=0;j<count;j++){
        const a=u+pitch*j+.008,c=a+pitch-.016
        const coords=(_,i)=>[(j%9+(i===1||i===2?1:0))/9,i<2?.082:.356]
        b.surface([point(a,0,.011),point(c,0,.011),point(c,1,.011),point(a,1,.011)],plate('cotto',.444,coords))
        if(!ridge)continue
        for(const side of sides){
          const l=a+side*.087
          b.surface([point(l,0,.01),point(a,0,.092),point(a,1,.092),point(l,1,.01)],tile)
        }
        b.surface([point(a-.087,0,.01),point(a+.087,0,.01),point(a,0,.092)],0x45271e)
      }
    }
  })
}

export function southwest(b,w){
  const half=w/2,brick=plate('blocks',1.123,([,y,z])=>[
    Math.min(1,Math.max(0,.5+z/18.616)),.024+.948*(y-50.82)/(56.396-50.82)])
  const slot=5.846
  aperture(b,half,-.064,50.804,56.487,brick,slot,.324,53.883,55.164,.177,true)
  for(const z of seats)cantilever(b,z)
  b.close(()=>{
    for(const y of [54.219,54.438])b.box(-.012,y,slot,.049,.036,.658,iron)
    b.box(-.081,53.807,slot,.246,.142,.827,ivory)
    // Slightly offset line of dressed stone below the brackets.
    b.wall(-.126,51.688,0,18.74,.214,plate('blocks',.98,([,y,z])=>[.5+z/18.74,.183+(y-51.688)*.197]))
    b.box(-.097,51.712,0,.081,.048,18.742,lip)
    // The short outlet immediately above the red course is visible
    // both from Giotto's tower and from the side terrace.
    b.box(-.276,50.992,.069,.457,.138,.442,bracket)
    for(const s of sides)b.box(-.289,51.116,.069+s*.184,.461,.246,.081,bracket)
  })
  const gutter=plate('gutter',1.12,([,y,z])=>[Math.min(1,Math.max(0,.5+z/18.87)),(y-56.808)/1.485])
  aperture(b,half,-.257,56.808,58.293,gutter,1.377,.246,56.874,57.434,.132)
  b.box(-.065,56.649,0,.462,.325,w,cream)
  b.box(-.231,56.487,0,.394,.082,w,ash)
  b.box(-.246,56.677,0,.476,.101,w,ivory)
  b.box(-.173,56.807,0,.46,.08,w,cream)
  // Close the full 60 cm return between the projected cap and the tiles.
  b.surface([[-.257,58.293,-half],[-.257,58.293,half],[.522,58.301,half],[.522,58.301,-half]],lip)
  b.close(()=>{
    for(const z of [-6.761,-2.122,.806,3.764,5.451,6.833]){
      b.beam([-.258,57.91,z],[-.501,57.19,z],.147,plate('slate'),.218,[0,0,1])
    }
  })
  drip(b)
}
