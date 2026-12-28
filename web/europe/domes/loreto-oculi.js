// Santa Maria di Loreto. The two rows of eyes have different axes.
// smdl37 gives the frontal ring, smdl72 the pitch of the hood and
// d2_6 the recess and supports. Heights are relative to the site datum.
import { PI, TAU, tex, cream, ivory } from './stonework.js'

const pair=[-1,1], white=0xf5efe3, ash=0x91887b, shade=0x58534c
const base=22.296, high=29.91, radius=8.299
const angle=Math.acos(2.667/radius), rise=(high-base)/Math.sin(angle)
const shell=(y,z)=>Math.sqrt(radius*radius*(1-((y-base)/rise)**2)-z*z)
const lower={y:24.93,r:8.137,slope:10,cut:.729,lip:1.121}
const upper={y:28.146,r:5.779,slope:32,cut:.324,lip:.594}

// Clip the lead, including the narrow standing seams, to the back of
// each stone ring. The rectangular cuts fit within the outside rim but
// clear the entire aperture. Keep the source plate UVs on split edges.
function sheet(b,points,m,uv,shade){
  const low=points[0][1],high=points[2][1]
  const eye=high<lower.y+1.8?lower:upper
  const {y,cut}=eye
  if(high<=y-cut||low>=y+cut||points.every(p=>p[2]<=-cut)||points.every(p=>p[2]>=cut)){
    b.surface(points,m,uv,shade)
    return
  }
  let face=points.map((p,i)=>[...p,...uv[i]])
  for(const [axis,edge,sign] of [[1,y-cut,-1],[1,y+cut,1],[2,-cut,-1],[2,cut,1]]){
    const out=[],rest=[]
    let a=face.at(-1)
    for(const q of face){
      const u=(a[axis]-edge)*sign,v=(q[axis]-edge)*sign
      if(u*v<0){
        const joint=a.map((x,j)=>x+(q[j]-x)*u/(u-v))
        out.push(joint);rest.push(joint)
      }
      if(v>=0)out.push(q)
      if(v<=0)rest.push(q)
      a=q
    }
    if(out.length>=3)b.surface(out,m,out.map(p=>[p[3],p[4]]),shade)
    if(rest.length<3)return
    face=rest
  }
}

function bonnet(b,far){
  const strips=far?4:10,rows=far?8:23
  // The warm bands in d2_6 run along the same individual sheets over
  // several horizontal joints. Keep them local to the photographed side.
  const weathered=tex('loretoPanelLead',0xe8eef9,null,1.245)
  const cool=tex('loretoLeadWhite',0x9eafbb,null,1.086)
  const grey=tex('loretoPanelLead',0xadbfd2,null,1.074)
  const warm=tex('loretoPanelLead',0xfff2df,null,1.654)
  const brown=tex('loretoPanelLead',0xffd9bf,null,1.062)
  const lead=tex('loretoLeadWhite',0xe4edf4,null,1.204)
  const silver=tex('loretoLeadWhite',0xeef7ff,null,1.415)
  const rib=tex('loretoRibLead',0xf6faff,null,1.415)
  const distant=tex('loretoLead',0xd3dbe0)
  b.around(10,0,0,8,i=>{
    const point=(u,t,d)=>{
      const a=u*PI/8,rr=radius*Math.cos(angle*t)+d*(1-.72*t)
      return [-rr*Math.cos(a),base+rise*Math.sin(angle*t)+d*t,-rr*Math.sin(a)]
    }
    const finishes=i===4?[weathered,cool,grey,cool,cool,grey,weathered,cool,grey,cool]:
      i===5?[lead,lead,silver,silver,silver,silver,lead,silver,weathered,lead]:
      i===6?[warm,lead,warm,brown,brown,lead,lead,warm,lead,weathered]:
      [lead,weathered,lead,lead,lead,lead,lead,weathered,lead,lead]
    for(let j=0;j<rows;j++){
      const t=j/rows,v=(j+1)/rows
      const panel=(u,w,d,e,m,shade=1,reverse=false)=>{
        const l=reverse?.975:.025,h=1-l
        sheet(b,[point(u,t,d),point(w,t,e),point(w,v,e),point(u,v,d)],m,
          [[l,t],[h,t],[h,v],[l,v]],shade)
      }
      for(let k=0;k<strips;k++){
        const finish=far?distant:finishes[k]
        const a=k*1.66/strips-.83,c=(k+1)*1.66/strips-.83
        panel(a,c,0,0,finish,1.028-.047*((k+i*3)%4),k%2)
        if(!far&&k)panel(a-.004,a+.004,.015,.015,ash)
      }
      for(const sign of pair){
        const profile=far?[[.821,0],[.882,.218,ash],[1,.257,rib]]:
          [[.823,0],[.837,.084,shade],[.857,.097,white],[.876,.212,ash],
           [.915,.251,ivory],[.924,.269,white],[1,.272,rib]]
        for(let k=1;k<profile.length;k++){
          const [u,d]=profile[k-1],[w,e,m]=profile[k]
          panel(sign*u,sign*w,d,e,m)
        }
      }
    }
  })
}

