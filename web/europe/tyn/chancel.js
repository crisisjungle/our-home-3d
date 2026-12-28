// Furnishings seen from the central aisle (Uoaei1, 2017), and from the
// gallery during the parish concert (MrsMusic, 2025).
import { PI,TAU,tex,lit,frame } from '../domes/stonework.js'
import { signs,mix,interval,oak,dark,iron,gilding,pale } from './masonry.js'
import { pewRuns,pewEdge,pewEnd,screenX,axes,gallery } from './plan.js'
const walnut=0x634534,black=0x261e1a,border=0x855538,cushion=0x711723
const flag=0x938679

function flags(b){
  // The pew blocks sit on timber platforms. The central path and the
  // lateral aisles retain the long, narrow border slabs around their edges.
  let row=0
  const cuts=[0,.494,.782,1.079,2.11,3.136,4.163,4.483,5.484,6.486,7.489,8.493,9.521,10.522,11.525,12.522,13.622]
  for(let i=0;i<cuts.length-1;i++)for(const s of signs){
    const z=cuts[i]*s,c=cuts[i+1]*s
    let x=1.432
    while(x<56.4){
      const a=x,h=.888+(i%3===1?.084:0)+.076*Math.sin(i*61+row*21.93)
      x+=h
      const base=i===1?0x8d7970:i===2?0xb09d8d:i%3?0xa5988b:0x9d9085
      const shade=.884+.09*Math.cos(row*.721)
      const tile=[[a,0,z],[a,0,c],[x,0,c],[x,0,z]]
      b.surface(tile,tex('floorGrain',base,null,2.112),row%2?[[1,1],[0,1],[0,0],[1,0]]:null,shade)
      b.surface([[a,.001,z],[a,.001,c],[a+.009,.001,c],[a+.009,.001,z]],0x7d7168)
      row++
    }
    b.box(29.244,.001,z,55.684,.002,.011,0x6a605b)
  }
}

function pew(b,x,s,first){
  const at=(pewEdge+pewEnd)*s/2
  b.box(x+.138,.465,at,.421,.078,2.944,walnut)
  b.box(x+.124,.52,at,.391,.039,2.854,cushion)
  b.box(x-.09,.716,at,.083,.585,2.923,oak)
  b.wall(x-.138,.501,at,2.894,.444,'bench',1.25)
  b.box(x-.137,.819,at,.024,.022,2.944,0x462c1d)
  b.box(x-.146,.596,at,.022,.018,2.958,0x3b2117)
  b.box(x-.109,1.014,at,.293,.062,2.963,walnut)
  b.box(x-.106,.966,at,.204,.051,2.954,dark)
  b.box(x-.102,1.056,at,.311,.022,2.995,border)
  const z0=at-1.499,z1=at+1.499
  b.surface([[x-.259,1.068,z0],[x-.259,1.068,z1],
    [x+.055,1.079,z1],[x+.055,1.079,z0]],'bookshelf',null,1.073)
  // Red hymnals lie in pairs on a shallow shelf below the desk.
  b.box(x-.211,.804,at,.199,.018,2.813,walnut)
  if(!first){
    for(let i=0;i<2;i++){
      b.box(x-.217,.838+i*.046,s*1.338,.18,.041,.219,cushion)
      b.box(x-.308,.838+i*.046,s*1.338,.005,.011,.009,0xe6bb7d)
    }
  }else{
    // The first row of each section has panelled solid boarding.
    b.box(x-.11,.526,at,.094,.874,2.975,oak)
    b.wall(x-.163,.15,at,2.978,.825,'bench',1.121)
    for(const h of [.133,.9])b.box(x-.16,h,at,.077,.031,2.953,0x462c1d)
    for(let i=0;i<=3;i++){
      const q=s*(pewEdge+.092+i*.94)
      b.box(x-.171,.512,q,.075,.772,.16,walnut)
      b.wall(x-.212,.158,q,.156,.747,'endPilaster',1.439)
    }
  }
  b.box(x+.434,.177,at,.192,.076,2.825,walnut)
  for(const z of [pewEdge+.066,pewEnd-.069]){
    const q=s*z
    b.box(x+.017,.485,q,.341,.862,.134,oak)
    b.box(x+.027,.105,q,.629,.104,.155,dark)
    b.box(x+.022,.502,q+s*.086,.222,.636,.025,0x4e3425)
    b.box(x-.053,.803,q+s*.078,.343,.056,.064,0x785136)
    b.box(x+.039,.221,q,.441,.074,.177,border)
    b.box(x-.049,.894,q,.339,.093,.148,walnut)
    b.cylinder(x+.191,q,.249,.708,.052,walnut,6,.039)
    b.box(x+.131,.756,q,.377,.067,.129,border)
    b.frame(x-.011,q-s*.078,s*PI/2,()=>{
      b.wall(0,.184,0,.286,.715,'benchEnd',1.25)
      b.box(-.01,.452,0,.019,.393,.236,walnut)
      for(const i of signs)b.box(-.021,.456,.108*i,.016,.426,.014,dark)
    })
  }
}
function seats(b){
  for(const [x,n,w]of pewRuns){
    for(const s of signs){
      const a=x+.5*n*w-.101,z=(pewEdge+pewEnd)*s/2
      b.box(a,.022,z,n*w+.201,.071,pewEnd-pewEdge+.053,oak)
      b.box(a,.028,s*pewEdge,n*w+.19,.095,.042,dark)
      for(let i=0;i<n;i++)pew(b,x+i*w,s,i===0)
      b.box(x+n*w-.221,.517,z,.102,.957,pewEnd-pewEdge,dark)
      b.box(x+n*w-.217,.994,z,.169,.065,pewEnd-pewEdge+.025,walnut)
    }
  }
}

