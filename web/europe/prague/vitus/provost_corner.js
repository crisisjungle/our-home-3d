// Two opposite corners of Staré proboštství. M0 supplies the overall
// height of Bendl's sculpture. M66 is a detail of the figure, not the
// full wall, and is aligned at the cherub, cross and two shoes.
import {mix,frame} from './mesh.js'

function profile(rows,height) {
  if(height<=rows[0][0])return rows[0].slice(1)
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j]
    if(height<=b[0])return a.slice(1).map((x,k)=>mix(x,b[k+1],(height-a[0])/(b[0]-a[0])))
  }
  return rows.at(-1).slice(1)
}

export function wenceslas(b,west,south) {
  const [x,z]=south.a
  const f=frame([x,z],[x+west.dx+south.dx,z+west.dz+south.dz])
  // The curtain returns to both walls. B is the unrecessed corner where
  // the old IPR walls meet. Keep the background of the recess in front
  // of that arris. The measured front is a relief, not a scan of its back.
  const trim=[[0,293,546],[49,264,607],[102,219,625],[169,210,667],
    [232,187,672],[270,195,681],[354,178,694],[412,157,748],
    [483,151,752],[625,145,796],[792,146,809],[942,142,809],
    [1026,152,819],[1143,142,822],[1280,149,826]]
  const body=[[0,335,444,.08],[57,316,450,.09],[147,372,418,0],
    [333,427,439,0],[355,389,463,.09],[398,367,484,.17],[442,366,491,.16],
    [489,386,479,.15],[528,339,511,.19],[602,327,547,.23],
    [699,320,550,.265],[805,306,558,.237],[863,318,569,.224],
    [933,346,555,.177],[1013,365,533,.168],[1062,350,551,.207],
    [1094,315,589,.246],[1179,303,612,.23],[1280,301,611,.232]]
  const coord=(u,v)=>{
    const y=1280*v,[a,c]=profile(trim,y)
    return [mix(a,c,u),y]
  }
  const local=(a,h,d)=>{
    const y=81.036-.001806*h,u=(a-431-.038*h)*.001721
    return f(u,y,d)
  }
  const relief=(a,h)=>{
    const [l,r,d]=profile(body,h),t=(2*a-r-l)/(r-l)
    const [p,q]=profile(trim,h)
    const rim=Math.min(a-p,q-a)
    const u=(a-431-.038*h)*.001721
    const arc=Math.hypot((a-435)*.00176,Math.max(0,420-h)*.00168)
    const crown=h<412?.161*Math.max(0,Math.min(1,(arc-.236)/.146)):0
    const edge=Math.max(0,Math.min(1,(rim-47)/96))
    const niche=.044-.44*Math.abs(u)+.092*Math.min(1,Math.abs(u)*2.8)
    const chevron=d*Math.sqrt(Math.max(0,1-t*t))
    const robe=.021*Math.cos(.077*a+.0021*h)+.012*Math.sin(.033*a-.012*h)
    const drape=.172+.073*Math.sin(Math.PI*Math.min(1,rim/93))+robe
    return mix(drape,niche+crown+chevron,edge)-.55*Math.abs(u)*(1-edge)
  }
  b.grid('wenceslas',44,69,(u,v)=>{
    const [a,h]=coord(u,v)
    return local(a,h,relief(a,h))
  },(u,v)=>{
    const [a,h]=coord(u,v)
    return [a/960,h/1280]
  })
  for(const u of [0,1]){
    b.grid('wenceslas',1,47,(v,w)=>{
      const [a,h]=coord(u,w)
      return local(a,h,mix(relief(a,h),-.75,v))
    },(v,w)=>{
      const [a,h]=coord(u,w)
      return [(a+(u?.8:-.8)*v)/960,h/1280]
    },.79)
  }
  b.grid('wenceslas',36,2,(u,v)=>{
    const [a,h]=coord(u,1)
    return local(a,h,mix(relief(a,h),-.67,v))
  },(u,v)=>[coord(u,1)[0]/960,.997],.68)
  // Small gold cross on the cap and the head of the blue-grey lance.
  for(const [a,h,c,v] of [[434,330,434,383],[424,340,444,340]])
    b.line('gilt',local(a,h,.075),local(c,v,.075),.005,6)
  b.line('staff',local(236,324,.246),local(347,1064,.257),.012,6)
  const point=local(234,325,.245)
  b.lathe('gilt',...point,[[0,.013],[.009,.029],[.031,.03],[.048,.019],
    [.069,.037],[.081,.017],[.186,0]],8)
  // The main detail omits the upper point and the hanging fruit-and-leaf
  // carving. Use the two ends of the oblique view in original pixels.
  for(const rows of [
    [[658,1010,1012,.077],[665,1007,1017,.104],[673,1006,1018,.124],
      [677,1002,1020,.142],[687,997,1026,.159],[694,997,1028,.126]],
    [[841,988,1046,.085],[855,983,1053,.077],[862,983,1052,.072],
      [872,985,1053,.052],[881,989,1047,.04],[888,997,1037,.035],[896,1012,1020,.016]]
  ]){
    const xy=(u,v)=>{
      const k=mix(rows[0][0],rows.at(-1)[0],v)
      const [l,r,d]=profile(rows,k)
      return [mix(l,r,u),k,d]
    }
    const front=(u,v)=>{
      const [a,h,d]=xy(u,v),x=(a-(h>750?1018:1011))*.01589
      return f(x,81.05+(691-h)*.01502,d+.163*Math.sin(Math.PI*u)-.37*Math.abs(x))
    }
    const uv=(u,v)=>{
      const [a,h]=xy(u,v)
      return [(a-969)/94,(h-646)/259]
    }
    b.grid('bracket',18,17,front,uv)
    for(const side of [0,1,2,3]){
      const edge=u=>side<2?[side,u]:[u,side-2]
      b.grid('bracket',13,1,(u,v)=>{
        const p=front(...edge(u))
        return [p[0]+.61*v*f.dz,p[1],p[2]-.61*v*f.dx]
      },u=>uv(...edge(u)),.78)
    }
  }
}

