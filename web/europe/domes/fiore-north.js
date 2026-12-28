// North return of the Florentine nave, read from Joanbanjo's low view,
// Zairon's long nave view, Yair Haklai’s direct view and Zde’s oblique view through the open passage.
// Wall-local coordinates: -X faces the nave and +Z points east.
import { PI, tex, frame } from './stonework.js'
import { pair } from './sanctuary.js'

const gray=0x83796d, bevel=0xb0a391, recess=0x3f3730, white=0xd7cdbc
const oak=0x47281e, walnut=0x542e20, lip=0x6e4331, iron=0x282725, ebony=0x281915
const leaf=tex('fiWoodGrain'), relief=tex('fiBooth')
export const plinth=tex('fiPlinth',0xe9e6e5)

// The stone apron is inlaid beneath a projecting moulding. The individual
// patches are small enough to follow the separate masonry joints.
export function apron(b,w){
  const n=Math.round(w/1.38)
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const z=w*((i+.5)/n-.5)
    const uv=(_,k)=>[((k===1||k===2)+(i%2))%2,((k>1)+j)%2]
    b.wall(-.032,j*1.246,z,w/n,1.246,tex('fiDado',0xfffdfb,uv,1-.061*((i+j)%3)))
  }
  b.box(-.081,.108,0,.169,.216,w,gray)
  b.box(-.078,.237,0,.144,.044,w,bevel)
}

function pinnacle(b,x,z,y,r,h){
  const shaft=[[0,1],[.053,1.13],[.145,.95],[.731,.342],[.761,.561],[.792,.453],
    [.881,.275],[.901,.442],[.961,.433],[1,.068]]
  b.lathe(x,z,shaft.map(([v,d])=>[y+v*h,d*r]),gray,8)
}

// Catalogue 5654. The painting was already in the photo collection.
// Both long views show the five pointed dark recesses above the picture.
function tabernacle(b,z){
  b.frame(0,z,0,()=>{
    b.box(-.194,4.384,0,.393,3.167,3.172,gray)
    b.wall(-.401,2.898,0,2.90,2.32,tex('dante'))
    frame(b,-.415,2.841,0,3.019,2.448,.059,.043,0x8c764a)
    for(const k of pair){
      b.box(-.346,4.031,1.546*k,.282,2.512,.131,bevel)
      b.cylinder(-.487,1.523*k,2.902,5.269,.038,gray,9)
      b.box(-.363,2.736,1.392*k,.309,.228,.169,recess)
      b.box(-.472,5.681,1.463*k,.184,.734,.212,gray)
      pinnacle(b,-.471,1.436*k,6.044,.137,1.057)
    }
    for(const [y,w,h,d,m] of [[2.691,2.893,.114,.431,recess],[2.761,3.152,.098,.502,gray],
      [2.836,3.297,.084,.574,bevel],[5.259,3.131,.097,.491,gray],[5.343,3.348,.08,.58,bevel],
      [6.027,3.192,.092,.536,gray],[6.093,3.273,.043,.584,bevel]]){
      b.box(-d/2,y,0,d,h,w,m)
    }
    b.wall(-.401,5.395,0,2.694,.593,tex('fiCrest'))
    for(let j=-2;j<=2;j++){
      const mid=.521*j
      b.wall(-.406,5.425,mid,.356,.266,ebony)
      b.surface([[-.406,5.691,mid-.178],[-.406,5.691,mid+.178],[-.406,5.921,mid]],ebony)
      for(const s of pair){
        b.beam([-.477,5.681,mid+s*.187],[-.477,5.942,mid],.068,bevel,.102,[1,0,0])
        b.bead(-.453,5.721,mid+s*.148,.061,gray,7,.083)
      }
      pinnacle(b,-.473,mid,6.101,.079,.254)
    }
    for(let j=-3;j<3;j++){
      const center=.521*(j+.5)
      b.cylinder(-.475,center,5.391,5.702,.041,bevel,7)
      b.cylinder(-.475,center,5.401,5.459,.071,gray,7)
      b.cylinder(-.475,center,5.676,5.719,.067,gray,7)
    }
  })
}

