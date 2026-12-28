import upper from './canopy.json'
import {lerp,mix,frame,TAU,dist,unit,cross} from '../vitus/mesh.js'
import {lawnHeight} from './parkGround.js'

// DSC 5754 / 5755 / 1974. The ends of the long limbs disappear behind
// other limbs. Only use the overlapping, recognisable parts for their
// bearings. The small forks fill the measured summer canopy envelope.
const bark=[.115,.081,.057],dark=[.048,.034,.028]
const outlines=[
  [-44.586,-279.88,.604,26.51,[9.9,9.2,10.3,9.4,9.84,9.7,8.3,9.9,11.5,11.6,11.1,10.68,10.12,9.29,9.35,9.873,10.4,9.9]],
  [-44.076,-264.342,.455,22.18,[4.6,6.6,5.7,5.4,6.9,7.5,9.4,8.5,6.6,9.6,3.1,2.9,4.3,5.44,6.66,6.63,5.5,5.2]],
  [-46.18,-295.737,.243,19.31,[5.9,4.8,4.53,4.271,4.81,4.16,4.16,4.9,5.7,5.2,5.2,4.48,3.3,3.01,3.03,3.72,5.8,6.4]],
  [-46.317,-298.594,.261,20.35,[6.1,6.8,5.1,4.9,4.1,4.17,3.18,5.81,4.8,6.9,3.8,3.4,5.4,5.198,5.244,5.95,6.6,6.6]],
  [-44.575,-305.711,.224,19.54,[5.32,4.5,4.87,3.24,3.39,3.84,4.32,5.92,4.9,4.93,4.17,4.093,4.57,4.55,5.06,5.14,4.32,5.66]],
  [-31.455,-306.18,.19,13.36,[3.451,3.758,4.411,3.65,4.53,4.208,4.07,3.102,3.319,3.37,3.31,3.427,4.127,4.537,4.421,4.37,3.09,3.43]],
  ...upper.outlines
]
const young=[[-32.315,-271.52],[-60.618,-269.884]]
export const trunks=outlines.map(([x,z,r,h],i)=>[x,z,i===0?r*1.286:r*1.39,h])
trunks.push([-43.21,-265.039,.501,19.684],...young.map(([x,z])=>[x,z,.538,7.68]))
export function trunkTop(x,z,r=0){
  if(x< -66||x> -14||z> -233||z< -326)return -Infinity
  for(const [a,c,d,h]of trunks)if((x-a)**2+(z-c)**2<(r+d)**2)return h
  return -Infinity
}
const xyz=p=>p.slice(0,3)
const add=(p,d,r=1)=>p.map((a,i)=>a+d[i]*r)
const f1=([x,y,z])=>Math.sqrt(x*x+y*y+z*z)

