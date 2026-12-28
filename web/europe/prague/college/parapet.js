// 76697, the two adjoining roof fronts at Malostranské náměstí.
// U,V in the 45.1 px/metre wall grid. The attic registers come from
// the G16 oblique survey, G0 gives a second view of the sculpture.
import {TAU,mix,lerp} from '../vitus/mesh.js'
import {sheets,wall,tone} from './grid.js'
import atlas from './parapet.json'

const key='parapet'
const clamp=x=>Math.min(1,Math.max(0,x))
function uv(name,u,v){
 const [x,y,w,h]=atlas.panels[name]
 return [(x+.5+clamp(u)*(w-1))/atlas.w,(y+.5+clamp(v)*(h-1))/atlas.h]
}
function detail(b,f,patch,a,c,l,h,d,g=1){
 b.face(key,f(a,h,d),f(c,h,d),f(c,l,d),f(a,l,d),g,
   [[0,1],[1,1],[1,0],[0,0]].map(p=>uv(patch,...p)))
}
function photo(base){
 const patch=base.k==='E'?'east':'north'
 return Object.assign(base.bind(null),base,
   {key,uv:(u,v)=>uv(patch,u*1.44/1680,(v-74)/250)})
}

// Both eaves turn the same corner. Extend each course by its actual
// depth along the angle bisector. Do not extrapolate photo UVs into
// the sky at the edge of S52.
const e=sheets.E.line,n=sheets.N.line
const miter=45.1*(e.dz*n.dx-e.dx*n.dz)/(1+e.dx*n.dx+e.dz*n.dz)
function meet(f,depth){
 return f.k==='E'?f.right+miter*depth:f.left-miter*depth
}

export function eaves(b,k){
 const f=photo(sheets[k]),east=k==='E'
 const profile=[[317,-.013,306],[315,.113,305],[308,.123,298],[307,.21,296],
   [303,.226,292],[302,.33,291],[298,.367,286],[288,.568,279],[286,.69,276],
   [283,.717,274],[280,.753,271],[277,.759,269],[275,.744,267],[269,.729,264],
   [267,.72,262],[266,.573,260],[266,-.04,260]]
 const point=(s,v,d)=>east?f(mix(f.left-37*d/.676,meet(f,d),s),v,d):
   f(mix(meet(f,d),f.right,s),v,d)
 for(let i=1;i<profile.length;i++){
   const [v,d,y]=profile[i-1],[V,D,Y]=profile[i]
   const roll=i===13||i===14
   const count=roll?(east?224:208):16
   b.grid(key,count,1,(s,t,j)=>{
     const ridge=roll?Math.sin(j*Math.PI/4)**2*(i===13?t:1-t):0
     return point(s,mix(v,V,t)-ridge*1.34,mix(d,D,t)+ridge*.022)
   },(s,t)=>f.uv(mix(91,865,s),mix(y,Y,t)-(east?0:18)),(s,t,p,j)=>
     roll?1.05+.58*Math.sin(j*Math.PI/4)**2:1.06)
 }
 // Downspout and the elbow just below the lead gutter.
 if(east){
   const {line}=wall(b,f)
   const path=[[f.right-5,319,.117],[f.right-3,299,.37],[f.right+8,286,.606],[meet(f,.732)-5,280,.732]]
   for(let j=1;j<path.length;j++)line(path[j-1],path[j],.067,tone.ink,9)
 }
}

// The low rails have individual openings, stepped imposts and a
// recessed reveal. G16 shows ten on each E wing, eight on each N wing.
const outline=[[0,.37],[.145,.27],[.282,.17],[.536,.17],[.581,.22],
 [.826,.22],[.943,.33],[1,.43]]
