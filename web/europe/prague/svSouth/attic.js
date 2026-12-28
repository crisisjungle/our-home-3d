// Attic over the southern nave and transept. The longitudinal drawing
// is the IPR orthographic strip from cupola/tiles.py, 50 px per metre.
// Store the observed apertures and stone spindle centrelines in pixels,
// preserving the different rhythms either side of each projecting pier.
import {mix} from '../vitus/mesh.js'
import {point as P,uv,shades as S,patches as tex,width} from './stone.js'

export const along=x=>.02*x-1.05
export const x0=2.176
const lip=x=>43.572-.00429*x
export const vents=[
 // centre, half width, crown row, sill row
 [260,35,314,374],[382,39,318,376],[502,37,315,374],[630,39,312,376],
 [890,42,317,377],[1065,42,316,379],[1318,43,321,381],[1494,43,320,383],
 [1744,42,323,383],[1913,43,322,384],[2156,42,329,389],[2306,43,330,391],
 [2789,43,332,394],[2931,42,329,395],
]
export const rails=[
 [109,174,119,134,148,162],
 [214,299,228,247,266,284],[342,424,355,373,390,408],
 [464,547,478,495,513,531],[589,667,601,618,635,653],
 [818,954,836,856,876,899,918,939],[1001,1135,1014,1036,1057,1078,1098,1120],
 [1244,1385,1261,1279,1305,1326,1347,1369],[1428,1563,1444,1465,1487,1508,1526,1548],
 [1671,1806,1686,1708,1729,1749,1770,1791],[1851,1984,1870,1886,1906,1927,1948,1968],
 [2089,2207,2106,2128,2143,2166,2192],[2255,2369,2270,2290,2310,2333,2354],
 [2430,2514,2443,2461,2478,2496],[2576,2661,2592,2610,2627,2646],
 [2738,2836,2754,2774,2797,2821],[2881,2911,2897],
]
const pitch=-.47
const behind=-2.28,reverse=-.951
// Slit with two wider lobes. Only the last western shoulder of the
// easternmost opening is inside the church/tower seam.
function aperture([cx,r,top,foot]){
 const x=along(cx),s=48-.02*foot,h=48-.02*top
 const left=[[1,.122],[.966,.194],[.902,.263],[.804,.323],[.672,.368],[.489,.43],
    [.423,.48],[.403,.714],[.378,.817],[.326,.901],[.221,.96],[.115,.99],[0,1]]
 const sides=[...left,...left.slice(0,-1).reverse().map(([f,q])=>[-f,q])]
 const arc=sides.map(([f,q])=>[x-.02*r*f,mix(s,h,q)])
 const last=arc.findIndex(([a])=>a>=width)
 if(last>0){
   const [a,y]=arc[last-1],[c,Y]=arc[last]
   arc.splice(last,arc.length-last,[width,mix(y,Y,(width-a)/(c-a))])
 }
 return {arc,s,closed:last<0}
}
function ventsWall(w){
 const {plate,side,b}=w
 const fill=(a,c,y,Y)=>plate(a,c,y,Y,pitch,tex.render,1.122)
 const back=(a,c,y,Y)=>w.slab(a,c,y,Y,reverse,S.carved)
 let end=x0
 for(const q of vents){
   const {arc,s,closed}=aperture(q)
   const a=arc[0][0],c=arc.at(-1)[0]
   for(const face of [fill,back]){
     face(end,a,39.292,42.37)
     face(a,c,39.292,s)
   }
   side(a,s,a,arc[0][1],reverse,pitch,S.carved)
   if(closed)side(c,s,c,arc.at(-1)[1],reverse,pitch,S.carved)
   side(a,s,c,s,reverse,pitch,S.carved)
   for(let i=1;i<arc.length;i++){
      const [l,y]=arc[i-1],[r,Y]=arc[i]
      side(l,y,r,Y,reverse,pitch,S.shadow)
      b.face('photo',P(l,y,pitch),P(r,Y,pitch),P(r,42.37,pitch),P(l,42.37,pitch),
        1.125,[[l,y],[r,Y],[r,42.37],[l,42.37]].map(([u,h])=>uv(18+54*(u-a),1088-143*(h-40))))
      b.face('stone',P(l,y,reverse),P(r,Y,reverse),P(r,42.37,reverse),P(l,42.37,reverse),S.carved)
   }
   end=c
 }
 // Genuine voids between the outer face and the back of the attic.
 // Beyond them only the shadow under the tiled roof is visible.
 w.slab(x0,width,39.281,41.799,-1.559,S.black)
 side(x0,41.8,width,41.8,behind,reverse,S.shadow)
 // The end wall under the western urn steps back against westgate.
 fill(0,x0,39.984,42.37)
 back(0,x0,39.984,42.37)
 side(0,39.984,0,42.28,behind,pitch,S.carved)
 side(0,41.8,x0,41.8,behind,reverse,S.shadow)
 side(0,39.981,x0,39.981,behind,pitch,S.carved)
 w.raised(.03,1.096,39.864,42.252,pitch,-.239,S.carved,tex.render)
 side(x0,39.282,x0,39.982,behind,pitch,S.carved)
 side(width,39.282,width,42.237,behind,pitch,S.carved)
 for(const [l,r]of [[175,214],[423,464],[689,814],[1141,1235],[1569,1668],[1986,2086],
     [2374,2432],[2673,2736]]){
   const a=along(l),c=along(r)
   w.raised(a,c,39.46,42.335,pitch,-.261,S.plaster,tex.render,1.079)
   for(const x of [a+.064,c-.064])w.raised(x-.063,x+.063,39.46,42.312,-.265,-.211,S.trim)
 }
}

