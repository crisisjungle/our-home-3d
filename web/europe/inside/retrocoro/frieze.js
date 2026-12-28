// Vallardi XL–XLII. There are 26 individually drawn supports in these
// seven bays. The apron under the newer organ is older than its case.
import data from './register.json'
import relief from './profiles.bin'
import {crown,ivory,cream,shade,ebony,black} from './work.js'

function patch({k,place,mat},field,layout,face,angel){
  const {u,v,w,h,nx,ny,index}=field
  const value=(i,j)=>i<0||i>nx||j<0||j>ny?0:relief[index+j*(nx+1)+i]
  const [x,y,dx,dy]=layout
  k.grid('retroStone',nx,ny,(a,b)=>{
    const i=Math.round(a*nx),j=Math.round(b*ny)
    const depth=value(i,j)
    if(field.edge){
      const [l,r]=field.edge[j]
      a=(l+(r-l)*a)/(w-1)
    }
    let occlusion
    if(angel&&!depth){
      // Fill the return to the backing only in a cell next to the
      // outline. The space under a raised elbow stays open.
      const edge=value(i-1,j)||value(i+1,j)||value(i,j-1)||value(i,j+1)||
        value(i-1,j-1)||value(i+1,j+1)||value(i-1,j+1)||value(i+1,j-1)
      occlusion=edge?.268:0
    }else{
      occlusion=angel?.62+.00225*depth:.885+.00169*depth
    }
    return [...place(x+(a-.5)*dx,y+(b-.5)*dy,face+depth*(angel?.00129:.001079)),
      (u+.5+(w-1)*a)/data.w,1-(v+.5+(h-1)*(1-b))/data.h,occlusion]
  },mat(0xfff8ee,'retroStone'),angel)
}

function socket({slab,trim},layout,depth,narrow){
  const [x,y,w,h]=layout
  const p=narrow?.082:.104
  slab(x,y-h*.5-.017,w+.034,y+h*.5+.017,depth+.008,depth-.033,shade)
  trim(x,y,w+2*p,h+2*p,[[0,depth-.03,.44],[p*.13,depth+.052,.7],
    [p*.43,depth+.064],[p*.5,depth+.044,.68],[p*.7,depth+.047],
    [p*.82,depth+.059],[p*.94,depth+.052],[p,depth+.013,.51]],ebony)
  trim(x,y,w+p,h+p,[[0,depth+.051,.58],[.012,depth+.068,1],[.019,depth+.053,.83]],0x564638)
}

// The half rosettes are part of the frames, independent from the overlying
// angels. See the exposed right end of the Electa ut Sol panel in bay 3.
function ornaments({surface},page,width,base,top,depth){
  const px=width/page.w,py=(top-base)/page.h
  const y=top-page.axis*py
  for(const [i,col]of page.scrolls.entries()){
    const s=i%2?1:-1
    const x=(col-page.w*.5)*px
    const rosette=[[0,.042],[13,.038],[25,.034],[28,.051],[31,.047],[34,.059],[38,.043],[39,-.022]]
    surface('stone',18,rosette.length-1,(u,v)=>{
      const [r,d]=rosette[Math.round(v*(rosette.length-1))]
      const a=(u-.5)*Math.PI
      const flute=v<.41?(1-Math.cos(18*a))*.5:0
      return [x+s*(Math.cos(a)*r-2)*px,y+Math.sin(a)*r*py,depth+d+.009*flute,.68+.25*flute+.21*v]
    },ebony)
    const rod=[[-32,1],[-29,8.2],[-25,9],[-22,5],[-12,4.9],[-9,8.1],
      [-5,7.5],[0,8.4],[5,7.5],[9,8.1],[12,4.9],[22,5],[25,9],[29,8.2],[32,1]]
    surface('stone',8,rod.length-1,(u,v)=>{
      const [h,r]=rod[Math.round(v*(rod.length-1))]
      const a=(u-.5)*Math.PI
      return [x+r*px*Math.sin(a),y+h*py,depth+.057+px*r*Math.cos(a),
        (.63+.332*Math.cos(a))*(Math.abs(h)===12?.66:1)]
    },cream)
  }
}

