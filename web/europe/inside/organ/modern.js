// The second bay, its back to the ambulatory. The flat underside and
// the seams in the three door panels can be seen at 34:45 in cOk9BnCo3ls.
// Dimensions in metres in the same frame as the sixteenth-century case.
const x0=121.60
const wood=0x563127,darkWood=0x351c19,burnish=0x764333
const light=0xd3c5b8,dark=0x211d20
const uv=(x,y,w,h)=>[w/2048,h/4096,x/2048,1-(y+h)/4096]

function casework(k){
  const w=7.78,h=3.415,z=11.426
  k.box('oak',x0,5.366,10.261,8.034,11.562,2.18,0x361f19)
  k.box('oak',x0,5.353,10.161,8.19,.096,2.541,darkWood)
  for(const [y,t,d,col]of [[5.39,.054,.122,darkWood],[5.445,.216,.062,wood],[5.641,.033,.099,burnish],[8.791,.123,.197,wood],[8.907,.146,.142,0x40231e]]){
    k.box('oak',x0,y,z-.152+d*.45,w+.135,t,.308+d,col)
  }
  for(const i of [-1,0,1]){
    const x=x0+i*w/3
    k.box('oak',x,5.667,11.345,w/3-.009,h-.22,.154,i===0?0x5c382c:0x623a2e)
  }
  for(let i=-1.5;i<2;i++){
    const x=x0+i*w/3
    k.box('oak',x,5.555,z,.121,h-.06,.127,wood)
    k.box('oak',x,5.526,z+.037,.086,h-.086,.092,burnish)
    k.box('oak',x,5.387,z+.036,.312,.26,.132,wood)
    k.box('oak',x,5.478,z+.095,.237,.103,.032,burnish)
    k.box('oak',x,5.624,z+.057,.341,.038,.127,0x835038)
  }
  // Access panels, each with a short D-pull turned downwards.
  for(let i=-3;i<=3;i++){
    const x=x0+.906*i,d=10.165
    k.box('oak',x,5.331,d,.901,.033,.671,0x452a21)
    k.rib('iron',[[x-.057,5.335,d-.238],[x-.043,5.303,d-.238],[x+.043,5.303,d-.238],[x+.057,5.335,d-.238]],.009,dark,6)
  }
  const u=121.467,b=9.36,zp=11.538,paint=5.403,height=6.967
  k.box('oak',x0,8.904,zp-.218,w+.19,height+.49,.293,0x45261d)
  k.box('oak',u,b-.356,zp-.086,paint+.748,height+.713,.162,0x3b1914)
  for(const s of [-1,1]){
    const end=b+(s+1)*height/2
    for(const [a,t,d,col,mat] of [[.028,.073,.104,0x82582a,'gold'],[.079,.044,.132,0xd7a145,'gold'],[.121,.042,.09,0x794623,'gold'],[.257,.235,.061,0x3e211d,'oak'],[.385,.043,.13,0x432219,'oak']]){
      k.box(mat,u+s*(paint/2+a),b-a-t/2,zp-.032,t,height+2*a+t,d,col)
      k.box(mat,u,end+a*s-t/2,zp-.032,paint+2*a,t,d,col)
    }
  }
  // In 65, the outside of the open shutter occludes the top of this
  // painting. Keep those pixels off the canvas, even in the far view.
  k.box('dusk',u,b,zp-.009,paint,height,.014,0x150f0e)
  k.panel('antoni',u,b,zp,paint,4.093,0,0xffffff,uv(1577,3077,396,300))
}

function grille(k,x,narrow=true){
  const w=narrow?1.064:1.821,a=w/2-.532
  k.box('dusk',x,.035,9.383,w,2.224,.033,0x0f0a09)
  for(const s of [-1,1]){
    k.box('stone',x+s*(.593+a),.014,9.592,.118,2.388,.331,light)
    k.box('stone',x+s*(.635+a),.042,9.778,.043,2.327,.059,0xe5d6c4)
    k.box('stone',x+s*(.552+a),.042,9.75,.047,2.275,.069,0x978779)
    k.box('iron',x+s*(.494+a),.052,9.542,.048,2.204,.071,dark)
  }
  for(let j=narrow?-5:-10;j<=(narrow?5:10);j++)k.box('iron',x+j*.085,.081,9.553,.018,2.179,.023,0x1d1516)
  for(const y of [.087,.69,1.41,1.954,2.189]){
    k.box('iron',x,y,9.554,1.032+2*a,.046,.041,dark)
  }
  k.box('stone',x,.014,9.59,1.282+2*a,.058,.605,0xab9c8c)
  k.box('stone',x,2.219,9.604,1.422+2*a,.151,.408,0xd8c8b8)
  k.box('stone',x,2.372,9.609,1.49+2*a,.061,.44,light)
  k.box('stone',x,2.446,9.619,1.296+2*a,.474,.216,0xb9ab9b)
  for(const s of [-1,1]){
    const X=x+s*(.54+a)
    k.lathe('stone',X,9.816,[[2.293,.04],[2.338,.103],[2.401,.092],[2.443,.058],[2.629,.098],[2.769,.146],[2.842,.169],[2.916,.116],[2.945,.11]],10,light)
  }
  k.panel('antoni',x,2.537,9.729,1.077+2*a,.283,0,0xefe4d8,uv(1577,3764,190,50))
}