function railing(w){
 const {b}=w
 function band(a,c,lo,hi,d,D,col){
   if(c-a<.001)return
   const at=(x,y,t)=>P(x,lip(x)+y,t)
   const n=Math.ceil((c-a)/.881)
   for(const z of [d,D]){
      b.grid('stone',n,1,(s,t)=>at(mix(a,c,s),mix(lo,hi,t),z),null,col)
   }
   for(const x of [a,c]){
     b.face('stone',at(x,lo,d),at(x,lo,D),at(x,hi,D),at(x,hi,d),col)
   }
   for(const y of [lo,hi]){
     b.grid('stone',n,1,(s,t)=>at(mix(a,c,s),y,mix(d,D,t)),null,y===hi?col:S.shadow)
   }
 }
 band(0,width,-1.355,-1.192,reverse,-.319,S.carved)
 band(0,width,-1.193,-1.026,-.923,-.276,S.plaster)
 band(0,width,-.242,-.111,-.896,-.325,S.carved)
 band(0,width,-.114,0,-.928,-.263,S.plaster)
 let end=.035
 for(const [l,r,...profiles] of rails){
   const a=along(l),c=Math.min(width,along(r))
   band(end,a,-1.16,-.203,-.914,-.303,S.plaster)
   band(end-.035,a+.033,-.183,.026,-.966,-.201,S.trim)
   for(const px of profiles){
     const x=along(px)
     // Turned balusters from the contiguous west-front rail profile.
     const levels=[[0,.96],[.128,.96],[.173,.69],[.294,.353],[.41,.506],
        [.614,1],[.748,.852],[.846,.499],[.903,.535],[.924,.9],[1,.9]]
     const radius=px<700||px>=2400?.121:.138
     b.lathe('stone',...P(x,lip(x)-1.04,-.578),
       levels.map(([h,v])=>[h*.815,v*radius]),7,S.plaster)
   }
   end=c
 }
}

const bronze=[.155,.218,.198],lead=[.263,.322,.269]
function flashing(w){
 // The folded eaves are interrupted by the transept pediment. The
 // western clay-tile return remains part of the original west gate.
 for(const [a,c] of [[x0,46.88],[53.16,width]]){
   w.profile(a,c,[[39.268,.393],[39.313,.597,S.plaster],[39.381,.604,S.carved],
    [39.414,.683,bronze],[39.472,.682,lead],[39.506,.534,bronze]])
   const n=Math.ceil((c-a)/1.717)
   for(let i=0;i<n;i++){
     const l=mix(a,c,i/n),r=mix(a,c,(i+1)/n)
     w.b.grid('photo',3,2,(s,t)=>P(mix(l,r,s),mix(39.506,40.021,t),mix(.534,-.475,t)),
       (s,t)=>uv(mix(15,944,s),mix(1523,1457,t)),.953)
     w.line([l,39.511,.544],[l,40.022,-.464],.013,bronze,5)
   }
 }
}

