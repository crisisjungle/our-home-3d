// Grömlingovský palác, 5/28. The three elevations have different bay
// spacing, lower pediments and shutters. Coordinates are read in the
// rectified Paul Korecky and VitVit photographs, see elevations.py.
import {mix} from '../vitus/mesh.js'
import {eaves,parapet,dormerCaps} from './parapet.js'
import {sheets,tone,wall} from './grid.js'

export const bays={
 E:[[109,229],[326,448],[542,663],[745,864],[948,1065]],
 S:[[111,157],[210,255],[328,382],[453,505],[557,606]],
 N:[[102,228],[307,432],[505,629],[689,814],[912,1043]],
}
export const upper={
 E:[[330,445],[544,656],[747,863]],
 S:[[244,293],[355,405],[469,516]],
 N:[[310,428],[510,623],[696,804]],
}
export const southUpper=[[119,173],[221,274],[335,388],[458,511],[563,609]]

// Down the south return there are five single windows. At its centre
// is an arched fanlight with two carved figures instead of a tympanum.
function glazing(w,a,c,l,h,paired=true,tiers=4,off=0,shade=1){
 const {f,step,plate,cross}=w
 const side=off-.113
 plate(a,c,l,h,side,shade*1.021)
 const n=paired?2:1
 for(let j=0;j<n;j++){
   const left=mix(a,c,j/n),right=mix(a,c,(j+1)/n)
   const middle=(left+right)*.5
   for(const [x,r]of [[left,1.19],[middle,1.38],[right,1.19]]){
     step(x-r,x+r,l,h,side,off-.051,1.089,tone.white)
   }
   if(tiers>2){
     const first=mix(l,h,.261)
     step(left+1,right-1,first-1.21,first+1.21,side,off-.036,1.14,tone.white)
     for(let k=1;k<tiers-1;k++){
       const v=mix(first,h,k/(tiers-1))
       step(left+1,right-1,v-.47,v+.47,side,off-.092,1.146,tone.white)
     }
   }else{
      const v=mix(l,h,.5)
      step(left,right,v-.57,v+.57,side,off-.067,1.097,tone.white)
   }
 }
 for(const x of [a,c]){
   cross(x,x,l,h,side,off+.031,tone.marble)
   step(x-1.5,x+1.5,l,h,side,off+.042,1.06)
 }
 for(const v of [l,h])cross(a,c,v,v,side,off+.033,tone.carve)
 step(a-4,c+4,l-3,l,off-.005,off+.046,1.097)
 step(a-7,c+7,h,h+4.71,off-.008,off+.132,1.075)
}

function surrounds(w,a,c,l,h,rounded,off=0){
 const {step,trace}=w
 step(a-5.63,a-.66,l-2,h,off-.002,off+.052)
 step(c+.66,c+5.63,l-2,h,off-.002,off+.052)
 const amp=(c-a)*.121,head=[]
 for(let j=0;j<=18;j++){
   const t=j/9-1
   const r=rounded?Math.sqrt(Math.max(0,1-(1.57*t)**2)):Math.max(0,1-1.56*Math.abs(t))
   head.push([mix(a-12,c+12,j/18),l-51-amp*r])
 }
 for(const [lift,width,d] of [[0,3.15,.19],[3.15,5.25,.142],[8.4,4.2,.098]]){
   trace(head.map(([u,v])=>[u,v+lift]),width,[off,off+d],1.09)
 }
 step(a-4,c+4,l-40,l-3,off-.002,off+.04)
}

export function bandedField(w,l,h,xs,d=0,paired=true,tiers=4){
 let q=w.f.left
 for(const [a,c] of xs){
   if(q<a)w.plate(q,a,l,h,d)
   glazing(w,a,c,l,h,paired,tiers,d)
   q=c
 }
 if(q<w.f.right)w.plate(q,w.f.right,l,h,d)
}