function balusters(b,f,a,c,l,h,d,count,high){
 const w=(c-a)/count
 for(let j=0;j<=count;j++){
   const x=a+j*w
   function at(sign,r,t){
     const [v,half]=outline[r]
     return f(x+sign*half*w,mix(l,h,v),d-t*.192)
   }
   for(const side of [0,1]){
     b.grid(key,1,outline.length-1,(s,t,i,r)=>at(2*i-1,r,side),
         (s,t,p,i,r)=>uv('reveals',s,outline[r][0]),(s,t,p,i,r)=>
           (side?.51:.98)*(r===4?.79:r===5?.86:1))
   }
   for(const sign of [-1,1]){
     b.grid(key,1,outline.length-1,(s,t,i,r)=>at(sign,r,s),
         (s,t,p,i,r)=>uv('slate',s,outline[r][0]),(s,t)=>mix(.67,.218,s))
   }
 }
 if(!high){
   // The openings here look into the shadow of the curb below the
   // slope. Its inset face occludes unrelated orange roof projections.
   detail(b,f,'slate',a-5,c+5,l-2,h+1,d-.353,.252)
 }
}

function plinth(w,a,c,l,h,d,patch='sill',g=1){
 const {f,b}=w
 w.solid(a,c,l,h,d-.243,d-.006,tone.marble)
 detail(b,f,patch,a,c,l,h,d,g)
}
function cap(w,a,c,y,d){
 plinth(w,a,c,y+1.4,y+5.6,d+.052,'sill',.93)
 w.solid(a,c,y,y+1.73,d-.297,d+.089,tone.ink)
}
function lowRail(w,left,right,corner){
 const {f,b}=w,east=f.k==='E'
 const l=corner?204:east?210:195,d=.014
 const a=corner&&!east?meet(f,d):left
 const c=corner&&east?meet(f,d):right
 const x=a+(east?(corner?19:42):corner?58:22)
 const z=c-(east?(corner?53:17):corner?24:53)
 plinth(w,a,c,l+29,278,d,'pier',.948)
 plinth(w,a,x+4,l,l+30,d,'chalk')
 plinth(w,z-4,c,l,l+30,d,'chalk')
 plinth(w,x,z,l+4,l+8,d,'sill',.74)
 balusters(b,f,x,z,l+7.8,l+29.2,d+.003,east?10:8,false)
 cap(w,corner&&!east?meet(f,d+.089):a,corner&&east?meet(f,d+.089):c,l-.92,d)
 // Recessed square on the terminal pier and short drain outlet.
 const start=east?z+7:a+6,end=east?c-6:x-7
 w.solid(start-1,end+1,l+6,l+27,d-.002,d+.024,tone.limestone)
 detail(b,f,'sill',start,end,l+6.8,l+25.9,d+.029,.994)
 const q=(x+z)*.5
 w.solid(q-4.4,q+4.4,247,260,d,d+.029,tone.ink)
}

function raisedRail(w,a,c,top,bottom,d){
 const {f,b}=w,east=f.k==='E'
 const runs=east?[[502,568],[634,697]]:[[477,538],[587,647]]
 cap(w,a-2,c+2,top,d)
 plinth(w,a,c,bottom-7,bottom+2,d,'chalk',.913)
 let start=a
 for(const [x,z]of runs){
   plinth(w,start,x+4,top+5,bottom-6,d)
   balusters(b,f,x,z,top+5.3,bottom-6.7,d+.007,4,true)
   start=z-4
 }
 plinth(w,start,c,top+5,bottom-6,d)
 for(const [x,z]of [[a+4,a+30],[runs[0][0]-32,runs[0][0]-5],
   [runs[0][1]+7,runs[1][0]-4],[runs[1][1]+6,runs[1][1]+31],[c-31,c-3]]){
   w.solid(x,z,top+4,bottom-2,d,d+.023,tone.limestone)
   detail(b,f,'sill',x+1,z-1,top+5,bottom-4,d+.029,.99)
 }
}

