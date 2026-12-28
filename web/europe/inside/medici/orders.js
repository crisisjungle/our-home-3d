// Pavesi fig. 1 and the 2007 / 2013 views show three *empty* openings.
// The centre is green, the flanks darker with a separate gilt impost.
// Coloured outer strips are present here but absent from the Oxford sheet.
import height from './humilitas.bin'
import {line} from '../stone.js'
import {p,P,both,ivory,warm,maroon,siena,slate,pink,brass,dark,mix} from './stone.js'

function niche(a,x,main){
  const {k,grid,rod,slab,tablet}=a
  const R=main?.222:.119,b=main?p.niche:p.spurY,s=b-R
  const low=p.start-.049,d=p.back+(main?.07:.054),z=main?.095:.097
  const arch=(u,r)=>[x+r*Math.sin((u-.5)*Math.PI),s+r*Math.cos((u-.5)*Math.PI)]
  const panel=main?'green':x<0?'sideL':'sideR'
  grid(panel,19,4,(u,v)=>{
    const ang=(u-.5)*Math.PI,h=main?1:.914,a=Math.sin(ang)
    return [x+R*a,mix(low,s,v),d-z*Math.cos(ang),.5+.5*a,v,h*(.536+.571*Math.cos(ang))]
  })
  // Short lip near the pole avoids collapsed faces, hidden behind
  // the arched reveal. The apex shade belongs to the hollow itself.
  const vault=(u,v)=>{
    const ang=(u-.5)*Math.PI,t=.999*v*Math.PI/2,r=R*Math.cos(t)
    return [x+Math.sin(ang)*r,s+R*Math.sin(t),d-z*Math.cos(ang)*Math.cos(t),.5+.5*Math.sin(ang)*Math.cos(t),Math.sin(t),.77-.235*v]
  }
  if(main)grid('dome',19,8,vault)
  else k.grid('baseCourse',19,8,(u,v)=>{
    const [a,b,c,U,V,g]=vault(u,v)
    return [...P(a,b,c),U,V,g]
  },slate)
  const impost=main?pink:brass
  rod(line(23,u=>{
    const a=(u-.5)*Math.PI
    return [x+R*Math.sin(a),s,d-.006-z*Math.cos(a)+.013]
  }),main?.023:.013,impost,main?'stone':'gold')
  for(const side of both){
    const X=x+side*(R+.021)
    slab(X-.026,X+.026,low,b+.07,.015,d+.002,warm)
    slab(X-.03,X+.03,s-.012,s+.018,.015,d+.015,impost)
  }
  k.grid('stone',24,1,(u,v)=>{
    const [i,j]=arch(u,R)
    return [...P(i,mix(j,b+.074,v),d),u,v,.84]
  },main?slate:dark)
  for(const [off,depth,r,c]of [[.003,.006,.009,dark],[.016,.015,.009,ivory],[.031,.001,.006,slate]]){
    const q=line(24,u=>[...arch(u,R+off),d+depth])
    q.unshift([q[0][0],low,d+depth])
    q.push([q.at(-1)[0],low,d+depth])
    rod(q,r,c)
  }
  if(main){
    slab(-.284,.284,b+.064,b+.147,.014,d+.03,slate)
    tablet('key',-.065,.065,b+.071,b+.237,.14,d+.139,warm)
    for(const s of both)rod([[s*.036,b+.075,d+.141],[s*.069,b+.244,d+.141]],.011,ivory)
  }else{
    const top=p.neck-.023
    tablet(x<0?'ePanel':'wPanel',x-.141,x+.141,b+.138,top-.073,.009,d+.021)
    for(const [y,Y,c]of [[b+.06,b+.098,dark],[b+.098,b+.134,ivory],[top-.074,top-.028,pink],[top-.028,top+.014,slate]])
      slab(x-.16,x+.16,y,Y,.006,d+.032,c)
  }
}
function lower(a){
  const {block,slab,tablet,course,shaft,face}=a
  const start=p.frieze+.087,D=p.frame,b=p.start-.048,n=p.neck+.107
  const W=p.trim,B=p.back
  block(W,start,p.top-.124,.002,B-.062,warm)
  course(W,start,b-start-.02,B+.065,warm)
  for(const [x,X,key,g]of [[-W,-1.095,'lowL',1.28],[-.886,-.498,'lowE',1.31],
    [-.28,.28,'lowMid',1.224],[.49,.88,'lowR',1.222],[1.09,W,'low',1.281]])
    face(key,x,X,start,b-.021,B+.067,g)
  course(W+.026,b-.031,.032,B+.096,dark)
  for(const x of [-p.spur,0,p.spur])niche(a,x,x===0)
  for(const s of both){
    const x=(W-.127)*s
    slab(x-.124,x+.124,b,n,.007,B+.018,ivory)
    tablet(s<0?'brecciaE':'brecciaW',x-.087,x+.087,b+.044,n-.096,B+.021,B+.048,slate,1.094)
    for(const [u,w,y,Y,z,t]of [[x,.129,b,b+.038,B+.063,pink],[x,.134,n-.097,n-.067,B+.04,warm],
      [x,.145,n-.067,n-.023,B+.054,siena],[x,.139,n-.022,n+.016,B+.08,pink]]){
      slab(u-w,u+w,y,Y,B-.022,z,t)
    }
  }
  for(const [y,h,w,d,c,s]of [[n-.115,.074,W-.22,.201,slate,'high'],[n-.043,.042,W-.143,.215,dark],
    [n-.006,.045,W+.04,.244,warm],[n+.036,.092,W+.044,.248,siena,'tier'],
    [n+.128,.101,W+.077,.262,slate,'course'],[n+.229,.074,W+.096,.29,pink],
    [n+.296,.033,W+.129,.31,maroon],[n+.329,p.top-n-.462,W,.239,warm],
    [p.top-.139,.034,W+.024,.281,pink],[p.top-.106,.025,W+.024,.288,siena]])course(w,y,h,d,c,s)
  for(const [x,id]of [[-p.big,'yellow'],[-p.small,'red'],[p.small,'rouge'],[p.big,'ochre']]){
    const bar=(r,y,Y,d,c,m,b=.015)=>slab(x-r,x+r,y,Y,b,d,c,m)
    bar(.106,b,n,.011+B+.202,pink)
    bar(.078,b,n,B+.213,warm)
    bar(.128,start,start+.036,D+.095,slate)
    bar(.11,start+.034,b-.045,D+.076,warm)
    bar(.113,b-.045,b-.014,D+.085,pink)
    bar(.134,b-.014,p.start-.04,D+.101,dark,'iron')
    const stone={yellow:'leftBase',red:'redBase',rouge:'pink',ochre:'golden'}[id]
    face(stone,x-.108,x+.108,start+.036,b-.045,D+.078,1.335)
    shaft(id,x,p.front,p.start,p.neck,.059)
    for(const [h,H,w,d,t]of [[-.011,.021,.109,.071,dark],[.021,.048,.098,.048,siena],
      [.048,.103,.106,.067,pink],[.103,.176,.091,.067,slate],[.175,.198,.125,.092,siena],
      [.198,.227,.147,.109,pink],[.227,.301,.156,.128,maroon],[.299,.326,.174,.143,pink],
      [.326,p.cap-n,.194,.165,siena]])
      bar(w,n+h,n+H,D+d,t)
    const tx={yellow:'starLip',red:'stemLip',rouge:'lipL',ochre:'lipR'}[id]
    face(tx,x-.192,x+.192,n+.327,p.cap,D+.167,1.246)
    face('cornice',x-.154,x+.154,n+.228,n+.297,D+.131,1.066)
    face('lintel',x-.09,x+.09,n+.104,n+.174,D+.069,.767)
    bar(.113,p.cap,p.cap+.029,D+.042,warm)
    bar(.091,p.cap+.029,p.top-.041,D+.034,warm)
    bar(.111,p.top-.041,p.top-.008,D+.05,pink)
    bar(.131,p.top-.008,p.top,D+.065,maroon)
    face(x<0?'crownL':'crownR',x-.089,x+.089,p.cap+.033,p.top-.043,D+.037,1.318)
  }
  tablet('jasper',-p.pin+.089,p.pin-.089,p.top-.112,p.top-.016,.18,.296,warm,1.07)
  course(.297,4.276,.031,.432,maroon,'crestFoot')
}
function shoulder(a,s){
  const {k,rod}=a
  const y0=p.top-.094,r=p.pin+.063
  const outline=u=>[s*(r+.444*u),y0+.92*(1-Math.sqrt(1-(1-u)**2))+.019]
  k.grid('stone',16,1,(u,v)=>{
    const [x,y]=outline(u)
    return [...P(x,mix(y0,y,v),.184),u,v,.834]
  },0xc89c77)
  k.grid('stone',16,1,(u,v)=>[...P(...outline(u),.012+.17*v),u,v,.939],pink)
  rod(line(16,u=>[...outline(u),.191]),.022,maroon)
}
function roof(a){
  const {k,slab,rod,course,face}=a
  course(.514,5.482,.038,.37,siena,'beam')
  course(.497,5.52,.047,.37,slate,'crestFrieze')
  course(.514,5.567,.101,.37,maroon,'beam')
  course(.519,5.668,.026,.37,pink)
  for(const s of both){
    const x=.396*s
    const bar=(r,y,Y,D,c)=>slab(x-r,x+r,y,Y,.005,D,c)
    bar(.121,5.52,5.551,.456,siena)
    bar(.136,5.551,5.581,.482,pink)
    bar(.096,5.581,p.roof-.307,.322,pink)
    bar(.061,5.581,p.roof-.305,.331,slate)
    bar(.105,5.879,5.915,.352,siena)
    bar(.133,5.915,5.941,.364,maroon)
    bar(.142,5.941,5.966,.375,pink)
    face(s<0?'pedimentL':'pedimentR',x-.139,x+.139,5.915,5.966,.378,1.32)
    face('porphyry',x-.061,x+.061,5.581,5.876,.335,.784)
    // Open between the crown and the pitched lintel. Through the gap
    // the first painted row remains visible as in the photos.
    const h=u=>p.roof-.162*u
    const point=(u,y,d)=>P(s*p.pediment*u,h(u)+y,d)
    for(const [y,Y,d,t]of [[-.181,-.117,.365,siena],[-.117,-.074,.41,maroon],[-.074,-.038,.438,warm],[-.038,0,.457,pink]]){
      for(const q of [.003,d])k.quad('stone',point(0,y,q),point(1,y,q),point(1,Y,q),point(0,Y,q),t)
      for(const q of [y,Y])k.quad('stone',point(0,q,.003),point(0,q,d),point(1,q,d),point(1,q,.003),t)
      k.quad('stone',point(1,y,.003),point(1,Y,.003),point(1,Y,d),point(1,y,d),t)
      rod([[0,h(0)+Y,d],[s*p.pediment,h(1)+Y,d]],.008,ivory)
    }
  }
}
function crest(a){
  const {slab,grid,tablet,course,shaft,face}=a
  const D=.24,y=4.466,Y=5.453,w=.256
  for(const s of both){
    const x=s*.396
    shoulder(a,s)
    slab(x-.114,x+.114,y,Y,.006,.264,siena)
    slab(x-.091,x+.091,y,Y,.011,.293,maroon)
    slab(x-.105,x+.105,4.466,4.493,.016,.425,maroon)
    slab(x-.116,x+.116,4.493,4.518,.016,.433,pink)
    slab(x-.122,x+.122,4.518,4.534,.016,.441,maroon)
    face(s<0?'crownLipL':'crownLipR',x-.115,x+.115,4.467,4.534,.443)
    shaft(s<0?'stemL':'stemR',x,.373,4.576,5.399,.058,true)
    slab(x-.093,x+.093,5.478,5.493,.026,.443,maroon)
    tablet(s<0?'capitalL':'capitalR',x-.094,x+.094,5.414,5.52,.437,.478,maroon,1.44)
  }
  slab(-.286,.286,y-.016,Y,.003,D-.005,siena)
  grid('borromeo',64,83,(u,v)=>{
    const high=height[Math.round((1-v)*83)*65+Math.round(u*64)]
    return [w*(2*u-1),mix(y,Y,v),D+.00006*high,u,v,1.215]
  })
  for(const s of both){
    const x=s*(w+.016)
    slab(x-.016,x+.016,y,Y,.183,.272,maroon)
    face('porphyry',x-.015,x+.015,y,Y,.275,1.077)
  }
  course(.336,Y-.009,.025,.268,maroon,'redStone')
  course(.334,Y+.016,.044,.267,siena)
  roof(a)
}
export function orders(a){
  lower(a)
  crest(a)
  const x=-p.slab
  a.tablet('plate',x-p.border,x+p.border,p.slabL,p.slabH,.003,.042,ivory,1.11)
}
