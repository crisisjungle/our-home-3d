// East elevation. Image coordinates in the rectified IPR elevation are
// 4 cm per pixel from y=90 m. Here the rear cover belongs to municipal
// object 71185, so stop behind its upper surface without cutting the lid.
import {mix} from './mesh.js'
export function eastElevation(b,f) {
  const at=(x,y,d=0)=>f(f.w*x/466,90-.04*y,d)
  const uv=(x,y)=>[x/466,(y-120)/323]
  function rect(x,y,a,c,d,shade=1){
    b.face('provEast',at(x,y,d),at(a,y,d),at(a,c,d),at(x,c,d),shade,
      [uv(x,y),uv(a,y),uv(a,c),uv(x,c)])
  }
  const openings=[
    [60,192,99,259,-.061],[221,130,250,151,-.124],[227,239,252,270,-.183],
    [223,339,252,365,-.153],[385,132,407,153,-.124],[385,224,409,259,-.173],
    [386,327,411,363,-.146],
  ]
  const ys=[...new Set([120,443,...openings.flatMap(r=>[r[1],r[3]])])].sort((a,c)=>a-c)
  for(let k=1;k<ys.length;k++){
    const y=ys[k-1],c=ys[k]
    let last=0
    for(const [x,top,a,bot]of openings){
      if(top>y||bot<c)continue
      rect(last,y,x,c,0)
      last=a
    }
    rect(last,y,466,c,0)
  }
  for(const [x,y,a,c,d]of openings){
    rect(x,y,a,c,d)
    const v=[[x,y],[a,y],[a,c],[x,c]]
    for(let k=0;k<4;k++){
      const p=v[k],q=v[(k+1)%4]
      b.face('provEast',at(...p,d),at(...q,d),at(...q,.025),at(...p,.025),.82,
        [uv(...p),uv(...q),uv(...q),uv(...p)])
    }
    if(x===60){
      for(const i of [x-2,a])b.prism('foundation',f,i*.04,i*.04+.097,79.61,82.38,.006,.084,.73)
      for(const j of [79.58,82.27])b.prism('foundation',f,2.266,4.117,j,j+.103,.006,.148,.75)
    }else{
      b.prism('sash',f,x*.04,a*.04,90-.04*c-.044,90-.04*c+.02,.002,.058,.81)
    }
  }
  // The dark line between the haunch and the wall is a downpipe in Y31.
  b.line('metal',f(.287,72.397,.083),f(.287,85.326,.083),.065,7)
  b.line('metal',f(.287,85.326,.083),f(.287,85.65,.756),.067,7)
  for(const y of [73.91,76.37,78.98,81.43,83.84])b.line('metal',f(.287,y,.01),f(.287,y,.131),.08,7)
  // Projecting bay and its three-slope cover. IPR points at x=12.5 and
  // x=13.25 show a fall of 0.85 m over 1.12 m on the centre plane.
  const footprint=[[11.51,-.088],[11.51,.94],[11.927,1.255],[14.39,1.255],[14.938,.91],[14.938,-.088]]
  for(let i=1;i<footprint.length;i++){
    const [a,d]=footprint[i-1],[c,g]=footprint[i],shade=[1,.93,1,.97,.89,.77][i]
    b.grid('provEast',1,1,(u,v)=>f(mix(a,c,u),mix(74.83,81.63,v),mix(d,g,u)),
      (u,v)=>[.604+.159*u,.433-.179*v],shade)
  }
  const eave=[[11.38,-.06],[11.38,1.038],[11.822,1.407],[14.521,1.407],[15.054,1.016],[15.054,-.06]]
  const px=[[750,848],[764,900],[771,907],[863,888],[878,883],[869,807]]
  const uvCap=([x,y])=>[(x-744)/140,(y-787)/125]
  const peak=f(13.23,82.691,-.055)
  const rim=eave.map(([u,d])=>f(u,81.421,d))
  const centre=uvCap([795,798])
  for(let i=1;i<rim.length;i++){
    const a=rim[i-1],c=rim[i]
    b.face('leanTo',a,c,peak,null,1,[uvCap(px[i-1]),uvCap(px[i]),centre])
    b.face('clay',a,c,[c[0],c[1]-.099,c[2]],[a[0],a[1]-.099,a[2]],.62)
    b.line('clay',a,c,.047,8,.66)
    if(i<5)b.line('clay',c,peak,.045,8,.48)
  }
  for(let i=0;i<14;i++) {
    const u=11.92+.194*i
    const t=Math.abs(u-13.219)/1.45
    const a=f(u,81.425,1.411),c=f(u,82.676-1.239*t,-.053+1.466*t)
    b.line('clay',a,c,.041,6,.36)
  }
}
