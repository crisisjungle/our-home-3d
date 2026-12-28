// West face of the four deep buttresses. U runs north–south, d is the
// distance out into the castle courtyard. J2 records the plinth steps,
// the paired gablets on the shafts and the two separate spout heights.
// D55 records all four upper faces and D162 confirms the outer profiles.
import {frame,mix} from './mesh.js'
const plane=frame([0,0],[0,1])
const pt=(u,y,d)=>[-d,y,u]
const trim='westTrim'
const clamp=x=>Math.min(1,Math.max(0,x))

// Two further gargoyles are attached to the shallower outer buttresses.
// Cross-sections along the projecting bodies in J2. Keep heads and
// narrow outlets separate, including the shadow beneath the chin.
function spout(b,u,d,y,sign,second=false){
  const a=second?.859:.985,c=second?.512:.173
  const location=(r,t,h)=>pt(u+sign*(r*a-t*c),y+h,d+r*c+t*a)
  const curve=second?[
    [-.108,.217,.178,-.039],[.055,.26,.195,-.01],[.37,.172,.131,.015],
    [.671,.165,.132,.028],[.86,.125,.121,.046],[.932,.144,.154,.062],
    [1.032,.141,.13,.103],[1.175,.126,.071,.107],[1.244,.088,.05,.092],
  ]:[
    [-.095,.249,.218,-.112],[.231,.271,.181,-.073],[.53,.219,.17,-.048],
    [.81,.14,.133,-.012],[.96,.156,.183,.018],[1.056,.173,.226,.044],
    [1.144,.155,.207,.073],[1.293,.131,.147,.075],[1.387,.107,.058,.052],
  ]
  const sample=(u,j)=>{
    const [r,a,c,h]=curve[j],q=u*Math.PI*2
    return location(r,a*Math.cos(q),h+Math.sin(q)*c)
  }
  b.grid(trim,10,curve.length-1,(s,t,i,j)=>sample(s,j),null,.063)
  const end=curve.at(-1)
  for(let k=0;k<10;k++)b.face(trim,sample(k/10,curve.length-1),
    sample((k+1)/10,curve.length-1),location(end[0]-.038,0,end[3]),null,.021)
  for(const side of [-1,1]){
    const v=second?.951:1.065
    b.rail(trim,[location(.107,side*.206,.034),location(.342,side*.21,.105),
      location(.631,side*.143,.143),location(v-.092,side*.103,.016)],
    t=>.067-.026*t,6,.116)
    b.rail(trim,[location(v,side*.091,.142),location(v-.015,side*.103,.194),
      location(v-.089,side*.123,.23)],t=>.075*(1.-t)+.009,6,.079)
  }
}

function crest(b,middle,half,d,index) {
  const outer=index===0||index===3
  const width=half+.193,front=d+.18,back=outer?4.96:5.33
  const sections=[[87.57,-.236],[87.734,-.135],[87.805,-.135],[87.899,-.056],
    [88.085,.048],[88.17,.053],[88.234,-.061],[88.349,.039],[88.396,.043],
    [88.471,-.067],[89.413,-.067],[89.499,.044],[89.559,.047]]
  const corners=(x,j)=>{
    const [h,lip]=sections[j],w=width+lip,v=front+lip
    return pt(middle+[-w,-w,w,w][x],h,[back,v,v,back][x])
  }
  for(let k=0;k<3;k++){
    b.grid('pierCrown',6,sections.length-1,(u,v,i,j)=>{
      const a=corners(k,j),c=corners(k+1,j)
      return a.map((x,n)=>mix(x,c[n],u))
    },(u,v,p)=>[(index+.035+.93*u)/4,(1.8+108.2*(89.559-p[1])/1.989)/336],
    k===1?.925:.528)
  }
  for(const j of [0,sections.length-1])b.face(trim,corners(0,j),corners(1,j),corners(2,j),corners(3,j),.106)
  for(const s of [-1,1]){
    b.line(trim,pt(middle+s*width,88.122,front),pt(middle+s*width,89.496,front),.072,5,.126)
  }
  const sign=index<2?-1:1
  // The inner piers have their larger water spouts on their aisle sides.
  spout(b,middle+sign*(width-.04),front-.102,88.312,sign)
  if(outer)spout(b,middle+sign*3.353,5.207,87.451,sign,true)
}