// A parallel transported cross-section keeps seams and tapered fluting
// continuous around elbows. The points include their individual radii.
function limb(b,path,key='bark',color=bark){
  const n=path[0][3]>.346?22:path[0][3]>.14?13:path[0][3]>.053?8:5
  const path3=path.map(xyz)
  const lengths=[0]
  let side=[1,0,0]
  const pairs=path3.map((p,i)=>{
    const a=path3[Math.max(i-1,0)],c=path3[Math.min(i+1,path.length-1)]
    const t=unit(add(c,a,-1))
    if(!i&&Math.abs(t[0])>.83)side=[0,1,0]
    const v=unit(cross(t,side))
    side=unit(cross(v,t))
    if(i)lengths.push(lengths[i-1]+dist(p,path3[i-1]))
    return [v,side]
  })
  b.grid(key,n,path.length-1,(u,v,i,j)=>{
    const a=u*TAU,s=path[j][3]*(1+.033*Math.cos(a*3.+v)+.048*Math.sin(a*6.+v*1.109)+.021*Math.sin(a*9.-v*.28))
    return add(add(path3[j],pairs[j][0],s*Math.cos(a)),pairs[j][1],-s*Math.sin(a))
  },(u,v,p,i,j)=>[u*TAU*path[0][3],lengths[j]],color)
}
function foot(b,x,z,r,young=false){
  const h=lawnHeight(x,z)
  const ring=young?.732:r*2.72
  b.grid('mulch',37,6,(u,v)=>{
    const a=u*TAU,rr=ring*v*(.998+.024*Math.sin(11*a)+.031*Math.sin(a*4+.66))
    const a0=x+Math.cos(a)*rr,c=z+Math.sin(a)*rr
    return [a0,lawnHeight(a0,c)+.012+.057*(1.-v),c]
  },null,[.201,.157,.11])
  if(young)return
  for(let i=0;i<11;i++){
    const a=i*2.399,ray=[Math.cos(a),0,Math.sin(a)]
    const root=(u,y,d,q)=>[x+r*(u*ray[0]+d*ray[2]),h+r*y,z+r*(u*ray[2]-d*ray[0]),r*q]
    const gain=.79+Math.sin(i*15.71+55.4)*.209
    limb(b,[root(.742,1.9*gain,.001,.29),root(.923,.628*gain,.024,.285),root(1.267,.226,.14,.201),
      root(1.611,.059,.04,.11),root(2.472*gain,-.045,-.257,.012)])
  }
}
function trunk(b,origin,path,axes){
  const [x,z,r]=origin
  foot(b,x,z,r)
  const h=lawnHeight(x,z)
  const points=[[x,h-.078,z,r*1.412],[x,h+.147,z,r*1.252],[x,h+.413,z,r*1.096],...path]
  limb(b,points)
  axes.push(y=>{
    const j=Math.max(1,points.findIndex(p=>p[1]>=Math.min(y,points.at(-1)[1])))
    const p=points[j-1],q=points[j]
    return xyz(lerp(p,q,Math.min(1,(y-p[1])/(q[1]-p[1]))))
  })
}
function sapling(b,x,z){
  const y=lawnHeight(x,z)
  foot(b,x,z,.046,true)
  const f=frame([x,z],[x+.942,z-.335])
  const board=[.444,.239,.104],steel=[.18,.168,.13]
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      b.post('joinery',...f.plan(s*.428,a*.397),.047,y-.071,y+1.69,8,board)
      b.line('solid',f(s*.43,y+1.521,a*.391),f(0,y+1.564,0),.016,6,steel)
    }
    b.prism('joinery',f,-.543,.543,y+1.551,y+1.654,s*.427-.026,s*.427+.026,board)
    b.prism('joinery',f,s*.467-.021,s*.467+.021,y+1.49,y+1.577,-.468,.468,board)
  }
  b.post('solid',x,z,.051,y-.026,y+2.031,8,[.794,.726,.552])
  limb(b,[[x,y+1.979,z,.044],[x+.048,y+2.94,z-.067,.036],[x-.017,y+4.532,z-.022,.019],[x+.102,y+6.11,z-.177,.003]])
  for(let i=0;i<22;i++){
    const h=y+2.17+.128*i,a=i*2.3999
    const d=.816-.008*i
    const one=(t,s,r)=>[x+Math.cos(a+t*.297)*t*d,h+s,z+Math.sin(a+t*.297)*t*d,r]
    limb(b,[one(0,0,.018),one(.375,.347,.013),one(.65,.805,.009),one(.89,1.361,.001)])
  }
}

