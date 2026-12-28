// Elements above and beyond the 2015 portrait crop. The older photographs
// are shape references only. See bernardo_side.py for controls and limits.
import { PI, tex, frame } from './stonework.js'
import { annulus, pair } from './sanctuary.js'
import ref from '../../../scripts/europe/domes/bernardo_side.json'

const ash=0x88735f,cream=0xd5c6ae,bronze=0x876744
const pale=0xdcd2c0,ochre=0xc69a5f,gold=0xe4c579

// Shallow, recessed panel above the cornice. The narrow central device is
// unreadable, so keep the radial relief uninscribed. Do not import the
// separate painted vault of St Anne across the church.
export function bernardVault(b,d,w){
  const [centre,bottom,lower,band,start]=ref.upperReference
  const r=w/2,back=d-.069,spring=bottom+.076
  b.wall(back,7.383,0,w,spring-7.364,0x928477)
  b.disc(back,spring,0,r,r,0x988575,36,0,PI)
  b.wall(back-.013,start,0,w,lower-start,0xb09c83)
  for(const [y,t,depth,m]of [
    [start,.084,.225,ash],[start+.084,.052,.157,pale],
    [band-.106,.198,.097,0x998575],[lower-.22,.048,.174,bronze],
    [lower-.172,.142,.208,cream],[lower-.03,.056,.285,ash],
    [lower+.026,.203,.315,pale],[lower+.229,.076,.347,bronze],
    [bottom-.167,.096,.212,cream],[bottom-.071,.067,.252,pale]
  ]){
    b.box(back-depth/2,y+t/2,0,depth,t,w+.012,m)
    for(const s of pair)b.box(back*.5,y+t/2,s*(r-.123*depth),back,.997*t,.247*depth,m)
  }
  for(const [radius,t,p,m]of [[r,.087,.118,ash],[r-.087,.044,.139,cream],
    [r-.131,.087,.096,0x7e6b57],[r-.215,.044,.106,ochre]]){
    b.ring(back-.019,spring,0,radius,radius,t,p,m,36,0,PI)
  }
  const u=back-.038
  b.wall(u,bottom,0,2.672,spring-bottom,0xb5ac9e)
  b.disc(u,spring,0,r-.282,r-.282,0xb5ac9e,36,0,PI)
  for(const s of pair){
    const z=s*1.281,top=spring+Math.sqrt((r-.294)**2-z*z)
    b.box(u-.031,(top+bottom)*.5,z,.076,top-bottom,.131,ash)
    for(const t of pair)b.box(u-.078,(top+bottom)*.5,z+t*.056,.022,top-bottom,.021,cream)
  }
  b.box(u-.057,bottom+.055,0,.111,.05,2.44,cream)
  for(let i=0;i<32;i++){
    const a=i*PI/16,l=.177,m=.534+.321*(i%3===0?1:.43)
    const p=(t,angle)=>[u-.077,centre+t*.88*Math.sin(angle),t*Math.cos(angle)]
    b.surface([p(l,a-.049),p(m,a-.021),p(m+.051,a),p(l,a+.049)],i%3?ochre:gold)
  }
  b.disc(u-.091,centre,0,.186,.185,0xcdc2ac,20)
  b.ring(u-.096,centre,0,.217,.218,.036,.039,bronze,24)
}

const timber=0x39241c,trim=0x231612,mould=0x4b3326
const stalls=[
  [-1.169,-3.026,-.187,1.201,ref.confessionalTops[0]],
  [-1.356, 3.147, .221,1.402,ref.confessionalTops[1]]
]