function transept(w){
 const {b,raised}=w,x=50.04
 // Curved return of the patinated flashing up against the plinth.
 const path=[[3.193,39.45],[2.967,39.68],[2.704,40.061],[2.419,40.57],
   [2.176,40.906],[1.982,41.036],[1.793,41.092],[1.62,41.041],[1.392,40.886],
   [1.158,40.938],[.904,41.167],[.757,41.462],[.63,41.659],[.481,41.762],
   [.301,41.811],[.154,41.879],[0,41.922]]
 for(const sign of [-1,1]){
   for(let i=1;i<path.length;i++){
     const [r,y]=path[i-1],[R,Y]=path[i]
     const p=x+sign*r,q=x+sign*R
     b.face('stone',P(p,39.28,-.201),P(q,39.28,-.201),P(q,Y,-.201),P(p,y,-.201),S.carved)
     const sweep=(dy,d,H,D,t)=>{
       b.face('stone',P(p,y+dy,d),P(p,y+H,D),P(q,Y+H,D),P(q,Y+dy,d),t)
     }
     sweep(-.14,-.342,-.14,.336,S.shadow)
     sweep(-.14,.336,-.041,.357,S.carved)
     sweep(-.041,.357,-.008,.466,S.plaster)
     sweep(-.008,.466,.069,.481,S.trim)
     sweep(.069,.481,.111,.663,S.shadow)
     sweep(.111,.663,.193,.701,bronze)
     sweep(.193,.701,.211,.622,lead)
     sweep(.211,.622,.578,-.47,bronze)
   }
   const a=x+sign*1.431
   raised(a-.223,a+.223,39.451,40.863,-.22,.023,S.plaster,tex.render,1.124)
 }
 raised(x-1.064,x+1.064,39.308,41.225,-.384,.003,S.plaster,tex.render)
 raised(x-.851,x+.851,39.783,41.617,-.036,.188,S.plaster,tex.render,1.093)
 raised(x-.967,x+.967,41.193,41.369,.131,.372,S.carved)
 for(const [a,c,r,y,Y,t]of [[-1.111,-.114,.539,41.927,43.451,S.carved],
   [-1.132,-.08,.597,43.346,43.516,S.trim],[-1.14,-.057,.626,43.514,43.568,S.shadow],
   [-1.157,-.028,.655,43.565,43.653,S.trim],[-1.016,-.184,.469,43.65,43.751,S.carved]]){
    raised(x-r,x+r,y,Y,a,c,t)
 }
}

function sculpture(w){
 // The municipal surface loses the robe between y=43.76 and 44.9.
 // Trace the actual figure in the 1920px V72 from the southeast.
 // The unseen back uses plain stone.
 const {b}=w
 const rows=[[1011,558,562],[1014,555,566],[1018,555,568],[1022,556,568],
    [1026,555,570],[1030,554,571],[1034,550,572],[1038,547,573],
    [1042,544,574],[1046,542,573],[1050,544,573],[1054,543,571],
    [1058,541,570],[1062,542,569],[1066,542,569],[1070,542,568],
    [1074,541,568],[1078,541,567],[1082,542,567],[1086,542,566],
    [1090,542,565],[1094,542,566],[1098,540,567]]
 const world=(s,k,back)=>{
    const [y,a,c]=rows[k]
    const off=((a+c)*.5-(561.6-(y-1011)*.092))*.0269
    const angle=(s-.5)*Math.PI,r=(c-a)*.01359
    const x=off+r*Math.sin(angle)
    const d=Math.cos(angle)*(r*.739+.012*Math.sin(s*21+k*.173))*(back?-1:1)
    return P(50.04+.593*x+.805*d,mix(46.43,43.729,(y-1011)/87),-.666-.805*x+.593*d)
 }
 const detail=(s,t,p,i,k)=>{
    const [y,l,r]=rows[k]
    const g=mix(l,r,(1-Math.cos(s*Math.PI))*.5)
    return uv(970+(g-530)*199/50,1400+(y-1009)*128/92)
 }
 b.grid('photo',16,rows.length-1,(s,t,i,k)=>world(s,k,false),detail,1.319)
 b.grid('stone',16,rows.length-1,(s,t,i,k)=>world(s,k,true),null,S.carved)
 for(const k of [0,rows.length-1]){
    for(let i=1;i<16;i++){
       const q=(j,t)=>world(j/16,k,t)
       b.face('stone',q(i,false),q(i,true),q(i-1,true),i>1?q(i-1,false):null,S.carved)
       if(i===15)b.face('stone',q(i,false),q(i,true),q(16,true),null,S.carved)
    }
 }
}

function vase(w){
 // Separate finial at the west return, after VitVit's v7. The larger
 // sculptures of the west façade belong to westgate and are untouched.
 const p=P(2.836,43.56,-.561)
 w.b.lathe('stone',...p,[[0,.183],[.051,.194],[.094,.142],[.135,.094],[.22,.091],
   [.245,.154],[.324,.192],[.43,.238],[.542,.262],[.608,.247],[.675,.198],
   [.715,.176],[.731,.285],[.812,.301],[.836,.29],[.854,.183],[.949,.072],
   [1.002,.081],[1.075,.046],[1.093,.009]],12,S.carved)
}
export function attic(w){
 ventsWall(w)
 railing(w)
 flashing(w)
 transept(w)
 sculpture(w)
 vase(w)
}
