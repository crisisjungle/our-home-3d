import {mix,TAU} from '../vitus/mesh.js'
import {image,curve,skin,sheet,bead} from './hallParts.js'

// The canopy and basket share an axis. The forward panels of the
// polygonal shell are taken from I18, the flight and newel from I19.
export function pulpit(b){
  const x=18.88,z=-3.631
  const f=(u,y,d=0)=>[x+.636*u-.772*d,y,z+.772*u+.636*d]
  const round=(a,r,h)=>f(Math.sin(a)*r,h,Math.cos(a)*r)
  const lo=2.094,top=3.037
  const gold=(row,tint=1)=>b.lathe('bronze',x,0,z,row,12,tint,Math.PI/12)
  function ring(k,h,r,tint){
    b.rail(k,curve(48,s=>round(s*TAU,r,h)),.028,6,tint)
  }
  // Flat backboard against the diagonal marble pier.
  b.prism('bruno',f,-.483,.483,2.697,4.892,-.832,-.352)
  image(b,'back',f,-.452,.452,2.984,4.781,-.323,1.324)
  for(const s of [-1,1]){
    b.prism('gold',f,s*.43-.033,s*.43+.033,2.817,4.883,-.381,-.311,.913)
    b.prism('gold',f,s*.558-.031,s*.558+.031,2.904,4.781,-.701,-.631,1.017)
  }
  gold([[1.28,.072],[1.379,.144],[1.458,.14],[1.582,.241],[1.71,.241],
    [1.762,.382],[1.961,.643],[2.022,.727],[2.09,.749]],.751)
  b.grid('panels',22,4,(s,t)=>round(mix(-1.88,1.88,s),.254+.498*t,1.647+t*.419),
    skin('curves'),1.294)
  const point=(i,r,y)=>round((i-3)*Math.PI/4,r,y)
  for(let i=0;i<8;i++){
    const panel=(s,h,d=.767)=>{
      const a=point(i,d,h),z=point(i+1,d,h)
      return a.map((p,k)=>mix(p,z[k],s))
    }
    if(i===3||i===2){
      b.grid('panels',8,4,(u,v)=>panel(u,mix(lo,top,v)),(s,t)=>sheet('basket',(s+i-2)/2,1-t),[1.197,0,.328])
    }else if(i!==5){
      b.grid('panels',6,4,(u,v)=>panel(u,mix(lo,top,v)),skin('basket',i%2>0),[.96,0,.227])
    }
    if(i!==5){
      for(const d of [.065,.932]){
        b.rail('gold',curve(12,s=>panel(d+.023*Math.cos(TAU*s),mix(lo+.035,top-.096,s),.779)),.018,6)
      }
      for(const y of [lo+.081,top-.115])b.line('gold',panel(.061,y,.772),panel(.944,y,.772),.021,7)
    }
    const a=point(i,.766,lo),c=point(i,.791,top)
    b.line('bronze',a,c,.041,7)
    bead(b,'gilt',a,.069)
    bead(b,'gilt',c,.063)
  }
  for(const [h,r,k]of[[lo,.741,'bruno'],[lo+.049,.745,'gilt'],[top-.047,.767,'gilt'],[top,.782,'brown']])ring(k,h,r,1.1)
  b.lathe('bruno',x,0,z,[[2.98,.743],[3.032,.792],[3.105,.798],[3.13,.743],[3.153,.732]],12)
  // Sounding board and the carved canopy. Three original crest
  // projections above the short valance are distinct in I18.
  b.lathe('bruno',x,0,z,[[4.568,.023],[4.593,.622],[4.713,.774],[4.807,.984],
    [4.899,.993],[4.929,1.012],[5.047,.94],[5.125,.938],[5.178,.836],[5.211,.094]],14)
  for(const h of [4.769,4.886,5.117])ring('gold',h,.978,.995)
  for(let j=0;j<30;j++){
    const a=j*TAU/30
    b.line('gold',round(a,.93,4.856),round(a,.932,4.743),.019,6)
    bead(b,'gilt',round(a,.935,4.71),.027,.988,1.78)
  }
  // I18 valance and dark underside. The crest and two flanking putti
  // are separate closed figures from the same print (hallFigures.js).
  b.grid('panels',48,6,(u,v)=>round(u*TAU,.025+.838*v,4.541+.218*v*v),
    (u,v)=>sheet('canopyShade',.5+.482*v*Math.cos(u*TAU),.5+.482*v*Math.sin(u*TAU)),1.06)
  const trim=[[4.724,.909],[4.844,1.022],[4.905,1.014],[4.991,1.003],
    [5.076,.985],[5.112,.961],[5.149,.895],[5.202,.813],[5.25,.675],[5.297,.393]]
  b.grid('panels',44,trim.length-1,(u,v,i,j)=>{
    const a=(u-.5)*TAU
    const [y,r]=trim[j]
    return round(a,r,y+.064*Math.cos(a*6))
  },(u,v,p,i,j)=>sheet('canopyFace',.5-.48*Math.sin(u*TAU),1.-(trim[j][0]-4.724)/.573),1.048)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    b.rail('gold',curve(17,s=>round(a+(s-.5)*1.052,.978,4.825+.219*Math.sin(Math.PI*s)**2)),.026,7,.895)
    b.rail('gold',curve(15,s=>round(a+.117*Math.sin(Math.PI*s),.983-.371*s,4.86+.396*s)),.021,6,.779)
  }
  for(const k of [-1,1]){
    const edge=k*.554
    b.line('brown',f(edge,2.883,-.316),f(edge,4.788,-.316),.06,7,.817)
    b.rail('gold',curve(17,s=>f(edge+k*.091*Math.sin(s*Math.PI),2.984+s*1.741,-.282)),.038,7,.871)
  }
  // Narrow ascending stair with a continuous gilt frieze. Its rise
  // stops at the floor of the basket, not the top of the parapet.
  const step=(s,h,d=0)=>[mix(19.13,21.447,s),h,mix(-3.353,-3.098,s)+d]
  for(let j=0;j<10;j++){
    const a=j/10,c=a+.101,top=lo*(1-a)
    b.prism('wood',step,a,c,top-.216,top,-.413,.246,.891)
  }
  const side=(u,v,d=0)=>step(u,mix(1.978,.127,u)+v*.786,.272+d)
  b.grid('panels',14,5,(s,t)=>side(s,t),skin('stair'),[1.212,0,.267])
  for(const t of [0,.087,.903,1]){
    b.rail(t===0||t===1?'bruno':'gilt',curve(15,u=>side(u,t,.02)),t===1?.055:.022,8)
  }
  for(let j=0;j<=3;j++){
    const s=j/3
    b.line('gold',side(s,.046,.017),side(s,.955,.017),.024,6)
  }
  b.prism('bruno',step,.94,1.007,0,1.161,.117,.338)
  image(b,'newel',step,.938,1.018,.133,1.017,.362,1.174)
  b.prism('gilt',step,.923,1.025,1.122,1.162,.092,.344)
}
