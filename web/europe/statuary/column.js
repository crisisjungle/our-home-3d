// Mariánský sloup, Staroměstské náměstí. Datum and footprint are from
// IPR 2023. Heights follow the historic column and the reconstructed shaft.
// Sandstone details follow photos 4825, 4827 and Draceane's view from 2020.
import * as T from 'three'
import {tau,workshop,line} from '../inside/stone.js'
import image from '../fabric/marian.webp'
import pale from '../fabric/column-stone.webp'

export const centre=[703.35,-96.54],angle=Math.atan2(.315,.949)
const limestone=0xebdfcc,sand=0xe5d4bb,edge=0xa58e73,brown=0x7f6550
const width=7.53,shaft=6,h=2.10,total=15.83
export async function column(prague,group){
  const base=prague.ground(...centre)
  const g=new T.Group()
  g.position.set(centre[0],base,centre[1])
  g.rotation.y=-angle
  const loader=new T.TextureLoader()
  const [tex,patina]=await Promise.all([image,pale].map(src=>loader.loadAsync(src)))
  for(const t of [tex,patina]){
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.flipY=false
  }
  patina.wrapS=patina.wrapT=T.RepeatWrapping
  const mats={
    pale:new T.MeshLambertMaterial({map:patina,side:T.DoubleSide,vertexColors:true}),
    gold:new T.MeshPhongMaterial({side:T.DoubleSide,color:0xffcf56,shininess:36,emissive:0x8e520b,specular:0xfff8be}),
    face:new T.MeshLambertMaterial({map:tex,vertexColors:true,side:T.DoubleSide,emissiveMap:tex,emissive:0x655c54}),
  }
  const k=workshop(mats,'布拉格 · 圣母柱')
  const box=(y,w,t,c=limestone,d=w,x=0,z=0)=>k.box('pale',x,y,z,w,t,d,c)
  const block=(profile,x=0,z=0)=>{
    for(let j=1;j<profile.length;j++){
      const [y,w,c]=profile[j-1],[Y,W]=profile[j]
      for(const s of [-1,1]){
        k.quad('pale',[x-s*w,y,z-w],[x-s*w,y,z+w],[x-s*W,Y,z+W],[x-s*W,Y,z-W],c)
        k.quad('pale',[x-w,y,z+s*w],[x+w,y,z+s*w],[x+W,Y,z+s*W],[x-W,Y,z+s*W],c)
      }
    }
  }
  // Stair run and the low enclosure.
  for(let j=0;j<3;j++){
    const w=width-.461*j,y=(j+1)*.162
    box(j===0?-.52:y-.163,w-.047,j===0?.682:.163,0xbdae9b)
    box(y-.037,w,.041,0xe4d6bf)
  }
  for(let i=0;i<4;i++){
    const s=Math.sin(i*tau/4),c=Math.cos(i*tau/4)
    const at=(q,y,v)=>[c*q-s*v,y,s*q+c*v]
    const w=2.899
    const lineBlock=(u,y,v,a,t,b,col)=>{
      const [x,,z]=at(u,y,v)
      k.box('pale',x,y,z,a,t,b,col,i*tau/4)
    }
    function panel(x,z,y,l,h){
      // The centre of each pier is set behind a double fillet. Keep
      // the two faces on each outside corner aligned round the bend.
      k.grid('face',1,1,(u,t)=>[...at(x,y+t*h,z+(u-.5)*l),(194+u*256)/512,(460-t*451)/800],0xfffbf5)
      for(const [margin,tint]of [[.009,0xb7a793],[.034,0xeaddc7]]){
        const w=l*.5+margin,b=y-margin,e=y+h+margin
        k.rib('pale',[at(x,b,z+w),at(x,b,z-w),at(x,e,z-w),at(x,e,z+w),at(x,b,z+w)],.016,tint,5)
      }
    }
    for(const [y,b,d,col]of [[.49,.174,.42,0xc9bba8],[.65,.053,.373,limestone],[1.374,.054,.36,sand],[1.424,.038,.42,brown],[1.46,.07,.461,limestone]])lineBlock(w,y,0,d,b,w*2,col)
    for(const v of [-w,0]){
      const [x,,z]=at(w,0,v)
      box(.619,.53,.867,limestone,.53,x,z)
      block([[.49,.301,sand],[.62,.301,limestone],[.683,.265],[1.432,.266],[1.466,.328],[1.53,.33],[1.58,.264,sand],[1.651,.243],[1.71,.083],[1.744,.148]],x,z)
      k.lathe('pale',x,z,line(10,t=>[1.877-.167*Math.cos(t*Math.PI),.167*Math.sin(t*Math.PI)]),16,limestone)
      panel(w+.274,v,.763,.332,.599)
    }
    panel(w+.274,w,.763,.332,.599)
    for(let s2 of [-1,1])for(let j=0;j<5;j++){
      const [x,,z]=at(w,0,s2*(.503+j*.468))
      box(.698,.273,.114,0xd2c7b6,.271,x,z)
      k.lathe('pale',x,z,[[.81,.133],[.837,.09],[.875,.116],[.919,.152],[.967,.154],[1.053,.106],[1.119,.077],
        [1.153,.079],[1.174,.113],[1.202,.126],[1.222,.105],[1.268,.074],[1.301,.12],[1.35,.146],[1.405,.134]],12,limestone)
    }
    const [X,,Z]=at(1.14,0,1.14)
    box(.483,.956,3.021,limestone,.956,X,Z)
    block([[.487,.569],[.812,.562],[.946,.49],[3.162,.491],[3.236,.57,edge],[3.293,.58],[3.401,.661],[3.489,.713],[3.552,.706]],X,Z)
    for(const s of [-1,1])panel(1.639,s*1.14,1.082,.692,1.944)
    // The gold grille protects the recessed votive image.
    lineBlock(1.13,.786,0,.021,2.068,1.431,0x493523)
    lineBlock(1.308,2.89,0,.42,.54,1.566,limestone)
    for(const s of [-1,1])lineBlock(1.429,.741,s*.652,.148,2.159,.086,0xb5a891)
    for(const y of [.751,2.83])lineBlock(1.426,y,0,.141,.076,1.292,0xbfaf95)
    k.rib('gold',[at(1.31,.802,-.633),at(1.31,.802,.633),at(1.31,2.857,.633),at(1.31,2.857,-.633),at(1.31,.802,-.633)],.022,brown,7)
    for(let j=-5;j<=5;j++)k.rib('gold',[at(1.31,.785,j*.121),at(1.31,2.862,j*.121)],.009,brown,5)
    for(let j=0;j<=8;j++)k.rib('gold',[at(1.31,.844+j*.24,-.619),at(1.31,.844+j*.24,.619)],.009,brown,5)
    for(let j=-5;j<5;j++)k.rib('gold',[at(1.311,2.65,j*.121),at(1.311,2.8,(j+.5)*.121),at(1.311,2.65,(j+1)*.121)],.013,edge,5)
  }
  box(.491,2.35,2.921,0xb2a18c)
  box(3.37,3.221,.172,sand)
  block([[3.526,1.068,edge],[3.642,1.048],[3.72,.826],[3.826,.743],[3.904,.678],[6.231,.678],[6.26,.722,brown],[6.295,.715],[6.403,.745],[6.46,.837,sand],[6.581,.887],[6.62,.936],[6.713,.936],[6.714,.53]])
  k.grid('face',1,1,(u,t)=>[-.681,3.907+2.316*t,(u-.5)*1.35,(u*161+1)/512,(646-313*t)/800])
  for(let i=-1;i<=1;i++){
    const s=Math.sin(i*tau/4),c=Math.cos(i*tau/4)
    for(const inset of [0,.037]){
      const p=(u,y)=>[c*.683-s*u,y,s*.683+c*u]
      const d=.521-inset,b=4.068+inset,e=6.098-inset
      k.rib('pale',[p(-d,b),p(d,b),p(d,e),p(-d,e),p(-d,b)],.017,inset?0xb4a286:0xe0d5c1,5)
    }
  }
  box(6.687,1.14,.125,limestone)
  const foot=6.865,end=foot+shaft
  k.lathe('pale',0,0,[[6.76,.538],[6.804,.56],[6.863,.511],[6.89,.479],[6.933,.493],[6.97,.458]],28,limestone)
  k.grid('face',48,35,(u,t)=>{
    const radius=.46-.077*t+.015*Math.sin(t*Math.PI)
    return [radius*Math.sin(tau*u),6.952+(end-6.952)*t,radius*Math.cos(tau*u),(188+Math.abs((u*8)%2-1)*306)/512,(509+Math.abs((t*14)%2-1)*265)/800]
  },0xe1d5c7)
  k.lathe('pale',0,0,[[end-.069,.388],[end,.438],[end+.052,.431],[end+.076,.374],[13.218,.478],[13.352,.532],[13.421,.596],[13.47,.601]],32,0xe4d0b7)
  // Leaf tips and four paired volutes around the Corinthian capital.
  for(let j=0;j<16;j++){
    const a=tau*j/16
    const pos=(r,y,s=0)=>[r*Math.cos(a)-s*Math.sin(a),y,r*Math.sin(a)+s*Math.cos(a)]
    for(const sign of [-1,1])k.rib('pale',[pos(.383,12.971),pos(.436,13.177,sign*.036),pos(.516,13.236,sign*.041),pos(.527,13.2,sign*.049)],[.048,.088,.062,.023],sand,8)
    if(j%2===0)k.rib('pale',line(24,t=>pos(.474+.067*t,13.326+.117*Math.sin(-1.3+t*8)*(1-.67*t),.115*Math.cos(-1.3+t*8)*(1-.67*t))),.039,limestone,7)
  }
  box(13.405,1.18,.069,sand)
  box(13.474,1.25,.052,limestone)
  box(13.524,.689,total-h-13.524,0xd4c3a4)
  const level=total-h,sc=h/233
  // Outline at horizontal cuts in photo 4825. UV coordinates are taken
  // on this body only. The shape of the reverse is an estimate.
  function sculpture(rows,offset,radius){
    for(let j=1;j<rows.length;j++)for(const s of [1,-1]){
      k.grid(s===1?'face':'pale',22,1,(u,t)=>{
        const [y,l,r]=rows[j-1+t]
        const X=l+(r-l)*u
        const side=(u-.5)*2
        const d=radius*Math.min(1,(r-l)*.022)*Math.sqrt(1-side*side)
        return [-offset-s*d,level+(629-y)*sc,(X-320)*sc,(X-250)/512,(y-347)/800]
      },s>0?0xfff9ed:0xc3b49f)
    }
  }
  sculpture([[396,315,323],[398,310,329],[403,306,334],[411,307,337],[422,309,337],[429,313,342],[433,312,349],
    [440,302,354],[451,298,372],[464,296,377],[476,299,379],[491,299,381],[507,301,377],[521,302,376],[538,300,374],
    [557,300,372],[572,298,370],[586,297,366],[605,289,359],[616,283,356],[627,286,353],[629,303,349]],0,.302)
  sculpture([[434,364,366],[440,358,369],[452,352,370],[463,343,368],[473,313,358],[478,306,343],[481,308,318]],.165,.16)
  // Rolled sides of the copper crescent; the two foreshortened
  // silhouettes are quite different when viewed from the west.
  for(const [s,rows]of [
    [1,[[629,352,354],[620,361,365],[608,365,379],[595,367,391],[586,368,401],[579,374,408],[574,380,402],[571,389,397],[570,391,394]]],
    [-1,[[619,282,286],[610,274,278],[604,269,273],[593,260,268],[584,254,266],[578,251,261],[574,249,254]]]
  ]){
    for(let i=1;i<rows.length;i++){
      k.grid('face',10,1,(u,t)=>{
        const [y,l,r]=rows[i-1+t],phi=Math.PI*2*u
        const x=l+(r-l)*(.5+.5*Math.sin(phi))
        const q=(629-y)/59
        return [q*(s*.144+.19*Math.cos(phi)),level+(629-y)*sc,(x-320)*sc,(x-250)/512,(y-347)/800]
      })
    }
  }
  const halo=(a,d=.376,front=-.016)=>[front,level+(629-391)*sc+Math.cos(a)*d,Math.sin(a)*d]
  k.rib('gold',line(64,t=>halo(tau*t)),.009,0xf1c569,5)
  for(let j=0;j<12;j++){
    const a=tau*j/12,center=halo(a),rim=i=>{
      const r=i%2?.024:.061,t=tau*i/16
      return [center[0]-.008,center[1]+r*Math.cos(t),center[2]+r*Math.sin(t)]
    }
    for(let i=0;i<16;i++)k.quad('gold',center,rim(i),rim(i+1),center)
  }
  k.finish(g)
  group.add(g)
  return {top:base+16.39,update(n){
    mats.pale.emissive.setRGB(.097*n,.057*n,.025*n)
    mats.face.emissive.setRGB(.107+.11*n,.096+.076*n,.081+.05*n)
  }}
}
