import {sideAisles} from './chapels.js'
import {instrument} from './organ.js'
import {start,end,axis,bay,cream,ash,chalk,gild,oak,brown,bronze,umber,
  marble,wood,white,surface,panel,rim,mould,side,disk,lathe,track,canvas,wick} from './hall-stone.js'
// The longitudinal and transverse dark stone bands are continuous through
// the joints in the lighter pavement.
function walk(f){
  f.floor(-5.62,5.62,-end,-.026,-.001,null,0x674d40)
  for(let j=0;j<32;j++)for(let i=-9;i<9;i++){
    const a=i*.623,d=j*.631,l=a+.002,r=a+.621,z=-d-.002,h=-d-.629
    const u=(i+12+j*7)%3/3
    const uv=[[u,0],[u+.331,0],[u+.331,1],[u,1]]
    const tint=[0xf4ebde,0xeae1d8,0xfff8ef,0xf1ece2][(i+15+5*j)%4]
    const name=Math.abs((l+r)/2)>3.657&&j>=29?'redFloor':'creamFloor'
    surface(f,name,[[l,.001,z],[r,.001,z],[r,.001,h],[l,.001,h]],uv,undefined,tint,marble)
  }
  for(const s of [-1,1]){
    for(const x of [1.124,3.056,3.918,5.314]){
      f.floor(x*s-.061,x*s+.061,-19.964,-.414,.005,null,0x675249)
      f.floor(x*s-.028,x*s+.028,-19.964,-.414,.007,null,0xb18869)
    }
    for(let j=0;j<=5;j++){
      const d=axis(j)
      f.floor(s<0?-5.62:0,s<0?0:5.62,-d-.085,-d+.085,.004,null,0x6a4e3c)
      f.floor(s<0?-5.62:0,s<0?0:5.62,-d-.036,-d+.036,.006,null,0x967459)
    }
  }
}
export function furnish(f){
  walk(f)
  instrument(f)
  benches(f)
  sideAisles(f)
}

// Dall'Orto 6450 and 6451 show independently carved pairs of backs on
// both sides, with a gap between each inner and outer section.
// Fitted crest points are the OUTER edge of the projecting rail. A
// 39 mm return at each end leaves the actual wooden cheeks inside them.
export const spacing=.9542,back=7.2144-3*spacing
export const pewRows=Array.from({length:13},(_,i)=>back+spacing*i)
export const benchesX=[[.614,1.554],[1.9424,2.8344]]
function benches(f){
  for(const s of [-1,1])for(const [inner,outer] of benchesX)for(let i=0;i<pewRows.length;i++){
    const x=s*(inner+outer)/2,w=(outer-inner)/2,z=-pewRows[i]
    const o=i%2?0x603619:0x59321c
    f.block(x-w,x+w,.076,.854,z-.068,z+.018,o,true)
    panel(f,'oak',x-w+.039,x+w-.039,.164,.631,z+.021,.893,0xf2dcca,wood)
    panel(f,'pew',x-w+.037,x+w-.037,.664,.832,z+.022,.84,0xf6ddc4,wood)
    for(const [y,h,r,d,v,col] of [[.072,.136,.0,-.083,.049,brown],[.126,.163,-.017,-.06,.058,oak],
      [.637,.667,.006,-.088,.122,oak],[.834,.862,.013,-.098,.065,brown],[.862,.894,.031,-.117,.077,0x734321],
      [.894,.9142,.039,-.126,.084,0x92532a],
      [.429,.49,-.001,-.441,-.038,o],[.099,.161,-.009,-.878,-.713,oak]]){
      f.block(x-w-r,x+w+r,y,h,z+d,z+v,col,true)
    }
    // Paired recessed panels and their narrow mouldings, clearly visible
    // below the book shelf in 6450. Only the full mesh receives the trim.
    for(const t of [-1,1]){
      const l=x+t*w*.445,r=w*.341
      for(const y of [.236,.571])f.block(l-r,l+r,y-.014,y+.014,z+.022,z+.044,0x65331b,true)
      for(const v of [-r,r])f.block(l+v-.012,l+v+.012,.235,.57,z+.022,z+.044,0x65331b,true)
      f.block(l-r+.025,l+r-.025,.548,.568,z+.022,z+.031,0x935c36,true)
      const a=x+t*(w-.034)
      f.block(a-.027,a+.027,.005,.841,z-.092,z+.04,brown,true)
      f.block(a-.032,a+.032,.016,.413,z-.38,z-.284,o,true)
      f.block(a-.03,a+.03,.303,.441,z-.414,z-.052,oak,true)
      f.block(a-.037,a+.037,.003,.071,z-.933,z+.045,o,true)
      f.block(a-.039,a+.039,.662,.698,z-.104,z+.109,o,true)
      f.block(a-.033,a+.033,.05,.157,z-.869,z-.752,brown,true)
    }
  }
}
