// The lower order is visible in the oblique walk at 36:14–16 and
// 39:13. A squared grille in the middle and radial fans on the returns.
import {crown,ivory,cream,shade,ebony,black,bar} from './work.js'
const {sin,cos,PI}=Math

function middle({slab,line,trim},s){
  const top=2.104,half=.867*s
  slab(0,.079,2*half+.06,top+.021,-.122,-.24,0x55433a)
  const narrow=half/7
  for(let i=-7;i<=7;i++){
    const u=i*narrow
    line([[u,.114,-.052],[u,top+.006,-.052]],i%7?.011:.019,bar,'iron')
  }
  for(const y of [.13,.635,1.18,1.719,1.838,1.954,2.074]){
    line([[-half,y,-.041],[half,y,-.041]],y===1.719?.022:.013,ebony,'iron')
  }
  // Seen through the upper square cells. The ironwork below has only
  // a narrow strip visible on film. Do not add locks or emblems.
  for(const side of [-1,1]){
    slab(side*(half+.074),.105,.151,top+.144,.124,-.187,ivory)
  }
  slab(0,top,2*half+.289,top+.156,.134,-.176,crown)
  trim(0,(top+.302)*.5,2*half+.287,top+.286,
    [[0,.123,.7],[.042,.158],[.076,.158],[.079,.137,.63],
    [.113,.133],[.129,.161],[.141,.129],[.157,.071,.67],[.161,-.075,.23]],ivory)
}

function fan({slab,line,surface},s,j){
  const x=j*1.897*s,r=.491*s,y=1.877-r
  const arc=(u,R,d)=>[x-R*cos(PI*u),y+R*sin(PI*u),d]
  const profile=[[0,-.083,.37],[0,.085,.69],[.019,.121,.96],
    [.028,.105,.69],[.044,.132],[.093,.132],[.115,.088,.77]]
  surface('stone',26,profile.length-1,(u,v)=>{
    const [p,d,g]=profile[Math.round(v*(profile.length-1))]
    return [...arc(u,r+p,d),g]
  },crown)
  // Curved stone over opening, with a recess at spandrel depth.
  surface('stone',25,1,(u,v)=>{
    const [qx,qy]=arc(u,r+.098,.033)
    return [qx,qy+(2.266-qy)*v,.044,.67+.214*v]
  },0xc79e80)
  surface('stone',23,1,(u,v)=>{
    const [qx,qy]=arc(u,r+.015,-.122)
    return [qx,y+(qy-y)*v,-.122,.81]
  },black)
  slab(x,.105,2*r+.03,y+.002,-.123,-.191,black)
  for(const side of [-1,1]){
    slab(x+side*(r+.064),.111,.138,y+.005,.094,-.154,ivory)
    slab(x+side*(r+.06),.131,.073,y,.132,.077,crown)
  }
  for(let i=0;i<=8;i++){
    line([arc(i/8,.041,-.043),arc(i/8,r+.008,-.043)],.013,bar,'iron')
  }
  // The radial tracery is made of straight bars joined in rings.
  for(const R of [r*.29,r*.58,r*.883]){
    line(Array.from({length:9},(_,i)=>arc(i/8,R,-.04)),.012,bar,'iron')
  }
  for(let i=-3;i<=3;i++){
    const u=x+r*.296*i
    line([[u,y,-.05],[u,.111,-.05]],.011,bar,'iron')
  }
  for(let i=0;i<6;i++){
    const h=y-i*.218
    line([[x-r,h,-.046],[x+r,h,-.046]],.012,bar,'iron')
  }
}

// 36:14, in the dark recess between the main grille and the stone
// uprights. The dark veining comes from the existing marble sample.
function inlay({slab,trim},x,y,w,h){
  slab(x,y-h*.5,w,y+h*.5,.149,.077,0xd0aa95)
  trim(x,y,w+.11,h+.104,[[0,.112,.61],[.014,.151],[.028,.158],
    [.036,.142,.67],[.045,.147],[.055,.151,.69]],crown)
}