function forklets(b,small,start,axis,L,radius,levels,random){
  const rnd=()=>random()-.5
  const twist=unit(cross(axis,Math.abs(axis[1])>.902?[1,0,0]:[0,1,0]))
  const bend=unit(cross(axis,twist))
  const phi=random()*TAU
  const spur=add(twist.map(a=>a*Math.cos(phi)),bend,Math.sin(phi))
  const arm=(bias,y=0.)=>unit(add(add(axis,spur,bias),[0,1,0],y))
  const a=add(start,axis,L*(.277+random()*.086))
  const b0=add(a,arm(.312*rnd(),.076),L*.29)
  const top=add(b0,arm(.353*rnd(),.163),L*.417)
  if(levels>0||radius>.018)
    limb(b,[[...start,radius],[...a,radius*.912],[...b0,radius*.773],[...top,radius*.631]],'bark',radius>.086?bark:dark)
  else small.rail('solid',[start,a,b0,top],v=>radius*(1-.857*v),3,dark)
  if(levels<=0)return
  forklets(b,small,top,arm(.372*rnd(),.182),L*(.704+.169*random()),radius*.68,levels-1,random)
  forklets(b,small,random()<.4?a:b0,arm(.551+.836*random(),.117),L*(.483+.293*random()),radius*.538,levels-1,random)
  if(random()>.338)forklets(b,small,a,arm(-.689-.593*random(),.041),L*(.313+.393*random()),radius*.445,levels-1,random)
}
export function parkTrees(b,small){
  let seed=263674
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(const p of young)sapling(b,...p)
  for(const [k,T]of outlines.entries()){
    const [x,z,r,h,edge]=T
    const y=lawnHeight(x,z)
    const axes=[]
    const stem=(origin,path)=>trunk(b,origin,path,axes)
    const branch=(path,extra=0)=>{
      limb(b,path)
      const u=xyz(path.at(-1)),v=xyz(path.at(-2))
      const dir=unit(add(u,v,-1))
      const L=extra>0?extra:2.06
      forklets(b,small,u,dir,L,path.at(-1)[3]*.92,4,random)
    }
    // The left fork in DSC 5754 extends towards the low wing. The
    // opposite limb is foreshortened by both February camera stations.
    if(k===0){
      stem(T,[[-44.66,4.54,-279.829,.558],[-44.792,5.705,-280.074,.541],
        [-44.84,6.631,-280.198,.593],[-44.88,7.16,-280.23,.645],
        [-44.91,8.011,-280.26,.483],[-44.91,8.6,-280.33,.41],
        [-45.138,10.05,-280.219,.33],[-45.207,12.142,-279.923,.262],[-44.998,14.9,-279.876,.165]])
      branch([[-44.83,6.95,-280.213,.357],[-45.049,7.29,-279.494,.308],
        [-45.31,7.57,-278.55,.232],[-45.535,7.951,-277.782,.184],
        [-45.47,8.38,-277.33,.137],[-44.97,8.82,-276.71,.113],[-44.543,9.219,-275.901,.092]],1.89)
      branch([[-45.31,7.57,-278.55,.199],[-46.37,8.113,-278.51,.146],[-47.02,8.41,-278.42,.123],
        [-47.51,9.132,-279.63,.084],[-48.45,9.57,-278.82,.071]],1.837)
      branch([[-44.89,6.994,-280.247,.374],[-45.042,7.322,-281.173,.329],
        [-45.29,7.782,-281.953,.278],[-45.175,8.86,-282.796,.234],
        [-44.986,9.668,-283.528,.189],[-45.318,10.693,-284.287,.137],
        [-45.242,11.288,-284.903,.108],[-45.183,12.019,-285.496,.086]],1.522)
      branch([[-45.084,8.906,-282.78,.175],[-45.19,9.66,-283.61,.146],
        [-46.38,10.77,-284.738,.092],[-47.028,11.134,-285.232,.076]],1.637)
      branch([[-44.869,8.02,-280.244,.314],[-44.285,8.66,-280.984,.266],
        [-44.62,10.56,-281.37,.174],[-44.548,11.971,-281.672,.127]],2.194)
      branch([[-44.91,8.128,-280.272,.304],[-45.15,9.19,-279.97,.281],
        [-45.81,10.963,-279.007,.193],[-46.26,12.51,-277.941,.111]],2.017)
    }else if(k===1){
      stem(T,[[-44.04,5.097,-264.048,.394],[-43.911,6.876,-263.89,.332],
        [-43.835,8.22,-263.754,.26],[-44.134,10.376,-263.11,.212],[-44.176,12.917,-262.53,.138]])
      stem([-43.208,-265.028,.402],[[-43.243,4.918,-265.168,.382],[-43.348,6.372,-265.179,.312],
        [-43.676,8.39,-264.557,.277],[-43.397,9.992,-264.521,.219],
        [-43.784,12.889,-264.555,.149],[-44.018,14.477,-264.323,.084]])
      branch([[-43.3,6.314,-265.2,.218],[-43.317,6.726,-265.669,.184],
        [-43.604,7.34,-266.464,.122],[-43.665,8.12,-267.182,.114]],1.856)
      branch([[-43.88,8.056,-263.737,.202],[-42.31,8.73,-263.413,.17],
        [-41.819,9.649,-262.047,.099]],1.429)
    }else{
      const sign=k===2?-1:1,d=k===3?1.33:.397
      const mv=(u,v,w,s)=>[x+u,y+(h-y)*v,z+w,r*s]
      stem(T,[mv(.162,.109,d*.154*sign,.936),mv(.216,.182,d*.605*sign,.866),
        mv(.184,.319,d*sign,.78),mv(.119,.478,d*sign,.721),mv(.21,.572,.683*sign,.47)])
    }
    // Radial extents from 18 transects through the measured crown.
    const count=k===0?31:k===1?21:13
    for(let j=0;j<count;j++){
      const gain=(j+.863*random())/count
      const ix=(j*7+3)%18,a=ix*TAU/18+(random()-.5)*.363
      const dx=Math.cos(a),dz=Math.sin(a)
      const L=edge[ix]*(.984-.587*Math.pow(gain,2.18))
      const tilt=1-Math.abs(1.-gain*1.375)
      const top=mix(y,h,.404+.552*tilt)+2.684*(random()-.5)
      const shaft=axes[j%axes.length](k===0?8.43+5.967*gain:
        k===1?7.132+5.554*gain:mix(y,h,.224+.283*gain))
      const p0=[x+dx*L,y+(top-y)*.975,z+dz*L]
      const v=add(p0,shaft,-1)
      const tangent=[-dz,0,dx]
      const spread=random()-.5
      const foot=(g,t,lift)=>add(add(add(shaft,v,g),tangent,L*t),[0,1,0],lift)
      const p1=foot(.158,spread*.127,.207*Math.sin(j*1.43))
      const p2=foot(.29,spread*.23,.328*Math.sin(j*.773))
      const p3=foot(.475,spread*.21,-.437*Math.sin(j*.72))
      const r1=r*(.158+random()*.116)*(1.06-gain*.654)
      limb(b,[[...shaft,r1],[...p1,r1*.847],[...p2,r1*.603],[...p3,r1*.454]])
      forklets(b,small,p3,unit(add(p0,p3,-1)),dist(p0,p3)*.328,r1*.471,k<2?4:3,random)
      const twist=unit(add(unit(v),tangent,spread>0?1.027:-1.119))
      forklets(b,small,p2,unit(add(twist,[0,1,0],.31)),dist(p0,p3)*.286,r1*.389,k<2?3:2,random)
    }
  }
}