// The string courses continue round the side of the wider raised bay.
// Their common rear point is the intersection of U=921 on E and U=258
// on N. The hipped roofs stay on the IPR mesh.
function endWalls(w,a,c,off,crest,top){
 const {f,b}=w,east=f.k==='E'
 const rear=east?-5.288:-5.004
 for(const x of [a,c]){
   const sign=x===a?-1:1
   const wrap=east?x===c:x===a,far=wrap?rear:-2.6
   const q=wrap?.93:.58,rise=wrap?35:97
   b.grid(key,2,1,(s,t)=>f(x,mix(mix(wrap?(east?149:141):crest-4,rise,s),275,t),mix(off,far,s)),
       (s,t)=>uv('slate',s,t),q)
   if(wrap){
     const [u,T]=[x+sign*.8,east?149:141]
     // At the corner the two rendered gable walls meet the ridge.
     b.grid(key,4,2,(s,t)=>f(u,mix(mix(T,35,s),275,t),mix(off,far,s)),
        (s,t)=>uv('side',s,t),.983)
     // A short lap at every fourth of a metre. Look up from the
     // junction and the lower edge reads as separate half-round caps.
     const segments=east?17:15
     for(let j=0;j<segments;j++){
       const A=j/segments,B=(j+1)/segments
       const at=(s,t)=>{
         const r=mix(.086,.068,t),theta=(s-.5)*3.42
         const k=mix(A-.0015,B,t)
         return f(u+45.1*sign*r*Math.sin(theta),mix(T,35,k)-45.1*r*Math.cos(theta),
            mix(off,far,k))
       }
       b.grid(key,5,1,at,(s,t)=>uv('cap',1-t,Math.abs(2*s-1)),1.16)
       b.face('stone',at(0,0),at(.22,0),at(.5,0),at(.78,0),tone.oxide)
       b.face('stone',at(0,0),at(.78,0),at(1,0),null,tone.oxide)
     }
   }
   b.grid(key,1,1,(s,t)=>f(x+sign*.37,mix(top,crest,t),mix(off-.66,off+.041,s)),
       (s,t)=>uv('sill',s,t),.847)
   // Inset panel and return of the metal coping.
   b.grid(key,1,1,(s,t)=>f(x+sign*.88,mix(top+9,crest-6,t),mix(off-.593,off-.045,s)),
       (s,t)=>uv('chalk',s,t),.862)
   w.solid(x-1,x+1,top+5,crest+36,off-.68,off,tone.marble)
   w.line([x+sign*1,top,off+.072],[x+sign*1,top,off-.67],.039,tone.ink)
 }
}

function cornice(w,a,c,off,crest){
 const {f,b}=w,east=f.k==='E'
 // Photo height and section depth are independent. Otherwise the
 // oblique G16 ledge shadows would be projected a second time.
 const cuts=[[34,0,30],[28,.057,27],[24,.124,23],[22,.25,21],[17,.29,18],
   [13,.359,13],[9,.393,10],[7,.425,7],[3,.421,3],[0,.334,0],[0,-.24,0]]
 for(let i=1;i<cuts.length;i++){
   const [y,d,v]=cuts[i-1],[Y,D,V]=cuts[i]
   const addr=east?131:110
   const sample=(s,t)=>f.uv(mix(a+1,c-2,s),addr+mix(v,V,t))
   b.grid(key,12,1,(s,t)=>{
     const depth=mix(d,D,t)
     return f(mix(a-depth*45.1,c+depth*45.1,s),crest+mix(y,Y,t),off+depth)
   },sample,i===9?.882:1.02)
   for(const sign of [-1,1]){
     const x=sign<0?a:c
     b.grid(key,1,1,(s,t)=>{
       const depth=mix(d,D,t)
       return f(x+sign*depth*45.1,crest+mix(y,Y,t),mix(off+depth,off-.683,s))
     },(s,t)=>sample(.05+s*.19,t),.791)
   }
 }
 for(const x of [a+14,c-15,...(east?[494,706]:[469,656])]){
   detail(b,f,'carve',x-9,x+9,crest+25,crest+59,off+.057,.928)
 }
}

