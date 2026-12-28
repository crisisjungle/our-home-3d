// Hálsaból. Seven oblique frames resolve the separation of the eaves
// much better than their common position on the hillside. Retain the
// east OSM anchor, then fit the west site relative to it. Heights are
// deck levels in the local DEM datum. See reconstruction/cottages.py.
// w spans the whole roof. half is measured to the long wall, excluding
// its overhang. The floor extends to the front edge of the metal sheets.
export const eastCottage={id:223927330,e:-66.1,n:630.5,w:10.05,half:2.87,angle:2.865,deck:25.53}
export const westCottage={id:223927480,e:-89.7,n:648.7,w:9.9,half:2.82,angle:2.884,deck:22.71}
export const cottageSites=[eastCottage,westCottage]

// Estimated from the owner's gallery. The deck turns the corner at the
// antenna and the short flight of steps opens beside the screen.
export const porchDepth=1.84,sideDeck=1.85,rearLip=.31,eaveLip=.54
// The north casement and the privacy screen can be seen from opposite
// directions in gallery photos 13 and 15. The screen turns at the post
// before the end of the landing. Both the boards and glass use this plan.
export const kitchen={offset:1.345,width:1.66,sill:.463,height:1.73}
export const bathLength=3.66,bathDepth=3.24,screenLength=3.22,returnDepth=1.26
// Across the rear post, twelve courses show above the boards in photo 11.
// Their pitch in photo 13 and the height of the cap imply one low step.
export const bathRise=.118,screenPitch=.128
export const bathDoorOffset=3.39
export const bathLampX=w=>w*.5-rearLip-bathDoorOffset-.758
export const gateX=w=>w*.5-rearLip-bathLength-.809

// Keep the source survey intact. All users of a corrected plot (including
// the collision ramp, pane batch and both shadow maps) share this footprint.
export function placeCottage(record){
  const site=cottageSites.find(({id})=>id===record[0])
  return site?[site.id,site.e,site.n,site.w,2*site.half,site.angle,site.deck]:record
}

function cottagePoint({e,n,angle},x,z){
  const c=Math.cos(angle),s=Math.sin(angle)
  return [e-c*x-s*z,n-s*x+c*z]
}

// OSM way 293998394 ends at the fork. Keep its shared lower junction.
// The upper run and both spurs follow the pale gravel in the obliques.
// Its edge is much less certain on the east spur, foreshortened in all
// those frames. End both branches on the matching porch aprons.
const fork=[-93.6,629.2]
export const apronStart=(west,half)=>west?[-1.68,half+.72]:[-1.35,-half+.413]
// Local metres beyond the gravel fork. The porch sits on piles, so
// follow its downhill edge and turn around the beam to reach the steps.
export function porchApproach(west,w,half){
  const edge=-half-sideDeck
  const path=[apronStart(west,half)]
  if(west)path.push([-1.37,half-.44],[-1.27,edge+.27])
  else path.push([-1.49,edge+.165])
  path.push([-.95,edge-1.09],[.41,edge-1.44],[gateX(w)+w*.5,edge-1.283])
  return path.map(([x,z])=>[x-w*.5,z])
}
function entry(site){
  const [x,z]=apronStart(site===westCottage,site.half)
  return cottagePoint(site,x-site.w*.5,z)
}
export const cottageApproach=[[-98.6,595],[-98.17,601],[-97.43,607.5],
  [-96.27,613.3],[-94.59,620.2],fork]
export const westSpur=[fork,[-93.66,632.5],[-94.14,635.7],[-95.55,640],[-96.72,644.2],entry(westCottage)]
export const eastSpur=[fork,[-89.7,629.55],[-85.72,630.46],[-81.86,631.03],
  [-78.3,631.88],[-73.8,633.91],entry(eastCottage)]

// The last few metres come from the guesthouse photographs and the
// south-facing drone frame. Share both turns with the walking map.
export const localDrives=[
  [-1,4.28,westSpur],
  [-2,3.1,eastSpur],
  [-3,3.53,[[-160.9,695.5],[-161.9,703.3],[-161.9,712.6],[-158.6,720.6]]],
  [-4,2.95,[[-145.3,684.1],[-152.3,680.3],[-156.5,676.2]]]
]
export const correctedLane=(id,coords)=>id===293998394?[coords[0],...cottageApproach]:coords

// The raw four-metre grid climbs through the back of both timber floors.
// Cut a small bench under each building, its entrance and bath. Fade the
// cut sooner under the bath to keep the slope behind the screen. Leave
// low ground at the front alone so the downhill pile shoes still show.
// This runs once before the collision and terrain meshes share the grid.
export function gradeCottages(grid){
  const {e,n,nx,step,heights}=grid
  for(const site of cottageSites){
    const c=Math.cos(site.angle),s=Math.sin(site.angle)
    const u=(site.e-e)/step,v=(n-site.n)/step,r=14/step
    for(let j=Math.ceil(v-r);j<=v+r;j++)for(let i=Math.ceil(u-r);i<=u+r;i++){
      const dx=(u-i)*step,dz=(v-j)*step
      const x=dx*c-dz*s,z=dx*s+dz*c
      const house=Math.max(Math.abs(x+rearLip*.5)-(site.w-rearLip)*.5,Math.abs(z)-site.half)
      const gate=Math.max(Math.abs(x+1.95)-2.84,Math.abs(z+site.half+1.86)-1.9)
      const pool=Math.max(Math.abs(x-site.w*.5+rearLip+bathLength*.5)-bathLength*.5,
        Math.abs(z+site.half+bathDepth*.5)-bathDepth*.5)
      const edge=Math.min(house,gate,pool+1.71)
      if(edge>=5.41)continue
      const k=j*nx+i,t=Math.max(0,(edge-1.64)/3.77)
      const limit=site.deck-.447+.077*Math.min(1,Math.max(0,(x-.91)/3.4))
      heights[k]-=Math.max(0,heights[k]-limit)*(1-t*t*(3-2*t))
    }
  }
}