// Y31 looks squarely onto the exposed return. Q52 resolves six rows of
// barrel tiles. M0 and Y31 both show a short white plinth on the court.
export function buttress(b,f) {
  const start=f.w-1.49,end=f.w-.46,depth=.846
  const front=(a,h,d)=>f(mix(start,end,a),h,d*depth)
  const uv=(x,y)=>[(x-786)/98,(y-186)/334]
  const top=d=>78.587-.99*d
  const frontTop=top(1),base=75.214
  for(const side of [-1,0,1]){
    const pos=(u,v,lo)=>{
      const t=side===0?1:u
      const y=lo?mix(72.106,base,v):mix(base,top(t),v)
      return front(side===0?u:Number(side>0),y,t)
    }
    const map=(u,v,lo)=>{
      let x=side===0?mix(810,836,u):mix(868,836,u)
      let y=side===0?mix(378,250,v):mix(378,mix(202,250,u),v)
      if(lo){
        x=side===0?mix(815,839,u):mix(870,839,u)
        y=mix(507,380,v)
      }
      return uv(x,y)
    }
    for(const lower of [true,false]){
      b.grid('buttress',2,4,(u,v)=>pos(u,v,lower),(u,v)=>map(u,v,lower),side<0?.83:1)
    }
  }
  // Cap has a short eave beyond the masonry. Preserve six discrete
  // channels along the slope instead of a diagonal painted extrusion.
  const cap=(u,v,h)=>front(-.061+1.128*u,top(1.116*v)+h,1.116*v)
  b.grid('buttress',24,10,(u,v)=>cap(u,v,.02+.036*Math.cos(12*u*Math.PI)),
    (u,v)=>uv(838+26*u-36*v,205+41*v-4*u))
  for(let i=0;i<6;i++){
    const a=i/6,r=a+1/6
    b.line('clay',cap(a,0,.056),cap(a,1,.056),.035,7,.80)
    b.face('clay',cap(a,1,.054),cap(r,1,.054),cap(r,1,-.036),cap(a,1,-.036),.69)
    for(let j=1;j<4;j++)b.line('clay',cap(a,j/4,.024),cap(r,j/4,.024),.011,5,.71)
  }
  b.line('clay',cap(1,0,.056),cap(1,1,.056),.035,7,.84)
  for(const u of [0,1]){
    b.face('clay',cap(u,0,-.041),cap(u,1,-.045),cap(u,1,.055),cap(u,0,.055),.68)
  }
}