function reveal(b,x,base,z,w,h){
  b.wall(x,base,z,w,h,leaf)
  frame(b,x-.012,base+.014,z,w-.037,h-.031,.044,.024,walnut)
  frame(b,x-.041,base+.064,z,w-.144,h-.142,.021,.018,lip)
}

// Stepped wooden vestibule at the Porta della Mandorla. Keep the slot
// under the inner doors in three dimensions. The light is from the
// glass at the back of the opening, below the great fielded panels.
function vestibule(b,center){
  b.frame(0,center,0,()=>{
    b.box(-.137,3.147,0,.267,6.281,4.641,gray)
    for(const s of pair){
      b.box(-.204,3.137,s*2.311,.426,6.28,.16,bevel)
      b.box(-.651,3.101,s*2.113,1.251,6.16,.157,ebony)
      b.box(-1.545,1.484,s*2.113,2.739,2.949,.157,oak)
      b.frame(-1.431,s*2.201,-s*PI/2,()=>{
        reveal(b,-.009,3.062,s*.762,1.123,2.921)
        for(let j=0;j<3;j++)reveal(b,-.011,.234,s*(.754-j*.866),.784,2.431)
        b.box(-.096,2.876,-s*.114,.115,.105,2.764,walnut)
        b.box(-.126,2.777,-s*.114,.091,.073,2.82,lip)
      })
    }
    // Opaque returns between the panelled casing and the recessed doors.
    for(const sign of pair){
      b.box(-2.59,1.161,sign*1.065,.602,2.309,.127,ebony)
      b.box(-2.675,2.409,sign*.526,.438,.237,1.06,ebony)
    }
    // A narrow view through the two panels, flanked by solid rails.
    b.box(-.354,1.554,0,.087,3.06,4.225,ebony)
    b.box(-.714,4.524,0,1.054,3.119,4.225,oak)
    b.wall(-1.251,3.091,0,4.156,2.792,relief)
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      frame(b,-1.269,3.124+j*1.249,(i-1.5)*.988,.953,1.192,.052,.043,walnut)
    }
    for(const [x,y,w,d,m] of [[-.709,6.039,4.436,1.308,oak],
      [-.719,6.101,4.482,1.39,lip],[-1.72,2.918,4.34,2.538,oak],
      [-1.691,2.988,4.392,2.65,walnut],[-1.688,3.032,4.462,2.709,lip]]){
      b.box(x,y,0,d,.083,w,m)
    }
    b.box(-2.833,2.635,0,.196,.582,4.271,walnut)
    b.box(-2.845,2.341,0,.212,.093,2.515,lip)
    for(const s of pair){
      b.box(-2.798,1.252,s*1.635,.264,2.502,1.124,oak)
      reveal(b,-2.939,.156,s*1.63,.896,2.134)
      b.box(-2.509,1.153,s*.526,.104,2.311,1.046,walnut)
      b.wall(-2.57,.666,s*.526,.704,1.324,tex('fiGlazedPanel',0xf6eadd,null,1.59))
      frame(b,-2.58,.593,s*.526,.851,1.461,.076,.039,oak)
      b.box(-2.61,1.334,s*.526,.037,1.322,.043,walnut)
      reveal(b,-2.572,.091,s*.526,.926,.411)
      b.box(-2.658,1.096,s*.128,.055,.362,.029,0xc0925c)
    }
  })
}

function bench(b,x,z,length){
  b.box(x,.461,z,.497,.068,length,oak)
  b.box(x+.205,.956,z,.092,.069,length,walnut)
  b.box(x+.205,.501,z,.086,.097,length,walnut)
  const count=Math.ceil(length/.115)
  for(let i=0;i<count;i++){
    b.cylinder(x+.206,z+length*((i+.5)/count-.5),.501,.954,.028,walnut,6,.037)
  }
  for(const s of pair){
    b.box(x,.228,z+(length/2-.072)*s,.437,.448,.092,oak)
    b.box(x,.083,z+(length/2-.059)*s,.577,.113,.123,ebony)
    b.box(x+.218,.719,z+(length/2-.061)*s,.125,.577,.129,oak)
  }
}