export function confessionals(b){
  for(const [u,v,yaw,w,h] of stalls)b.frame(u,v,yaw,()=>{
    const rounded=v<0,lid=h-(rounded?.267:.438)
    const head=lid-.546,slot=w*.274,front=-.406
    b.box(0,.047,0,.853,.094,w+.073,trim)
    b.box(.358,lid/2,0,.107,lid,w,0x201610)
    b.box(-.294,.152,0,.193,.107,w,0x37251c)
    for(const s of pair){
      const z=s*(w-.057)*.5
      b.box(.012,lid/2,z,.78,lid,.068,timber)
      const k=s*(w/2+slot)*.5,sz=w/2-slot
      b.box(front+.056,lid/2,k,.121,lid,sz,timber)
      b.wall(front-.018,.212,k,sz-.076,lid-.433,tex('nomePewBack',0xbcb3ae))
      frame(b,front-.026,.181,k,sz-.035,lid-.36,.029,.033,trim)
      b.box(front-.058,lid/2,z,.103,lid,.076,mould)
      b.box(front-.042,head/2,s*slot,.067,head,.048,mould)
      b.box(front-.074,.167,z,.142,.226,.124,trim)
    }
    for(let i=0;i<18;i++){
      const p=j=>[front,head+slot*Math.sin(j*PI/18),slot*Math.cos(j*PI/18)]
      const a=p(i),c=p(i+1)
      b.surface([a,c,[front,lid,c[2]],[front,lid,a[2]]],timber)
      b.surface([a,c,[front+.115,c[1],c[2]],[front+.115,a[1],a[2]]],trim)
    }
    b.ring(front-.012,head,0,slot+.053,slot+.053,.053,.027,mould,18,0,PI)
    b.box(-.013,lid-.064,0,.896,.103,w+.038,trim)
    b.box(-.017,lid,0,.929,.041,w+.094,mould)
    if(rounded){
      b.disc(front,lid,0,w*.436,h-lid,timber,22,0,PI)
      b.ring(front-.016,lid,0,w*.446,h-lid,.062,.078,trim,24,0,PI)
      for(let i=0;i<24;i++){
        const p=(j,x)=>[x,lid+(h-lid)*Math.sin(j*PI/24),w*.436*Math.cos(j*PI/24)]
        b.surface([p(i,front),p(i,.278),p(i+1,.278),p(i+1,front)],timber)
      }
      b.disc(.278,lid,0,w*.436,h-lid,trim,22,0,PI)
    }else{
      for(const x of [front,.271])b.surface([[x,lid,-w/2],[x,lid,w/2],[x,h,0]],timber)
      for(const s of pair){
        b.surface([[front,lid,w*s/2],[front,h,0],[.271,h,0],[.271,lid,w*s/2]],trim)
        b.beam([front-.038,lid,s*w*.535],[front-.038,h,0],.076,trim,.11,[1,0,0])
      }
    }
  })
}
export function confessionBlocked(x,z){
  return stalls.some(([u,v,a,w])=>{
    const c=Math.cos(a),s=Math.sin(a),du=x-u,dv=z-v
    return Math.abs(c*du+s*dv)<.649&&Math.abs(c*dv-s*du)<w/2+.18
  })
}

export const roundelRadius=ref.diskRadius
export function nomeRoundel(b,cx){
  // Measured from two views of the same floor, each with a different
  // vertical crop. The colour is estimated; neither image is a texture.
  const r=roundelRadius
  for(const [a,t,m]of [[0,.061,0x65554d],[.061,.105,0xac967d],[.105,.16,0x90765d],
    [.16,.188,0xceb88b],[.188,r,0xb48a56]]){
    annulus(b,cx,0,.0046,r-a,r-t,m,72)
  }
  // Only the short pink-and-grey panel in front of St Anne can be read
  // from the reverse view. It uses stone sampled at St Bernard.
  const [lo,hi]=ref.pavementLimits
  const outline=t=>[[cx-.587+t*.79,lo+t],[cx+.692-t*.79,lo+t],
    [cx+.908-t*1.14,hi-t],[cx-.916+t*1.14,hi-t]]
  for(const [l,a,c]of [[0,.118,0x776e63],[.118,.177,0xddd2bd],[.177,.213,0x5b5350],
    [.213,.337,null],[.337,.369,0x675751]]){
    const A=outline(l),C=outline(a)
    for(let i=0;i<4;i++){
      const j=(i+1)%4,axis=i%2
      const m=c??tex(axis?'bernardSenese':'bernardPeach',0xffffff,null,1.32)
      const side=axis?[A[i],C[i],C[j],A[j]]:[A[i],A[j],C[j],C[i]]
      b.surface(side.map(([x,z])=>[x,.003,z]),m)
    }
  }
}