function crestSupport(w,x,top,raise,d){
 const {solid,f,b}=w
 const width=f.k==='E'?37:25
 plinth(w,x-width,x+width,top-raise,top+1,d,'sill')
 for(const sign of [-1,1]){
   const point=(u,v)=>{
     const depth=raise*(1-u)**3
     return f(x+sign*(width+u*26),top-1-depth+v*(depth+1.5),d)
   }
   b.grid(key,7,1,point,(u,v)=>uv('sill',u,v),.926)
   for(let j=0;j<7;j++)b.line('stone',point(j/7,0),point((j+1)/7,0),.031,5,tone.oxide)
 }
 cap(w,x-width-3,x+width+3,top-raise-2,d)
 solid(x-width,x+width,top-raise,top+2,d-.52,d-.228,tone.limestone)
}

// Each urn is mapped in its own photographed front elevation. G16
// establishes real outlines and shade. Depth and hidden faces are
// rotational estimates. The round N ornaments are visibly shorter.
export const urns=[[285,42,-.237],[494,41,-.239],[711,41,-.146],[903,42,-.125]]
export const balls=[[455,48,-.419],[660,44,-.34]]
function finial(w,u,v,d,name,base){
 const {b,f}=w,east=f.k==='E'
 const section=east?[[0,.032],[.058,.115],[.107,.132],[.207,.088],
   [.272,.169],[.372,.254],[.46,.29],[.518,.269],[.602,.166],[.678,.125],
   [.746,.173],[.822,.187],[.907,.138],[.962,.079],[1,.151]]:
 [[0,.036],[.077,.114],[.208,.155],[.32,.193],[.557,.247],[.742,.23],[.868,.184],[1,.116]]
 const at=(s,j)=>{
   const [v0,r]=section[j],a=s*TAU
   return f(u+45.1*r*Math.sin(a),mix(v,base,v0),d+r*Math.cos(a))
 }
 const n=east?14:12,h=section.length-1
 b.grid(key,n,h,(s,t,i,j)=>at(s,j),
   (s,t,p,i,j)=>uv(name,.5+.458*Math.sin(s*TAU),section[j][0]),
   s=>.912+.304*Math.cos(TAU*(s+.15)))
 for(const j of [0,h]){
   const center=f(u,j?base:v,d)
   for(let i=0;i<n;i++)b.face('stone',center,at(i/n,j),at((i+1)/n,j),null,tone.ink)
 }
 if(east)w.line([u+11,mix(v,base,.44),d],[u+11,base,d],.015,tone.ink,5)
}

// Photographed crest groups on the eastern parapet. The edges are
// traced per group in the Paul Korecky view (E). Each loft has a closed
// round back. The depth is an estimate, especially down in the drapery.
const reliefs=[
 [[9,409,411],[12,406,415],[17,406,415],[21,407,413],[27,397,414],[33,389,416],
  [37,384,417],[44,376,417],[52,371,414],[57,366,410],[62,362,408],[65,368,408]],
 [[10,592,596],[13,590,599],[17,591,599],[22,595,601],[27,591,603],[32,583,608],
  [38,580,610],[45,579,611],[52,581,611],[62,585,609],[73,588,603],[85,589,601]],
 [[13,613,616],[17,610,619],[21,610,621],[25,611,620],[31,604,622],
  [39,603,622],[47,605,620],[57,606,616],[71,605,616],[85,606,616]],
 [[12,788,793],[15,785,795],[21,787,795],[24,786,800],[30,784,816],[39,782,816],
  [49,782,821],[54,786,822],[61,794,825],[69,792,833]],
 [[20,812,815],[23,807,820],[28,804,820],[33,806,818],[40,806,815]],
]
function statues(w){
 const {f,b}=w
 for(const [id,rows]of reliefs.entries()){
   const [dx,lift,d]=[[0,6,-.127],[0,5,-.179],[0,5,-.16],[-7,6,-.036],[0,4,-.174]][id]
   const n=10,tip=rows.length-1
   const at=(s,j,front)=>{
     const [v,a,c]=rows[j]
     const depth=Math.min(.281,(c-a)/85)
     return f(mix(a,c,s)+dx*(1-j/tip),v+lift,d+front*depth*Math.sin(s*Math.PI))
   }
   for(const side of [1,-1]){
     b.grid(key,n,tip,(s,t,i,j)=>at(s,j,side),
       (s,t,p,i,j)=>uv('figures',(1.75*mix(rows[j][1],rows[j][2],.08+.84*s)-600)/890,rows[j][0]*1.75/165),
       s=>.657+.287*Math.sin(Math.PI*s)+.14*side)
   }
   for(const j of [0,tip])for(let i=1;i<n;i++){
     const p=(k,t)=>at(k/n,j,t)
     b.face('stone',p(i,1),p(i,-1),p(i-1,-1),i===1?null:p(i-1,1),tone.oxide)
     if(i===n-1)b.face('stone',p(i,1),p(i,-1),p(n,1),null,tone.oxide)
   }
 }
}