// The rope line across the aisle in Joanbanjo was temporary. At today's
// walking route keep its wall-side section and the timber barrier visible
// in the two more recent nave exposures, with the main aisle clear.
function guard(b,x,z,n,width){
  const a=z-width/2,dx=width/n
  for(let i=0;i<=n;i++){
    const m=a+dx*i
    b.box(x,.453,m,.064,.886,.064,oak)
    b.box(x,.041,m,.319,.074,.117,walnut)
    b.bead(x,.914,m,.039,lip,7)
    if(i===n)break
    for(const j of pair)b.beam([x,.492+j*.353,m],[x,.492-j*.353,m+dx],.035,walnut,.047,[1,0,0])
  }
  b.box(x,.872,z,.086,.072,width+.086,walnut)
}
function font(b,x,z){
  const p=[[0,.21],[.083,.209],[.119,.166],[.216,.115],[.247,.107],[.299,.067],
    [.828,.069],[.87,.139],[.894,.145],[.962,.207],[.99,.279],[1.061,.312],
    [1.142,.342],[1.189,.362],[1.21,.356],[1.21,.321],[1.183,.313],[1.099,.236],[1.056,0]]
  b.lathe(x,z,p,white,24,0,false)
  b.cylinder(x,z,1.063,1.097,.231,0x6b6b63,22)
}

export function northBay(b,x,entrance,stalls){
  const z=entrance-x
  // The 2019 and 2023 views both place Dante on the window axis.
  // The narrow, dark object west of the painting in 2011 has gone.
  tabernacle(b.elevation([[2.898,3.618]]),0)
  vestibule(b.elevation([[0,0],[2.988,3.472],[6.101,7.23]]),z)
  bench(b,-.449,66.73-x,7.953)
  guard(b,-1.522,69.374-x,4,7.814)
  font(b,-1.081,62.164-x)
  stalls.push((u,v)=>u>entrance-2.487&&u<entrance+2.487&&v< -15.797&&v> -19.46)
  stalls.push((u,v)=>u>62.47&&u<70.97&&v< -17.97&&v> -19.46)
  stalls.push((u,v)=>u>65.19&&u<73.65&&v< -17.167&&v> -19.46)
}

export function shortRail(b){
  for(const z of [-16.57,-17.993]){
    const x=58.812
    b.cylinder(x,z,.011,.051,.153,iron,14)
    b.cylinder(x,z,.041,.891,.024,iron,8)
    b.bead(x,.898,z,.045,iron,8,.066)
  }
  b.beam([58.812,.878,-16.57],[58.812,.878,-17.993],.025,bevel,.049,[1,0,0])
}

export function northReturn(b,z){
  b.wall(-.11,2.674,z,2.436,1.96,tex('fiGlazedPanel'))
  frame(b,-.123,2.615,z,2.566,2.091,.077,.043,gray)
  bench(b,-.439,z+.126,4.1)
}


// Backs with open legs and two cross-braced timber barriers, as seen
// from the south aisle in April 2019. Leave the nave centre unobstructed.
export function choirBarriers(b,stalls){
  for(const sign of pair){
    b.frame(71.203,sign*8.874,-PI/2,()=>guard(b,0,0,13,15.613))
    stalls.push((u,v)=>u>63.21&&u<79.23&&Math.abs(v-8.874*sign)<.237)
  }
  // The small wooden stand against the near barrier. Only the shape
  // and a light label can be made out, not the lettering.
  b.frame(73.684,8.951,PI/2,()=>{
    b.box(0,.044,0,.42,.088,.341,walnut)
    b.box(0,.454,0,.297,.761,.265,0x7d4a2f)
    b.box(0,.867,0,.411,.083,.297,oak)
    b.box(.15,.697,0,.009,.119,.153,0xc4a16e)
  })
  stalls.push((u,v)=>Math.abs(u-73.684)<.308&&Math.abs(v-8.951)<.393)
}
