// The modern north case beside the older instrument. The camera at
// 39:03 in the ambulatory is looking west. Its left-most field is the
// eastern end of the case. Heights here use the floor of the ambulatory.
import {tau} from '../stone.js'
import {black,tip,stone,chalk,shadow,warm,umber} from './bench.js'
const {sin,cos,PI}=Math
const centre=-9.616,depth=11.394,width=8.168,bottom=5.377
const rail=0x583323,panel=0x76503c,edge=0x86543a

function cabinet({oak,block,frame,trim,front}){
  oak(centre,bottom+.035,width-.217,16.964,depth-.267,10.427,umber)
  // The inset panelling ends in a single wide apron. The camera
  // sees two projecting supports on the underside at 39:09.
  block('oak',centre,bottom-.014,width-.039,bottom+.152,depth-.094,9.312,rail)
  for(const j of [-1,1]){
    const x=centre+j*width/6
    oak(x,4.98,.147,5.462,10.676,9.239,rail)
    oak(x,4.981,.199,5.048,10.725,10.554,edge)
    oak(x,5.326,.156,5.381,10.987,10.511,umber)
  }
  oak(centre,bottom,width,5.593,depth,10.986,rail)
  oak(centre,5.571,width+.027,5.623,depth+.013,11.051,edge)
  const gap=(width-.168)/3
  for(let j=-1;j<2;j++){
    const x=centre+j*gap
    oak(x,5.603,gap-.061,8.72,depth-.117,depth-.359,panel)
    frame('oak',x,5.579,gap-.076,8.763,[[0,depth-.083,.68],[.027,depth-.056],
      [.064,depth-.073,1.22],[.081,depth-.102,.72],[.099,depth-.127,.53]],edge)
    // Across a board the lower rail catches a highlight and the
    // frame above casts a short shadow on the field.
    front('oak',2,5,(u,v)=>{
      const h=[5.651,5.743,6.426,8.133,8.544,8.684]
      const weight=[.61,.93,1.02,.98,.85,.55]
      const k=Math.round(v*5)
      return [x+(u-.5)*(gap-.231),h[k],depth-.115,weight[k]*(.884+.116*sin(u*PI))]
    },panel)
  }
  for(let i=0;i<4;i++){
    const x=centre+gap*(1.5-i)
    const w=i===0||i===3?.169:.14
    oak(x,5.512,w,8.824,depth+.026,depth-.303,rail)
    for(const y of [5.563,8.607]){
      oak(x,y,w+.072,y+.161,depth+.074,depth-.211,rail)
      oak(x,y+.135,w+.084,y+.172,depth+.093,depth-.199,edge)
    }
    oak(x+.061,5.75,.022,8.612,depth+.035,depth-.045,edge)
  }
  oak(centre,8.691,width+.079,8.92,depth+.033,depth-.341,rail)
  // The frame is clear. No licence or reliable frontal photograph
  // could be established for the large, dim painting at 39:13.
  oak(centre,8.89,width,16.942,depth+.011,depth-.319,umber)
  frame('oak',centre,8.816,width+.017,16.945,[[0,depth-.104,.498],[.032,depth+.051],
    [.106,depth+.061],[.176,depth+.033,.706],[.194,depth,.59]],edge)
  frame('gold',centre,8.946,width-.287,16.833,[[0,depth+.018,.764],[.022,depth+.072],
    [.069,depth+.068],[.105,depth+.032],[.115,depth+.013,.637]],tip)
  // Keep this field recessed. The dark unpainted backing is explicit
  // in the route description and is never assigned to the opposite case.
  block('oak',centre,9.028,width-.453,16.746,depth+.019,depth-.04,0x302726)
  for(const s of [-1,1]){
    const x=centre+s*(width-.163)*.5
    oak(x,8.772,.19,16.959,depth+.051,10.504,rail)
  }
  oak(centre,16.901,width+.018,17.009,depth+.069,10.445,rail)
}

function support({front,boss,slab,rib},x,side){
  function curve(rows,d,c){
    front('stone',17,rows.length-1,(u,v)=>{
      const [y,w,t,z]=rows[Math.round(v*(rows.length-1))],q=-tau*u
      const f=.926+.074*cos(7*q-3*v)
      return [x+side*t+w*cos(q)*f,y,d+z*sin(q)*f,.752+.204*sin(q)]
    },c)
  }
  const P=(q,h,d)=>[x+q*side,h,d]
  // Lower corbels and scrolls are distinct from the taller supports.
  curve([[2.22,.081,.01,.094],[2.357,.124,.02,.107],[2.51,.109,.017,.107],
    [2.69,.171,.008,.14],[2.88,.245,-.01,.162],[2.953,.271,-.013,.156]],9.479,warm)
  for(const j of [-1,1]){
    rib('stone',[P(j*.093,2.556,9.5),P(j*.235,2.806,9.574),P(j*.281,2.937,9.546)],
      [.061,.051,.077],chalk)
  }
  boss('stone',x,2.794,9.614,.119,.148,.086,chalk)
}

function marble(work){
  const {slab,mould,oak}=work
  slab(centre,.002,7.64,4.987,9.34,9.077,stone)
  slab(centre,.002,7.71,.103,9.679,9.12,warm)
  const space=1.85
  for(const j of [-1,0,1]){
    const x=centre+space*j
    const w=j?1.129:1.319
    // On the return walk the eastern aperture is obscured by the
    // first pier. Keep it as a stone bay, not an additional door.
    if(j>=0){
      oak(x,.11,w,2.149,9.385,9.29,black)
      for(const i of [-1,1])slab(x+i*w*.5,.1,.177,2.221,9.535,9.261,stone)
      slab(x,2.135,w+.204,2.293,9.512,9.26,stone)
      mould(x,.07,w+.158,2.274,9.539,.128,chalk)
      slab(x,2.239,w+.268,2.321,9.568,9.209,chalk)
    }
    if(j<0)slab(x,.148,.332,2.949,9.437,9.241,warm)
    for(const i of [-1,1])slab(x+i*space*.5,.094,.391,2.959,9.491,9.199,warm)
    slab(x,2.283,space-.071,2.897,9.469,9.164)
    mould(x,2.397,space-.544,2.814,9.479,.083,stone)
  }
  for(const i of [-1.5,-.5,.5,1.5])support(work,centre+i*space,i>0?1:-1)
  for(const [y,t,w,d,c]of [[2.861,2.931,7.64,9.583,stone],[2.92,3.012,7.706,9.647,chalk],
    [3.006,3.101,7.649,9.626,warm],[3.092,3.151,7.584,9.567,chalk],
    [4.785,4.808,7.682,9.72,chalk],[4.804,4.854,7.734,9.768,warm],
    [4.85,4.953,7.841,9.819,chalk],[4.952,5.003,7.862,9.698,stone]]){
    slab(centre,y,w,t,d,9.26,c)
  }
  oak(centre,4.997,7.792,5.39,9.539,9.171,umber)
}

export function northModern(work){
  cabinet(work)
  marble(work)
}