export function parapet(b,k,windows,glazing){
 const w=wall(b,photo(sheets[k])),{f,plate,solid}=w,east=k==='E'
 const [a,c,l,h,crest,top,off]=east?[272,921,181,228,134,91,-.07]:[258,856,164,209,113,78,.021]
 // 38 E and 59 N IPR samples of the upper storey. The median depth
 // refers to the actual front, independent of the eaves projection.
 plate(a,c,crest,l,off)
 plate(a,c,h,272,off)
 let last=a
 for(const [x,X]of windows){
   plate(last,x,l,h,off)
   glazing(w,x,X,l,h,true,2,off)
   last=X
 }
 plate(last,c,l,h,off)
 solid(a+.1,c-.1,crest+15,280,off-.37,off-.156,tone.carve)
 endWalls(w,a,c,off,crest,top)
 cornice(w,a,c,off,crest)
 lowRail(w,f.left,a,!east)
 lowRail(w,c,f.right,east)
 const d=off+.027
 raisedRail(w,a,c,top,crest,d)
 for(const x of east?[391,806]:[370,754])crestSupport(w,x,top,east?21:15,d)
 if(east){
   cap(w,572,629,top-4,d)
   statues(w)
   for(const [i,[x,v,depth]]of urns.entries()){
     cap(w,x-15,x+15,top-2,d)
     finial(w,x,v,depth,'urn'+i,top-2)
   }
 }else{
   for(const [x,v,depth]of balls){
     cap(w,x-15,x+15,top-2,d)
     finial(w,x,v,depth,'pot',top-2)
   }
 }
}

// These are two short rows of hooded openings, not solid chimneys.
// G16 resolves two front mouths and one return on the E row, three
// and one on the N row. Their inner terminations are in shadow.
export const vents=[['E',693,17,2,-6.08,-16.46],['N',341,18,3,-5.774,-16.8]]
function ventilators(b){
 for(const [k,u,step,count,d,top]of vents){
   const f=sheets[k],w=wall(b,f),r=step/2,edge=k==='E'?1:-1
   const l=u-r,c=l+step*count,far=d-step/45.1
   const v=top+r,inner=[.006,.005,.006],metal=[.234,.24,.242]
   w.solid(l,c,v,65,far,d,metal)
   function hoop(front,side){
     const point=(a,t,depth)=>{
       const radius=r*(1-.174*t),x=radius*Math.cos(a*Math.PI)
       const y=v-radius*Math.sin(a*Math.PI)
       return side?f((edge>0?c:l)+edge*depth*45.1,y,(d+far)/2+x/45.1):
         f(front+x,y,d+depth)
     }
     b.grid('stone',8,1,(a,t)=>point(a,t,.006),null,tone.white)
     b.grid('stone',8,1,(a,t)=>point(a,1,.006-t*.073),null,metal)
     if(!side)b.grid('stone',8,1,(a,t)=>point(a,0,.006-t*(d-far+.006)),null,metal)
     const foot=(a,y)=>side?f((edge>0?c:l)+edge*.012*45.1,y,(d+far)/2+a*r*.826/45.1):
       f(front+a*r*.826,y,d+.012)
     const center=foot(0,v)
     for(let j=0;j<8;j++)b.face('stone',center,point(j/8,1,-.067),point((j+1)/8,1,-.067),null,inner)
     b.face('stone',foot(-1,v),foot(1,v),foot(1,v+r),foot(-1,v+r),inner)
   }
   for(let j=0;j<count;j++)hoop(u+j*step,false)
   hoop(0,true)
 }
}

