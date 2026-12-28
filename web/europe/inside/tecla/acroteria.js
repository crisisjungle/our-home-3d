// From the frontal elevations in Nuovi Annali pp. 196 and 199. Distinct
// silhouettes and arm positions are visible. Hair, robe folds, hands and
// backs are simplified. Names denote position, not a proposed identity.
import {both,tau,pi,soft,ivory,mix} from './stonework.js'

const rows={
  robe:[[.035,.158,.112],[.086,.163,.108],[.142,.15,.105],[.278,.14,.102],
    [.399,.134,.104],[.466,.133,.111],[.522,.122,.103],[.595,.129,.096],
    [.637,.123,.107],[.705,.142,.106],[.764,.15,.09],[.807,.125,.074],[.836,.053,.063]],
  short:[[.411,.158,.11],[.451,.152,.107],[.493,.137,.105],[.538,.115,.1],
    [.577,.128,.112],[.624,.123,.114],[.69,.135,.108],[.766,.162,.1],
    [.801,.148,.076],[.826,.061,.069]]
}
const poses={
  outerL:[-.018, -.014, .008,[-.087,.595,-.066,.509],[.146,.672,.064,.767]],
  outerR:[.012, .027,-.009,[-.166,.632,-.077,.759],[.123,.621,.124,.484]],
  hoodL:[-.022,-.029,-.016,[-.123,.692,-.205,.747],[.142,.603,.112,.465]],
  hoodR:[ .044, .028,-.024,[-.135,.665,.047,.654],[.166,.698,.094,.757]],
  innerL:[.011,.025,-.011,[-.117,.682,.008,.759],[.126,.674,.039,.747]],
  innerR:[-.031,-.045,.014,[-.153,.66,.009,.619],[.142,.582,.076,.691]],
  sideL:[.018,.034,.017,[-.149,.616,-.113,.741],[.131,.645,.022,.759]],
  sideR:[-.021,-.031,-.011,[-.126,.653,.052,.574],[.123,.591,.023,.648]]
}
export function figure(a,id,x,y,d,h,coat=ivory){
  const {point,k,rib,oval}=a
  const [lean,tilt,twist,L,R]=poses[id]
  const short=id.startsWith('outer')
  const curve=short?rows.short:rows.robe
  const loc=(u,v,z)=>[x+(u+lean*v)*h,y+h*v,d+z*h]
  const blob=(u,v,z,r,s,t,col=coat,n=8)=>oval(...loc(u,v,z),h*r,h*s,h*t,col,'dusk',n,5)
  const line=(q,w,c=coat,n=6)=>rib(q.map(p=>loc(...p)),w.map(v=>h*v),c,'dusk',n)
  for(const s of both){
    const foot=s<0?.086:.07
    const knee=s*.058+twist
    if(short){
      line([[s*.074,.45,.004],[knee,.291,s*.018],[knee,.226,.023],
        [s*foot,.153,.012],[s*foot,.073,.013],[s*foot,.029,.037]],
      [.065,.049,.046,.05,.032,.036],coat,7)
      line([[s*.074,.376,.032],[s*.074,.412,.027]],[.068,.072],soft,8)
    }
    blob(s*foot,.027,.068,.047,.034,.091)
  }
  k.grid('dusk',22,curve.length-1,(u,v)=>{
    const [t,r,s]=curve[Math.round(v*(curve.length-1))]
    const angle=tau*u
    const folds=1+(.046+.074*(1-t))*Math.cos(angle*7+t*(twist>0?4:-4))+.031*Math.sin(angle*11+v)
    return [...point(...loc(r*folds*Math.sin(angle)+twist*Math.sin(t*pi),t,s*Math.cos(angle)*folds)),u,v,.95+(folds-1)*.79]
  },coat)
  if(!short){
    for(let j=0;j<3;j++){
      const a=j*.059,sign=twist>0?-1:1
      line([[sign*.134,.671-a,.013],[sign*.07,.594-a,.091],
        [-sign*.016,.547-a,.109],[-sign*.101,.525-a,.069],[-sign*.132,.523-a,.021]],
      [.007,.013,.021,.014,.006])
    }
  }
  for(const s of both){
    const [u,v,U,V]=s<0?L:R
    line([[s*.118,.765,.009],[mix(s*.118,u,.44),mix(.768,v,.48),.059],
      [u,v,.089],[mix(u,U,.57),mix(v,V,.59),.122],[U,V,.146]],
      [.063,.06,.051,.042,.026])
    blob(U,V,.149,.029,.046,.024)
  }
  blob(0,.833,.001,.047,.059,.046)
  blob(tilt,.912,-.009,.075,.087,.072,soft)
  blob(tilt,.902,.026,.064,.077,.061)
  blob(tilt*1.54,.903,.081,.016,.024,.016)
  if(id==='hoodL'||id==='sideL')
    line([[-.104,.733,.016],[-.09,.909,.015],[-.04,.965,.015],[.028,.949,.013],[.072,.846,-.021]],[.041,.024,.026,.03,.039])
  else for(let i=0;i<4;i++)blob(tilt+.049*Math.cos(i*pi/2),.96,.046*Math.sin(i*pi/2),.027,.032,.032,soft,6)
}

export function teclaAttic(a){
  const {block,courses,face,surround}=a
  for(const s of both)for(const [kind,u,y,foot,height] of [
    ['outer',2.721,7.007,7.886,1.323],
    ['hood',1.688,7.007,7.886,1.26],
    ['inner',1.101,7.023,8.219,1.349]
  ]){
    const x=s*u,r=.151
    courses(x,r,.343,[[y,y+.076,1.025,ivory,.059],[y+.076,foot-.139,.955,soft],
      [foot-.139,foot-.091,.989,soft,.022],[foot-.091,foot-.013,1.023,ivory,.062],[foot-.013,foot,1.011,soft,.042]])
    block(x-r,x+r,foot-.026,foot+.003,.389,1.002,ivory)
    face('breccia',x-.116,x+.116,y+.149,foot-.173,.957,[-.554,-.17,1.762,2.102],.78)
    surround(x,y+.143,.965,.246,foot-y-.311,.013)
    figure(a,kind+(s<0?'L':'R'),x,foot,.752,height)
  }
}