function pier({slab,surface},x,j){
  const w=j?.282:.311
  slab(x,.066,w+.031,2.407,.147,-.184,cream)
  for(let i=0;i<4;i++){
    surface('stone',6,3,(u,v)=>{
      const d=sin(PI*u)
      return [x+(i+u-2)*w/4,.24+1.847*v,.174-.029*d*(v===0||v===1?.264:1),1.-d*.29]
    },ivory)
  }
  for(const [y,t,dx,d]of [[.112,.172,.125,.247],[.169,.212,.071,.194],
    [.21,.26,.04,.184],[2.062,2.121,.048,.18],[2.115,2.205,.074,.233],
    [2.201,2.242,.149,.244]])slab(x,y,w+dx,t,d,-.055,crown)
}

function corbel({run,surface,line,boss},x,j){
  // Consoles carry a helmeted head, wing volutes and a raised neck.
  // Approximate profiles only. Separate narrow and broad brackets.
  const lean=j*.016
  const rows=[
    [2.214,.103,.183],[2.263,.131,.221],[2.337,.164,.189],
    [2.444,.138,.206],[2.533,.161,.27],[2.672,.196,.351],
    [2.753,.218,.367],[2.834,.151,.325],[2.921,.214,.298]]
  surface('stone',10,rows.length-1,(u,v)=>{
    const [h,w,d]=rows[Math.round(v*(rows.length-1))]
    return [x+(2*u-1)*w,h,.118+(d-.118)*sin(PI*u)**.57,.71+.29*sin(PI*u)]
  },ivory)
  run(x,.443,[[2.868,.121,.51],[2.884,.348],[2.915,.365],[2.953,.379],[2.968,.059]],crown)
  for(const side of [-1,1]){
    const dx=t=>x+t*side
    line([[dx(.128),2.283,.211],[dx(.187),2.44,.308],[dx(.259),2.536,.31],
      [dx(.283),2.686,.251],[dx(.289),2.804,.21],[dx(.257),2.833,.19],
      [dx(.209),2.794,.192]],[.022,.048,.059,.049,.045,.032,.024],crown)
    // Subdivide the wing into its visible, swept-back flutes.
    surface('stone',14,5,(u,v)=>{
      const spread=sin(v*PI),r=.137+.136*u
      return [dx(r+.065*spread),2.449+.323*v+u*.087,
        .219+.056*cos(v*PI)-.012*sin(u*PI*4),.826+.161*cos(u*PI*4)]
    },cream)
    boss(dx(.181),2.443,.292,.064,.064,.065,cream,7)
    boss(dx(.183),2.441,.339,.031,.032,.029,ivory,7)
  }
  // The lens resolves the outline of the chin, cheekbones, visor,
  // wing roots and the narrow bridge. Leave pupils and lips unscribed.
  const head=[[2.52,.028,.048,.85],[2.545,.057,.083,1.02],
    [2.577,.078,.096,.88],[2.602,.087,.112,.81],
    [2.629,.098,.118,.97],[2.664,.111,.12,1.07],
    [2.692,.114,.118,.79],[2.71,.12,.124,1.016],
    [2.739,.126,.129,.84],[2.765,.113,.111,.72],[2.806,.091,.081,.66]]
  surface('stone',15,head.length-1,(u,v)=>{
    const [h,r,d,f]=head[Math.round(v*(head.length-1))]
    const a=(u-.5)*PI,b=sin(a),c=cos(a)
    const orbit=Math.exp(-((Math.abs(b)-.43)**2)/.047-((h-2.692)**2)/.000236)
    const bridge=Math.exp(-(b**2)/.024-((h-2.661)**2)/.00127)
    return [x+r*b+lean*(v-.5),h,.316+d*c+.031*bridge-.018*orbit,
      f*(.59+.47*c)*(1.-.39*orbit)]
  },crown)
  for(const side of [-1,1]){
    const p=i=>[x+side*i[0],i[1],i[2]]
    line([[.055,2.562,.339],[.123,2.61,.347],[.158,2.707,.331],
          [.151,2.767,.294]].map(p),[.024,.033,.037,.03],cream)
    line([[.093,2.614,.313],[.179,2.641,.282],[.231,2.729,.279],
          [.228,2.798,.23]].map(p),[.016,.03,.032,.017],ivory)
  }
  // Angled sides keep the head in relief over the ventral scroll.
  surface('stone',10,4,(u,v)=>{
    const a=(u-.5)*PI
    return [x+.117*sin(a),2.481+.113*v,.243+.097*cos(a)+v*.053,.87-.18*v]
  },cream)
  boss(x+lean,2.809,.33,.135,.093,.105,cream,11)
  line([[x-.132+lean,2.74,.352],[x-.082+lean,2.787,.414],[x+lean,2.839,.421],
    [x+.082+lean,2.787,.414],[x+.132+lean,2.74,.352]],
    [.016,.019,.024,.019,.016],crown, 'stone',8)

}