// Voluted brackets at the ends of the two choir galleries. Sixtus
// shows the rolled top and the long return below it. The moulding at
// the centre of the scroll is shallower than its external border.
function choirBracket(b,r,s){
  const z=s*(r-.036),A=10.847
  b.box(-.181,10.203,s*(r+.117),.36,1.857,.318,0x686964)
  b.wall(-.367,9.18,s*(r+.126),.358,2.078,tex('malachiteN',0xc8cce0))
  const rows=[[9.917,.232,.32],[10.004,.177,.312],[10.229,.151,.333],
    [10.453,.097,.329],[10.564,.026,.312],[10.674,-.119,.32],
    [10.815,-.216,.319],[10.948,-.18,.31],[11.073,-.071,.31],[11.126,.072,.31]]
  const plate=([y,l,h],t,d)=>[-d,y,z+s*(t?h:l)]
  for(let i=1;i<rows.length;i++){
    const l=rows[i-1],h=rows[i]
    const front=[plate(l,0,.472),plate(l,1,.472),plate(h,1,.472),plate(h,0,.472)]
    b.surface(front,0x9f9b98)
    for(const t of [0,1])b.surface([plate(l,t,.105),plate(l,t,.472),plate(h,t,.472),plate(h,t,.105)],0x494340)
    b.beam(front[0],front[3],.047,0xdcd9cc,.059,[1,0,0])
  }
  const spiral=t=>{
    const a=t*PI*3.62,u=.201-.177*t
    return [-.502,A+u*Math.sin(a),z+s*u*Math.cos(a)]
  }
  b.disc(-.487,A,z,.191,.191,0x584f4b,30)
  for(let i=0;i<38;i++)b.beam(spiral(i/38),spiral((i+1)/38),.048,0xd4d3cb,.042,[1,0,0])
  b.box(-.267,11.114,z,.541,.058,.68,0x9e835a)
}

// Four upper galleries over the oblique chapels. The bowed white parapets
// are in the organ photograph and both earlier portraits. A turned stem
// leaves real openings; no strip of photographed black windows is repeated.
export function nomeGallery(b,w,spring,rise,chancel=false){
  if(chancel)w=2.982
  const sill=chancel?8.254:spring+rise+1.61,r=w/2
  const edge=(z,y,d=0)=>[-.326+.174*Math.cos(2*PI*z/w)-d,y,z]
  // Follow the bowed face up from the arch. Join successive mouldings
  // with a single reveal instead of closing every course back to the wall.
  const rows=[
    [-1.35,.056,.05,bronze],[-1.294,.086,.044,cream],[-1.208,.65,.019,0xb59b83],
    [-.558,.074,.061,0xb79d80],[-.484,.158,.146,cream],
    [-.326,.051,.159,ash],[-.275,.098,.191,pale],
    [-.177,.149,.226,0xb69f80],[-.028,.137,.259,0xddd6ce],
    [.838,.128,.269,0xe6dfd6],[.966,.053,.274,pale]
  ]
  for(let i=0;i<28;i++){
    const z=(i/28-.5)*w,t=z+w/28
    const point=(v,y,d)=>{
      const [x]=edge(v,sill+y,d),flank=Math.max(0,Math.min(1,(y+1.35)/.792))
      return [-.146+flank*(x+.146)-d*(1-flank),sill+y,v]
    }
    for(let j=0;j<rows.length;j++){
      const [lo,h,d,m]=rows[j]
      const a=point(z,lo,d),c=point(t,lo,d),p=point(z,lo+h,d),q=point(t,lo+h,d)
      const stone=chancel?[0x524f54,0xbbbac2,0x757582,0x4f4e59,0xb5b6bc,
        0x555968,0xc0c8d7,0x6d6a73,0xb8c3d9,0xbac8e1,0x8c96ad][j]:m
      b.surface([a,c,q,p],stone)
      if(j===0||j===9)b.surface([a,c,[0,c[1],t],[0,a[1],z]],cream,null,.86)
      else{
        const prev=rows[j-1][2]
        b.surface([a,c,point(t,lo,prev),point(z,lo,prev)],stone,null,chancel?.52:.86)
      }
      if(j===8||j===10)b.surface([p,q,[0,q[1],t],[0,p[1],z]],cream)
    }
  }
  const back=sill+.043
  b.wall(-.049,back,0,w,chancel?2.912:3.396,0x251f1c)
  b.wall(-.059,back+.274,0,w-.111,chancel?2.598:3.095,chancel?0x15151a:0x171413)
  if(chancel){
    b.wall(-.145,11.127,0,w+.839,1.986,tex('redN',0xc9ccd6,null,.836))
    for(const [y,h,d,m] of [[11.107,.043,.416,0x473f39],[11.15,.211,.443,0x6a7076],
      [11.361,.056,.482,0x4a423b],[11.417,.146,.517,pale],[11.563,.071,.386,ash],
      [11.634,.124,.434,cream],[11.758,.053,.481,bronze],[11.811,.13,.524,pale]]){
      b.box(-d/2,y+h/2,0,d,h,w+.841,m)
    }
  }else b.box(-.218,12.47,0,.42,.114,w+.118,ochre)
  const n=chancel?12:16
  for(let i=0;i<=n;i++){
    const z=(i/n-.5)*w,x=edge(z,sill,chancel?.136:.119)[0]
    if(i%(chancel?3:4)===0){
      b.box(x,sill+.462,z,.254,.77,chancel?.264:.151,chancel?0xb9b5b3:0xc6b8ac)
      const patch=tex('nicheN',0xffffff,(_,k)=>[k===1||k===2?.433:.277,k<2?.607:.986],1.43)
      b.wall(x-.138,sill+.144,z,chancel?.199:.118,.65,patch)
      b.box(x,sill+.133,z,.28,.067,chancel?.298:.184,pale)
      b.box(x,sill+.804,z,.28,.098,chancel?.295:.183,cream)
    }else{
      const levels=[[.105,.071],[.164,.075],[.238,.054],[.343,.048],[.387,.073],
        [.435,.078],[.493,.057],[.603,.033],[.749,.033],[.787,.071],[.842,.071]]
      b.lathe(x,z,levels.map(([y,r])=>[sill+y,r*(chancel?1.19:1)]),chancel?0xb8b8b9:0xd4cfc9,9)
    }
  }
  for(const s of pair){
    if(chancel){
      choirBracket(b,r,s)
      continue
    }
    const z=s*(r-.124)
    b.box(-.14,sill+1.844,z,.274,1.729,.183,0x392c26)
    b.box(-.236,11.771,z,.414,1.201,.164,cream)
    b.wall(-.451,11.736,z,.222,.633,tex('pillarN'))
    b.beam([-.443,12.161,z],[-.251,11.359,z],.09,cream)
  }
}

