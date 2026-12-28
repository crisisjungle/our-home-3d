// Dům U Bílého orla, 4/27. Only the 1817 southern wing next to the
// palace is visible here. Apotheke zum weißen Adler survives on the
// panel over the Café 22 menus. S16 is frontal, S18 oblique.
import {mix} from '../vitus/mesh.js'
import {wall,tone,sheets,rawUV} from './grid.js'
import {bandedField} from './palace.js'
import {arch,surround} from './shops.js'

const crop={key:'returns',uv:rawUV}
export const openWindows={
 W:[[90,138],[194,246],[303,349]],
 L:[[68,122],[227,279],[384,437],[446,493]],
}
export const glazing={
 W:[[70,144,658,679,781],[284,356,658,679,783]],
 L:[[62,155,660,681,782],[224,309,660,680,787],[387,480,659,680,791]],
}
function ground(w,k){
 const {f,plate,step}=w
 let left=f.left
 for(const [j,box] of glazing[k].entries()){
   const [a,c,tip,spring,toe]=box
   if(k==='W'){
     plate(left,a,610,821)
     surround(w,821,610,box)
     if(j===1)arch(w,box,crop,[1760,2007,1823,1867,2040],'cafe',7)
     else arch(w,box,sheets.W,box,'cafe',7)
     for(const dir of [-1,1]){
       const at=dir<0?a-39:c+7
       const W=dir<0?35:32
       step(at,at+W,662,779,0,.063)
       step(at+2,at+W-2,676,738,.06,.104,1.07,tone.wood)
     }
   }else{
     const panel=[221,627,244,770]
     plate(left,a,610,821,0,1.054,sheets.W,panel)
     plate(a,c,610,tip,0,.938,sheets.W,[70,609,144,658])
     plate(a,c,tip,spring,-.213,.902,sheets.W,[70,658,144,679])
     plate(a,c,toe,821,0,.958,sheets.W,[188,762,216,780])
     if(j===0)arch(w,box,crop,[1760,2007,1823,1867,2040],'cafe',7.5)
     else arch(w,box,sheets.W,glazing.W[0],'cafe',7.5)
     if(j===2)plate(c+9,c+38,676,742,.046,.977,sheets.W,[154,675,188,739])
   }
   left=c
 }
 if(k==='W'){
   plate(left,f.right,610,821)
   step(149,293,581,605,.002,.055,1.066)
 }else{
   plate(left,f.right,610,821,0,.984,sheets.W,[195,626,232,779])
   for(let y=627;y<770;y+=14){
     let x=f.left
     for(const [a,c]of glazing.L){
       if(a-x>10)plate(x,a-6,y,y+.84,.005,.86,sheets.W,[194,642,232,644])
       x=c+6
     }
     if(f.right-x>5)plate(x,f.right,y,y+.84,.004,.86,sheets.W,[194,642,232,644])
   }
 }
}

function facade(w,k){
 const {f,plate,step,ribbon,line}=w
 const l=f.left,r=f.right,xs=openWindows[k]
 const high=k==='W'?[309,380]:[321,388]
 plate(l,r,244,high[0])
 bandedField(w,...high,xs,0,false,5)
 plate(l,r,high[1],479)
 bandedField(w,479,563,xs,0,false,4)
 plate(l,r,563,611)
 ground(w,k)
 // Dentils, fascia and the garland between the two window rows.
 ribbon(l,r,[[299,0],[298,.082],[293,.092],[292,.187],[288,.188],[285,.152],[263,.162],
   [261,.245],[255,.289],[252,.41],[249,.537],[242,.629],[238,.668],[233,.704],[229,.801]])
 const wrap=k==='L'?.979:.926
 ribbon(l-15,r+9,[[272,.148],[268,wrap-.133],[260,wrap],[252,wrap+.034],
   [245,wrap+.067],[230,wrap+.114],[224,wrap+.113],[218,.538]])
 for(let i=l+4;i<r-16;i+=23.3){
    step(i,i+8,254,266,.15,.339)
    step(i+3,i+10,271,289,.145,.23,1.07)
 }
 if(k==='W')step(62,376,404,424,0,.035)
 else for(const [a,c]of [[40,155],[194,309],[354,514]])step(a,c,408,430,.001,.036)
 for(const [i,[a,c]]of xs.entries()){
   if(k==='L'&&i===3)continue
   const x=a-21,X=k==='L'&&i===2?520:c+22
   ribbon(x,X,[[458,.015],[454,.107],[450,.133],[445,.173],[442,.211],[437,.24],[435,0]])
   for(const q of [x+15,X-16])step(q-4,q+4,449,467,.001,.106)
 }
 ribbon(l,r,[[631,.002],[624,.013],[615,.093],[611,.106],[607,.126],[606,.045]])
 if(k==='L')line([l+2,778,.14],[l+2,264,.14],.055,tone.oxide,9)
}

