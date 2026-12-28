// 268/26. Five ground-floor bays narrow to three. The oriel has a
// separate splayed pair of lights on each floor and a tapered soffit.
import {frame,mix} from '../vitus/mesh.js'
import {E,east as f,M,P,uv,shift,windowPane,casing,plaque,returnTo,band,panel,patch,
  block,rgb,line,tint,shell,crown,recess,quoin,taper,iron,white,oak,metal,sand,sand2,shadow,
  base,stone,dark,seam} from './stone.js'
const granite=rgb(0xbab1a6),cement=rgb(0xc9c0b3),jamb=rgb(0xb2a79a),carve=rgb(0xb3a799)
const pane=rgb(0xd6d1c8),lead=rgb(0x544d48),charcoal=rgb(0x302c2a)
const centre=7.046
function shops(b){
  const windows=[[1.454,.941,10.306,15.17],[4.219,.998,10.227,15.17],
    [centre,.769,10.131,14.25],[9.914,1.036,9.962,15.17],[12.705,.973,9.81,15.17]]
  shell(b,f,0,E.w,9.267,15.421,windows,cement)
  for(const [i,[x,w,y,h]]of windows.entries()){
    const door=i===2
    if(door){
      recess(b,f,x,w,y,h,.011,-.151,jamb)
      patch(b,f,'oak26',x-w,x+w,y,h,-.149,1.077)
      block(b,f,x,2*w+.153,y-.195,y,-.199,.16,granite)
      for(const j of [-1,1]){
        const u=x+j*w
        b.face(M,f(u,y),f(u,h-.446),f(u+.156*j,h-.367),f(u+.156*j,y),jamb)
        line(b,f,u,h-.449,x,h,.052,.071,jamb,4)
        line(b,f,u,h+.762,x,h+.095,.064,.061,jamb,4)
        const a=x+j*1.249
        plaque(b,f,j===-1?'billL':'billR',a,12.107,.754,1.248,.111)
        plaque(b,f,j===-1?'house26':'orient26',a,13.795,.288,.263,.091)
      }
      continue
    }
    const back=[-.126,-.37,0,-.295,-.127][i]
    recess(b,f,x,w,y,h,.007,back,tint(granite,.57))
    patch(b,f,'shop'+(i<2?i+1:i),x-w,x+w,y,h,back,.935)
    for(const sign of [-1,1])block(b,f,x+sign*w,.069,y,h,back,.031,charcoal)
    for(const v of [y+.07,y+.916*(h-y),y+.569*(h-y)])block(b,f,x,2*w,v-.031,v+.027,back+.005,back+.057,charcoal)
    block(b,f,x,2*w+.028,y-.086,y,back,.044,granite)
  }
  for(const u of [2.833,11.343]){
    block(b,f,u,.752,14.688,15.137,-.012,.066,granite)
    block(b,f,u,.684,14.743,15.163,-.012,.104,cement)
    const [x,y,z]=f(u,13.308,.3)
    b.lathe(M,x,y,z,[[0,.034],[.11,.115],[.309,.106],[.397,.015]],6,pane)
    line(b,f,u,y-.16,u,y+.029,.301,.027,iron)
    b.line(M,f(u,y-.16),[x,y-.16,z],.023,5,iron)
  }
  band(b,f,0,E.w,[[15.354,.007],[15.399,.189],[15.547,.217],[15.629,.078],[15.645,.004]],granite)
}
function rect(b,g,x,w,y,h,key,n,mid){
  recess(b,g,x,w,y,h,.067,-.174,tint(granite,.619))
  patch(b,g,key,x-w,x+w,y,h,-.174,.844)
  for(let k=0;k<=n;k++){
    const u=mix(x-w+.035,x+w-.035,k/n)
    block(b,g,u,.067,y,h,-.172,-.104,pane)
  }
  block(b,g,x,w*2,h-.561,h-.476,-.169,-.111,pane)
  const width=w+(mid?.368:.543)
  for(const side of [-1,1]){
    taper(b,g,x+side*(w+.115),[[h-.504,.09,.075],[h-.418,.102,.136],
      [h+.008,.167,.221]],.016,granite)
  }
  band(b,g,x-width,x+width,[[y-.113,.007],[y-.084,.229],[y+.012,.19],[y+.026,-.179]],jamb)
  if(h>20){
    for(const t of [y+.121,y+.167])line(b,g,x-w,t,x+w,t,.053,.013,pane,4)
    for(const s of [-1,1])line(b,g,x+s*w,y,x+s*w,y+.177,.057,.019,pane,4)
  }
}
function outside(b,a,e,x){
  for(const [i,[y,h,low,high]]of [[15.418,19.483,16.334,18.445],[19.483,23.599,20.272,22.31]].entries()){
    const w=1.141
    shell(b,f,a,e,y,h,[[x,w,low,high]],cement)
    rect(b,f,x,w,low,high,i?'bay':'bayLow',3,false)
    for(const s of [-1,1])block(b,f,x+s*1.444,.304,low,high,.004,.091,granite)
  }
  band(b,f,x-1.668,x+1.668,[[18.519,.052],[18.579,.131],[18.624,.212],
    [18.746,.227],[18.783,.193],[20.127,.157],[20.185,.043]],jamb)
  patch(b,f,'pebble26',x-1.127,x+1.127,18.879,20.019,.199,1.06)
}
const a=4.779,e=9.417
const outline=[[a,.551],[5.873,1.872],[8.236,1.872],[e,.53]]
const toFrame=([u,d],[v,k])=>frame(E.plan(u,d),E.plan(v,k))
function bay(b){
  for(let j=0;j<3;j++){
    const g=toFrame(outline[j],outline[j+1]),x=g.w/2
    for(const [i,[y,h,low,high]]of [[15.417,19.347,16.589,18.873],[19.347,23.383,20.541,22.804]].entries()){
      const w=j===1?.879:.421
      shell(b,g,0,g.w,y,h,[[x,w,low,high]],granite)
      rect(b,g,x,w,low,high,j===1?i?'oriel':'orielLow':i?'bay':'bayLow',j===1?3:1,true)
    }
    band(b,g,0,g.w,[[19.04,.044],[19.103,.167],[19.198,.132],[20.405,.102],[20.437,.214]],jamb)
    patch(b,g,'pebble26',.176,g.w-.176,19.257,20.308,.142)
    band(b,g,0,g.w,[[15.387,.008],[15.419,.18],[15.531,.173],[16.419,.053],[16.517,.144]],jamb)
    const join=E(centre,14.285,.635)
    b.face(M,g(0,15.421,.114),g(g.w,15.421,.114),join,null,tint(jamb,.68+.062*j))
    b.face(M,g(0,15.417),g(g.w,15.417),E(outline[j+1][0],15.418,.442),E(outline[j][0],15.418,.442),jamb)
    band(b,g,-.071,g.w+.071,[[22.831,.022],[23.206,.033],[23.26,.118],[23.346,.157],
      [23.368,.198],[23.604,.289],[23.686,.312],[23.785,.417],[23.866,.429],[23.869,-.073]],cement)
  }
  b.face(M,E(a,23.829,.329),E(e,23.829,.329),E(8.32,23.839,2.164),E(5.84,23.839,2.164),lead)
}
export function cubist(b){
  shops(b)
  outside(b,0,a,2.478)
  outside(b,e,E.w,11.562)
  bay(b)
  band(b,f,0,E.w,[[23.067,.001],[23.107,.11],[23.214,.161],[23.244,.234],
    [23.479,.334],[23.514,.358],[23.689,.449],[23.755,.48],[23.822,-.05]],granite)
  // Street face of the mansard, recessed paired windows under the
  // segmented heads. Projecting cubist facets frame each pair.
  const top=(x,y,d=0)=>E(x,y,d+.462-.114*(y-23.692))
  const openings=[2.456,7.03,11.512].flatMap(x=>[x-.499,x+.499].map(u=>[u,.385,23.771,25.679]))
  // Between the lunette heads the measured mansard shows horizontal
  // rows of round-ended clay tiles. Reuse the same Prague tile scale.
  shell(b,top,0,E.w,23.697,26.654,openings,rgb(0xa45136))
  for(const [l,r]of [[0,1.067],[3.844,5.636],[8.434,10.112],[12.894,E.w]])
    b.grid('clay',2,1,(u,v)=>top(mix(l,r,u),mix(26.654,23.761,v),.016),
      (u,v)=>[mix(l,r,u)/5.325,v*1.195],.802)
  for(const x of [2.456,7.03,11.512]){
    const g=shift(top,.135)
    const a=[x-.499,x+.499].map(u=>[u,.385,23.771,25.679])
    shell(b,g,x-1.372,x+1.372,23.743,25.722,a,granite)
    for(const h of a)windowPane(b,g,...h,'attic26',{post:0,depth:.116,edge:.075,trim:carve})
    for(const side of [-1,1])line(b,g,x,25.697,x+side*.772,26.545,.042,.04,jamb,4)
    const arc=(u,v)=>[x-1.431*Math.cos(u*Math.PI),25.69+v*1.631*Math.sin(u*Math.PI)]
    b.grid(M,20,1,(u,v)=>g(...arc(u,v),.022),null,granite)
    b.grid(M,20,1,(u,v)=>g(...arc(u,1),mix(.022,-.61,v)),null,jamb)
    b.grid(P,16,1,(u,v)=>g(x-.984*Math.cos(u*Math.PI),25.691+.985*Math.sin(u*Math.PI)*v,.033),
      (u,v)=>uv('arch26',.5-.5*Math.cos(u*Math.PI),1-v*Math.sin(u*Math.PI)))
  }
  returnTo(b,f,0,E.plan(.202,.774),9.317,26.52,granite)
  returnTo(b,f,E.w,E.plan(14.331,.234),9.317,26.679,granite)
  line(b,f,.044,10.15,.044,23.61,.109,.072,lead,8)
}