// The lapis plaques have different inscriptions. Use 005 for the gilt
// moulding visible in the other views and exclude the inscription itself.
function cartouche(b,y){
  const rows=[
    [1,45,57],[8,39,64],[17,33,70],[25,25,79],[32,14,87],
    [38,13,92,43,63],[45,10,93,35,68],[49,5,97,25,78],
    [58,2,101,17,87],[70,8,102,17,87],[78,13,95,28,77],
    [85,15,92,33,71],[93,16,87,45,59],[97,25,78],
    [103,34,70],[111,36,67],[117,42,60]
  ]
  const at=(i,k)=>{
    const [v,lo,hi,l=51,r=51]=rows[i],u=[lo,l,r,hi][k]
    const depth=.061*Math.sin(v*PI/118)
    return [[-.468-depth-(k===0||k===3?.037:0),y+(117-v)*.017,(u-51)*.0175],[u/106,1-v/118]]
  }
  const goldFrame=tex('saluteN',0xfaf2ed,null,1.13)
  for(let i=0;i<rows.length-1;i++){
    for(let k=0;k<3;k++){
      const quad=[at(i,k),at(i,k+1),at(i+1,k+1),at(i+1,k)]
      const corners=quad.map(p=>p[0])
      if(k!==1)b.surface(corners,goldFrame,quad.map(p=>p[1]))
      else if(rows[i].length>3||rows[i+1].length>3)b.surface(corners,0x45698e)
    }
    for(const k of [0,3]){
      const a=at(i,k)[0],c=at(i+1,k)[0]
      b.surface([a,c,[-.207,c[1],c[2]],[-.207,a[1],a[2]]],bronze)
    }
  }
}

export function nomeSideArch(b,w,spring,top){
  const r=w/2,h=spring+r+.384
  const stone=tex('triumphN',0xfbf2eb,([,y,z])=>{
    const delta=(y-spring)*2.555/r
    // Only the two marble spandrels. Later cartouches have their own field.
    return [(249+z*(61.4-.734*delta)*2.555/r)/500,1-Math.max(118,257-52.36*delta)/333]
  },.983)
  for(let i=0;i<36;i++){
    const at=j=>[-.311,spring+r*Math.sin(j*PI/36),r*Math.cos(j*PI/36)]
    const a=at(i),c=at(i+1)
    b.surface([a,c,[c[0],h,c[2]],[a[0],h,a[2]]],stone)
  }
  for(const [dr,t,d]of [[.041,.054,.064],[.108,.038,.083],[.233,.08,.057],[.316,.036,.091]]){
    b.ring(-.315,spring,0,r+dr,r+dr,t,d,stone,36,0,PI)
  }
  b.box(-.159,(h+top)/2,0,.312,top-h,w+.182,0xc4af9c)
  for(const [off,t,d,m]of [[0,.058,.324,bronze],[.058,.121,.385,cream],
    [.179,.187,.336,pale],[.366,.076,.353,ash],[.442,.054,.364,cream]]){
    b.box(-d/2,h+t*.5+off,0,d,t,w+.196,m)
  }
  cartouche(b,h-.205)
}