function columns(w,side){
 const {f,plate,ribbon,step,solid,line}=w
 const low=side==='S'?[503,585]:side==='E'?[514,602]:[504,591]
 const high=side==='S'?[327,401]:side==='E'?[336,419]:[323,408]
 const [l,r]=[f.left,f.right]
 const G=bays[side]
 const upstairs=side==='S'?southUpper:G
 plate(l,r,283,high[0])
 bandedField(w,...high,upstairs,0,side!=='S')
 plate(l,r,high[1],low[0])
 bandedField(w,...low,G,0,side!=='S')
 plate(l,r,low[1],650)
 if(side==='S')ribbon(l,r,[[631,.005],[634,.051],[636,.052],[637,.131],[640,.131],[641,.021],[642,0]])
 else ribbon(l,r,[[638,.005],[639,.046],[645,.049],[646,.131],[650,.131],[651,.026],[655,0]])
 for(const [j,[a,c]]of G.entries()){
   if(side!=='S')surrounds(w,a,c,...low,(j%2===1)===(side==='E'))
   else if(j!==2){
     const mid=(a+c)*.5
     const tip=[[a-12,468],[a-3,468],[mid,452],[c+3,468],[c+12,468]]
     w.trace(tip,4,[0,.189])
     w.trace(tip.map(([u,v])=>[u,v+5]),3.5,[0,.121])
   }else{
     const p=Array.from({length:21},(_,j)=>[355+28*Math.cos(j*Math.PI/20),500-29*Math.sin(j*Math.PI/20)])
     w.trace(p,4,[0,.091])
     step(301,410,431,463,0,.096)
     for(const x of [314,397])step(x-12,x+12,463,509,0,.12)
   }
   if(side!=='S'){
     const lift=side==='E'?0:-10
     step(a-4,c+4,311+lift,331+lift,0,.034)
     step(a+7,c-7,612+lift,632+lift,0,.028)
   }
   if(j===4)continue
   const m=(c+G[j+1][0])/2
   const t=side==='S'?9:14
   step(m-t,m+t,320,638,0,.051,.968)
   step(m-t-4,m+t+4,319,332,.05,.111)
   step(m-t-6,m+t+6,332,364,.05,.138)
   step(m-t-5,m+t+5,low[1]+4,low[1]+11,.05,.108)
 }
 // Rusticated outer corners and the two drainpipes.
 for(const sign of [-1,1]){
   const x=sign<0?l:r
   if(side==='E'||(side==='N'&&sign<0)){
     for(let v=322;v<632;v+=15.3){
       const a=x-sign*(Math.round((v-322)/15.3)%2?35:28)
       step(Math.min(a,x),Math.max(a,x),v,v+14.43,0,.044,1.023)
     }
   }
   if(side==='E'){
     const u=x-sign*5
     line([u,808,.117],[u,319,.117],.046,tone.oxide,9)
     if(sign<0)line([u,319,.117],[x+sign*20,287,.64],.053,tone.oxide,9)
     for(const v of [704,622,479,341])solid(u-3,u+3,v-1,v+1,0,.179,tone.bronze)
   }
 }
 // The upper course follows the shallow overhang in the IPR footprint.
 if(side!=='S')return eaves(w.b,side)
 ribbon(l-20,r+20,[[317,-.01],[315,.113],[308,.123],[307,.21],[303,.226],
  [302,.33],[298,.367],[288,.568],[286,.69],[283,.717],[272,.753],[268,.72],[266,.573]])
}

function fan(w,a,c,top,bottom,depth){
  const {step}=w
  step(a,c,top,top+5.7,depth-.09,depth+.047)
  step(a,c,bottom-5,bottom,depth-.093,depth+.031)
  const qty=Math.round((c-a)/17.4)
  for(let j=0;j<=qty;j++){
    const u=mix(a,c,j/qty)
    const points=[[top+5,4],[top+9,3],[top+15,5],[bottom-14,4.1],[bottom-8,3],[bottom-5,4]]
    for(let k=1;k<points.length;k++){
      const [l,p]=points[k-1],[h,q]=points[k]
      if(h<=l)continue
      const d=depth+.032
      w.b.face(w.f.key,w.f(u-p,l,d),w.f(u+p,l,d),w.f(u+q,h,d),w.f(u-q,h,d),1.092,
        [[u-p,l],[u+p,l],[u+q,h],[u-q,h]].map(t=>w.f.uv(...t)))
    }
  }
}