// The two lower dormers have light gabled fronts and dark semicircular
// lights. The short upper lights are a different shape in G28. Keep
// the 2009 ridges and the municipal roof attachments intact.
export const dormers={
 W:[[171.49,270.97,122.22,139.36,238.13,-.08,-1.92]],
 L:[[146.79,259.17,124.93,139.81,253.01,.07,-2.43],
    [408.63,514.74,124.93,140.26,249.4,.01,-2.4],
    [264.03,339.90,34.28,47.35,152.44,-2.12,-4.4],
    [538.39,620.00,38.34,48.71,143.42,-2.12,-4.18]],
}
function projections(w,k){
 const {f,plate,solid,b,line}=w
 for(const [a,c,tip,y,z,d0,seat]of dormers[k]){
   const d=d0+.035,x=(a+c)/2
   const high=tip<50
   const src=high?crop:sheets.W
   const [ul,um,ur,vt,vy,vz]=high?[1860,1937,2014,1574,1676,1785]:[189,219,249,130,155,221]
   const tex=(u,v)=>src.uv(u,v)
   const wooden=high?tone.wood:tone.butter
   // Preserve the municipal dormers. The thin fronts lie only 35 mm
   // beyond their outermost corner. Side returns meet the original roof.
   plate(a,c,y,z,d,1,src,[ul,vy,ur,vz])
   b.face('returns',f(a,y,d),f(c,y,d),f(x,tip,d),null,.991,
      [tex(high?ul:177,vy),tex(high?ur:262,vy),tex(um,vt)])
   for(const sign of [-1,1]){
     const u=sign<0?a:c
     b.face('stone',f(u,y,d),f(u,z,d),f(u,y+11,seat),f(u,y,seat),wooden)
     const shade=high?tone.wood:tone.tile
     b.face('stone',f(u+4*sign,y,d+.076),f(x,tip-.74,d+.076),f(x,tip-.74,seat),
        f(u+4*sign,y,seat),shade)
     line([u+sign*4,y,d+.085],[x,tip-.75,d+.085],.044,high?tone.wood:tone.marble)
     line([u+sign*3,y-1,d+.025],[u+sign*3,y-1,seat],.047,tone.tile)
   }
   if(!high){
     solid(a-.8,c+.8,y-.7,y+3,d,d+.11,tone.marble)
     const v=mix(y,z,.512),shoe=mix(y,z,.92)
     const radius=(c-a)*.207
     const path=Array.from({length:19},(_,j)=>{
       const t=Math.PI*j/18
       return f(x+radius*Math.cos(t),v-radius*.736*Math.sin(t),d+.042)
     })
     b.rail('stone',path,.041,6,tone.butter)
     for(const sign of [-1,1]){
       const u=x+sign*radius
       line([u,v,d+.04],[u,shoe,d+.04],.036,tone.butter)
     }
     solid(x-radius-1,x+radius+1,shoe,shoe+1.23,d,d+.09,tone.carve)
   }
 }
}
export function eagle(b){
 for(const k of ['L','W']){
   const w=wall(b,sheets[k])
   facade(w,k)
   projections(w,k)
 }
}
