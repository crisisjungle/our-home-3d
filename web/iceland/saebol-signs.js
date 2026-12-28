// Route 54 east of the bridge. Kjarrval, KartaView 2855610/417 shows
// three separate backs on one mast. Frame 413 shows a likely silhouette.
// The posted message is hidden, so leave the fronts unlettered.
import {roadside} from './road-profile.js'

export function linkSigns(b,ground,shades,obstacle){
  // Foot of the mast near (567,921) on the 1920×1080 source, projected
  // onto the verge at E600,N−198. These chainages start at mid-bridge.
  const [e,n,s,c]=roadside(265.58,5.8),base=ground.elevation(e,n)
  const frame=0x626562,steel=0x929694
  b.frame([-e,n],-s,-c,()=>{
    // +z is west. The pole and the six visible strap brackets face
    // the photographer. All three boards share the same folded edge.
    b.tube(0,base-.18,0,.036,.031,2.857,steel,9)
    b.tube(0,base-.085,0,.069,.06,.161,0x777873,8)
    function panel(loop){
      const face=z=>loop.map(([x,y])=>[x,base+y,z,0,0])
      const front=face(-.078),back=face(-.052)
      b.facet(front,0xd4d2c7,.94,0)
      b.facet(back,0xa5a8a4,.9,0)
      for(let j=0;j<loop.length;j++){
        const k=(j+1)%loop.length
        b.quad(back[j].slice(0,3),back[k].slice(0,3),front[k].slice(0,3),front[j].slice(0,3),frame)
      }
    }
    panel([[-.333,2.234],[.333,2.234],[.347,2.26],[.018,2.873],[-.018,2.873],[-.347,2.26]])
    panel([[-.309,1.54],[.309,1.54],[.309,2.219],[-.309,2.219]])
    panel(Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12
      return [.315*Math.cos(a),1.192+.315*Math.sin(a)]
    }))
    for(const [h,w] of [[2.618,.214],[2.299,.51],[2.15,.259],[1.61,.256],[1.441,.242],[.946,.242]]){
      b.slab(0,base+h-.017,-.036,w,.034,.032,frame)
      b.slab(0,base+h-.021,.006,.09,.042,.07,0x555755)
    }
  })
  obstacle(e,n,.694,.122,base+2.873,s,-c)
  shades?.ambient?.(e,n,.19,.16,Math.atan2(-c,s),.46,.28)
}