function shaftTips(b,middle,half,d){
  for(const s of [-1,1]){
    const c=middle+s*half*.741
    const root=d+.016
    const q=(u,y,z)=>pt(c+u,y,root+z)
    const outline=[[83.092,.275],[83.999,.278],[84.879,.109],[85.931,.059],[86.121,.158],[86.248,.076],[86.372,.033]]
    for(const a of [-1,1]){
      b.rail(trim,outline.map(([y,w])=>q(a*w,y,.105)),.044,5,.161)
      for(let i=0;i<6;i++){
        const r=i/6,lo=84.11+1.732*r,x=(.271-.214*Math.sin(1.423*r))*a
        b.rail(trim,[q(x,lo,.091),q(x+.044*a,lo+.04,.138),q(x+.091*a,lo+.071,.144),
          q(x+.104*a,lo+.121,.142)],v=>.049-.026*v,5,.123)
      }
    }
    b.line(trim,q(0,84.105,.061),q(0,86.327,.133),.055,6,.198)
    b.line(trim,q(-.171,86.172,.103),q(.171,86.172,.103),.052,6,.19)
    b.line(trim,q(0,79.14,.01),q(0,84.02,.01),.083,7,.475)
  }
}

export function westButtress(b,middle,half,outward,index,registered){
  const outer=index===0||index===3
  const rows=[
    [72.24,.222,.161],[73.21,.222,.161],[73.382,.169,.114],
    [74.091,.169,.114],[74.183,.213,.162],[74.259,.227,.18],[74.359,.064,.049],
    [75.67,.064,.049],[76.556,.064,.049],[76.633,.229,.063],[76.741,.246,.055],
    [76.984,.037,.019],[78.811,.037,.019],[79.076,.134,.059],[79.224,.128,.066],
    [79.384,-.041,-.037],[81.21,-.041,-.037],[82.68,-.043,-.04],
    [83.593,-.041,-.041],[84.263,-.051,-.042],[85.982,-.053,-.052],
    [87.087,-.059,-.056],[87.65,-.059,-.056],[87.799,.131,.074]]
  const profile=[[-1,5.018],[-1,outward-.52],[-.928,outward-.266],[-.837,outward-.093],
    [-.787,outward+.022],[-.688,outward+.022],[-.591,outward-.051],[-.577,outward-.187],
    [-.089,outward-.187],[0,outward-.119],[.089,outward-.187],[.577,outward-.187],[.591,outward-.051],
    [.688,outward+.022],[.787,outward+.022],[.837,outward-.093],[.928,outward-.266],[1,outward-.52],[1,5.018]]
  const coord=(x,j)=>{
    const [h,d,w]=rows[j],[u,z]=profile[x]
    return pt(middle+u*(half+w),h,z+d)
  }
  for(let i=1;i<profile.length;i++){
    const side=i===1||i===profile.length-1
    for(const [a,c]of [[0,6],[6,17],[17,rows.length-1]]){
      const head=a===17,base=a===0,inner=!outer&&!head&&!base&&!side
      const key=side||base?'westPier':head?'pierCrown':inner?'westStone':'pierShaft'
      const uv=(u,v,p)=>{
        const h=p[1],x=.5+.5*mix(profile[i-1][0],profile[i][0],u)
        if(base)return [.061+.423*(side?u:x),mix(.747,.633,clamp((h-72.64)/1.739))]
        if(side)return [.663+.291*u,.047+.86*(87.82-h)/13.53]
        if(head)return [(index+.043+.912*x)/4,(114+219*clamp((87.699-h)/5.019))/336]
        if(inner)return registered(u,v,pt(middle+.784*(p[2]-middle),h,outward-.022))
        return [.024+.955*x,clamp((87.69-h)/13.93)]
      }
      const shade=side?.119:base?.202:head?.821:inner?.781:.224
      b.grid(key,2,c-a,(u,v,k,j)=>coord(i-1,a+j).map((x,n)=>mix(x,coord(i,a+j)[n],u)),
        uv,(u,v,p)=>{
          // Sides of the deep ribs catch much less light than the shoulders.
          const lateral=i===5||i===14||i===6||i===13||i===7||i===12
          const shadow=lateral?.712:1.
          const y=p[1]
          const tone=.778+.222*clamp((y-73.84)/6.37)
          const blend=head?.52+.48*clamp((y-82.69)/1.76):outer?.9+.1*clamp((y-78.6)/3.4):1.
          return shade*shadow*tone*blend
        })
    }
  }
  b.prism(trim,plane,middle-half-.044,middle+half+.044,74.188,74.303,5.03,outward+.234,.211)
  crest(b,middle,half,outward,index)
  shaftTips(b,middle,half,outward)
  if(outer)outerReturn(b,Math.sign(middle),index)
}

