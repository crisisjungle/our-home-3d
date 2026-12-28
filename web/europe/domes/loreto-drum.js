// Drum of Santa Maria di Loreto. The four canvases alternate with four
// windows. In the overhead views the AVE GRATIA PLENA panel is directly
// below the bay with the red-robed prophet and above the sanctuary.
import { PI,tex,frame,ivory,cream } from './stonework.js'
const pairs=[-1,1]
const brass=0xc2a26d,terra=0xab8b77,edge=0x806340,ground=0x473e3b
const inscriptions={0:'loretoDrumBand',1:'loretoDrumBandR',2:'loretoDrumBandO',7:'loretoDrumBandL'}

function paintings(b,i){
  // Rita batacchi's complete photographs of the two panels above the
  // sides of the sanctuary. No identification with the pre-Mariani
  // programme: those canvases were repainted in the nineteenth century.
  const width=2.443,base=14.256,top=17.944,h=top-base
  const complete={1:'loretoDrumRight',5:'loretoNorthCanvas',7:'loretoDrumLeft'}[i]
  b.wall(-.056,base,0,width,h,complete?tex(complete):ground)
  // The armature crosses the foreshortened Diana Ringo view. Use the
  // unobstructed upper strip from the central view at the same location.
  // On the opposite side only the upper part and the organ-side edge
  // are documented. Keep the unseen lower-right portion in shadow.
  if(i===5||i===3){
    const cap=1.356
    b.wall(-.067,top-cap,0,width,cap,tex(i===5?'loretoDrumNorth':'loretoDrumSouth'))
    if(i===3){
      const z=-width/2,y=top-cap
      b.surface([[-.062,base,z],[-.062,base,z+.693],[-.062,y,z+1.144],[-.062,y,z]],
        tex('loretoSouthEdge'),[[0,0],[1,0],[1,.636],[0,.636]])
    }
  }
  frame(b,-.073,base-.051,0,width+.102,h+.102,.071,.084,brass)
  frame(b,-.106,base-.151,0,width+.302,h+.302,.102,.093,edge)
  frame(b,-.079,base-.209,0,width+.418,h+.41,.062,.067,ivory)
  b.wall(-.035,13.417,0,width+.21,.548,tex('loretoWallPanel'))
  b.box(-.117,13.956,0,.232,.07,width+.41,brass)
}
function window(b,i){
  // The sanctuary end has a dark shutter. Its two side neighbours and
  // the opposite opening use the visible ornate head above the organ.
  const w=2.733,h=3.636,y=14.257
  b.wall(-.041,y,0,w,h,tex(i===0?'loretoDrumAlt':'loretoDrumO'))
  frame(b,-.052,y-.112,0,w+.221,h+.226,.104,.173,brass)
  frame(b,-.058,y-.174,0,w+.351,h+.355,.074,.129,ivory)
  b.box(-.16,y-.124,0,.34,.203,w+.339,terra)
  b.box(-.179,y-.073,0,.369,.074,w+.357,cream)
  b.box(-.155,y+h+.147,0,.323,.163,w+.336,terra)
}
function moulding(b,w){
  // Projecting steps at every junction between the ribs and the drum.
  const tracks=[[-.008,18.523,.086,terra],[-.093,18.618,.096,ivory],
    [-.178,18.717,.066,brass],[-.211,18.833,.131,cream],[-.159,18.946,.069,ivory],
    [-.139,19.069,.148,brass],[-.104,19.187,.101,cream],[-.037,19.287,.109,ivory]]
  const pieces=[[0,3.346,0],[1.79,.241,.118],[2.027,.234,.217],[2.245,.206,.322],[2.694,.719,.412]]
  for(const [mid,span,shift]of pieces){
    for(const s of mid?pairs:[1])for(const [x,y,d,m]of tracks){
      const z=mid*s
      // The backs intersect the brick drum, even at the projecting corners.
      const reach=.106-x+shift
      b.box(.051-reach*.5,y,z,reach,d+.038,span+.014,m)
    }
  }
}
export function loretoDrum(b,cx,rx){
  const y=12.67,w=2*rx*Math.tan(PI/8)
  b.around(cx,0,-rx,8,j=>{
    const i=(j+4)%8
    b.wall(0,y,0,w+.014,19.36-y,0xb8aa9c)
    if(i%2===0)window(b,i)
    else paintings(b,i)
    for(const s of pairs){
      const z=s*(w*.5-.383)
      b.box(-.105,15.995,z,.212,5.047,.728,terra)
      b.wall(-.22,13.509,z,.697,4.961,tex('loretoDrumV'))
      for(const d of pairs){
        b.box(-.207,15.984,z+d*.351,.176,5.133,.052,brass)
        b.box(-.053,15.95,z-d*.536,.118,5.237,.039,cream)
      }
    }
    b.box(-.327,13.517,0,.049,.045,w-.19,edge)
    for(const s of pairs)b.box(-.328,13.226,s*(w/2-.354),.037,.591,.044,edge)
    for(let k=0;k<3;k++){
      const z=(k-1)*w/3
      b.wall(-.411,12.361,z,w/3+.006,.769,tex('loretoDrumBase'))
    }
    const writing=inscriptions[i]
    if(writing)b.wall(-.427,11.671,0,w-.477,.615,tex(writing))
    moulding(b,w)
  })
}
