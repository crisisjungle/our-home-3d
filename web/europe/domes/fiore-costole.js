// Local X points out of the octagon. The central crease separates the two
// faces of each plinth. The straps follow the arris, not a circular shaft.
import {PI,tex,ivory,cream} from './stonework.js'
import {profile} from './cupole.js'
import regions from './fiore/costole.json'
import costoleF from './fiore/costole.webp'
import northwestF from './fiore/northwest.webp'

export const shellPhotos={costoleF,northwestF}

export function mappedStone(key,uv,color=0xffffff,gain=1){
  const [x,y,w,h]=regions[key]
  return tex('costoleF',color,(p,i)=>{
    const [u,v]=uv(p,i)
    return [(x+Math.max(0,Math.min(u,1))*w)/1280,1-(y+Math.max(0,Math.min(v,1))*h)/1280]
  },gain)
}

const tan=Math.tan(PI/8),iron=0x56483c,sides=[-1,1]

// The projections on both adjacent drum faces are parallel to the masonry.
// Ends of the cornice project a little beyond the cheeks of the lower block.
function stop(b,bearing){
  const north=bearing===4||bearing===5
  function cheek(lo,hi,key,gain,shade=1){
    const [y,r,w]=lo,[h,d,a]=hi
    const face=key?mappedStone(key,([,v,z])=>[.5-z*.5/(v===y?w:a),(h-v)/(h-y)],0xffffff,gain):cream
    for(const s of sides){
      const v=[r-tan*w,y,w*s],u=[d-tan*a,h,a*s]
      b.surface([[r,y,0],v,u,[d,h,0]],face,null,shade)
      b.surface([v,[26.487,y,w*s],[26.487,h,a*s],u],face,null,shade*.72)
    }
  }
  cheek([50.53,27.764,.786],[56.544,27.942,.873],north?'nBrick':'brick',north?.794:.865)
  cheek([56.544,27.942,.873],[56.651,28.066,.97],null,1,.72)
  if(north){
    // The NW meridian has one broad block and a cap with a recessed neck.
    cheek([56.651,28.066,.97],[59.354,28.029,1.034],'nBase',1.062)
    cheek([59.354,28.029,1.034],[59.553,27.957,.989],null,1,.66)
    cheek([59.553,27.957,.989],[60.921,28.087,1.093],'shoulder',1.116)
    cheek([60.921,28.087,1.093],[61.01,28.157,1.132],null,1)
  }else{
    cheek([56.651,28.066,.97],[56.81,28.088,1.02],null,1,.74)
    cheek([56.81,28.088,1.02],[56.911,28.045,.911],null,1)
    cheek([56.911,28.045,.911],[59.438,28.014,.917],'foot',1.067)
    cheek([59.438,28.014,.917],[59.591,28.147,1.099],null,1,.68)
    cheek([59.591,28.147,1.099],[60.891,28.107,1.074],'collar',1.125)
    cheek([60.891,28.107,1.074],[61.01,28.157,1.132],null,1,.87)
  }
  for(const s of sides){
    b.surface([[28.157,61.01,0],[28.157-tan*1.132,61.01,s*1.132],
      [26.487,61.01,s*1.132],[26.487,61.01,0]],ivory)
    if(!north)b.box(27.272,58.06,.921*s,.961,2.446,.186,0xc9b89f)
  }
  b.close(()=>{
    for(const [y,r,w,d] of (north?[[57.56,28.075,.974,.023],[59.52,28.072,1.037,.059],[60.949,28.176,1.121,.051]]:
      [[56.66,28.09,.967,.039],[59.607,28.171,1.105,.047],[60.989,28.182,1.135,.041]])){
      for(const s of sides){
        const end=[r-w*tan,y,w*s]
        b.beam([r,y,0],end,d,iron,d*.78)
        b.beam(end,[26.78,y,w*s],d,iron,d*.79)
        b.bead(r-w*tan,y,w*s,d*.94,iron,7,d*1.41)
        if(y>59)for(const off of [.517]){
          const x=r-tan*off
          b.beam([x+tan*.07,y-.137,(off-.07)*s],[x+.015,y+.043,off*s],.021,iron,.031)
          b.bead(x+.024,y+.031,off*s,.031,iron,7)
        }
      }
      b.bead(r+.01,y,0,d*1.087,iron,8,d*1.13)
    }
  })
}

// Exposed transverse straps. Number and distribution differ at the two
// corners in Zairon's NW photograph. They are not repeated on all faces.
const ties={
  4:[63.778,65.347,66.552],
  5:[62.419,64.071,65.537,67.079,68.833,70.527,71.989,73.511,74.967,77.712]
}

function section(h,far=false){
  const u=(h-60.78)/(90.58-60.78)
  const r=h<89.359?profile((h-55.15)/35.76)[0]:7.988-(h-89.359)*.854
  const x=.588+.334*u
  if(far)return [[-.462,-.876],[x,-.754],[x,.754],[-.462,.876]].map(([a,z])=>[r+a,h,z])
  // The exposed shoulders fall away from the two narrow central beads.
  // Recess the thin central chase instead of baking it into a flat strip.
  const half=[[-.493,.934-.043*u],[x-.286,.879-.036*u],[x-.174,.736-.094*u],[x-.039,.142],
    [x-.013,.124],[x+.027,.102],[x+.027,.065],[x-.005,.034]]
  return half.map(([a,z])=>[r+a,h,-z]).concat(half.reverse().map(([a,z])=>[r+a,h,z]))
}

export function meridian(b,bearing,far){
  const n=far?10:50
  const arc=([,y,z])=>[.5-z/1.836,1-(y-60.78)/29.8]
  const surface=bearing===3?mappedStone('central',arc,0xf6fbff,1.194)
    :bearing===4?mappedStone('north',arc,0xf6fbff,1.14):tex('costolaF',0xf7fcff,null,1.198)
  let prev
  for(let k=0;k<=n;k++){
    const row=section(60.78+(90.58-60.78)*k/n,far)
    if(prev)for(let j=0;j<row.length-1;j++){
      const shape=[prev[j],prev[j+1],row[j+1],row[j]]
      const uv=([,y,z])=>[.5+z/1.88,(y-60.78)/29.8]
      const edge=Math.min(j,row.length-2-j)
      b.surface(shape,surface,shape.map(uv),edge===0?.652:edge===1?.957:edge===7?.641:1.087)
    }
    prev=row
  }
  if(far){
    b.box(27.155,58.751,0,1.53,4.356,2.11,cream)
    return
  }
  stop(b,bearing)
  b.close(()=>{
    for(const h of ties[bearing]||[]){
      const row=section(h)
      for(const s of sides){
        const [x,,z]=row[1]
        const centre=[row[5][0]+.024,h,.112*s],side=[x+.034,h+.008,-z*s]
        b.beam(centre,side,.034,iron,.046)
        b.beam(side,[row[0][0]+.186,h+.008,-z*s],.031,iron,.043)
        b.bead(centre[0],h,.112*s,.034,iron,7)
      }
    }
  })
}
