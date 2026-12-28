// Two secondary portals and a pair of operable main leaves. The entry leaf, lintel, consoles, lunette and
// mouldings are not coplanar. Dimensions are in the façade frame.
import {tone} from './stone.js'
import {tile,photo,face,plaque,mould,stock,track,buff,milk,sand,joint} from './carving.js'

const bronze=0x493e33,ebony=0x20201d
function leaf(f,x,r,top,main,s){
  const key=main?'oak':'oakSide'
  const left=x+(s<0?-r:0),right=x+(s>0?r:0),u=s<0?0:.5
  if(main)f.block(left,right,.434,top,-.049,.006,0x382a22,true)
  plaque(f,key,left,right,.434,top,.0089,0xffffff,null,[u,0,u+.5,1])
  if(!f.detail)return
  // Panel bevels follow the photographed rail heights.
  const a=x+s*r*.504,d=r*.386
  f.block(x+s*.01-.009,x+s*.01+.009,.443,top,.008,.023,0x141515)
  for(const [y,h] of main?[[1.031,1.41],[1.654,2.816],[3.082,3.537]]:
    [[1.036,1.45],[1.623,2.536],[2.732,3.225]]){
    const i=a-d,j=a+d
    for(const m of [i,j])f.block(m-.008,m+.008,y,h,.009,.034,0x2b2925)
    for(const v of [y,h])f.block(i,j,v-.012,v+.012,.009,.036,v===y?0x41423e:ebony)
    if(main)f.block(i,j,y,h,-.062,-.042,0x493227,true)
  }
}
export function shutter(f,s){
  leaf(f,0,.895,3.639,true,s)
  return f.pt(s*.895,0,.009)
}
function door(f,x,r,top,main){
  for(const s of [-1,1]){
    if(!main)leaf(f,x,r,top,false,s)
    const a=x+s*(r+.117)
    mould(f,a,.118,.417,.902,-.205,.159,milk,'stone')
    mould(f,a,.122,.882,top+(main?.616:.14),-.072,.127,milk,'cove')
    if(f.detail){
      for(const [u,w,d] of [[.012,.013,.099],[.068,.015,.147],[.152,.013,.151],[.22,.017,.172]]){
        mould(f,x+s*(r+u),w,.88,top+(main?.606:.14),.061,d,milk)
      }
    }
  }
  if(main){
    for(const s of [-1,1])plaque(f,'lining',s<0?-1.601:1.18,s<0?-1.18:1.601,.45,5.841,.022)
    const points=[[-.798,.165,.796],[-.798,.813,.796],[-.798,1.174,.239],[-.798,.36,.239]]
    for(let i=1;i<points.length;i++)track(f,points[i-1],points[i],.016,0x38393a,8)
  }
}
function sills(f,ground){
  // Three risers, including the upper step directly at each doorway.
  for(const side of [-1,0,1]){
    const x=side*4.415,r=side?.854:1.025
    for(let j=0;j<3;j++){
      const h=.146*(j+1),z=.853-j*.274
      const a=x-r+.026*j,b=x+r-.026*j
      f.block(a,b,h-.149,h-.01,-.092,z,0x797168)
      plaque(f,'shale',a,b,h-.142,h-.017,z+.004)
      f.block(a-.011,b+.011,h-.021,h,-.092,z+.022,0xd5c9b5)
      if(ground)ground.floor(a,b,z-.273,z+.017,h+.002,null,0xb9aa99)
    }
  }
  for(const s of [-1,1]){
    for(const [a,b] of [[1.028,3.558],[5.272,6.16]]){
      const n=b-a>2?3:1
      for(let i=0;i<n;i++){
        const d=(b-a)/n
        const x=s*(a+d*(i+.5))
        mould(f,x,d/2-.002,0,.432,-.219,.58,0xb39e8b,i===1?'stone':'front')
      }
    }
  }
}
function sideLight(f,x){
  // Radial glazing bars meet at the spring point, with two concentric rings.
  const r=.727,y=4.648
  const n=f.detail?24:10
  const at=(a,r,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z]
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,b=(i+1)*Math.PI/n
    const pts=[[x,y,.014],at(a,r,.014),at(b,r,.014)]
    tile(f,'grille',pts,pts.map(([u,v])=>[.5+.5*(u-x)/r,(v-y)/r]))
  }
  f.arch(x,y,r,r+.105,-.074,.146,milk,n)
  f.arch(x,y,r+.088,r+.114,.111,.168,buff,n)
  if(f.detail){
    for(const q of [.126,.359,.557])f.arch(x,y,q-.007,q+.007,.02,.044,bronze,n,false)
    for(let i=1;i<10;i++){
      const a=i*Math.PI/10
      track(f,at(a,.102,.05),at(a,r,.05),.0081,ebony,5)
    }
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/8
      track(f,at(a,r+.013,.147),at(a,r+.099,.147),.0045,joint,4)
    }
  }
  mould(f,x,.899,4.498,4.553,.014,.159,buff)
  mould(f,x,.947,4.553,4.642,.011,.226,milk)
  const key=x<0?'pierL':'pierR'
  face(f,key,x-.203,x+.203,5.475,5.835,.213,2,2)
}
function wing(f,x){
  const name=x<0?'pierL':'pierR'
  door(f,x,.676,3.327,false)
  mould(f,x,.849,3.326,3.477,-.166,.147,milk)
  mould(f,x,.889,3.456,3.559,.029,.181,milk)
  const n=f.detail?22:4,m=f.detail?12:2
  const p=(i,j)=>{
    const u=i/n,v=j/m,X=(u-.5)*1.723
    const d=1.78*Math.abs(X)
    const angel=Math.exp(-d*d*7.9-18*(v-.59)**2)
    const garland=Math.exp(-91*(v-.18-.321*d*d)**2)
    return [x+X,3.556+.938*v,.141+angel*.128+.045*garland]
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++)
    photo(f,name,[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)])
  sideLight(f,x)
}
function ledger(f,x0,x1,y0,y1,z,back=-.016){
  // Include undersides in the same projection as the cut stone above.
  // The portal photograph looks up from just left of the main door.
  face(f,'inside',x0,x1,y0,y1,z,Math.ceil((x1-x0)*5),1)
  const a=[x0,y0,z],b=[x1,y0,z],c=[x1,y1,z],d=[x0,y1,z]
  const p=[x0,y0,back],q=[x1,y0,back],r=[x1,y1,back],s=[x0,y1,back]
  photo(f,'inside',[p,a,d,s])
  f.q([b,q,r,c],null,buff)
  f.q([c,r,s,d],null,milk)
  photo(f,'inside',[p,q,b,a])
}
function pediment(f){
  // Segmental cap above the centre portal. Radius from spring, chord
  // and sagitta. A separate curved sheet returns to the stone wall.
  const half=1.357,high=.74,spring=5.315
  const R=(half*half+high*high)/(2*high),start=Math.asin(half/R)
  const n=f.detail?32:12
  const at=(i,d,z)=>{
    const a=(i*2/n-1)*start
    return [Math.sin(a)*(R+d),spring+high-R+Math.cos(a)*(R+d),z]
  }
  for(let i=0;i<n;i++){
    photo(f,'inside',[at(i,-.162,.473),at(i+1,-.162,.473),at(i+1,-.162,.095),at(i,-.162,.095)])
    for(const [d,h,z] of [[-.162,-.128,.49],[-.128,-.026,.463],[-.027,0,.492]]){
      photo(f,'inside',[at(i,d,z),at(i+1,d,z),at(i+1,h,z),at(i,h,z)])
    }
    f.q([at(i,0,.49),at(i+1,0,.49),at(i+1,0,-.02),at(i,0,-.02)],null,0x706d68)
  }
  for(const s of [-1,1]){
    const x=s*1.106
    // Side kneelers and the small turn in the lower course.
    ledger(f,x-.278,x+.278,5.061,5.312,.479)
    const r=.174
    const row=[[4.414,.139],[4.459,.221],[4.509,.248],[4.595,.225],
      [4.663,.259],[4.807,.367],[4.914,.416],[5.011,.424],[5.075,.398]]
    for(let j=1;j<row.length;j++){
      const [Y,z]=row[j-1],[h,u]=row[j]
      const l=x-r,q=x+r
      photo(f,'inside',[[l,Y,z],[q,Y,z],[q,h,u],[l,h,u]])
      photo(f,'inside',[[l,Y,.059],[l,Y,z],[l,h,u],[l,h,.059]])
      f.q([[q,h,.059],[q,h,u],[q,Y,z],[q,Y,.059]],null,buff)
    }
  }
  ledger(f,-.872,.872,5.045,5.212,.284)
  ledger(f,-.449,.449,5.116,5.289,.392)
  const n2=f.detail?18:8
  // Scroll at the centre of the tympanum.
  for(let i=0;i<n2;i++){
    const j=i+1
    const point=(a,r)=>[.24*r*Math.cos(a),5.548+.226*r*Math.sin(a),.219+.168*Math.sqrt(1-r*r)]
    for(const r of [0,.5]){
      const a=i*2*Math.PI/n2,b=j*2*Math.PI/n2
      const q=[point(a,r),point(a,r+.5),point(b,r+.5)]
      if(r>0)q.push(point(b,r))
      photo(f,'inside',q)
    }
  }
}
function centre(f){
  door(f,0,.895,3.639,true)
  face(f,'inside',-1.182,1.182,3.589,4.52,.069,10,5)
  // Original Latin inscription and gilt scrollwork.
  const n=f.detail?30:8
  for(let j=0;j<n;j++){
    const point=(i,s)=>{
      const x=(i*2/n-1)*.657,u=x/.657
      return [x,3.872+s*(.234-.089*u*u),.076+.013*(1-u*u)]
    }
    photo(f,'inside',[point(j,-1),point(j+1,-1),point(j+1,1),point(j,1)])
  }
  for(const [a,b,y,h,z] of [[-1.152,1.152,4.167,4.249,.152],[-.663,.663,4.225,4.346,.193],[-1.186,1.186,4.344,4.455,.176]]){
    ledger(f,a,b,y,h,z+.003,.048)
  }
  // Festoon is attached to the wall, with a projecting central boss.
  const m=f.detail?20:6
  const d=(u,v)=>{
    const x=u/m*1.928-.964
    const z=.094+.089*Math.exp(-5*(x*x+6*(v-.39)**2))+.034*Math.cos(x*9)
    return [x,4.402+.698*v,z]
  }
  for(let i=0;i<m;i++)for(let j=0;j<6;j++)
    photo(f,'inside',[d(i,j/6),d(i+1,j/6),d(i+1,(j+1)/6),d(i,(j+1)/6)])
  face(f,'inside',-1.29,1.29,5.123,5.87,.026,8,3)
  pediment(f)
}
export function portals(f,ground){
  sills(f,ground)
  centre(f)
  for(const s of [-1,1]){
    wing(f,s*4.407)
    const x=2.469*s
    plaque(f,'lining',x-.235,x+.235,.439,5.043,.039)
    f.block(x-.183,x+.183,1.331,1.956,.038,.101,bronze)
    plaque(f,s<0?'urnL':'urn',x-.255,x+.255,1.269,2.246,.115,0xffffff,null,[.166,0,.817,1])
  }
}