// The iron screen stops at waist height. In the parish view the central
// gates are closed, in the concert view they stand open.
function grille(b){
  for(const s of signs){
    b.frame(screenX,0,s<0?PI:0,()=>{
      let l=0
      for(const w of [1.036,1.869,1.841]){
        const c=l+w/2
        for(const h of [.093,.253,.884,.972])b.box(0,h,c,.061,.034,w,iron)
        for(const j of [l,l+w]){
          b.box(0,.524,j,.079,1.015,.057,iron)
          b.bead(0,1.049,j,.054,gilding,7)
        }
        b.wall(.011,.226,c,w,.619,'apseRail',.634)
        for(let i=0;i<Math.round(w/.438);i++){
          const a=l+w*(i+.5)/Math.round(w/.438)
          b.ring(-.031,.547,a,.18,.217,.019,.031,black,12)
          b.box(-.037,.573,a,.021,.644,.019,black)
        }
        l+=w
      }
    })
  }
}

function candles(b,x,y,z,h){
  b.lathe(x,z,[[y,.102],[y+.071,.086],[y+.11,.044],[y+h*.549,.027],
    [y+h*.655,.081],[y+h*.713,.072]],gilding,9)
  b.cylinder(x,z,y+h*.712,y+h,.029,pale,8)
  b.bead(x,y+h+.018,z,.019,lit(0xffdc91),5,.043)
}

function sanctuary(b){
  const start=41.669
  for(let i=0;i<5;i++){
    const h=(i+1)*.135,x=start+i*.374
    interval(b,x,55.811,-.071,h,-4.73,4.73,flag)
    b.box(x-.012,h-.026,0,.076,.052,9.473,0xc4b09c)
    b.wall(x-.059,h-.136,0,8.491,.126,'sanctuary',.57)
    for(const s of signs){
      b.box(x+.136,h-.047,s*2.49,.394,.113,1.802,0x8a1625)
    }
  }
  b.box((start+34.466)/2,.014,0,start-34.466,.027,1.614,tex('redCarpet',0xb75c66))
  for(const [x,h,w,d]of [[39.587,.964,2.627,.087],[39.551,.219,2.19,.129]]){
    b.box(x,h,0,1.003,d,w,pale)
  }
  b.box(39.633,.522,0,.823,.812,1.933,dark)
  for(const s of signs){
    b.box(39.208,.562,s*.751,.074,.697,.056,gilding)
    b.box(39.199,.879,0,.055,.052,1.931,gilding)
    candles(b,39.422,1.004,s*1.117,.643)
    for(const x of [41.344,44.341])candles(b,x,x>42?.684:.008,s*2.329,1.882)
    b.box(39.497,.073,s*1.467,.517,.139,.561,0x775334)
    b.lathe(39.504,s*1.467,[[.067,.217],[.126,.24],[.226,.187],[.431,.232]],gilding,10)
  }
  b.wall(39.193,.281,0,1.414,.471,'frieze')
}