import reliefs from './vallardi.json'
import carved from './vallardi.bin'

// Vallardi, pl. XL, row 2. The stonework was already here before 1986.
// Its midline is west of the case midline. Centres of the four angels
// are at 117.51, 119.54, 122.13 and 124.08 m. X spacing from the
// engraved metre scale, vertical extent from photographs 70 and 81.
const stoneAxis=120.824
const xFor=u=>118.462+(u-269)*.00472
const yFor=(u,v)=>4.620+(37-v-(u-260)*.0077)*.003768
function frieze(k){
  const plate=(u,v,z,gain=1)=>[xFor(u),yFor(u,v),z,u/1536,1-v/406,gain]
  k.grid('vallardi',1,1,(a,b)=>plate(a*1536,(1-b)*406,9.696,.621))
  for(const {figure,x,y,w,h,nx,ny,off} of reliefs){
    const n=nx+1
    const height=(a,b)=>a>=0&&a<=nx&&b>=0&&b<=ny?carved[off+b*n+a]:0
    const map=(a,b,d=height(a,b))=>plate(x+w*a/nx,y+h*(1-b/ny),
      9.697+d*(figure?.001075:.001084),Math.min(1,.731+d*.006))
    k.grid('vallardi',nx,ny,(u,v)=>{
      const a=Math.round(u*nx),b=Math.round(v*ny)
      const d=height(a,b)
      if(d||!figure)return map(a,b,d)
      // Close the cut to the flat stone. Avoid creating sheets across
      // the empty openings under a bent arm.
      const border=height(a-1,b)||height(a+1,b)||height(a,b-1)||height(a,b+1)||
        height(a-1,b-1)||height(a+1,b+1)||height(a-1,b+1)||height(a+1,b-1)
      const p=map(a,b,0);p[5]=border?.327:0
      return p
    },0xffffff,figure)
    const c=xFor(x+w/2)
    if(figure){
      for(const [y,t,b]of [[3.284,.084,.417],[3.367,.042,.362],[4.77,.069,.539],[4.84,.035,.574]]){
        k.box('stone',c,y,9.762,b,t,.363,0xded4c7)
      }
      continue
    }
    const width=w*.00472,h0=h*.003768,top=yFor(x+w/2,y)
    for(const [s,t,d,b,col]of [[.026,.049,.109,.053,0x342a25],[.063,.036,.087,.043,0x17161c],[.092,.023,.061,.033,0x52473e]]){
      for(const j of [-1,1]){
        k.box('stone',c+j*(width*.5+s),top-h0-s-t/2,9.712+b,t,h0+2*s+t,d,col)
        k.box('stone',c,top+(j===1?s:-h0-s)-t/2,9.711+b,width+2*s,t,d,col)
      }
    }
  }
}

function enclosure(k){
  const c=stoneAxis
  k.box('stone',121.253,.017,9.337,8.491,5.319,.074,0x988779)
  const course=(y,h,z,w,t,col)=>k.box('stone',c,y,z,w,h,t,col)
  course(.026,.134,9.456,7.72,.338,0x998b81)
  course(.153,.053,9.483,7.69,.25,0xc1b0a1)
  for(const [y,t,w,d,color]of [[2.925,.071,7.58,.446,0xb7a593],[3.005,.053,7.62,.482,0xd5c3b3],
    [3.06,.06,7.62,.505,0x917e6f],[3.121,.128,7.617,.522,light],[3.251,.049,7.641,.569,0xdcd0c3],
    [3.30,1.484,7.492,.232,0xb7a693],[4.788,.044,7.67,.479,light],
    [4.834,.053,7.695,.532,0xb6a18d],[4.89,.079,7.71,.592,0xe6d4c8],
    [4.97,.359,7.714,.237,0x665445]])course(y,t,9.559,w,d,color)
  grille(k,c,false)
  for(const s of [-1,1])k.box('stone',c+s*1.303,.014,9.49,.532,2.911,.318,0xcabcb1)
  for(const x of [118.46,123.195]){
    grille(k,x)
    for(const a of [-.817,.817]){
      const X=x+a
      k.box('stone',X,.046,9.497,.287,2.896,.311,0xdbcabb)
      k.box('stone',X,.135,9.647,.17,2.683,.114,0xc9b09d)
      for(const h of [.144,2.765])k.box('stone',X,h,9.586,.439,.143,.366,light)
    }
  }
  frieze(k)
}
export function modern(k){
  casework(k)
  enclosure(k)
}