// The E corner dormer has a hipped, tiled cap set behind the glazed
// front. Its crown and window sill need different depths in G16.
export const dormerFronts=[
 [153.91,258.86,116.81,144,217.38,-1.13,-1.63,-3.24,184,229],
 [962.5,1022.9,117.64,149.42,213.77,-1.387,-1.90,-3.62,978.0,1019.5],
]
export function dormerCaps(b){
 const f=sheets.E,w=wall(b,f)
 for(const [a,c,tip,h,z,d,peak,far,x,X]of dormerFronts){
   const mid=(a+c)/2,A=f(a-7,h,d+.067),C=f(c+7,h,d+.067),P=f(mid+(a>900?3.52:0),tip,peak)
   detail(b,f,'shutter',a,c,h,z,d,.586)
   detail(b,f,'glass',x,X,h+5,z,d+.017,.964)
   w.line([mid,h+5,d+.045],[mid,z,d+.045],.023,tone.marble)
   w.line([x,h+5,d+.04],[X,h+5,d+.04],.038,tone.white)
   const tex=(x,y)=>uv('tile',(x-1840)/294,(y-288)/106)
   const uv3=[tex(1854,385),tex(2004,338),tex(1988,296)]
   // Five short rolls are visible over the glass. Meet the two raking
   // shoulders at the apex, leaving a shadow in each trough.
   const lip=t=>{
     const pt=lerp(A,C,t)
     pt[1]+=.045*Math.sin(5*t*Math.PI)**2
     return pt
   }
   for(let j=0;j<20;j++){
     const u=j/20,v=(j+1)/20
     const edge=t=>lerp(uv3[0],uv3[1],t)
     b.face(key,lip(u),lip(v),P,null,.96,[edge(u),edge(v),uv3[2]])
     const underside=t=>{const q=lip(t);q[1]-=.081;return q}
     b.face('stone',lip(v),lip(u),underside(u),underside(v),tone.oxide)
   }
   b.face('stone',A,C,f(c,h+3,d-.04),f(a,h+3,d-.04),tone.wood)
   for(const sign of [-1,1]){
     const u=sign<0?a:c,sill=sign<0?x:X,q=sign<0?A:C
     const side=f(u+sign*7,h,far),end=f(mid,tip,far)
     b.face(key,f(u,h,d),f(u,z,d),f(u,h+21,far),f(u,h,far),.531,
       [[0,0],[0,1],[1,1],[1,0]].map(p=>uv('shutter',...p)))
     // The slope disappears under the main tiled roof. Use the
     // closest visible courses again on the occluded back half.
     for(let j=0;j<2;j++){
       const t=j/2,v=(j+1)/2
       b.face(key,lerp(q,side,t),lerp(P,end,t),lerp(P,end,v),lerp(q,side,v),1.052,
          [tex(2009,337),tex(1995,297),tex(2042,319),tex(2056,354)])
     }
     b.line('stone',q,P,.053,7,[.375,.157,.106])
     if(sign===1)b.line('stone',P,end,.049,7,[.354,.146,.104])
     w.line([sill,h+5,d+.041],[sill,z,d+.041],.031,tone.white)
   }
 }
 ventilators(b)
}
