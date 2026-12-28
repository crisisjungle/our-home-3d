import {axis,pitch,step,curve,loop,dark,steel,warm,stone} from './craft.js'

// The upper trefoils step down twice on the way to the centre. The inner
// four lights finish below the outer eight. The six peak heights and the
// lancets under them are read on the rectified exterior at 100 px/m.
const yTip=[15.31,14.94,14.16,14.16,14.94,15.31]
const foot=i=>yTip[i]-1.985
export function posts({mould,fine}){
  for(let j=0;j<=12;j++){
    const i=Math.floor(j/2)
    const u=axis(j)
    const major=j%2===0
    const cap=major?Math.max(yTip[Math.max(0,i-1)],yTip[Math.min(5,i)])-1.128:foot(i)
    const gap=!major&&(j<4||j>8)
    const segments=gap?[[0,4.873],[8.96,cap]]:[[0,cap]]
    const width=major?.269:.159
    const depth=major?.078:.061
    for(const [a,b]of segments){
      mould([[u,a],[u,b]],width,depth,stone,'shaft')
      if(a===0)fine([[u,.002],[u,.064]],width+.025,depth+.021,dark)
    }
  }
  // Each saddle bar stops at a stone post. There is no horizontal bar
  // across the four small whorls and their pointed canopies.
  for(let j=1;j<=11;j++){
    for(let c=0;c<12;c++){
      const wing=c<4||c>=8
      if(wing&&j>=5&&j<=7||!wing&&j===11)continue
      const y=j*step
      const x0=axis(c)+(c%2?.074:.13),x1=axis(c+1)-(c%2?.13:.074)
      mould([[x0,y],[x1,y]],.0508,.0585,steel,'strap','iron',.005)
    }
  }
}

function lancets({mould,fine},center,tip){
  // One high arch contains a trefoil above two cusped lancets. Distances
  // are centimetres below the junction with the rim of the great rose.
  for(const side of [-1,1]){
    const f=path=>path.map(([x,y])=>[center+x*side*.01,tip-y*.01])
    mould(f(curve([[0,0],[55,33],[80,73],[80,132],[80,161],[80,188],[80,215]],9)),.145,.113,stone)
    fine(f(curve([[0,128],[10,152],[48,161],[75,142]],10)),.065,.092)
    fine(f(curve([[0,0],[35,28],[41,61],[25,82],[48,75],[67,90],[74,107]],9)),.055,.081)
    for(const sign of [-1,1]){
      const cusp=curve([[40,149],[40+sign*23,160],[40+sign*39,182],[40+sign*39,203]],10)
      mould(f(cusp),.086,.094,warm)
      fine(f(curve([[40,149],[40+sign*15,166],[40+sign*18,177],[40+sign*13,185],
        [40+sign*25,183],[40+sign*35,191],[40+sign*37,210]],6)),.034,.059,dark)
    }
  }
}
function spiral({mould,fine,ball},x){
  const y=6.152
  mould(loop(x,y,.579,54),.076,.092,stone)
  for(let j=0;j<4;j++){
    const a=j*Math.PI*.5,s=Math.sin(a),c=Math.cos(a)
    const twist=path=>path.map(([u,v])=>[x+c*u-s*v,y+s*u+c*v])
    fine(twist(curve([[-.185,.552],[-.083,.423],[-.004,.227],[-.174,.091],
                 [-.257,-.016],[-.197,-.159],[-.081,-.165]],7)),.051,.081)
    fine(twist(curve([[-.185,.552],[-.03,.397],[.206,.51],[.418,.401]],7)),.034,.069,dark)
    fine(twist(curve([[-.11,.244],[-.11,.303],[.082,.396],[.156,.429]],6)),.039,.063,stone)
  }
  ball(x,y,.052,.038,warm)
}
function gable(frame,j){
  const {mould,fine,ball}=frame
  const x=axis(j)
  spiral(frame,x)
  for(const s of [-1,1]){
    const p=pts=>curve(pts).map(([u,h])=>[x+s*u,h])
    mould(p([[0,8.382],[.073,7.978],[.566,6.889],[pitch,5.785]]),.166,.152,stone)
    mould(p([[0,6.953],[.092,6.822],[.569,6.633],[.579,6.138]]),.068,.09,warm)
    fine(p([[0,6.925],[.081,6.684],[.281,6.751],[.398,6.638]]),.041,.063,dark)
    fine(p([[0,7.781],[.097,7.539],[.211,7.353],[0,7.092]]),.036,.068)
    for(const side of [-1,1]){
      const xx=x+s*.5*pitch
      const trace=pts=>curve(pts,7).map(([u,h])=>[xx+s*side*u,h])
      mould(trace([[0,5.701],[.247,5.612],[.398,5.309],[.399,4.817]]),.091,.092,stone)
      fine(trace([[0,5.701],[.146,5.581],[.214,5.419],[.173,5.323],
        [.245,5.319],[.311,5.291],[.377,5.187]]),.039,.071,dark)
    }
    // Three grouped crockets along the slope. Only the outline is
    // visible through the glass on the interior. A low relief suffices.
    for(const [u,h] of [[.17,8.043],[.398,7.428],[.666,6.79]]){
      fine(p([[u,h-.175],[u+.065,h-.046],[u+.244,h-.065],[u+.15,h+.095]]),.077,.151)
      fine(p([[u+.04,h-.095],[u+.184,h-.107],[u+.221,h-.054],[u+.247,h+.005]]),.062,.159)
      ball(x+s*(u+.143),h+.054,.122,.052)
    }
  }
  mould([[x,8.216],[x,9.306]],.105,.127,stone)
  mould([[x-.274,8.99],[x+.274,8.99]],.087,.125,stone)
  for(let a=0;a<4;a++){
    const c=Math.cos(a*Math.PI*.5),s=Math.sin(a*Math.PI*.5)
    for(const sign of [-1,1]){
      const tuft=curve([[.048,.004],[.127,.093],[.162,.143],[.222,.057]],7)
      fine(tuft.map(([u,v])=>[x+c*u-sign*s*v,8.99+s*u+sign*c*v]),.073,.148)
      ball(x+.208*c-.045*sign*s,8.99+.208*s+.045*sign*c,.127,.044)
    }
  }
  ball(x,8.99,.159,.082)
}
export function cusps(frame){
  for(let i=0;i<6;i++)lancets(frame,axis(2*i+1),yTip[i])
  for(const j of [1,3,9,11])gable(frame,j)
}