function attic(w,k){
 if(k!=='S')return parapet(w.b,k,upper[k],glazing)
 const {f,plate,step,solid,ribbon,cross}=w
 const [a,c,l,h,crest]=[219,559,183,230,132]
 const off=.029
 // The second storey sets back behind the channel gutter.
 const lip=273
 plate(a,c,crest,l,off)
 plate(a,c,h,lip+12,off)
 let last=a
 for(const [x,X]of upper[k]){
   plate(last,x,l,h,off)
   glazing(w,x,X,l,h,k!=='S',2,off)
   last=X
 }
 plate(last,c,l,h,off)
 for(const x of [a,c])cross(x,x,crest,lip+11,off-1.41,off,tone.carve)
 ribbon(a-3,c+3,[[crest+33,off],[crest+28,off+.057],[crest+24,off+.124],[crest+22,off+.25],
   [crest+13,off+.29],[crest+11,off+.392],[crest+3,off+.421],[crest,off+.333]])
 for(const [l,r] of [[f.left,a],[c,f.right]]){
   const top=211
   const d=.012
   step(l,r,top+34,280,d-.2,d)
   step(l,l+41,top,top+35,d-.15,d)
   step(r-29,r,top,top+35,d-.15,d)
   fan(w,l+39,r-26,top,top+36,d)
   step(l,r,top-1,top+3,d-.144,d+.063)
 }
 const D=off-.146
 step(a,c,109,crest+4,D-.14,D)
 // Bind the return to the sloping historic roof without touching the ridge.
 solid(a+.1,c-.1,crest+15,lip+11,off-.35,off-.156,tone.carve)
}

function returnsAtRoof(b){
 dormerCaps(b)
 const s=sheets.S,sw=wall(b,s)
 // The southern corner parapet and its return. In the side view the
 // cap and reclining group stand proud of the parapet, not behind it.
 sw.plate(610,703,189,251,.297,1.039,s,[610,189,705,251])
 sw.plate(610,703,171,190,.283,1.018,s,[649,193,683,208])
 sw.ribbon(606,707,[[197,.289],[193,.338],[190,.392],[187,.367]])
 sw.cross(703,703,171,251,-.369,.297,tone.carve)
 sw.cross(610,610,171,251,-.372,.297,tone.carve)
 const q=[[140,638,644],[145,638,651],[152,647,654],[158,644,672],[163,645,684],
   [171,647,690],[178,648,697],[188,648,703]]
 b.grid(s.key,5,q.length-1,(u,t,i,j)=>s(mix(q[j][1],q[j][2],u),q[j][0],.324+.131*Math.sin(Math.PI*u)),
   (u,t,p,i,j)=>s.uv(mix(q[j][1],q[j][2],u),q[j][0]),1.068)
 // Between the roofs of the two buildings, G1 records a continuous
 // bed of terracotta at the western return. Skin just the exposed end
 // of the municipal projection, preserving the footprint and ridge.
 sw.plate(57,161,129,227,-.213,.977,s,[92,144,180,195])
 b.face(s.key,s(57,129,-.213),s(161,129,-.213),s(108,107.3,-.213),null,1,
   [s.uv(98,164),s.uv(180,186),s.uv(106,148)])
 sw.line([57,129,-.20],[108,107.3,-.20],.053,tone.tile)
 sw.line([108,107.3,-.20],[161,129,-.20],.053,tone.tile)
}

export function palace(b){
 returnsAtRoof(b)
 for(const name of ['E','S','N']){
   const w=wall(b,sheets[name])
   columns(w,name)
   attic(w,name)
 }
}