// X sections at 76.4, 80.6, 84.1 and 87.5 place the base at d=4.96,
// z=18.05, the corner at d=4.32,z=18.89. A disconnected scan of the
// spout at d=6.05,z=19.4 is replaced by the continuous measured return.
function outerReturn(b,s,index){
  const plan=[[15.287,5.194],[16.521,4.891],[17.41,4.797],[17.827,4.927],
    [18.137,4.948],[18.308,4.78],[18.789,4.496],[18.91,4.331],
    [18.898,3.929],[18.753,3.53],[18.216,3.386],[18.215,2.962],
    [19.528,2.948],[19.977,2.427],[20.362,1.73],[20.379,.928],[20.075,.331],
    [19.861,.121],[17.127,.128]]
  const rows=[[72.26,.143],[74.158,.143],[74.276,.224],[74.324,.224],[74.453,.013],
    [76.641,.013],[76.738,.178],[76.896,.043],[79.169,.043],[79.276,.182],[79.424,.012],
    [82.249,.012],[84.126,.012],[86.977,-.032],[87.163,.188],[87.314,.247],[87.37,.241],
    [87.51,.452],[87.689,.473],[87.889,.488],[88.081,.393],[88.979,.312],[89.173,.338],[89.371,.217]]
  const at=(i,j)=>{
    const [u,d]=plan[i],[y,r]=rows[j],k=clamp((u-17.66)/1.24)
    return pt(s*(u+k*r),y,d+(1.-.864*k)*r)
  }
  for(let i=1;i<plan.length;i++){
    for(const [a,c]of [[0,13],[13,rows.length-1]]){
      const crown=a>0,shaft=i>2&&i<=10
      const key=crown?'pierCrown':shaft?'pierShaft':'westPier'
      b.grid(key,4,c-a,(u,v,k,j)=>at(i-1,a+j).map((x,n)=>mix(x,at(i,a+j)[n],u)),
        (u,v,p)=>{
          if(crown)return [(index+.025+.95*u)/4,(3.+105*(1.-clamp((p[1]-86.977)/2.394)))/336]
          if(shaft)return [.045+.895*((i-3+u)/8),clamp((87.69-p[1])/13.93)]
          return [.037+.462*u,.054+.902*clamp((87.77-p[1])/14.627)]
        },crown?.57:shaft?.216:.092)
    }
  }
  for(let i=1;i<plan.length;i++){
    const j=rows.length-1
    b.face(trim,at(i-1,j),at(i,j),pt(s*16.42,89.362,1.003),null,.081)
  }
  for(const [u,d]of [[17.812,4.93],[18.728,4.42],[18.868,3.973]]){
    const pos=(h,r=0)=>pt(s*(u+r*.689),h,d+r*.725)
    b.line(trim,pos(79.232),pos(83.39),.101,7,.223)
    b.rail(trim,[pos(83.31),pos(83.78,.116),pos(84.849,.063),pos(85.641,.138)],.051,6,.091)
  }
}