// Stone rings have an almost upright lower face and a more inclined
// upper face under a projecting hood. The rear collar follows the dome
// independently of the ring axis, including at the top of the hood.
function opening(b,eye,far){
  const {r,y,slope,lip}=eye,small=eye===upper
  const c=Math.cos(slope*PI/180),s=Math.sin(slope*PI/180)
  const onRoof=(h,z)=>[r-shell(h,z)+.095,h,z]
  const point=(a,w,d)=>{
    const z=w*Math.cos(a),h=y+c*w*Math.sin(a)+s*(d??0)
    return d===undefined?onRoof(h,z):[s*w*Math.sin(a)-d*c,h,z]
  }
  const n=far?12:24
  const profile=small?
    [[lip],[.558,.032,ash],[.523,.079,cream],[.376,.079,white],
      [.345,.047,ivory],[.328,-.081,shade],[.321,-.173,0x393632]]:
    [[lip],[1.115,.018,ash],[1.071,.065,ivory],[.741,.065,white],
      [.722,.041,cream],[.681,.027,ash],[.66,-.108,shade],
      [.619,-.15,ash],[.595,-.309,0x443e38]]
  const stone=tex('loretoDisc',0xfffdfa,null,1.215)
  const coords=(a,w)=>[.5+Math.cos(a)*w*.432,.517+Math.sin(a)*w*.435]
  const bands=far?[profile[0],profile[2],profile[3],profile.at(-1)]:profile
  for(let j=0;j<n;j++){
    const a=TAU*j/n,u=TAU*(j+1)/n
    // The projected hood shades the upper lip of the small eyes.
    const recess=small?.035+.965*(1-Math.max(0,Math.sin((a+u)/2)))**2:1
    for(let k=1;k<bands.length;k++){
      const [w,d]=bands[k-1],[q,e,m]=bands[k]
      b.surface([point(a,w,d),point(u,w,d),point(u,q,e),point(a,q,e)],
        !small&&q===.741?stone:m,[coords(a,w),coords(u,w),coords(u,q),coords(a,q)],recess*(j%7?.991:.895))
    }
    const [w,d]=bands.at(-1)
    b.surface([point(a,0,d),point(a,w,d),point(u,w,d)],0x0c0c0c)
  }
}

function hood(b,diagonal,far){
  const {r,y}=upper
  const top=(z,h)=>[-.193+.302*h,y+h,z]
  const rear=([,h,z])=>{
    const seat=h-.226*(h-y)
    return [r-shell(seat,z)+.064,seat,z]
  }
  // Two continuous courses, including the dark underside that remains
  // visible from the square when the glass itself is foreshortened.
  const p=(u,w)=>diagonal?top(u*w*1.135,w*(1.094-.684*Math.abs(u))):
    top(w*Math.cos(PI*u),.018+w*Math.sin(PI*u))
  const n=diagonal?2:far?6:16
  for(let j=0;j<n;j++){
    const a=diagonal?j-1:j/n,u=diagonal?j:(j+1)/n
    const l=p(a,.683),q=p(u,.683),v=p(u,.517),w=p(a,.517)
    b.surface([l,q,rear(q),rear(l)],ash)
    b.surface([w,v,rear(v),rear(w)],0x716659,null,.614)
    b.surface([l,q,v,w],cream)
    if(!far){
      b.beam(l,q,.061,white,.086,[1,0,0])
      b.beam(w,v,.038,ivory,.064,[1,0,0])
    }
  }
  if(far)return
  if(!diagonal)b.box(-.044,y+.616,0,.098,.157,.119,white)
  for(const sign of pair){
    const z=sign*(diagonal?.601:.578)
    const h=y+(diagonal?.263:.025),foot=y-.48
    const corners=(v,d)=>[
      top(z-d,v-y),top(z+d,v-y),
      [r-shell(v,z+d)+.064,v,z+d],[r-shell(v,z-d)+.064,v,z-d]]
    const q=corners(foot,.078),a=corners(h,.078)
    for(const j of [0,1,3]){
      const k=(j+1)%4
      b.surface([q[j],q[k],a[k],a[j]],j===0?cream:ash)
    }
    b.box(top(z,h-y)[0]+.039,h-.022,z,.154,.083,.197,white)
    b.box(top(z,foot-y)[0]+.04,foot,z,.164,.079,.198,ivory)
  }
}

function tablet(b,i){
  // MDXCVI is legible on the front (smdl37) and the flank in d2_6.
  const mark=tex(i===4||i===6?'loretoSeal':'loretoSealSide')
  const pt=(z,h,d=0)=>[lower.r-shell(h,z)-.151-d,h,z]
  const back=(z,h)=>pt(z,h,-.223)
  for(const sign of pair){
    const a=pt(0,23.04),q=pt(sign*1.061,23.04),u=pt(sign*1.076,23.948),v=pt(0,23.948)
    const t=.5+.5*sign
    b.surface([a,q,u,v],mark,[[.5,0],[t,0],[t,1],[.5,1]])
    b.surface([a,q,back(sign*1.061,23.04),back(0,23.04)],shade)
    b.surface([q,u,back(sign*1.076,23.948),back(sign*1.061,23.04)],ash)
    b.surface([v,u,back(sign*1.076,23.948),back(0,23.948)],ash)
    b.beam(pt(sign*.5,23.97,.038),pt(sign*.969,23.713,.038),.087,cream,.086,[1,0,0])
    b.ring(pt(sign*.969,23.785)[0],23.785,sign*.969,.108,.108,.047,.067,cream,9)
  }
}

export function loretoOculi(b,far){
  bonnet(b,far)
  b.around(10,0,lower.r,8,i=>{
    opening(b,lower,far)
    if(!far)tablet(b,i)
  })
  b.around(10,0,upper.r,8,i=>{
    opening(b,upper,far)
    hood(b,i%2,far)
  })
}