function fillet({k,place,mat},page,bay,width){
  const [lo,hi,d]=bay===8?[4.865,4.936,.3185]:bay===9?[4.716,4.781,.6045]:[4.986,5.048,.402]
  // Preserve each of the seven developments including the breaks
  // above the capitals. Atlas strips run down the margin, not across.
  for(const strip of page.crest){
    const {u,v,w,x}=strip
    k.grid('retroStone',14,3,(a,b)=>{
      const h=lo+(hi-lo)*b
      const at=place(((x+w*a)/page.w-.5)*width,h,d+.003*Math.sin(b*Math.PI))
      return [...at,(u+.5+(1-b)*14)/data.w,1-(v+.5+a*(w-1))/data.h,.71+.183*b]
    },mat(0xe3d4bf,'retroStone'))
  }
}

// The present marble has the title under the basin, absent on the print.
function inscription({k,place,slab,mat},tile,layout,d){
  const [x,y,w,h]=layout,lo=y-h*.5-.018
  const {u,v,w:p,h:q}=tile
  slab(x,lo,w,lo+.044,d+.053,d+.006,ivory)
  k.grid('retroStone',16,2,(a,b)=>{
    const at=place(x+(a-.5)*w*.642,lo+.004+.035*b,d+.055)
    return [...at,(u+.5+(p-1)*a)/data.w,1-(v+.5+(q-1)*(1-b))/data.h,1]
  },mat(0xfbf2e3,'retroStone'))
}
function footHead({k,place,mat},stamp,x,bottom,d){
  const {u,v,w,h}=stamp
  const span=Math.min(.389,w*.00372)
  const height=.079
  k.grid('retroStone',18,6,(a,b)=>{
    const s=(a-.5)*2
    const face=Math.exp(-s*s/.061)*Math.sin(Math.PI*b)**.693
    const wings=Math.sin(Math.PI*a)**.324*Math.sin(Math.PI*b)
    const pos=place(x+s*span/2,bottom-.091+height*b,d+.331+.018*face+.009*wings)
    return [...pos,(u+.5+(w-1)*a)/data.w,1-(v+.5+(h-1)*(1-b))/data.h,.83+.21*face]
  },mat(0xf9ecdd,'retroStone'))
}

function plinth({slab,run},x,b,t,d,w){
  run(x,w,[[b-.121,d-.028,.44],[b-.112,d+.256,.61],[b-.085,d+.302,.76],[b-.068,d+.329],
    [b-.021,d+.329],[b-.016,d+.306],[b+.007,d+.306],[b+.007,d+.049,.59]],crown)
  slab(x,t-.032,w-.063,t+.031,d+.339,d-.02,ivory)
  slab(x,t+.025,w+.015,t+.086,d+.382,d-.02,crown)
}

export function frieze(work,bay,width,base,top,depth){
  const page=data.pages[bay-3],h=top-base
  const {slab}=work
  const side=bay===9?.066:.026
  slab(0,base,width+side,top,depth-.003,depth-.145,black)
  ornaments(work,page,width,base,top,depth)
  fillet(work,page,bay,width)
  let angelNumber=0
  for(const field of page.fields){
    const {x,y,w,h:ph,kind}=field,angel=kind==='angel'
    const dx=w*width/page.w
    const cx=((x+.5*w)/page.w-.5)*width+(field.fit||0)
    const bottom=base+(page.h-y-ph)/page.h*h
    const dy=ph/page.h*h
    const layout=[cx,bottom+dy*.5,dx,dy]
    if(angel){
      const shift=cx
      // The rectangular foot does not extend to the outstretched hand.
      const fx=cx+Math.sign(shift)*Math.min(.022,.059*dx)
      const a=bay===9?.424:.417
      slab(fx,bottom-.04,a-.123,bottom+dy+.032,depth+.031,depth-.041,0x514337)
      plinth(work,fx,bottom,bottom+dy,depth,a)
      if(page.base?.angel===angelNumber)footHead(work,page.base,fx,bottom,depth)
      angelNumber++
    }else{
      socket(work,layout,depth,kind==='symbol')
    }
    patch(work,field,layout,depth+.011,angel)
    if(page.title&&kind==='scene')inscription(work,page.title,layout,depth)
  }
}