function chandelier(b,x,z,level){
  // Narrow black iron rings, tall candle tubes and vertical chains visible
  // in the west-facing view and the frontal photograph of the pulpit.
  const r=.457
  b.cylinder(x,z,level-.146,level+.119,.038,iron,7)
  b.bead(x,level-.128,z,.087,gilding,7,.109)
  for(let j=0;j<8;j++){
    const a=j*PI/4
    const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
    b.beam([u,level,v],[x+r*Math.cos(a+PI/4),level,z+r*Math.sin(a+PI/4)],.037,iron,.067)
    if(j%2===0){
      b.beam([u,level,v],[x,level-.061,z],.034,iron)
      b.cylinder(u,v,level+.018,27.408,.0041,black,4)
    }
    b.cylinder(u,v,level+.014,level+1.087,.031,iron,6)
    b.bead(u,level+1.124,v,.038,lit(0xfff2de),6,.058)
  }
}

function vestibule(b){
  const depth=2.654,origin=1.889,tip=origin+depth
  for(const s of signs){
    b.box(origin+depth/2,1.613,s*1.667,depth,3.325,.081,walnut)
    b.box(tip,1.588,s*1.511,.086,3.276,.345,oak)
    for(const end of [-1,1]){
      b.box(tip-.092,1.323,s*(.897+end*.462),.081,2.595,.071,dark)
    }
  }
  b.box(tip,1.513,0,.086,3.29,.811,walnut)
  b.box(tip,2.923,0,.123,.679,3.418,walnut)
  b.box(origin+depth/2,3.22,0,depth+.203,.169,3.56,dark)
  for(const s of signs){
    // Narrow clear access at the iron lattice just beneath the organ.
    const x=7.714
    for(const z of [.671,2.232,3.844])b.box(x,1.536,s*z,.089,3.071,.076,dark)
    for(const y of [.11,1.299,2.895])b.box(x,y,s*2.297,.081,.063,3.271,iron)
    b.box(x,3.236,s*1.972,.197,.527,3.938,walnut)
    for(const dir of signs){
      for(let j=-8;j<=12;j++){
        const c=j*.362
        const l=Math.max(0,-c),r=Math.min(3.166,2.737-c)
        if(l>=r)continue
        const f=t=>[x,dir>0?.128+c+t:2.866-c-t,s*(.68+t)]
        b.beam(f(l),f(r),.018,iron)
      }
    }
  }
}

// Small draped round table placed on the processional aisle in the 2017
// photographs. The foot and the hanging linen are separate surfaces.
function table(b){
  const x=19.41
  b.lathe(x,0,[[0,.274],[.043,.28],[.072,.087],[.674,.069],[.762,.217]],walnut,13)
  b.cylinder(x,0,.745,.817,.392,pale,28)
  b.cylinder(x,0,0,.049,.288,dark,20)
  for(let i=0;i<4;i++){
    const a=(i+.08)*PI*.5
    b.cylinder(x+Math.cos(a)*.106,Math.sin(a)*.106,.068,.756,.048,0x482614,7)
  }
  b.grid(50,3,(u,v)=>{
    const a=u*TAU,r=.386+(.047+.041*Math.cos(11*a))*(1-v)
    return [x+r*Math.sin(a),.815-.253*(1-v)+.021*Math.sin(5*a),r*Math.cos(a)]
  },0xefedef)
  b.lathe(x,0,[[.812,.104],[.852,.09],[.969,.132]],0x627461,9)
  for(let j=0;j<12;j++){
    const a=PI*j/6
    const p=x+.127*Math.sin(a),q=.127*Math.cos(a),h=.994+(j%3)*.027
    b.bead(p,h,q,.049,0x637348,6,.043)
    b.bead(p,h+.062,q,.039,0xfff8eb,6,.037)
  }
}
export function chancel(b){
  flags(b)
  vestibule(b)
  seats(b)
  grille(b)
  sanctuary(b)
  table(b)
  for(const s of signs){
    for(let i=1;i<5;i++){
      // Suspension rods clear the Gothic canopy and the tall pulpit.
      const z=i===3?4.232:4.096,x=axes[i]+(i===3?.693:.138)
      chandelier(b,x,s*z,4.503)
    }
  }
}