function keystone({line,run,surface},x,y,large){
  // The head is engaged in the lintel. Its underside, cheek ridges and
  // crown are visible, but there is insufficient detail to identify the
  // face. Return the side scrolls into the masonry, not a floating boss.
  const f=large?1:.659
  const at=(u,h,d)=>[x+u*f,y+h*f,.078+d*f]
  const rows=[
    [-.234,.059,.057],[-.198,.08,.095],[-.157,.083,.121],
    [-.103,.119,.127],[-.057,.151,.129],[.024,.158,.115],
    [.105,.166,.137],[.132,.13,.166],[.161,.122,.159],
    [.191,.15,.139],[.217,.139,.096],[.227,.062,.034]]
  surface('stone',10,rows.length-1,(u,v)=>{
    const [h,r,d]=rows[Math.round(v*(rows.length-1))]
    const g=sin(PI*u)**.523
    return [...at((2*u-1)*r,h,d*g),.53+.364*g]
  },cream)
  const face=[
    [-.131,.012,.062],[-.12,.043,.103],[-.087,.067,.099],[-.073,.082,.107],
    [-.046,.089,.094],[-.019,.103,.121],[.016,.109,.109],[.039,.118,.111],
    [.056,.12,.126],[.082,.105,.121],[.097,.091,.117],[.136,.081,.085]]
  surface('stone',12,face.length-1,(u,v)=>{
    const [h,r,d]=face[Math.round(v*(face.length-1))]
    const t=(u-.5)*PI,b=sin(t),q=cos(t)
    const socket=Math.exp(-((Math.abs(b)-.417)**2)/.051-((h-.022)**2)/.00038)
    const bridge=Math.exp(-(b**2)/.046-((h+.018)**2)/.00187)
    return [...at(r*b,h,.091+d*q+.046*bridge-.017*socket),
      (.56+.49*q)*(.95+.091*bridge-.34*socket)]
  },ivory)
  const edge=(s,r,c)=>line(s.map(p=>at(...p)),r.map(z=>z*f),c)
  edge([[-.119,.056,.108],[-.077,.115,.185],[0,.137,.202],
    [.077,.115,.185],[.119,.056,.108]],[.017,.023,.026,.023,.017],crown)
  run(x,.157*f,[[y-.223*f,.108],[y-.212*f,.091+f*.136],
    [y-.168*f,.091+f*.136],[y-.154*f,.106]],ivory)
  for(const j of [-1,1]){
    edge([[j*.041,-.181,.113],[j*.118,-.144,.148],[j*.171,-.044,.135],
      [j*.161,.069,.128],[j*.106,.1,.155]],
      [.019,.028,.039,.042,.022],crown)
    edge([[j*.084,-.113,.11],[j*.13,-.057,.153],[j*.118,.023,.168]],
      [.022,.018,.021],cream)
  }
}

export function grilles(t,s,w,axial=false){
  const {slab}=t
  // At the axial bay the lower threshold is hidden in the film. Return
  // to the front of the door architrave before the short side pedestals.
  // The 2018 walk passes immediately in front of this recess.
  const threshold=(x,width,depth)=>{
    slab(x,.021,width,.115,depth,-.188,cream)
    slab(x,.113,width,.156,depth-.028,-.184,ivory)
  }
  if(axial){
    const slot=2.464
    threshold(0,slot,.162)
    for(const j of [-1,1])threshold(j*(w+slot)/4,(w-slot)/2,.241)
  }else threshold(0,w,.241)
  slab(0,2.231,w,2.926,.117,-.184,ivory)
  middle(t,s)
  for(const j of [-1,1]){
    fan(t,s,j)
    for(const distance of [1.236,2.492]){
      const x=distance*s*j
      pier(t,x,distance>2)
      corbel(t,x,j)
    }
    inlay(t,1.886*j*s,2.618,.38*s,.33)
    inlay(t,.627*j*s,2.644,.634*s,.336)
    keystone(t,j*1.896*s,2.113,false)
  }
  keystone(t,0,2.638,true)
}
