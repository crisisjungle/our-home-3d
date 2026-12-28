import {workshop} from '../inside/stone.js'
import survey from './plant.json'

// The eastern high point is a flat deck in the 2011 mesh. The 2018
// ortho resolves 32 round vents, pipe turns and cabinet footprints.
// Heights above the 38.45 m plane are estimates. Never draw the newer
// equipment in the original, unmodified Prague survey.
export function rooftopPlant(parent,paving,materials,prague){
  const {deck,unit:[a,b],pixels:[u0,v0],axes:[pitch,banks,rows,turn],ring,center}=survey
  const [X,Z]=center,angle=Math.atan2(b,a),unit=Math.hypot(a,b)
  const where=(u,v,y)=>[X+a*(u-u0)-b*(v-v0),deck+y,Z+b*(u-u0)+a*(v-v0)]
  const name='Praha · 86516'
  const k=workshop(materials,name)
  const info=prague.lookup(X,Z)
  if(info.id!==survey.id||Math.abs(info.y-deck)>.03)throw new Error('Check IPR 86516 deck alignment')
  // Follow the real parapet, including the small notch in the SE edge.
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[r,t]=ring[(i+1)%ring.length]
    k.box('stone',(x+r)/2,deck-.032,(t+z)/2,Math.hypot(r-x,t-z)+.06,.334,.25,0x8a8a82,Math.atan2(t-z,r-x))
  }
  function box(u,v,w,h,y,depth,tint,extra=0){
    const [x,level,z]=where(u,v,y)
    k.box('stone',x,level,z,w*unit,depth,h*unit,tint,angle+extra)
  }
  const cs=Math.cos(turn),sn=Math.sin(turn)
  const at=(u,v)=>[u0+u*cs-v*sn,v0+u*sn+v*cs]
  // Back the units with the service-pad outline. This also prevents
  // a ghost of each older, lower-resolution vent showing beside it.
  box(...at(0,0),207,278,.012,.068,0x5b5851,turn)
  for(let j=0;j<4;j++){
    const v=(j-1.5)*banks
    box(...at(0,v),193.5,52,.065,.618,0xc3c3b9,turn)
    box(...at(0,v),195,53,.683,.063,0xe2e1d6,turn)
    for(let i=0;i<4;i++)for(const delta of [-.5,.5]){
      const [x,y,z]=where(...at((i-1.5)*pitch,v+delta*rows),.746)
      k.lathe('stone',x,z,[[y-.013,.404],[y+.073,.393],[y+.073,.344],[y+.014,.339]],14,0x96958b)
      k.lathe('stone',x,z,[[y+.014,.341],[y+.014,0]],14,0x494a44)
    }
  }
  // Four exposed runs sweep round the two inner corners, as on the
  // archive photo. Keep the equipment on the NW passage on this side.
  for(let i=0;i<4;i++){
    const u=242+5.28*i,v=302.4+5.28*i,w=417.1+5.28*i
    const path=[[214,w],[u-6,w],[u-2,w-1],[u,w-5],[u,v+6],[u+1,v+2],[u+6,v],[478,v]]
    k.rib('stone',path.map(([s,t])=>where(s,t,.411)),.086,0xadaea7,7)
  }
  // Small rectangular cases and the service strip read directly from
  // the same rectification. No inference of internal or hidden parts.
  for(const [u,v,w,h,y,c]of [
    [215,204,34,37,.62,0xbdbdb4],[214,180,25,12,.7,0xd7d9d1],
    [210,269,25,20,.71,0xdbdcd6],[228,313,23,33,.79,0xbbbeb9],
    [201,385,27,39,.46,0x81827a],[484,280,15,32,.44,0xd2d0c9],
    [478,382,13,83,.36,0xacaaa2]
  ])box(u,v,w,h,.017,y,c)
  k.finish(parent)
  const g=parent.getObjectByName(name+' / stone').geometry
  const owners=new Uint16Array(g.index.count/3).fill(survey.owner)
  paving.registerRoof({position:g.attributes.position.array,indices:g.index.array,owners})
}
